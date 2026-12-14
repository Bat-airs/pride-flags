#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
骄傲旗帜工坊 · 本地预览服务器

双击 start.cmd 即可启动；每次启动都会询问端口，避免和别的服务
（比如 Steam 的 8080）撞车。也可以命令行：
    py -3 serve.py                 # 交互询问端口
    py -3 serve.py --port 8123     # 直接指定端口
    py -3 serve.py --no-open       # 不自动打开浏览器
"""

from __future__ import annotations

import argparse
import os
import re
import socket
import subprocess
import sys
import threading
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
STATE_FILE = os.path.join(ROOT, ".last-port")
HOST = "127.0.0.1"
DEFAULT_PORT = 8080


# ---------------------------------------------------------------- 输出小工具
def enable_utf8_console() -> None:
    """控制台代码页不确定时也按 UTF-8 输出，避免 ✗ 之类字符直接崩掉。"""
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass


def say(msg: str = "") -> None:
    print(msg, flush=True)


def ok(msg: str) -> None:
    say(f"  ✓ {msg}")


def bad(msg: str) -> None:
    say(f"  ✗ {msg}")


def rule(char: str = "─", n: int = 56) -> None:
    say(char * n)


# ---------------------------------------------------------------- 端口探测
def is_free(port: int, host: str = HOST) -> bool:
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        sock.bind((host, port))
        return True
    except OSError:
        return False
    finally:
        sock.close()


def find_free(start: int = DEFAULT_PORT, limit: int = 300) -> int:
    """从 start 往后找第一个空闲端口；都满了就交给系统分配。"""
    start = max(1, min(65535, start))
    for port in range(start, min(65535, start + limit)):
        if is_free(port):
            return port
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        sock.bind((HOST, 0))
        return sock.getsockname()[1]
    finally:
        sock.close()


def _run_text(cmd) -> str:
    """跑命令拿文本。netstat / tasklist 的输出是 OEM 代码页，按 UTF-8 解会炸，
    所以先收字节再宽松解码——我们只解析其中的 ASCII 表格部分。"""
    kwargs = {}
    if os.name == "nt":
        kwargs["creationflags"] = getattr(subprocess, "CREATE_NO_WINDOW", 0)
    try:
        proc = subprocess.run(cmd, capture_output=True, timeout=6, **kwargs)
        return (proc.stdout or b"").decode("utf-8", "replace")
    except Exception:
        return ""


def who_owns(port: int):
    """找出在监听这个端口的进程（PID 和名字），拿不到就返回 None。"""
    if os.name != "nt":
        return _who_owns_posix(port)
    return _who_owns_windows(port)


def _who_owns_posix(port: int):
    """Linux / macOS：先问 ss（iproute2，几乎所有发行版都有），再退回 lsof。"""
    out = _run_text(["ss", "-ltnp", f"sport = :{port}"])
    match = re.search(r'users:\(\("([^"]+)",pid=(\d+)', out)
    if match:
        return int(match.group(2)), match.group(1)

    pid = None
    name = None
    for line in _run_text(["lsof", "-nP", f"-iTCP:{port}", "-sTCP:LISTEN", "-Fpc"]).splitlines():
        if line.startswith("p") and line[1:].isdigit():
            pid = int(line[1:])
        elif line.startswith("c") and line[1:]:
            name = line[1:]
    if pid:
        return pid, name or "?"
    return None


def _who_owns_windows(port: int):
    out = _run_text(["netstat", "-ano", "-p", "TCP"])

    pid = None
    for line in out.splitlines():
        parts = line.split()
        if len(parts) < 5 or parts[0].upper() != "TCP":
            continue
        local, state, maybe_pid = parts[1], parts[3].upper(), parts[4]
        if local.endswith(f":{port}") and state == "LISTENING" and maybe_pid.isdigit():
            if int(maybe_pid) != 0:
                pid = int(maybe_pid)
                break

    if not pid:
        return None

    name = "?"
    match = re.match(r'^"([^"]+)"', _run_text(
        ["tasklist", "/FI", f"PID eq {pid}", "/FO", "CSV", "/NH"]).strip())
    if match:
        name = match.group(1)
    return pid, name


def read_last_port() -> int:
    try:
        with open(STATE_FILE, "r", encoding="utf-8") as f:
            num = int(f.read().strip())
        if 1 <= num <= 65535:
            return num
    except Exception:
        pass
    return DEFAULT_PORT


def write_last_port(port: int) -> None:
    try:
        with open(STATE_FILE, "w", encoding="utf-8") as f:
            f.write(str(port))
    except Exception:
        pass


# ---------------------------------------------------------------- 交互
def _is_interactive() -> bool:
    """只有「人在控制台里」才询问端口。

    双击 start.cmd 时 stdin 和 stdout 都是控制台；被脚本、计划任务、
    后台进程拉起时至少有一个不是，直接走自动选端口，避免卡在提问上。
    """
    try:
        return bool(sys.stdin and sys.stdin.isatty() and sys.stdout.isatty())
    except Exception:
        return False


def ask_port(default: int):
    """反复询问，直到得到一个可用端口；返回 None 表示用户取消。"""
    suggest = default
    say("")
    rule()
    while True:
        say("")
        say(f"  请输入端口（1-65535）。直接回车使用 {suggest}：")
        try:
            raw = input("  端口 > ").strip()
        except (EOFError, KeyboardInterrupt):
            say("")
            bad("已取消。")
            return None

        if not raw:
            port = suggest
        elif raw.isdigit() and 1 <= int(raw) <= 65535:
            port = int(raw)
        else:
            bad("端口必须是 1-65535 之间的整数，请重新输入。")
            suggest = find_free(suggest + 1 if suggest < 65535 else DEFAULT_PORT)
            continue

        if is_free(port):
            return port

        owner = who_owns(port)
        holder = f"{owner[1]}（PID {owner[0]}）" if owner else "其它程序"
        bad(f"端口 {port} 正被 {holder} 占用。")
        suggest = find_free(port + 1 if port < 65535 else DEFAULT_PORT)
        say(f"  → 已为你挑好空闲端口 {suggest}（回车即用，也可以直接输入别的）")


# ---------------------------------------------------------------- HTTP
class Handler(SimpleHTTPRequestHandler):
    """静态文件，带 no-store，改完刷新就能看到。"""

    server_version = "PrideFlags/1.0"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        self.send_header("Pragma", "no-cache")
        super().end_headers()

    def log_message(self, fmt, *args):
        # 静态资源不刷屏，只记录页面本身的请求
        if args and str(args[0]).startswith(("GET /assets", "GET /favicon")):
            return
        say(f"  [{self.log_date_time_string()}] {fmt % args}")


def banner(port: int) -> None:
    url = f"http://{HOST}:{port}/"
    say("")
    rule("═")
    say("  骄傲旗帜工坊 · 本地预览")
    rule("═")
    say(f"  地址    {url}")
    say(f"  目录    {ROOT}")
    say("  停止    Ctrl+C，或者直接关掉这个窗口")
    rule()
    say("")


# ---------------------------------------------------------------- main
def main() -> int:
    enable_utf8_console()

    ap = argparse.ArgumentParser(description="骄傲旗帜工坊本地服务器")
    ap.add_argument("--port", type=int, help="直接指定端口，跳过询问")
    ap.add_argument("--no-open", action="store_true", help="不自动打开浏览器")
    args = ap.parse_args()

    if not os.path.isfile(os.path.join(ROOT, "index.html")):
        bad(f"没找到 index.html：{ROOT}")
        return 1

    os.chdir(ROOT)
    last = read_last_port()

    if args.port:
        port = args.port
    elif _is_interactive():
        port = ask_port(last)
        if port is None:
            return 0
    else:
        port = find_free(last)

    # 兜底：询问期间端口可能被抢，或 --port 指定的端口正忙
    if not is_free(port):
        owner = who_owns(port)
        holder = f"{owner[1]}（PID {owner[0]}）" if owner else "其它程序"
        bad(f"端口 {port} 已被 {holder} 占用，自动改用空闲端口。")
        port = find_free(port + 1)

    write_last_port(port)
    banner(port)

    try:
        httpd = ThreadingHTTPServer((HOST, port), Handler)
    except OSError as exc:
        bad(f"绑定端口 {port} 失败：{exc}")
        launcher = "py -3 serve.py" if os.name == "nt" else "python3 serve.py"
        say(f"  换个端口再试：{launcher} --port 8123")
        return 1

    url = f"http://{HOST}:{port}/"
    if not args.no_open:
        threading.Timer(0.4, lambda: webbrowser.open(url)).start()

    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        say("")
        ok("已停止。")
    finally:
        httpd.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""骄傲旗帜工坊 · 打包脚本

把当前工作区打成两个「解压即用」的发行包：

    dist/pride-flags-v1.0.0-Windows.zip   （index.html + assets + serve.py + start.cmd）
    dist/pride-flags-v1.0.0-Linux.tar.gz  （index.html + assets + serve.py + start.sh，可执行位）

文件名一律 ASCII：GitHub Releases 上传资产时会把非 ASCII 字符直接吃掉
（实测「骄傲旗帜工坊-v1.0.0-Windows.zip」传上去变成「-v1.0.0-Windows.zip」），
所以包名和包内顶层目录都用 pride-flags-*。

Windows 包用 zip，Linux 包用 tar.gz —— tar 能保住 start.sh 的 0755 权限，
zip 的 Unix 权限位解压工具支持不一，所以各用各的格式。

构建是确定性的：所有条目时间戳固定，同样的源码重打两次字节相同。

用法：
    py -3 tools/build_release.py            # 打包
    py -3 tools/build_release.py --check    # 打包后解压自检（起服务发一次 HTTP 请求）
"""

from __future__ import annotations

import argparse
import calendar
import io
import os
import shutil
import socket
import subprocess
import sys
import tarfile
import tempfile
import time
import urllib.request
import zipfile

VERSION = "1.0.0"
BASE = f"pride-flags-v{VERSION}"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, "dist")

# 两个平台都带的文件
COMMON = ["index.html", "README.md", "serve.py"]
ASSETS = "assets"
# 平台专属入口
ENTRY = {"Windows": "start.cmd", "Linux": "start.sh"}

TIMESTAMP = (2026, 12, 14, 0, 0, 0)
MTIME = calendar.timegm(TIMESTAMP + (0, 0, 0))


def _list_files() -> list[str]:
    """COMMON + assets 下的全部文件，按路径排序，结果稳定。"""
    files = list(COMMON)
    asset_dir = os.path.join(ROOT, ASSETS)
    for name in sorted(os.listdir(asset_dir)):
        if os.path.isfile(os.path.join(asset_dir, name)):
            files.append(f"{ASSETS}/{name}")
    return files


def _payload(rel: str) -> bytes:
    """读文件并按目标格式统一换行号。

    本机 core.autocrlf=true，工作区里 .sh 可能是 CRLF，直接打进 tar.gz 到 Linux
    就是 `/bin/sh^M` 报错；反过来 .cmd 在 Linux 上检出会变 LF，cmd.exe 的 goto
    也会犯病。所以打包时按后缀强制：shell 脚本 LF、cmd 批处理 CRLF。
    """
    with open(os.path.join(ROOT, rel), "rb") as fh:
        data = fh.read()
    if rel.endswith(".sh"):
        return data.replace(b"\r\n", b"\n").replace(b"\r", b"\n")
    if rel.endswith((".cmd", ".bat")):
        return data.replace(b"\r\n", b"\n").replace(b"\r", b"\n").replace(b"\n", b"\r\n")
    return data


def _check_eol(package: str, name: str, want_crlf: bool) -> None:
    """发行包里那个入口脚本的换行号必须对。"""
    if package.endswith(".zip"):
        with zipfile.ZipFile(package) as zf:
            data = zf.read(name)
    else:
        with tarfile.open(package) as tf:
            data = tf.extractfile(name).read()
    if not want_crlf:
        bad = b"\r" in data
        kind = "LF"
    else:
        bad = b"\n" in data.replace(b"\r\n", b"")
        kind = "CRLF"
    if bad:
        raise SystemExit(f"✗ {os.path.basename(package)} 里的 {name} 不是纯 {kind}")


def build_zip(target: str) -> list[str]:
    members: list[str] = []
    top = f"{BASE}-Windows"
    with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for rel in _list_files() + [ENTRY["Windows"]]:
            arc = f"{top}/{rel}"
            info = zipfile.ZipInfo(arc, date_time=TIMESTAMP)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = (0o644 & 0xFFFF) << 16
            zf.writestr(info, _payload(rel))
            members.append(arc)
    return members


def build_targz(target: str) -> list[str]:
    members: list[str] = []
    top = f"{BASE}-Linux"
    with tarfile.open(target, "w:gz", format=tarfile.PAX_FORMAT) as tf:
        for rel in _list_files() + [ENTRY["Linux"]]:
            path = os.path.join(ROOT, rel)
            info = tf.gettarinfo(path, arcname=f"{top}/{rel}")
            info.mtime = MTIME
            info.uid = info.gid = 0
            info.uname = info.gname = "root"
            info.mode = 0o755 if rel.endswith(".sh") else 0o644
            data = _payload(rel)
            info.size = len(data)
            tf.addfile(info, io.BytesIO(data))
            members.append(info.name)
    return members


def _free_port() -> int:
    sock = socket.socket()
    try:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]
    finally:
        sock.close()


def check(package: str) -> None:
    """解压到临时目录，用包里的 serve.py 起一次服务，再真发一个 HTTP 请求。"""
    work = tempfile.mkdtemp(prefix="pride-flags-check-")
    proc = None
    try:
        if package.endswith(".zip"):
            with zipfile.ZipFile(package) as zf:
                zf.extractall(work)
            sub = os.path.join(work, f"{BASE}-Windows")
        else:
            with tarfile.open(package) as tf:
                try:
                    tf.extractall(work, filter="data")
                except TypeError:  # Python < 3.12 没有 filter 参数
                    tf.extractall(work)
            sub = os.path.join(work, f"{BASE}-Linux")

        exe = ENTRY["Linux"] if package.endswith(".tar.gz") else ENTRY["Windows"]
        missing = [p for p in ("index.html", ASSETS, "serve.py", exe)
                   if not os.path.exists(os.path.join(sub, p))]
        if missing:
            raise SystemExit(f"✗ {os.path.basename(package)} 缺少 {missing}")
        if package.endswith(".tar.gz"):
            # Windows 上 os.stat 拿不到 Unix 权限位，直接读 tar 头里的 mode 才准
            with tarfile.open(package) as tf:
                member = next(m for m in tf.getmembers() if m.name.endswith("/start.sh"))
            if not member.mode & 0o111:
                raise SystemExit(f"✗ start.sh 没有可执行位：{oct(member.mode)}")

        top = f"{BASE}-Linux" if package.endswith(".tar.gz") else f"{BASE}-Windows"
        _check_eol(package, f"{top}/{exe}", want_crlf=exe.endswith(".cmd"))

        py = shutil.which("python3") or shutil.which("python") or sys.executable
        port = _free_port()
        log = os.path.join(work, "server.log")
        with open(log, "wb") as fh:
            proc = subprocess.Popen(
                [py, "serve.py", "--no-open", "--port", str(port)],
                cwd=sub, stdout=fh, stderr=subprocess.STDOUT,
                stdin=subprocess.DEVNULL,
            )

        url = f"http://127.0.0.1:{port}/index.html"
        body = b""
        for _ in range(50):
            time.sleep(0.1)
            try:
                with urllib.request.urlopen(url, timeout=1) as resp:
                    body = resp.read()
                break
            except Exception:
                continue
        else:
            with open(log, "rb") as fh:
                tail = fh.read().decode("utf-8", "replace")
            raise SystemExit(f"✗ {os.path.basename(package)} 服务没起来：\n{tail}")

        if b"<title>" not in body:
            raise SystemExit(f"✗ {os.path.basename(package)} 返回的不是页面：{body[:200]!r}")
        print(f"  ✓ {os.path.basename(package)} 自检通过：HTTP 200 / {len(body):,} B / "
              f"{len(os.listdir(sub))} 个顶层条目")
    finally:
        if proc is not None:
            proc.kill()
            proc.wait(timeout=5)
        shutil.rmtree(work, ignore_errors=True)


def main() -> int:
    ap = argparse.ArgumentParser(description="打包骄傲旗帜工坊发行包")
    ap.add_argument("--check", action="store_true", help="打包后解压自检")
    args = ap.parse_args()

    os.makedirs(DIST, exist_ok=True)
    windows = os.path.join(DIST, f"{BASE}-Windows.zip")
    linux = os.path.join(DIST, f"{BASE}-Linux.tar.gz")

    w = build_zip(windows)
    l = build_targz(linux)

    for path, members in ((windows, w), (linux, l)):
        size = os.path.getsize(path)
        print(f"  {os.path.basename(path)}  {size:,} B  {len(members)} 个文件")

    if args.check:
        check(windows)
        check(linux)
    return 0


if __name__ == "__main__":
    sys.exit(main())

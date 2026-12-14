#!/usr/bin/env sh
# 骄傲旗帜工坊 · Linux / macOS 启动入口
# 用法： ./start.sh                询问端口
#        ./start.sh --port 8123    直接指定端口
#        ./start.sh --no-open      不自动打开浏览器
set -u

cd "$(dirname "$0")" || exit 1

for PY in python3 python; do
    if command -v "$PY" >/dev/null 2>&1; then
        exec "$PY" serve.py "$@"
    fi
done

echo ""
echo "  没有找到 Python 3。"
echo "  装一下再回来跑这个脚本："
echo "    Debian / Ubuntu / Mint   sudo apt install python3"
echo "    Fedora / RHEL            sudo dnf install python3"
echo "    Arch / Manjaro           sudo pacman -S python"
echo "    openSUSE                 sudo zypper install python3"
echo "    macOS（Homebrew）         brew install python3"
echo ""
exit 1

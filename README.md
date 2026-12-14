# 骄傲旗帜工坊 · Pride Flag Studio

一个纯静态的 LGBTQ+ 骄傲旗帜生成器：选一面旗，挑一个尺寸，导出精确像素的图片。

## 能做什么

- **24 面旗帜**：彩虹、进步骄傲（含 2021 双性人纳入版）、跨性别（含带 ⚧ 符号的变体）、女同、男同、双性恋、泛性恋、多性恋、非二元、性别流动、性别酷儿、无性别、间性人、无性恋、半性恋、无浪漫、半浪漫、无性无浪漫、多元之爱、直人盟友、熊族，以及完全自定义的条纹旗。
- **横竖两个方向**：横向＝条纹左右铺开（标准旗面），纵向＝条纹上下铺开；还有「自动」跟着画布长宽比走。
- **任意分辨率**：手填宽高（16–12000）、锁定比例、一键交换、常用比例（16:9 / 9:16 / 1:1 / 4:5 / 3:2 / 3:5）。
- **平台与视频预设**：X 横幅 / 头像 / 发图，YouTube 横幅（带安全区说明）/ 缩略图，Instagram、Facebook、Twitch、Discord、TikTok，以及 720p / 1080p / 1440p / 4K / DCI 4K / 竖屏 4K / 超宽 21:9 / A4 印刷等。
- **布料波纹**：可调强度的轻微起伏，预览里会缓慢飘动（系统开启「减少动态效果」时静止）。
- **导出**：PNG、JPG、WebP（浏览器原生编码）与 **SVG 矢量**；还能复制「CSS 渐变」与十六进制色值、一键分享带参数的链接。
- **自定义**：任何旗帜都能「以此为模板」复制条纹，然后逐条改颜色、宽度、顺序，最多 12 条。
- **三套主题**：深色 / 白色 / 跨性别配色。全部是纯色块，没有渐变装饰；选择会记在本机，也可以用 `?theme=dark|light|trans` 直接指定。

## 打开方式

**直接双击 `index.html`** 就能用（不依赖模块加载、不发任何网络请求）。

想要本地服务（导图更稳、改完刷新就生效）：Windows 双击 `start.cmd`，Linux / macOS 跑 `./start.sh`。

每次启动都会先问端口：

```
请输入端口（1-65535）。直接回车使用 8123：
端口 >
```

- **直接回车**：用上次的端口（第一次是 8080）；
- **输个数字**：用你指定的端口；
- **端口被占**：会告诉你是谁占的（例如 `端口 8080 正被 steamwebhelper.exe（PID 36300）占用`），并给出一个空闲端口建议，回车即用。

端口定下来后自动打开浏览器，地址也会打印在窗口里。

命令行也可以：

```
py -3 serve.py              # 询问端口（Windows）
python3 serve.py            # 询问端口（Linux / macOS）
serve.py --port 8123        # 直接指定，不询问
serve.py --no-open          # 不自动打开浏览器
```

> 只有在真正的控制台里才会询问；被脚本、计划任务或后台进程拉起时，stdout 不是控制台，它会自动挑一个空闲端口，不会卡在提问上。
>
> 端口占用检测是分平台的：Windows 查 `netstat` + `tasklist`，Linux / macOS 查 `ss`（没有就退到 `lsof`），所以它报出来的占用进程名是真的。

## 下载（发行版）

不想看代码的话直接下打包好的（包名是 ASCII，免得某些镜像 / 命令行下中文名不好处理；解压出来的目录是 `pride-flags-v1.0.0-Windows/` 和 `pride-flags-v1.0.0-Linux/`）：

| 平台 | 包 | 用法 |
| --- | --- | --- |
| Windows 10 / 11 | [pride-flags-v1.0.0-Windows.zip](https://github.com/Bat-airs/pride-flags/releases/download/v1.0.0/pride-flags-v1.0.0-Windows.zip) | 解压 → 双击 `start.cmd` |
| Linux / macOS | [pride-flags-v1.0.0-Linux.tar.gz](https://github.com/Bat-airs/pride-flags/releases/download/v1.0.0/pride-flags-v1.0.0-Linux.tar.gz) | `tar xzf pride-flags-v1.0.0-Linux.tar.gz` → `cd pride-flags-v1.0.0-Linux` → `./start.sh` |

全部版本：<https://github.com/Bat-airs/pride-flags/releases>

两个包都需要本机有 Python 3（Windows 装的时候勾上 py 启动器即可）；没有 Python 也能用——直接双击/打开解压出来的 `index.html`，功能一样，只是没有本地服务。整包只有静态文件加一个服务器脚本，不联网、不写注册表。

想自己重打发行包：

```
py -3 tools/build_release.py --check     # 打包 + 解压自检（起服务发一次 HTTP 请求）
```

产物落在 `dist/`，构建是确定性的（条目时间戳固定、换行号按平台写死），同样的源码重打两次字节相同。

## 目录结构

```
pride-flags/
├─ index.html            页面骨架
├─ start.cmd             Windows 双击入口：找 Python → 问端口 → 起服务
├─ start.sh              Linux / macOS 入口：同上（解压后自带 0755）
├─ serve.py              静态服务（端口询问 / 占用检测 / 自动选端口，跨平台）
├─ README.md
├─ tools/build_release.py  打 Windows zip 与 Linux tar.gz 发行包
└─ assets/
   ├─ style.css          三套主题的样式（无渐变）
   ├─ flags.js           旗帜数据（颜色 + 几何）
   ├─ presets.js         尺寸预设
   ├─ render.js          渲染核心：几何场景 → canvas / SVG
   ├─ app.js             交互逻辑
   └─ selftest.js        开发自测（仅 ?selftest 时运行）
```

渲染思路：先把一面旗拆成纯几何场景（矩形 / 多边形 / 圆 / 线），再分别喂给 canvas 和 SVG 两个后端，所以**预览和导出用的是同一份几何**，不会出现「看着对、导出歪」。

## 自测

在地址后面加 `?selftest=1`：

```
http://localhost:8081/?selftest=1
```

页面右下角会列出逐项结果（在真实 canvas 上取像素比对颜色、检查三套主题没有渐变、检查没有横向溢出），标题栏显示总分。

## 几个约定

- 颜色取自 Wikimedia Commons 上的标准 SVG 与各社群通行版本；个别旗帜在不同资料里有色差，需要精确复刻请用「自定义」逐条改。
- 旗帜始终**铺满画布**：换分辨率只会改变条纹的相对粗细，不会裁切，也不会留白。
- SVG 是矢量格式，**不含布料波纹**（导出时会提示）。
- 全部渲染在浏览器本地完成，不上传任何数据。

## 部署

纯静态，把整个目录丢给任何静态托管（GitHub Pages、Cloudflare Pages、Netlify、nginx）即可，不需要构建步骤。

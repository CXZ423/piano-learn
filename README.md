# 琴房小白

面向零基础的纯静态钢琴练习网页。界面为简体中文，按 iPad 横屏和 MIDIWeb Browser 使用来设计。

## 本地运行

```bash
npm install
npm run dev
```

生产构建与预览：

```bash
npm run build
npm run preview
```

## GitHub Pages

仓库 Settings → Pages 的 Source 选 GitHub Actions。推送到 `main` 后，`.github/workflows/deploy.yml` 会构建并发布。

项目页地址形如 `https://<user>.github.io/<repo>/`。构建使用相对路径，因此同一份 `dist/` 也可以放在域名根路径。

检查：

```bash
npm run typecheck
npm test
```

## iPad 连接特伦斯 V10

1. 用 App Store 安装 MIDIWeb Browser。
2. 特伦斯 V10 开机。
3. 用能传数据的 USB-C 转 USB-C 线连接 iPad 和琴。只能充电的线不行。
4. 在 MIDIWeb Browser 打开本应用。普通 Safari 读不到 USB MIDI。
5. 打开“设备连接与按键测试”，按几个键，确认出现音名和 MIDI 编号。
6. 连着真琴练习时，可以关掉“网页发声”，避免和琴本身的声音叠在一起。

V10 没有力度感应，也没有琴键灯。练习只判断音高和时机。

没有琴时，可以点屏幕琴键，或用电脑键盘：A 到 L 为白键，W E T Y U 为黑键，Z / X 换八度。

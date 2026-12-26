<div align="center">

# 正反馈楼上楼下好邻居

### Noise Watch Desktop

一个面向 **Windows / macOS** 的本地监听提醒桌面应用。
当前 `v1.0.3` 聚焦 **设备选择、多频段监听、阈值判定、本机提醒、内置默认提示音、提醒音停止控制、JSON 实时写入、CSV 周期导出**。

[![Release](https://img.shields.io/github/v/release/learner20230724/noise-watch-desktop?style=for-the-badge)](https://github.com/learner20230724/noise-watch-desktop/releases)
[![Platforms](https://img.shields.io/badge/platform-Windows%20%7C%20macOS-4c8eda?style=for-the-badge)](https://github.com/learner20230724/noise-watch-desktop/releases)
[![License](https://img.shields.io/github/license/learner20230724/noise-watch-desktop?style=for-the-badge)](./LICENSE)

[下载 Windows 版](https://github.com/learner20230724/noise-watch-desktop/releases/download/v1.0.3/noise-watch-desktop-Setup-1.0.3-win-x64.exe) · [免安装 zip](https://github.com/learner20230724/noise-watch-desktop/releases/download/v1.0.3/noise-watch-desktop-Setup-1.0.3-win-x64.zip) · [下载 macOS Apple 芯片版](https://github.com/learner20230724/noise-watch-desktop/releases/download/v1.0.3/noise-watch-desktop-Setup-1.0.3-mac-arm64.dmg) · [查看 Releases](https://github.com/learner20230724/noise-watch-desktop/releases)

</div>

---

## 项目简介

**正反馈楼上楼下好邻居（Noise Watch Desktop）** 是一个用于本机提醒与记录的跨平台桌面工具。

它会持续监听你选择的输入设备，并在指定频段上按照：

- **阈值（Threshold）**
- **触发次数（Impact Count）**
- **时间窗口（Time Window）**
- **冷却时间（Cooldown）**

来判断是否发生了目标事件。触发后，应用会：

- 在**本机**播放你选择的提醒音，或在未选择文件时播放内置默认提示音
- 支持在界面中一键停止当前提醒音播放
- 实时覆盖写入一份 JSON 快照
- 每 5 分钟覆盖导出一份 CSV 文件

> 本项目仅用于本机提醒与本地记录，不提供远程上传或云端分析。

---

## 下载与发布

### 当前可用安装包

| 平台 | 类型 | 状态 | 下载 |
| --- | --- | --- | --- |
| Windows x64 | NSIS 安装包 | `v1.0.3` | [noise-watch-desktop-Setup-1.0.3-win-x64.exe](https://github.com/learner20230724/noise-watch-desktop/releases/download/v1.0.3/noise-watch-desktop-Setup-1.0.3-win-x64.exe) |
| Windows x64 | 免安装 zip | `v1.0.3` | [noise-watch-desktop-Setup-1.0.3-win-x64.zip](https://github.com/learner20230724/noise-watch-desktop/releases/download/v1.0.3/noise-watch-desktop-Setup-1.0.3-win-x64.zip) |
| macOS（Apple 芯片 / ARM64） | DMG 安装包 | `v1.0.3` | [noise-watch-desktop-Setup-1.0.3-mac-arm64.dmg](https://github.com/learner20230724/noise-watch-desktop/releases/download/v1.0.3/noise-watch-desktop-Setup-1.0.3-mac-arm64.dmg) |

### 系统要求

**Windows**：Windows 10/11 x64，Electron 应用无需额外运行时（不依赖 WebView2；Windows 7/8 不支持）。如遇 SmartScreen 拦截，请点击"更多信息 → 仍要运行"。安装程序会创建桌面和开始菜单快捷方式；也提供免安装的 `.zip` 版，解压后运行 `noise-watch-desktop.exe` 即可。

**启动没反应？** 查看 `%APPDATA%
oise-watch-desktop\startup.log`（或 `%APPDATA%\正反馈楼上楼下好邻居\startup.log`），把内容贴到 Issue 里。另请确认 设置 → 隐私和安全性 → 麦克风 已允许桌面应用访问。

**macOS**：当前 DMG 适用于 macOS 12 及以上的 Apple 芯片 Mac（M 系列），不适用于 Intel Mac。打开 DMG 后，将应用拖入 Applications。该构建采用本地临时签名（ad-hoc），未经过 Apple 公证；首次打开如被拦截，请在“系统设置 → 隐私与安全性”中选择“仍要打开”。

**macOS 没有麦克风权限？** 首次启动时请允许麦克风访问；也可以到“系统设置 → 隐私与安全性 → 麦克风”检查授权。

---

## 功能概览

| 能力 | 状态 | 说明 |
| --- | --- | --- |
| 桌面界面 | 已支持 | Electron + React 桌面应用 |
| 输入设备选择与刷新 | 已支持 | 选择麦克风输入设备并刷新列表 |
| 频段选择 | 已支持 | 低频 / 中频 / 高频，可多选（取所选频段中最大值判定） |
| 设置记忆 | 已支持 | 退出后自动保存，下次启动恢复 |
| 阈值判定 | 已支持 | 支持阈值、次数、时间窗口、冷却时间组合规则 |
| 本机提醒 | 已支持 | 触发后播放自定义本地音频，未选择时回退到内置提示音 |
| 提醒音停止控制 | 已支持 | 可在提醒音区域一键停止当前播放 |
| JSON 实时写入 | 已支持 | 持续覆盖写入最新事件快照 |
| CSV 周期导出 | 已支持 | 每 5 分钟自动覆盖导出 |
| 双语界面 | 已支持 | 中文 / English |
| 打包平台 | 已支持 | Windows x64、macOS Apple 芯片 ARM64 |

---

### 可选的触发录音

在「设备设置」右侧勾选「保存触发声」后开始监听。此选项默认关闭。开启时，最近几秒的麦克风声音只在内存中循环缓存。只有满足次数、时间窗口和冷却条件的提醒才会生成文件。

每段录音从本组首次超标前 1 秒开始，到触发后约 0.6 秒结束，再播放本次提醒音。刚开始监听或提前停止时，只保存已有的部分。提醒音量为 0 时仍可记录。

录音以 WAV 格式保存在应用数据目录的 `recordings` 文件夹中。可从触发日志定位文件，停止监听后可回听。录音可能包含附近的谈话声，只保存在本机，需自行清理。

---

## 项目截图

以下为 `v1.0.3` macOS DMG 实际运行截图（就绪状态）。

### 界面上半部分

![界面上半部分](./docs/上半部分.png)

### 界面下半部分

![界面下半部分](./docs/下半部分.png)

---

## 使用方式

### 1. 下载并安装

从上面的发布链接下载对应平台的安装包并安装。

### 2. 首次启动授权

首次启动时，系统可能会请求：

- 麦克风权限
- 文件访问权限（选择提醒音频时）

请按系统提示允许。

### 3. 选择输入设备

在界面中选择你要监听的麦克风输入设备。

### 4. 选择监听频段

当前支持：

- 低频
- 中频
- 高频

### 5. 配置判定规则

你可以组合调整：

- **Threshold**：达到多大强度才算一次有效命中
- **Impact Count**：在窗口内累计命中多少次才触发
- **Time Window**：统计命中的时间范围
- **Cooldown**：两次触发之间的最小间隔

### 6. 设置提醒音

触发后会在**本机**播放你选择的本地音频文件。
如果你暂时没有选择文件，应用会自动播放一个内置默认提示音。
播放较长歌曲时，也可以在提醒音区域直接点击“停止提醒音”。

### 7. 查看本地记录

应用运行中会持续写入：

- JSON 最新快照
- CSV 周期导出文件

界面中也会显示这些文件的实际路径。

---

## 数据输出

应用运行时会写入 Electron 标准 `userData` 目录。

### 文件位置

- 实时 JSON：`events/latest-events.json`
- 周期 CSV：`exports/latest-events.csv`

### 输出策略

- JSON：持续覆盖写入最新状态
- CSV：每 5 分钟自动覆盖导出

这使它既适合日常提醒，也适合保留一份结构化的本地记录。

---

## 本地开发

### 环境要求

- **Node.js 22 LTS 推荐**
- 最低建议：**Node.js 20.19+** 或 **22.12+**
- npm
- macOS / Windows

### 安装依赖

```bash
npm install
```

### 启动开发模式

```bash
npm run dev
```

会启动：

- Vite 开发服务器
- Electron 桌面窗口

### 构建前端产物

```bash
npm run build
```

### 打包桌面应用

```bash
npm run dist
```

仅打包本机 Apple 芯片版 DMG（无 Developer ID 证书时使用本地临时签名）：

```bash
npm run build
npx electron-builder --mac dmg --arm64 --publish never -c.mac.identity=-
```

打包完成后，常见产物包括：

- `renderer/`：前端构建产物
- `release/win-unpacked/`：Windows 解包目录
- `release/*.exe`：Windows 安装包
- `release/*.dmg`：macOS 安装包（在 macOS 上打包时生成）

---

## 为什么现在看起来更稳定了？

项目当前已经把构建输出和打包输出拆开：

- 前端构建输出：`renderer/`
- 安装包输出：`release/`

这意味着之后再次执行 `npm run build` 时，不会再把已有的安装包产物误清掉。

---

## 常见问题

### 1）macOS 提示“无法打开”或“来自未知开发者”

这是未签名应用的常见提示。可以按这个路径处理：

- 系统设置 → 隐私与安全性
- 找到被拦截的应用提示
- 点击“仍要打开”

### 2）设备名称为空，或者监听不到输入设备

浏览器 / 系统通常需要先拿到一次麦克风权限，设备 label 才会显示完整。

### 3）为什么界面显示的是负数 dB？

当前界面显示的是 **dBFS**，不是现实世界校准后的 **dB SPL**。

- `0 dBFS`：数字系统允许的最大值
- `-70 dBFS`：表示当前输入很弱，但这是正常现象
- 数值越接近 `0`，说明当前输入越强

### 4）为什么开发模式启动失败并提示 5173 端口被占用？

开发模式默认使用 `5173` 端口启动 Vite。
如果本机已经有其他进程占用了这个端口，Vite 会直接退出。

此时可以：

- 结束已经占用 `5173` 的进程
- 或改用其他端口后再启动（脚本会读取 `VITE_PORT`）

### 5）Windows 和 macOS 的功能是否一致？

当前主线功能一致，差异主要在：

- 安装包格式不同
- 系统权限弹窗不同
- 未签名应用在不同平台的提示方式不同

---

## 项目结构

```text
electron/        Electron 主进程与 preload
src/             React UI 与监听/判定逻辑
scripts/         开发辅助脚本
docs/            README 截图等文档资源
renderer/        前端构建产物
release/         electron-builder 打包输出
```

---

## 反馈与贡献

如果你发现问题，或者想补充功能、改进文档，欢迎：

- 提交 Issue
- 发起 Pull Request
- 为项目点一个 Star

仓库地址：<https://github.com/learner20230724/noise-watch-desktop>

---

## License

本项目使用 **MIT License**。

详见 [LICENSE](./LICENSE)。

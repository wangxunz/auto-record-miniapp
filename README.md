# 自动录音微信小程序 🎙️

一款支持自动录音的微信小程序，打开即录，无需手动操作。

## ✨ 功能特性

- **自动录音** — 打开小程序自动开始录音，无需手动触发
- **后台录音** — 切换到后台也能继续录制（需配置后台音频模式）
- **录音管理** — 查看、播放、重命名、删除录音文件
- **批量操作** — 支持多选批量删除
- **音频播放器** — 内置播放器支持快进/快退/进度拖动
- **录音统计** — 显示总录音数和总时长

## 🛠 技术栈

- 微信小程序原生框架 (WXML + WXSS + JS)
- `wx.getRecorderManager()` — 录音管理 API
- `wx.createInnerAudioContext()` — 音频播放 API
- `wx.getFileSystemManager()` — 本地文件管理

## 📁 项目结构

```
auto-record-miniapp/
├── app.js                  # 应用入口，自动录音逻辑
├── app.json                # 应用配置（后台音频权限等）
├── app.wxss                # 全局样式
├── project.config.json     # 项目配置文件
├── sitemap.json            # 站点地图
├── pages/
│   ├── index/
│   │   ├── index.js        # 主页：录音控制、波形可视化
│   │   ├── index.wxml      # 主页模板
│   │   └── index.wxss      # 主页样式
│   └── recordings/
│       ├── recordings.js   # 列表页：录音管理、播放器
│       ├── recordings.wxml # 列表页模板
│       └── recordings.wxss # 列表页样式
└── utils/
    ├── recorder.js         # 录音管理器类（封装 RecorderManager）
    └── storage.js          # 存储管理类（增删改查）
```

## 🚀 快速开始

### 1. 导入项目

1. 下载并安装 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 打开微信开发者工具，选择「导入项目」
3. 选择本项目的 `auto-record-miniapp` 目录
4. 填入你的 AppID（或选择测试号）
5. 点击「确定」

### 2. 修改 AppID

编辑 `project.config.json`，将 `appid` 字段改为你的实际 AppID：

```json
{
  appid: wx你的实际AppID
}
```

### 3. 配置后台音频

在微信公众平台 → 开发管理 → 开发设置中，添加 `audio` 后台能力。

## 📝 录音参数

| 参数 | 默认值 | 说明 |
|------|--------|------|
| format | mp3 | 音频格式 |
| sampleRate | 16000 | 采样率 16kHz |
| numberOfChannels | 1 | 单声道 |
| encodeBitRate | 48000 | 编码码率 |
| duration | 600000 | 最大录音时长 (10分钟) |
| frameSize | 50 | 帧大小 |

## 📄 License

MIT
// pages/index/index.js - 自动录音主页逻辑
const StorageManager = require('../../utils/storage')
const RecorderManager = require('../../utils/recorder')

Page({
  data: {
    recording: false,
    paused: false,
    formattedTime: '00:00',
    autoRecord: true,
    totalRecordings: 0,
    waveBars: []
  },

  recorder: null,

  onLoad() {
    // 初始化录音管理器
    this.recorder = new RecorderManager()
    this.recorder.init()
    
    // 监听状态变化
    this.recorder.on('onStateChange', (state) => {
      this.setData({
        recording: state.recording,
        paused: state.paused || false
      })
    })

    // 监听时间更新
    this.recorder.on('onTimeUpdate', (data) => {
      this.setData({ formattedTime: data.formatted })
    })

    // 生成随机波形条
    this.generateWaveBars()
  },

  onShow() {
    // 刷新录音总数
    const stats = StorageManager.getStats()
    this.setData({ totalRecordings: stats.count })
    
    // 读取设置
    const settings = StorageManager.getSettings()
    this.setData({ autoRecord: settings.autoRecord })
    
    // 同步全局录音状态
    const app = getApp()
    if (app.globalData.recording) {
      this.setData({ recording: true })
    }
  },

  // 开始/停止录音
  toggleRecording() {
    if (this.data.recording) {
      this.stopRecording()
    } else {
      this.startRecording()
    }
  },

  startRecording() {
    this.recorder.start()
    this.generateWaveBars()
  },

  async stopRecording() {
    const result = await this.recorder.stop()
    if (result && result.tempFilePath) {
      this.saveRecording(result)
    }
    this.setData({
      formattedTime: '00:00',
      waveBars: []
    })
  },

  // 暂停/继续
  togglePause() {
    if (this.data.paused) {
      this.recorder.resume()
    } else {
      this.recorder.pause()
    }
  },

  // 保存录音
  saveRecording(res) {
    const timestamp = new Date().getTime()
    const fileName = `recording_${timestamp}.mp3`
    const filePath = `${wx.env.USER_DATA_PATH}/${fileName}`
    
    const fs = wx.getFileSystemManager()
    fs.saveFile({
      tempFilePath: res.tempFilePath,
      filePath: filePath,
      success: (saveRes) => {
        const record = {
          id: timestamp,
          name: this.formatTime(new Date()),
          filePath: saveRes.savedFilePath,
          duration: res.duration,
          fileSize: res.fileSize,
          createTime: timestamp,
          formattedDuration: this.formatDuration(res.duration)
        }
        
        StorageManager.addRecording(record)
        
        wx.showToast({
          title: '录音已保存',
          icon: 'success'
        })
        
        this.onShow()
      },
      fail: (err) => {
        console.error('保存失败', err)
        wx.showToast({
          title: '保存失败',
          icon: 'error'
        })
      }
    })
  },

  // 自动录音开关
  toggleAutoRecord() {
    const newValue = !this.data.autoRecord
    this.setData({ autoRecord: newValue })
    StorageManager.saveSettings({ autoRecord: newValue })
    
    // 同步到全局
    const app = getApp()
    app.globalData.autoRecordEnabled = newValue
    
    wx.showToast({
      title: newValue ? '自动录音已开启' : '自动录音已关闭',
      icon: 'none'
    })
  },

  // 生成波形动画条
  generateWaveBars() {
    const bars = []
    for (let i = 0; i < 40; i++) {
      bars.push(Math.floor(Math.random() * 80) + 10)
    }
    // 每秒更新波形
    if (this._waveInterval) clearInterval(this._waveInterval)
    this.setData({ waveBars: bars })
    this._waveInterval = setInterval(() => {
      if (!this.data.recording) {
        clearInterval(this._waveInterval)
        return
      }
      const newBars = []
      for (let i = 0; i < 40; i++) {
        const prev = this.data.waveBars[i] || 30
        const variation = Math.floor(Math.random() * 40) - 20
        newBars.push(Math.max(8, Math.min(100, prev + variation)))
      }
      this.setData({ waveBars: newBars })
    }, 200)
  },

  // 前往录音列表
  goToRecordings() {
    wx.navigateTo({
      url: '/pages/recordings/recordings'
    })
  },

  formatTime(date) {
    const h = String(date.getHours()).padStart(2, '0')
    const m = String(date.getMinutes()).padStart(2, '0')
    const s = String(date.getSeconds()).padStart(2, '0')
    return `${h}:${m}:${s}`
  },

  formatDuration(ms) {
    const totalSeconds = Math.floor(ms / 1000)
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = totalSeconds % 60
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  },

  onUnload() {
    if (this._waveInterval) {
      clearInterval(this._waveInterval)
    }
    if (this.recorder) {
      this.recorder.destroy()
    }
  }
})
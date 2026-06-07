// app.js - 自动录音微信小程序
App({
  globalData: {
    recording: false,
    recorder: null,
    currentFilePath: '',
    autoRecordEnabled: true
  },

  onLaunch() {
    console.log('自动录音小程序启动')
    
    // 读取用户设置
    const settings = wx.getStorageSync('recorderSettings')
    if (settings) {
      this.globalData.autoRecordEnabled = settings.autoRecord !== false
    }
    
    // 检查录音权限
    this.checkRecordPermission()
  },

  onShow() {
    // 每次回到前台时，如果开启了自动录音且未在录音中，自动开始
    if (this.globalData.autoRecordEnabled && !this.globalData.recording) {
      setTimeout(() => {
        this.startAutoRecord()
      }, 500)
    }
  },

  onHide() {
    // 进入后台时继续录音（已配置后台音频模式）
    console.log('小程序进入后台，录音继续')
  },

  checkRecordPermission() {
    wx.getSetting({
      success: (res) => {
        if (!res.authSetting['scope.record']) {
          wx.authorize({
            scope: 'scope.record',
            success: () => {
              console.log('录音权限已获取')
              this.startAutoRecord()
            },
            fail: () => {
              console.log('用户拒绝录音权限')
              wx.showModal({
                title: '需要录音权限',
                content: '自动录音功能需要获取麦克风权限，请在设置中开启',
                confirmText: '去设置',
                success: (modalRes) => {
                  if (modalRes.confirm) {
                    wx.openSetting()
                  }
                }
              })
            }
          })
        } else {
          this.startAutoRecord()
        }
      }
    })
  },

  startAutoRecord() {
    if (this.globalData.recording) return
    
    const recorderManager = wx.getRecorderManager()
    this.globalData.recorder = recorderManager
    
    // 录音开始回调
    recorderManager.onStart(() => {
      console.log('自动录音开始')
      this.globalData.recording = true
      this.updateGlobalRecordingState(true)
    })
    
    // 录音停止回调
    recorderManager.onStop((res) => {
      console.log('自动录音停止', res)
      this.globalData.recording = false
      this.updateGlobalRecordingState(false)
      
      // 保存录音文件
      if (res.tempFilePath) {
        this.saveRecording(res)
      }
    })
    
    // 录音错误回调
    recorderManager.onError((err) => {
      console.error('录音错误', err)
      this.globalData.recording = false
      this.updateGlobalRecordingState(false)
    })
    
    // 录音帧数据回调（用于可视化）
    recorderManager.onFrameRecorded((res) => {
      this.globalData.lastFrameBuffer = res.frameBuffer
    })
    
    // 开始录音
    recorderManager.start({
      duration: 600000,        // 最长 10 分钟
      sampleRate: 16000,       // 采样率 16kHz
      numberOfChannels: 1,     // 单声道
      encodeBitRate: 48000,    // 编码码率
      format: 'mp3',           // mp3 格式
      frameSize: 50            // 帧大小
    })
  },

  stopAutoRecord() {
    if (this.globalData.recorder && this.globalData.recording) {
      this.globalData.recorder.stop()
    }
  },

  saveRecording(res) {
    const fs = wx.getFileSystemManager()
    const timestamp = new Date().getTime()
    const fileName = `recording_${timestamp}.mp3`
    const filePath = `${wx.env.USER_DATA_PATH}/${fileName}`
    
    // 保存到本地
    fs.saveFile({
      tempFilePath: res.tempFilePath,
      filePath: filePath,
      success: (saveRes) => {
        console.log('录音已保存', saveRes.savedFilePath)
        
        // 存储录音记录
        const records = wx.getStorageSync('recordings') || []
        records.unshift({
          id: timestamp,
          name: this.formatTime(new Date()),
          filePath: saveRes.savedFilePath,
          duration: res.duration,
          fileSize: res.fileSize,
          createTime: timestamp,
          formattedDuration: this.formatDuration(res.duration)
        })
        wx.setStorageSync('recordings', records)
        
        // 保存后自动开始下一段录音
        if (this.globalData.autoRecordEnabled) {
          setTimeout(() => {
            this.startAutoRecord()
          }, 300)
        }
      },
      fail: (err) => {
        console.error('录音保存失败', err)
        wx.showToast({
          title: '保存失败',
          icon: 'error'
        })
      }
    })
  },

  formatTime(date) {
    const y = date.getFullYear()
    const M = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    const h = String(date.getHours()).padStart(2, '0')
    const m = String(date.getMinutes()).padStart(2, '0')
    const s = String(date.getSeconds()).padStart(2, '0')
    return `${y}-${M}-${d} ${h}:${m}:${s}`
  },

  formatDuration(ms) {
    const totalSeconds = Math.floor(ms / 1000)
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = totalSeconds % 60
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  },

  updateGlobalRecordingState(recording) {
    // 用于页面间通信的全局状态
    this.globalData.recording = recording
    const pages = getCurrentPages()
    if (pages.length > 0) {
      const currentPage = pages[pages.length - 1]
      if (currentPage && currentPage.onRecordingStateChange) {
        currentPage.onRecordingStateChange(recording)
      }
    }
  }
})
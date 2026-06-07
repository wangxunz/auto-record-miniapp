// pages/recordings/recordings.js - 录音列表页逻辑
const StorageManager = require('../../utils/storage')

Page({
  data: {
    recordings: [],
    stats: { count: 0, totalDuration: 0, formattedDuration: '0秒' },
    selectMode: false,
    selectedIds: [],
    showPlayer: false,
    playingName: '',
    isPlaying: false,
    currentProgress: 0,
    totalDuration: 0,
    currentTimeText: '00:00',
    totalTimeText: '00:00'
  },

  audioCtx: null,
  currentPlayId: null,

  onLoad() {
    this.audioCtx = wx.createInnerAudioContext()
    this._bindAudioEvents()
  },

  onShow() {
    this.loadRecordings()
  },

  loadRecordings() {
    const recordings = StorageManager.getRecordings()
    const stats = StorageManager.getStats()
    
    // 格式化数据显示
    recordings.forEach(r => {
      r.createTimeText = this.formatDateTime(new Date(r.createTime))
      r.fileSizeText = this.formatFileSize(r.fileSize || 0)
      r.selected = false
    })
    
    this.setData({
      recordings,
      stats
    })
  },

  // 播放录音
  playRecording(e) {
    const id = e.currentTarget.dataset.id
    const record = this.data.recordings.find(r => r.id === id)
    if (!record) return
    
    this.currentPlayId = id
    this.audioCtx.src = record.filePath
    this.audioCtx.play()
    
    this.setData({
      showPlayer: true,
      playingName: record.name,
      isPlaying: true,
      totalDuration: record.duration || 0,
      currentProgress: 0
    })
  },

  _bindAudioEvents() {
    this.audioCtx.onPlay(() => {
      this.setData({ isPlaying: true })
    })
    
    this.audioCtx.onPause(() => {
      this.setData({ isPlaying: false })
    })
    
    this.audioCtx.onStop(() => {
      this.setData({ isPlaying: false, currentProgress: 0 })
    })
    
    this.audioCtx.onEnded(() => {
      this.setData({ isPlaying: false, currentProgress: this.data.totalDuration })
    })
    
    this.audioCtx.onTimeUpdate(() => {
      const current = this.audioCtx.currentTime * 1000
      this.setData({
        currentProgress: current,
        currentTimeText: this.formatTime(current)
      })
    })
    
    this.audioCtx.onError((err) => {
      console.error('播放失败', err)
      wx.showToast({
        title: '播放失败',
        icon: 'error'
      })
      this.setData({ isPlaying: false })
    })
  },

  togglePlay() {
    if (this.data.isPlaying) {
      this.audioCtx.pause()
    } else {
      this.audioCtx.play()
    }
  },

  seekPlay(e) {
    this.audioCtx.seek(e.detail.value / 1000)
  },

  skipBack() {
    const newTime = Math.max(0, this.audioCtx.currentTime - 15)
    this.audioCtx.seek(newTime)
  },

  skipForward() {
    const newTime = Math.min(
      this.audioCtx.duration,
      this.audioCtx.currentTime + 15
    )
    this.audioCtx.seek(newTime)
  },

  closePlayer() {
    this.audioCtx.stop()
    this.setData({
      showPlayer: false,
      playingName: '',
      isPlaying: false
    })
  },

  // 选择模式
  toggleSelectMode() {
    const recordings = this.data.recordings.map(r => ({ ...r, selected: false }))
    this.setData({
      selectMode: !this.data.selectMode,
      selectedIds: [],
      recordings
    })
  },

  toggleSelect(e) {
    const id = e.currentTarget.dataset.id
    const recordings = this.data.recordings.map(r => {
      if (r.id === id) r.selected = !r.selected
      return r
    })
    const selectedIds = recordings.filter(r => r.selected).map(r => r.id)
    this.setData({ recordings, selectedIds })
  },

  // 重命名
  renameRecording(e) {
    const id = e.currentTarget.dataset.id
    const record = this.data.recordings.find(r => r.id === id)
    if (!record) return
    
    // 弹出输入框重命名
    // 微信小程序中可以使用 wx.showModal 配合 input 组件
    // 简化实现：使用系统弹窗
    wx.showModal({
      title: '重命名录音',
      editable: true,
      placeholderText: record.name,
      success: (res) => {
        if (res.confirm && res.content) {
          const recordings = StorageManager.renameRecording(id, res.content)
          this.loadRecordings()
          wx.showToast({ title: '已重命名', icon: 'success' })
        }
      }
    })
  },

  // 删除单条
  deleteRecording(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认删除',
      content: '删除后无法恢复，确认删除此录音？',
      confirmColor: '#e64340',
      success: (res) => {
        if (res.confirm) {
          StorageManager.deleteRecording(id)
          this.loadRecordings()
          wx.showToast({ title: '已删除', icon: 'success' })
        }
      }
    })
  },

  // 批量删除
  batchDelete() {
    if (this.data.selectedIds.length === 0) return
    
    wx.showModal({
      title: '确认批量删除',
      content: `确认删除选中的 ${this.data.selectedIds.length} 条录音？`,
      confirmColor: '#e64340',
      success: (res) => {
        if (res.confirm) {
          StorageManager.deleteRecordings(this.data.selectedIds)
          this.setData({
            selectMode: false,
            selectedIds: []
          })
          this.loadRecordings()
          wx.showToast({ title: '已删除', icon: 'success' })
        }
      }
    })
  },

  goToRecord() {
    wx.switchTab({
      url: '/pages/index/index'
    })
  },

  formatDateTime(date) {
    const M = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    const h = String(date.getHours()).padStart(2, '0')
    const m = String(date.getMinutes()).padStart(2, '0')
    return `${M}-${d} ${h}:${m}`
  },

  formatFileSize(bytes) {
    if (bytes < 1024) return bytes + 'B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + 'KB'
    return (bytes / (1024 * 1024)).toFixed(1) + 'MB'
  },

  formatTime(ms) {
    const totalSeconds = Math.floor(ms / 1000)
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = totalSeconds % 60
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  },

  onUnload() {
    if (this.audioCtx) {
      this.audioCtx.destroy()
    }
  }
})
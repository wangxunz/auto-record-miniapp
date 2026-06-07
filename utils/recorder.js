// utils/recorder.js - 录音管理器工具类
class RecorderManager {
  constructor() {
    this.recorder = null
    this.recording = false
    this.startTime = 0
    this.timer = null
    this.listeners = {
      onStateChange: null,
      onTimeUpdate: null,
      onFrameRecorded: null
    }
  }

  init() {
    this.recorder = wx.getRecorderManager()
    this._bindEvents()
    return this
  }

  _bindEvents() {
    this.recorder.onStart(() => {
      this.recording = true
      this.startTime = Date.now()
      this._startTimer()
      this._emit('onStateChange', { recording: true })
    })

    this.recorder.onStop((res) => {
      this.recording = false
      this._stopTimer()
      this._emit('onStateChange', { recording: false })
      if (this.onStopCallback) {
        this.onStopCallback(res)
      }
    })

    this.recorder.onPause(() => {
      this._stopTimer()
      this._emit('onStateChange', { recording: true, paused: true })
    })

    this.recorder.onResume(() => {
      this._startTimer()
      this._emit('onStateChange', { recording: true, paused: false })
    })

    this.recorder.onError((err) => {
      console.error('RecorderManager error:', err)
      this._emit('onStateChange', { recording: false, error: err })
    })

    this.recorder.onFrameRecorded((res) => {
      this._emit('onFrameRecorded', res)
    })
  }

  start(options = {}) {
    const defaultOptions = {
      duration: 600000,
      sampleRate: 16000,
      numberOfChannels: 1,
      encodeBitRate: 48000,
      format: 'mp3',
      frameSize: 50
    }
    this.recorder.start({ ...defaultOptions, ...options })
  }

  stop() {
    return new Promise((resolve) => {
      this.onStopCallback = resolve
      this.recorder.stop()
    })
  }

  pause() {
    this.recorder.pause()
  }

  resume() {
    this.recorder.resume()
  }

  _startTimer() {
    this._stopTimer()
    this.timer = setInterval(() => {
      const elapsed = Date.now() - this.startTime
      this._emit('onTimeUpdate', {
        elapsed,
        formatted: this._formatTime(elapsed)
      })
    }, 1000)
  }

  _stopTimer() {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  }

  _emit(event, data) {
    if (this.listeners[event]) {
      this.listeners[event](data)
    }
  }

  on(event, callback) {
    this.listeners[event] = callback
  }

  _formatTime(ms) {
    const totalSeconds = Math.floor(ms / 1000)
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = totalSeconds % 60
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  }

  destroy() {
    this._stopTimer()
    this.recorder = null
  }
}

module.exports = RecorderManager
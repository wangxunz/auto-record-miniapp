// utils/storage.js - 录音数据存储管理
const STORAGE_KEY = 'recordings'
const SETTINGS_KEY = 'recorderSettings'

class StorageManager {
  // 获取所有录音
  static getRecordings() {
    try {
      return wx.getStorageSync(STORAGE_KEY) || []
    } catch (e) {
      return []
    }
  }

  // 添加录音记录
  static addRecording(record) {
    const records = this.getRecordings()
    records.unshift(record)
    this._saveRecordings(records)
    return records
  }

  // 删除录音记录
  static deleteRecording(id) {
    const records = this.getRecordings()
    const record = records.find(r => r.id === id)
    if (record && record.filePath) {
      try {
        const fs = wx.getFileSystemManager()
        fs.unlink({
          filePath: record.filePath,
          success: () => console.log('文件已删除', record.filePath),
          fail: (err) => console.error('文件删除失败', err)
        })
      } catch (e) {
        console.error('删除文件异常', e)
      }
    }
    const filtered = records.filter(r => r.id !== id)
    this._saveRecordings(filtered)
    return filtered
  }

  // 批量删除
  static deleteRecordings(ids) {
    let records = this.getRecordings()
    ids.forEach(id => {
      const record = records.find(r => r.id === id)
      if (record && record.filePath) {
        try {
          const fs = wx.getFileSystemManager()
          fs.unlink({ filePath: record.filePath })
        } catch (e) {}
      }
    })
    records = records.filter(r => !ids.includes(r.id))
    this._saveRecordings(records)
    return records
  }

  // 重命名录音
  static renameRecording(id, newName) {
    const records = this.getRecordings()
    const record = records.find(r => r.id === id)
    if (record) {
      record.name = newName
      this._saveRecordings(records)
    }
    return records
  }

  // 获取设置
  static getSettings() {
    try {
      return wx.getStorageSync(SETTINGS_KEY) || { autoRecord: true }
    } catch (e) {
      return { autoRecord: true }
    }
  }

  // 保存设置
  static saveSettings(settings) {
    wx.setStorageSync(SETTINGS_KEY, settings)
  }

  // 获取录音总数和总时长
  static getStats() {
    const records = this.getRecordings()
    const totalDuration = records.reduce((sum, r) => sum + (r.duration || 0), 0)
    return {
      count: records.length,
      totalDuration,
      formattedDuration: this._formatDuration(totalDuration)
    }
  }

  static _saveRecordings(records) {
    wx.setStorageSync(STORAGE_KEY, records)
  }

  static _formatDuration(ms) {
    const totalSeconds = Math.floor(ms / 1000)
    const hours = Math.floor(totalSeconds / 3600)
    const minutes = Math.floor((totalSeconds % 3600) / 60)
    const seconds = totalSeconds % 60
    if (hours > 0) {
      return `${hours}时${minutes}分${seconds}秒`
    }
    if (minutes > 0) {
      return `${minutes}分${seconds}秒`
    }
    return `${seconds}秒`
  }
}

module.exports = StorageManager
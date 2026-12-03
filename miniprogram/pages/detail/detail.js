const api = require('../../utils/api.js')

const typeMap = {
  running: '跑步', chest: '胸部训练', back: '背部训练', leg: '腿部训练',
  shoulder: '肩部训练', yoga: '瑜伽', cycling: '骑行', swimming: '游泳', walking: '快走'
}
const iconMap = {
  running: '🏃', chest: '🏋️', back: '🧗', leg: '🦵', shoulder: '🤸',
  yoga: '🧘', cycling: '🚴', swimming: '🏊', walking: '🚶'
}
const intensityMap = { low: '轻松', medium: '适中', high: '高强度' }

Page({
  data: {
    rec: null,
    typeLabel: '',
    intensityLabel: '',
    icon: '',
    loading: true
  },

  onLoad(query) {
    this.recId = query.id
    this.load()
  },

  async load() {
    let rec = null
    try {
      rec = await api.getCheckin(this.recId)
    } catch (e) {
      const all = wx.getStorageSync('checkins') || []
      rec = all.find(c => c.id === this.recId)
    }
    if (!rec) {
      this.setData({ loading: false })
      wx.showToast({ title: '记录不存在', icon: 'none' })
      return
    }
    this.setData({
      rec,
      typeLabel: typeMap[rec.exerciseType] || rec.exerciseType,
      intensityLabel: intensityMap[rec.intensity] || rec.intensity,
      icon: iconMap[rec.exerciseType] || '🏃',
      loading: false
    })
  },

  previewImage(e) {
    wx.previewImage({
      current: e.currentTarget.dataset.src,
      urls: this.data.rec.images
    })
  },

  goBack() {
    wx.navigateBack()
  }
})

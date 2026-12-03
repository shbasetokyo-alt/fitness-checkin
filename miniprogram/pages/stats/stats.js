const { exerciseTypes, getWeekRange, formatDate } = require('../../utils/util.js')
const api = require('../../utils/api.js')
const app = getApp()

Page({
  data: {
    period: 'week',
    currentStats: null,
    typeDist: [],
    weightList: [],
    trend: [],
    trendMax: 0
  },

  onShow() {
    this.loadStats()
  },

  switchPeriod(e) {
    this.setData({ period: e.currentTarget.dataset.value })
    this.loadStats()
  },

  async loadStats() {
    await app.globalData.ready
    const userId = wx.getStorageSync('userId') || app.globalData.userId
    if (!userId) return

    try {
      const [stats, weights] = await Promise.all([
        api.getStats(userId, this.data.period),
        api.listWeights(userId)
      ])
      wx.setStorageSync('weights', weights)
      const weightList = weights.slice(-5).reverse()
      const trendMax = Math.max(1, ...stats.trend.map(t => t.minutes))
      this.setData({
        currentStats: {
          totalCheckins: stats.totalCheckins,
          totalMinutes: stats.totalMinutes,
          totalCalories: stats.totalCalories
        },
        typeDist: stats.typeDist,
        weightList,
        trend: stats.trend,
        trendMax
      })
    } catch (e) {
      wx.showToast({ title: '网络异常，显示离线数据', icon: 'none' })
      this.computeLocal(userId)
    }
  },

  // 离线兜底：基于缓存 checkins 本地计算
  computeLocal(userId) {
    const checkins = (wx.getStorageSync('checkins') || []).filter(c => c.userId === userId)

    let filtered
    if (this.data.period === 'week') {
      const { start, end } = getWeekRange()
      filtered = checkins.filter(c => c.checkinDate >= formatDate(start) && c.checkinDate <= formatDate(end))
    } else {
      const now = new Date()
      const monthStart = formatDate(new Date(now.getFullYear(), now.getMonth(), 1))
      filtered = checkins.filter(c => c.checkinDate >= monthStart)
    }

    const stats = {
      totalCheckins: new Set(filtered.map(c => c.checkinDate)).size,
      totalMinutes: filtered.reduce((s, c) => s + c.duration, 0),
      totalCalories: filtered.reduce((s, c) => s + c.calories, 0)
    }

    const distMap = {}
    filtered.forEach(c => {
      const d = distMap[c.exerciseType] || { count: 0, minutes: 0 }
      d.count += 1
      d.minutes += c.duration
      distMap[c.exerciseType] = d
    })
    const typeMap = {}
    exerciseTypes.forEach(t => { typeMap[t.value] = t })
    const typeDist = Object.keys(distMap).map(key => {
      const t = typeMap[key] || { label: key, icon: '🏃' }
      return { value: key, label: t.label, icon: t.icon, count: distMap[key].count, minutes: distMap[key].minutes }
    }).sort((a, b) => b.count - a.count)

    const weights = wx.getStorageSync('weights') || []
    const weightList = weights.slice(-5).reverse()

    const trend = []
    const now = new Date()
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now)
      d.setDate(now.getDate() - i)
      const dStr = formatDate(d)
      const minutes = checkins.filter(c => c.checkinDate === dStr).reduce((s, c) => s + (c.duration || 0), 0)
      trend.push({ date: dStr, label: (d.getMonth() + 1) + '/' + d.getDate(), minutes })
    }
    const trendMax = Math.max(1, ...trend.map(t => t.minutes))

    this.setData({ currentStats: stats, typeDist, weightList, trend, trendMax })
  }
})

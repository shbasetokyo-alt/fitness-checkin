const { exerciseTypes, getTodayStr, getWeekRange, formatDate, getAchievements } = require('../../utils/util.js')
const api = require('../../utils/api.js')
const app = getApp()

Page({
  data: {
    today: '',
    streakDays: 0,
    totalCheckins: 0,
    totalMinutes: 0,
    hasCheckedIn: false,
    weekDaysDone: 0,
    weekProgress: 0,
    exerciseTypes: exerciseTypes,
    selectedType: '',
    duration: 30,
    intensity: 'medium',
    note: '',
    showForm: false,
    estimatedCal: 0,
    submitting: false,
    goalDays: 7,
    achievementPopup: null,
    images: []
  },

  onLoad() {
    this.setData({ today: getTodayStr() })
  },

  onShow() {
    this.loadUserData()
  },

  async loadUserData() {
    await app.globalData.ready
    const userId = wx.getStorageSync('userId') || app.globalData.userId
    if (!userId) return

    try {
      const [user, myCheckins, goal] = await Promise.all([
        api.getUser(userId),
        api.listCheckins(userId),
        api.getGoal(userId)
      ])
      // 写离线缓存
      wx.setStorageSync('checkins', myCheckins)
      wx.setStorageSync('goal', { weekDays: goal.weekDays })
      this.applyUserData(userId, user, myCheckins, goal.weekDays)
    } catch (e) {
      // 离线兜底：读缓存
      wx.showToast({ title: '网络异常，显示离线数据', icon: 'none' })
      const users = wx.getStorageSync('users') || {}
      const cached = myCheckinsCached()
      const goal = wx.getStorageSync('goal')
      this.applyUserData(userId, users[userId] || {}, cached, (goal && goal.weekDays) || 7)
    }
  },

  applyUserData(userId, user, myCheckins, goalDays) {
    const todayStr = getTodayStr()
    const hasToday = myCheckins.some(c => c.checkinDate === todayStr)

    const { start, end } = getWeekRange()
    const weekStart = formatDate(start)
    const weekEnd = formatDate(end)
    const weekList = myCheckins.filter(c => c.checkinDate >= weekStart && c.checkinDate <= weekEnd)
    const weekDays = new Set(weekList.map(c => c.checkinDate)).size
    const uniqueDays = new Set(myCheckins.map(c => c.checkinDate)).size

    this.setData({
      streakDays: user.streakDays || 0,
      totalCheckins: uniqueDays,
      totalMinutes: user.totalMinutes || 0,
      hasCheckedIn: hasToday,
      weekDaysDone: weekDays,
      goalDays,
      weekProgress: Math.min(100, Math.round(weekDays / goalDays * 100))
    })
  },

  selectType(e) {
    this.setData({ selectedType: e.currentTarget.dataset.value })
    this.updateCalorie()
  },

  onDurationChange(e) {
    this.setData({ duration: e.detail.value })
    this.updateCalorie()
  },

  updateCalorie() {
    if (!this.data.selectedType) return
    const type = exerciseTypes.find(t => t.value === this.data.selectedType)
    if (type) {
      const cal = Math.round(type.calPerMin * this.data.duration)
      this.setData({ estimatedCal: cal })
    }
  },

  selectIntensity(e) {
    this.setData({ intensity: e.currentTarget.dataset.value })
  },

  onNoteInput(e) {
    this.setData({ note: e.detail.value })
  },

  saveImageFile(tempFilePath) {
    return new Promise((resolve) => {
      wx.getFileSystemManager().saveFile({
        tempFilePath,
        success: (res) => resolve(res.savedFilePath),
        fail: () => resolve(tempFilePath)
      })
    })
  },

  chooseImage() {
    const remain = 3 - this.data.images.length
    if (remain <= 0) {
      wx.showToast({ title: '最多上传3张照片', icon: 'none' })
      return
    }
    wx.chooseMedia({
      count: remain,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: async (res) => {
        wx.showLoading({ title: '处理中...' })
        const paths = []
        for (const f of res.tempFiles) {
          paths.push(await this.saveImageFile(f.tempFilePath))
        }
        wx.hideLoading()
        this.setData({ images: this.data.images.concat(paths) })
      }
    })
  },

  removeImage(e) {
    const idx = e.currentTarget.dataset.index
    const images = this.data.images.slice()
    images.splice(idx, 1)
    this.setData({ images })
  },

  previewPicked(e) {
    const idx = e.currentTarget.dataset.index
    wx.previewImage({ current: this.data.images[idx], urls: this.data.images })
  },

  showCheckinForm() {
    this.setData({ showForm: true })
  },

  cancelForm() {
    this.setData({ showForm: false, selectedType: '', note: '', estimatedCal: 0, images: [] })
  },

  async submitCheckin() {
    if (this.data.submitting) return
    if (!this.data.selectedType) {
      wx.showToast({ title: '请选择运动类型', icon: 'none' })
      return
    }
    await app.globalData.ready
    const userId = wx.getStorageSync('userId') || app.globalData.userId
    if (!userId) {
      wx.showToast({ title: '用户未就绪，请重试', icon: 'none' })
      return
    }

    const beforeSet = new Set(
      getAchievements({
        streakDays: this.data.streakDays,
        totalCheckins: this.data.totalCheckins,
        totalMinutes: this.data.totalMinutes
      }).filter(a => a.unlocked).map(a => a.name)
    )

    this.setData({ submitting: true })
    try {
      await api.createCheckin({
        userId,
        exerciseType: this.data.selectedType,
        duration: this.data.duration,
        intensity: this.data.intensity,
        note: this.data.note || '',
        images: this.data.images,
        checkinDate: getTodayStr()
      })
      wx.showToast({ title: '打卡成功！', icon: 'success' })
      this.setData({ showForm: false, selectedType: '', note: '', estimatedCal: 0, images: [] })
      await this.loadUserData()

      const newOnes = getAchievements({
        streakDays: this.data.streakDays,
        totalCheckins: this.data.totalCheckins,
        totalMinutes: this.data.totalMinutes
      }).filter(a => a.unlocked && !beforeSet.has(a.name))
      if (newOnes.length > 0) {
        this.setData({ achievementPopup: newOnes[0] })
      }
    } catch (e) {
      wx.showToast({ title: '打卡失败，请重试', icon: 'none' })
    } finally {
      this.setData({ submitting: false })
    }
  },

  closeAchievementPopup() {
    this.setData({ achievementPopup: null })
  }
})

function myCheckinsCached() {
  return wx.getStorageSync('checkins') || []
}

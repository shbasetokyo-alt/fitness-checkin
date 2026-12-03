const { getAchievements, formatDate } = require('../../utils/util.js')
const api = require('../../utils/api.js')
const app = getApp()

Page({
  data: {
    userInfo: {
      nickName: '',
      avatarUrl: ''
    },
    streakDays: 0,
    totalCheckins: 0,
    totalMinutes: 0,
    achievements: [],
    goalDays: 7,
    latestWeight: null
  },

  onShow() {
    this.loadProfile()
  },

  async loadProfile() {
    await app.globalData.ready
    const userId = wx.getStorageSync('userId') || app.globalData.userId
    if (!userId) return

    try {
      const [user, checkins, goal, weights] = await Promise.all([
        api.getUser(userId),
        api.listCheckins(userId),
        api.getGoal(userId),
        api.listWeights(userId)
      ])
      wx.setStorageSync('checkins', checkins)
      wx.setStorageSync('weights', weights)
      wx.setStorageSync('goal', { weekDays: goal.weekDays })
      wx.setStorageSync('users', { [userId]: user })

      const userInfo = { nickName: user.nickName || '', avatarUrl: user.avatarUrl || '' }
      app.globalData.userInfo = userInfo
      app.globalData.isLogin = true
      wx.setStorageSync('userInfo', userInfo)

      this.setData({
        userInfo,
        streakDays: user.streakDays || 0,
        totalCheckins: new Set(checkins.map(c => c.checkinDate)).size,
        totalMinutes: user.totalMinutes || 0,
        goalDays: goal.weekDays,
        latestWeight: weights.length ? weights[weights.length - 1].weight : null
      })
      this.calcAchievements()
    } catch (e) {
      wx.showToast({ title: '网络异常，显示离线数据', icon: 'none' })
      this.loadLocal(userId)
    }
  },

  loadLocal(userId) {
    const goal = wx.getStorageSync('goal')
    const weights = wx.getStorageSync('weights') || []
    const users = wx.getStorageSync('users') || {}
    const user = users[userId] || {}
    const checkins = (wx.getStorageSync('checkins') || []).filter(c => c.userId === userId)

    this.setData({
      userInfo: { nickName: user.nickName || '', avatarUrl: user.avatarUrl || '' },
      streakDays: user.streakDays || 0,
      totalCheckins: new Set(checkins.map(c => c.checkinDate)).size,
      totalMinutes: user.totalMinutes || 0,
      goalDays: (goal && goal.weekDays) || 7,
      latestWeight: weights.length ? weights[weights.length - 1].weight : null
    })
    this.calcAchievements()
  },

  onAddWeight() {
    const userId = wx.getStorageSync('userId')
    wx.showModal({
      title: '记录体重',
      editable: true,
      placeholderText: '请输入体重（kg）',
      success: async (res) => {
        if (!res.confirm) return
        const weight = parseFloat(res.content)
        if (isNaN(weight) || weight <= 20 || weight > 300) {
          wx.showToast({ title: '请输入有效体重', icon: 'none' })
          return
        }
        try {
          const rec = await api.addWeight({
            userId,
            weight: Math.round(weight * 10) / 10,
            date: formatDate(new Date())
          })
          this.setData({ latestWeight: rec.weight })
          wx.showToast({ title: '体重已记录', icon: 'success' })
        } catch (e) {
          wx.showToast({ title: '提交失败，请重试', icon: 'none' })
        }
      }
    })
  },

  onChangeGoal() {
    const userId = wx.getStorageSync('userId')
    const options = ['3 天', '4 天', '5 天', '6 天', '7 天']
    wx.showActionSheet({
      itemList: options,
      success: async (res) => {
        const weekDays = res.tapIndex + 3
        try {
          await api.setGoal(userId, weekDays)
          this.setData({ goalDays: weekDays })
          wx.showToast({ title: '目标已更新', icon: 'success' })
        } catch (e) {
          wx.showToast({ title: '设置失败，请重试', icon: 'none' })
        }
      }
    })
  },

  calcAchievements() {
    const { streakDays, totalCheckins, totalMinutes } = this.data
    this.setData({
      achievements: getAchievements({ streakDays, totalCheckins, totalMinutes })
    })
  },

  async onChooseAvatar(e) {
    console.log('chooseAvatar 事件触发', e)
    const avatarUrl = e.detail.avatarUrl
    console.log('选择的 avatarUrl =', avatarUrl)
    if (!avatarUrl) {
      console.warn('avatarUrl 为空，终止')
      return
    }
    await app.globalData.ready
    const userId = wx.getStorageSync('userId') || app.globalData.userId
    console.log('提交用 userId =', userId)
    if (!userId) {
      wx.showToast({ title: '用户未就绪，请重试', icon: 'none' })
      return
    }
    this.pushUser(userId, { avatarUrl })
  },

  // 输入过程中实时同步到页面，避免输入框被旧值覆盖
  onNicknameTyping(e) {
    this.setData({ 'userInfo.nickName': e.detail.value })
  },

  // 失焦时提交一次保存
  onNicknameInput(e) {
    const nickName = e.detail.value.trim()
    if (!nickName) return
    const userId = wx.getStorageSync('userId')
    this.pushUser(userId, { nickName })
  },

  async pushUser(userId, patch) {
    try {
      const user = await api.updateUser(userId, patch)
      const userInfo = { nickName: user.nickName, avatarUrl: user.avatarUrl }
      this.setData({ userInfo })
      app.globalData.userInfo = userInfo
      wx.setStorageSync('userInfo', userInfo)
      wx.setStorageSync('users', { [userId]: user })
      wx.showToast({ title: '已更新', icon: 'success' })
    } catch (e) {
      wx.showToast({ title: '更新失败，请重试', icon: 'none' })
    }
  }
})

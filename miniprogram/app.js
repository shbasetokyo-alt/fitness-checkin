const api = require('./utils/api.js')

App({
  onLaunch() {
    this.globalData.ready = this.bootstrapUser()
  },

  // 向后端初始化/获取当前用户；后端不可用时回退本地缓存
  bootstrapUser() {
    const cachedUserId = wx.getStorageSync('userId')
    return api
      .initUser(cachedUserId)
      .then(user => {
        wx.setStorageSync('userId', user.userId)
        wx.setStorageSync('users', { [user.userId]: user })
        this.globalData.userId = user.userId
        this.globalData.user = user
        this.globalData.online = true
        const userInfo = wx.getStorageSync('userInfo')
        if (userInfo) {
          this.globalData.userInfo = userInfo
          this.globalData.isLogin = true
        }
        return user
      })
      .catch(() => {
        this.globalData.userId = cachedUserId
        this.globalData.online = false
        const userInfo = wx.getStorageSync('userInfo')
        if (userInfo) {
          this.globalData.userInfo = userInfo
          this.globalData.isLogin = true
        }
      })
  },

  globalData: {
    ready: null,
    userId: null,
    user: null,
    userInfo: null,
    isLogin: false,
    online: false
  }
})

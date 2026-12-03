const { callCloud } = require('../../utils/request.js')
const app = getApp()

Page({
  data: {
    loading: false
  },

  async handleLogin() {
    if (this.data.loading) return
    this.setData({ loading: true })
    try {
      const data = await callCloud('login')
      const userInfo = {
        nickName: data.nickName || '健身用户',
        avatarUrl: data.avatarUrl || ''
      }
      app.globalData.userInfo = userInfo
      app.globalData.isLogin = true
      wx.setStorageSync('userInfo', userInfo)
      wx.showToast({ title: '登录成功', icon: 'success' })
      setTimeout(() => {
        wx.navigateBack()
      }, 1000)
    } catch (e) {
      wx.showToast({ title: '登录失败，请检查云环境', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  }
})

// 后端服务地址配置
// 本地开发（微信开发者工具，需勾选“不校验合法域名、web-view…“）：http://127.0.0.1:8000
// 真机调试：改为电脑局域网 IP，如 http://192.168.1.10:8000
// 正式部署：改为已配置 request 合法域名的 https 地址
const BASE_URL = 'http://10.36.133.136:8000'

function request(path, method, data) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: BASE_URL + path,
      method: method || 'GET',
      data: data || {},
      header: { 'content-type': 'application/json' },
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data)
        } else {
          reject({ statusCode: res.statusCode, data: res.data })
        }
      },
      fail(err) {
        reject(err)
      }
    })
  })
}

module.exports = {
  BASE_URL,
  initUser(userId) {
    return request('/api/users/init', 'POST', { userId: userId || null })
  },
  getUser(userId) {
    return request('/api/users/' + userId)
  },
  updateUser(userId, data) {
    return request('/api/users/' + userId, 'PUT', data)
  },
  listCheckins(userId) {
    return request('/api/checkins?userId=' + userId)
  },
  createCheckin(data) {
    return request('/api/checkins', 'POST', data)
  },
  updateCheckin(id, data) {
    return request('/api/checkins/' + id, 'PUT', data)
  },
  deleteCheckin(id) {
    return request('/api/checkins/' + id, 'DELETE')
  },
  getStats(userId, period) {
    return request('/api/stats?userId=' + userId + '&period=' + period)
  },
  getGoal(userId) {
    return request('/api/goals/' + userId)
  },
  setGoal(userId, weekDays) {
    return request('/api/goals/' + userId, 'PUT', { weekDays })
  },
  listWeights(userId) {
    return request('/api/weights?userId=' + userId)
  },
  addWeight(data) {
    return request('/api/weights', 'POST', data)
  }
}

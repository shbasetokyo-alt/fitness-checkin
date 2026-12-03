const { formatDate, getWeekRange } = require('./util.js')

function getUsers() {
  return wx.getStorageSync('users') || {}
}

function saveUsers(users) {
  wx.setStorageSync('users', users)
}

function getCheckins() {
  return wx.getStorageSync('checkins') || []
}

function saveCheckins(list) {
  wx.setStorageSync('checkins', list)
}

function callCloud(name, data = {}) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        let result
        switch (name) {
          case 'login':
            result = handleLogin(data)
            break
          case 'addCheckin':
            result = handleAddCheckin(data)
            break
          case 'getCheckinList':
            result = handleGetList(data)
            break
          case 'getStats':
            result = handleGetStats(data)
            break
          default:
            result = { code: 1, message: '未知接口' }
        }
        if (result.code === 0) {
          resolve(result.data)
        } else {
          wx.showToast({ title: result.message || '操作失败', icon: 'none' })
          reject(result)
        }
      } catch (e) {
        reject(e)
      }
    }, 300)
  })
}

function handleLogin(data) {
  const users = getUsers()
  let userId = wx.getStorageSync('userId')
  if (!userId) {
    userId = 'u_' + Date.now()
    wx.setStorageSync('userId', userId)
  }
  if (!users[userId]) {
    users[userId] = {
      nickName: data.nickName || '健身用户' + Math.floor(Math.random() * 1000),
      avatarUrl: '',
      streakDays: 0,
      totalCheckins: 0,
      totalMinutes: 0,
      createdAt: new Date().toISOString()
    }
    saveUsers(users)
  } else if (data.nickName) {
    users[userId].nickName = data.nickName
    saveUsers(users)
  }
  const user = users[userId]
  const checkins = getCheckins().filter(c => c.userId === userId)
  const todayStr = formatDate(new Date())
  const hasToday = checkins.some(c => c.checkinDate === todayStr)
  // 按天统计：去重日期数
  const uniqueDays = new Set(checkins.map(c => c.checkinDate)).size
  return {
    code: 0,
    data: {
      nickName: user.nickName,
      avatarUrl: user.avatarUrl,
      streakDays: user.streakDays,
      totalCheckins: uniqueDays,
      totalMinutes: user.totalMinutes,
      hasCheckedInToday: hasToday
    }
  }
}

function handleAddCheckin(data) {
  const userId = wx.getStorageSync('userId')
  const todayStr = formatDate(new Date())
  const checkins = getCheckins()

  // 判断今天是否已有记录（第一次打卡才更新streak）
  const hasTodayBefore = checkins.some(c => c.userId === userId && c.checkinDate === todayStr)

  const calMap = { running: 10, chest: 8, back: 8, leg: 9, shoulder: 7, yoga: 4, cycling: 7, swimming: 9, walking: 5 }
  const calories = Math.round((calMap[data.exerciseType] || 6) * data.duration)

  checkins.push({
    id: 'c_' + Date.now(),
    userId,
    exerciseType: data.exerciseType,
    duration: data.duration,
    intensity: data.intensity || 'medium',
    calories,
    note: data.note || '',
    checkinDate: todayStr,
    createdAt: new Date().toISOString()
  })
  saveCheckins(checkins)

  const users = getUsers()
  const user = users[userId]

  // 只有今天第一次打卡才计算streak
  if (!hasTodayBefore) {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const yStr = formatDate(yesterday)
    const hasYesterday = checkins.some(c => c.userId === userId && c.checkinDate === yStr)
    user.streakDays = hasYesterday ? user.streakDays + 1 : 1
  }

  user.totalMinutes += data.duration
  saveUsers(users)

  return { code: 0, data: { streakDays: user.streakDays, calories, isFirst: !hasTodayBefore } }
}

function handleGetList(data) {
  const userId = wx.getStorageSync('userId')
  const checkins = getCheckins()
  const myList = checkins
    .filter(c => c.userId === userId)
    .sort((a, b) => b.checkinDate.localeCompare(a.checkinDate))
    .slice(0, data.pageSize || 50)
  return { code: 0, data: { list: myList, total: myList.length } }
}

function handleGetStats(data) {
  const userId = wx.getStorageSync('userId')
  const checkins = getCheckins().filter(c => c.userId === userId)
  const { start, end } = getWeekRange()
  const startStr = formatDate(start)
  const endStr = formatDate(end)

  let filtered
  if (data.period === 'week') {
    filtered = checkins.filter(c => c.checkinDate >= startStr && c.checkinDate <= endStr)
  } else {
    const now = new Date()
    const monthStart = formatDate(new Date(now.getFullYear(), now.getMonth(), 1))
    filtered = checkins.filter(c => c.checkinDate >= monthStart)
  }

  return {
    code: 0,
    data: {
      totalCheckins: filtered.length,
      totalMinutes: filtered.reduce((s, c) => s + c.duration, 0),
      totalCalories: filtered.reduce((s, c) => s + c.calories, 0)
    }
  }
}

module.exports = { callCloud }

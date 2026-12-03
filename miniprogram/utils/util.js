function formatDate(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function getTodayStr() {
  return formatDate(new Date())
}

function getYesterdayStr() {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return formatDate(d)
}

function calcStreak(checkinDates) {
  if (!checkinDates || checkinDates.length === 0) return 0
  const dateSet = new Set(checkinDates)
  let streak = 0
  let current = new Date()
  if (!dateSet.has(formatDate(current))) {
    current.setDate(current.getDate() - 1)
  }
  while (dateSet.has(formatDate(current))) {
    streak++
    current.setDate(current.getDate() - 1)
  }
  return streak
}

function getWeekRange() {
  const now = new Date()
  const day = now.getDay() || 7
  const monday = new Date(now)
  monday.setDate(now.getDate() - day + 1)
  monday.setHours(0, 0, 0, 0)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  sunday.setHours(23, 59, 59, 999)
  return { start: monday, end: sunday }
}

const exerciseTypes = [
  { value: 'running', label: '跑步', icon: '🏃', calPerMin: 10 },
  { value: 'chest', label: '胸部训练', icon: '🏋️', calPerMin: 8 },
  { value: 'back', label: '背部训练', icon: '🧗', calPerMin: 8 },
  { value: 'leg', label: '腿部训练', icon: '🦵', calPerMin: 9 },
  { value: 'shoulder', label: '肩部训练', icon: '🤸', calPerMin: 7 },
  { value: 'yoga', label: '瑜伽', icon: '🧘', calPerMin: 4 },
  { value: 'cycling', label: '骑行', icon: '🚴', calPerMin: 7 },
  { value: 'swimming', label: '游泳', icon: '🏊', calPerMin: 9 },
  { value: 'walking', label: '快走', icon: '🚶', calPerMin: 5 }
]

const achievementRules = [
  { icon: '🌱', name: '初次打卡', desc: '完成第一次打卡', test: s => s.totalCheckins >= 1 },
  { icon: '🔥', name: '连续7天', desc: '连续打卡7天', test: s => s.streakDays >= 7 },
  { icon: '⚡', name: '连续30天', desc: '连续打卡30天', test: s => s.streakDays >= 30 },
  { icon: '💪', name: '累计10天', desc: '累计打卡10天', test: s => s.totalCheckins >= 10 },
  { icon: '🏆', name: '累计50天', desc: '累计打卡50天', test: s => s.totalCheckins >= 50 },
  { icon: '⏱️', name: '运动1000分钟', desc: '累计运动1000分钟', test: s => s.totalMinutes >= 1000 }
]

function getAchievements(stats) {
  const safe = stats || {}
  return achievementRules.map(r => ({
    icon: r.icon,
    name: r.name,
    desc: r.desc,
    unlocked: r.test(safe)
  }))
}

module.exports = {
  formatDate,
  getTodayStr,
  getYesterdayStr,
  calcStreak,
  getWeekRange,
  exerciseTypes,
  getAchievements
}

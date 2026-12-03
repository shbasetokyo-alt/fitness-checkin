const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const existed = await db.collection('checkins').where({
    _openid: openid,
    checkinDate: today
  }).count()

  if (existed.total > 0) {
    return { code: 1, message: '今日已打卡，请勿重复提交' }
  }

  const calMap = { running: 10, gym: 8, yoga: 4, cycling: 7, swimming: 9, walking: 5 }
  const calories = Math.round((calMap[event.exerciseType] || 6) * event.duration)

  await db.collection('checkins').add({
    data: {
      _openid: openid,
      exerciseType: event.exerciseType,
      duration: event.duration,
      intensity: event.intensity || 'medium',
      calories: calories,
      note: event.note || '',
      checkinDate: today,
      isPublic: true,
      likeCount: 0,
      createdAt: new Date()
    }
  })

  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  const yCheckin = await db.collection('checkins').where({
    _openid: openid,
    checkinDate: yesterday
  }).count()

  const userRes = await db.collection('users').where({ _openid: openid }).get()
  const user = userRes.data[0]
  const newStreak = yCheckin.total > 0 ? user.streakDays + 1 : 1

  await db.collection('users').doc(user._id).update({
    data: {
      streakDays: newStreak,
      totalCheckins: _.inc(1),
      totalMinutes: _.inc(event.duration),
      updatedAt: new Date()
    }
  })

  return {
    code: 0,
    data: { streakDays: newStreak, calories: calories }
  }
}

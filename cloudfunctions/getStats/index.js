const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const now = new Date()
  let startDate

  if (event.period === 'week') {
    const day = now.getDay() || 7
    startDate = new Date(now)
    startDate.setDate(now.getDate() - day + 1)
  } else {
    startDate = new Date(now.getFullYear(), now.getMonth(), 1)
  }
  startDate.setHours(0, 0, 0, 0)

  const res = await db.collection('checkins')
    .where({
      _openid: openid,
      createdAt: db.command.gte(startDate)
    })
    .get()

  const list = res.data
  const totalCheckins = list.length
  const totalMinutes = list.reduce((sum, item) => sum + (item.duration || 0), 0)
  const totalCalories = list.reduce((sum, item) => sum + (item.calories || 0), 0)

  return {
    code: 0,
    data: { totalCheckins, totalMinutes, totalCalories }
  }
}

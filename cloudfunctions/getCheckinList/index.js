const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  const page = event.page || 1
  const pageSize = event.pageSize || 20

  const res = await db.collection('checkins')
    .where({ _openid: openid })
    .orderBy('checkinDate', 'desc')
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .get()

  const list = res.data.map(item => ({
    _id: item._id,
    exerciseType: item.exerciseType,
    duration: item.duration,
    intensity: item.intensity,
    note: item.note,
    calories: item.calories,
    checkinDate: formatDate(item.checkinDate)
  }))

  return { code: 0, data: { list, total: res.data.length } }
}

function formatDate(d) {
  const date = new Date(d)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

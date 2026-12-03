const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const res = await db.collection('goals').add({
    data: {
      _openid: openid,
      type: event.type,
      targetValue: event.targetValue,
      currentValue: 0,
      deadline: new Date(event.deadline),
      isAchieved: false,
      createdAt: new Date()
    }
  })

  return { code: 0, data: { goalId: res._id } }
}

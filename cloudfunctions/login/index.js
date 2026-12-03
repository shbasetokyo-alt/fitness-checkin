const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  const _ = db.command

  const userRes = await db.collection('users').where({ _openid: openid }).get()

  if (userRes.data.length === 0) {
    await db.collection('users').add({
      data: {
        _openid: openid,
        nickName: event.nickName || '健身用户',
        avatarUrl: event.avatarUrl || '',
        streakDays: 0,
        totalCheckins: 0,
        totalMinutes: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    })
  } else {
    if (event.nickName) {
      await db.collection('users').doc(userRes.data[0]._id).update({
        data: {
          nickName: event.nickName,
          avatarUrl: event.avatarUrl || userRes.data[0].avatarUrl,
          updatedAt: new Date()
        }
      })
    }
  }

  const user = (await db.collection('users').where({ _openid: openid }).get()).data[0]

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const checkinToday = await db.collection('checkins').where({
    _openid: openid,
    checkinDate: today
  }).count()

  return {
    code: 0,
    data: {
      nickName: user.nickName,
      avatarUrl: user.avatarUrl,
      streakDays: user.streakDays,
      totalCheckins: user.totalCheckins,
      totalMinutes: user.totalMinutes,
      hasCheckedInToday: checkinToday.total > 0
    }
  }
}

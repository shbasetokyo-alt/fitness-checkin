const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  const checkinId = event.checkinId
  const action = event.action || 'like'

  const existed = await db.collection('likes').where({
    _openid: openid,
    checkinId: checkinId
  }).get()

  if (action === 'like' && existed.data.length === 0) {
    await db.collection('likes').add({
      data: { _openid: openid, checkinId: checkinId, createdAt: new Date() }
    })
    await db.collection('checkins').doc(checkinId).update({
      data: { likeCount: _.inc(1) }
    })
  } else if (action === 'unlike' && existed.data.length > 0) {
    await db.collection('likes').doc(existed.data[0]._id).remove()
    await db.collection('checkins').doc(checkinId).update({
      data: { likeCount: _.inc(-1) }
    })
  }

  const checkin = await db.collection('checkins').doc(checkinId).get()
  return { code: 0, data: { likeCount: checkin.data.likeCount } }
}

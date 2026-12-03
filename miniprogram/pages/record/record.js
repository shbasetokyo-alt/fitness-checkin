const { exerciseTypes, formatDate } = require('../../utils/util.js')
const api = require('../../utils/api.js')
const app = getApp()

const typeMap = {
  running: '跑步',
  chest: '胸部训练',
  back: '背部训练',
  leg: '腿部训练',
  shoulder: '肩部训练',
  yoga: '瑜伽',
  cycling: '骑行',
  swimming: '游泳',
  walking: '快走'
}

const intensityMap = {
  low: '轻松',
  medium: '适中',
  high: '高强度'
}

Page({
  data: {
    groupedList: [],
    loading: true,
    showEdit: false,
    editForm: null,
    exerciseTypes: exerciseTypes,
    weekHeaders: ['日', '一', '二', '三', '四', '五', '六'],
    calTitle: '',
    calYear: 0,
    calMonth: 0,
    calWeeks: [],
    selectedDate: ''
  },

  onShow() {
    this.loadCheckinList()
  },

  async loadCheckinList() {
    await app.globalData.ready
    const userId = wx.getStorageSync('userId') || app.globalData.userId
    if (!userId) return

    let myAll
    try {
      myAll = await api.listCheckins(userId)
      wx.setStorageSync('checkins', myAll)
    } catch (e) {
      wx.showToast({ title: '网络异常，显示离线数据', icon: 'none' })
      myAll = wx.getStorageSync('checkins') || []
    }

    const dateSet = new Set(myAll.map(c => c.checkinDate))
    if (!this.data.calTitle) {
      const now = new Date()
      this.setData({ calYear: now.getFullYear(), calMonth: now.getMonth() })
    }
    this.buildCalendar(dateSet)

    const myList = this.data.selectedDate
      ? myAll.filter(c => c.checkinDate === this.data.selectedDate)
      : myAll

    const groups = {}
    myList.forEach(item => {
      if (!groups[item.checkinDate]) {
        groups[item.checkinDate] = {
          date: item.checkinDate,
          items: [],
          totalMinutes: 0,
          totalCalories: 0
        }
      }
      groups[item.checkinDate].items.push({
        ...item,
        typeLabel: typeMap[item.exerciseType] || item.exerciseType,
        intensityLabel: intensityMap[item.intensity] || item.intensity
      })
      groups[item.checkinDate].totalMinutes += item.duration
      groups[item.checkinDate].totalCalories += item.calories || 0
    })

    const groupedList = Object.values(groups).sort((a, b) => b.date.localeCompare(a.date))
    this.setData({ groupedList, loading: false })
  },

  // 构建月历格子（6 行 × 7 列，含前后月补位）
  buildCalendar(dateSet) {
    const year = this.data.calYear
    const month = this.data.calMonth
    const firstDay = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const prevMonthDays = new Date(year, month, 0).getDate()
    const cells = []

    for (let i = firstDay - 1; i >= 0; i--) {
      const date = formatDate(new Date(year, month - 1, prevMonthDays - i))
      cells.push({ day: prevMonthDays - i, date, inMonth: false, checked: dateSet.has(date) })
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const date = formatDate(new Date(year, month, d))
      cells.push({ day: d, date, inMonth: true, checked: dateSet.has(date) })
    }
    let nextDay = 1
    while (cells.length < 42) {
      const date = formatDate(new Date(year, month + 1, nextDay))
      cells.push({ day: nextDay, date, inMonth: false, checked: dateSet.has(date) })
      nextDay++
    }

    const calWeeks = []
    for (let i = 0; i < 42; i += 7) calWeeks.push(cells.slice(i, i + 7))
    this.setData({ calTitle: year + '年' + (month + 1) + '月', calWeeks })
  },

  prevMonth() {
    let { calYear, calMonth } = this.data
    calMonth--
    if (calMonth < 0) { calMonth = 11; calYear-- }
    this.setData({ calYear, calMonth })
    this.loadCheckinList()
  },

  nextMonth() {
    let { calYear, calMonth } = this.data
    calMonth++
    if (calMonth > 11) { calMonth = 0; calYear++ }
    this.setData({ calYear, calMonth })
    this.loadCheckinList()
  },

  tapDate(e) {
    const date = e.currentTarget.dataset.date
    this.setData({ selectedDate: date === this.data.selectedDate ? '' : date })
    this.loadCheckinList()
  },

  clearFilter() {
    this.setData({ selectedDate: '' })
    this.loadCheckinList()
  },

  // 点击某条记录，选择查看详情、编辑或删除
  onExerciseTap(e) {
    const id = e.currentTarget.dataset.id
    wx.showActionSheet({
      itemList: ['查看详情', '编辑', '删除'],
      success: (res) => {
        if (res.tapIndex === 0) {
          this.openDetail(id)
        } else if (res.tapIndex === 1) {
          this.openEdit(id)
        } else {
          this.confirmDelete(id)
        }
      }
    })
  },

  openDetail(id) {
    wx.navigateTo({ url: '/pages/detail/detail?id=' + id })
  },

  findRecord(id) {
    const checkins = wx.getStorageSync('checkins') || []
    const index = checkins.findIndex(c => c.id === id)
    return { checkins, index, record: index >= 0 ? checkins[index] : null }
  },

  openEdit(id) {
    const { record } = this.findRecord(id)
    if (!record) return
    this.setData({
      showEdit: true,
      editForm: {
        id: record.id,
        exerciseType: record.exerciseType,
        duration: record.duration,
        intensity: record.intensity,
        note: record.note || ''
      }
    })
  },

  closeEdit() {
    this.setData({ showEdit: false, editForm: null })
  },

  onEditType(e) {
    this.setData({ 'editForm.exerciseType': e.currentTarget.dataset.value })
  },

  onEditDuration(e) {
    this.setData({ 'editForm.duration': e.detail.value })
  },

  onEditIntensity(e) {
    this.setData({ 'editForm.intensity': e.currentTarget.dataset.value })
  },

  onEditNote(e) {
    this.setData({ 'editForm.note': e.detail.value })
  },

  async saveEdit() {
    const form = this.data.editForm
    if (!form.exerciseType) {
      wx.showToast({ title: '请选择运动类型', icon: 'none' })
      return
    }
    try {
      await api.updateCheckin(form.id, {
        exerciseType: form.exerciseType,
        duration: form.duration,
        intensity: form.intensity,
        note: form.note || ''
      })
      this.setData({ showEdit: false, editForm: null })
      wx.showToast({ title: '已保存', icon: 'success' })
      this.loadCheckinList()
    } catch (e) {
      wx.showToast({ title: '保存失败，请重试', icon: 'none' })
    }
  },

  confirmDelete(id) {
    wx.showModal({
      title: '删除记录',
      content: '确定删除这条运动记录吗？',
      confirmColor: '#e53935',
      success: async (res) => {
        if (!res.confirm) return
        try {
          await api.deleteCheckin(id)
          wx.showToast({ title: '已删除', icon: 'success' })
          this.loadCheckinList()
        } catch (e) {
          wx.showToast({ title: '删除失败，请重试', icon: 'none' })
        }
      }
    })
  },

  previewExerciseImage(e) {
    wx.previewImage({
      current: e.currentTarget.dataset.src,
      urls: e.currentTarget.dataset.urls
    })
  }
})

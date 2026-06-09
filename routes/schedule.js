const router = require('express').Router()
const { Application, Schedule, Company, User } = require('../models')

const getDates = () => {
  const slots = []
  const now = new Date()
  for (let d = 1; d <= 7; d++) {
    const date = new Date(now)
    date.setDate(date.getDate() + d)
    if (date.getDay() === 0 || date.getDay() === 6) continue
    for (let h = 9; h < 17; h += 2) {
      const start = new Date(date)
      start.setHours(h, 0, 0, 0)
      const end = new Date(date)
      end.setHours(h + 1, 0, 0, 0)
      if (start > now) slots.push({ start, end })
    }
  }
  return slots.slice(0, 12)
}

router.get('/:applicationId', async (req, res, next) => {
  const application = await Application.findById(req.params.applicationId)
    .populate('by')
    .populate({ path: 'for', populate: { path: 'company' } })
    .exec()

  if (!application) return res.status(404).render('error', { error: new Error('Not found') })

  const isCompany = req.session.user.usertype === 'company' && application.for.company.equals(req.session.user._id)
  const isCandidate = application.by.equals(req.session.user._id)

  if (!isCompany && !isCandidate) {
    return res.status(403).render('error', { error: new Error('Forbidden') })
  }

  let schedule = await Schedule.findOne({ application: req.params.applicationId }).exec()
  if (!schedule) {
    schedule = new Schedule({
      application: req.params.applicationId,
      job: application.for._id,
      company: application.for.company._id,
      candidate: application.by._id
    })
    if (isCompany) {
      schedule.proposedSlots = getDates()
    }
    await schedule.save()
  } else if (isCompany && schedule.proposedSlots.length === 0) {
    schedule.proposedSlots = getDates()
    await schedule.save()
  }

  const formatted = schedule.proposedSlots.map(s => ({
    ...s.toObject(),
    dateStr: s.start.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
    timeStr: s.start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  }))

  res.render('schedule/index', {
    title: req.app.config.title,
    user: req.session.user,
    application,
    schedule,
    slots: formatted,
    isCompany
  })
})

router.post('/:applicationId/propose', async (req, res, next) => {
  if (req.session.user.usertype !== 'company') {
    return res.status(403).json({ error: 'Forbidden' })
  }
  const schedule = await Schedule.findOne({ application: req.params.applicationId }).exec()
  if (!schedule) return res.status(404).json({ error: 'Not found' })

  const { slots } = req.body
  schedule.proposedSlots = (slots || []).map(s => ({ start: new Date(s.start), end: new Date(s.end) }))
  schedule.status = 'pending'
  await schedule.save()
  res.json({ message: 'Slots proposed' })
})

router.post('/:applicationId/confirm', async (req, res, next) => {
  const schedule = await Schedule.findOne({ application: req.params.applicationId }).exec()
  if (!schedule) return res.status(404).json({ error: 'Not found' })

  const slot = schedule.proposedSlots.id(req.body.slotId)
  if (!slot) return res.status(400).json({ error: 'Invalid slot' })

  schedule.selectedSlot = slot
  schedule.status = 'confirmed'
  await schedule.save()

  const application = await Application.findById(req.params.applicationId).exec()
  if (application) {
    application.stage = 'interview'
    await application.save()
  }

  res.json({ message: 'Interview confirmed' })
})

module.exports = router

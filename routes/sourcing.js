const router = require('express').Router()
const _ = require('underscore')
const { Application, Job, User } = require('../models')

router.get('/match/:jobId', async (req, res, next) => {
  if (req.session.user.usertype !== 'company') {
    return res.status(403).json({ error: 'Forbidden' })
  }

  const job = await Job.findById(req.params.jobId).exec()
  if (!job || !job.company.equals(req.session.user._id)) {
    return res.status(403).json({ error: 'Forbidden' })
  }

  const pastApps = await Application.find({})
    .populate({ path: 'by', populate: { path: 'resume' } })
    .populate({ path: 'for', match: { company: req.session.user._id } })
    .exec()

  const alreadyApplied = await Application.find({ for: req.params.jobId }).distinct('by').exec()
  const alreadySet = new Set(alreadyApplied.map(id => id.toString()))

  const candidates = await User.find({ _id: { $nin: [...alreadySet] }, usertype: 'user' })
    .populate('resume')
    .lean()
    .exec()

  const scored = candidates.map(user => {
    const candidateSkills = _.union(
      ...(user.resume?.skills || []).map(s => [s.name, ...(s.keywords || [])].map(x => x.toLowerCase()))
    )
    const matching = _.intersection(job.skills, candidateSkills)
    const score = job.skills.length > 0 ? matching.length / job.skills.length : 0
    return { user, matchingSkills: matching, score }
  })

  const ranked = scored.filter(s => s.score > 0).sort((a, b) => b.score - a.score)

  res.json({ candidates: ranked.slice(0, 20), job })
})

router.post('/invite/:userId/:jobId', async (req, res, next) => {
  if (req.session.user.usertype !== 'company') {
    return res.status(403).json({ error: 'Forbidden' })
  }

  const job = await Job.findById(req.params.jobId).exec()
  if (!job || !job.company.equals(req.session.user._id)) {
    return res.status(403).json({ error: 'Forbidden' })
  }

  const user = await User.findById(req.params.userId).exec()
  if (!user) return res.status(404).json({ error: 'User not found' })

  const notification = new (require('../models/user').Notification)({
    msg: `You've been invited to apply for ${job.role} at ${req.session.user.name || 'a company'}`,
    time: new Date().toISOString(),
    link: `/post/job/apply/${job._id}`,
    for: user._id,
    onModel: 'User'
  })
  await notification.save()

  user.notifications.push(notification._id)
  await user.save()

  res.json({ message: 'Candidate invited' })
})

module.exports = router

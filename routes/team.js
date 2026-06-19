const router = require('express').Router()
const { TeamMember } = require('../models')

router.get('/', async (req, res, next) => {
  if (req.session.user.usertype !== 'company') {
    return res.status(403).render('error', { error: new Error('Forbidden') })
  }
  const members = await TeamMember.find({ company: req.session.user._id }).lean().exec()
  res.render('team/index', {
    title: req.app.config.title,
    user: req.session.user,
    members
  })
})

router.post('/invite', async (req, res, next) => {
  if (req.session.user.usertype !== 'company') {
    return res.status(403).json({ error: 'Forbidden' })
  }
  const { email, name, role } = req.body
  const existing = await TeamMember.findOne({ company: req.session.user._id, email }).exec()
  if (existing) return res.status(400).json({ error: 'Member already invited' })

  const member = new TeamMember({
    company: req.session.user._id,
    email,
    name,
    role: role || 'recruiter'
  })
  await member.save()
  res.json({ message: 'Invitation sent', member })
})

router.post('/:id/deactivate', async (req, res, next) => {
  const member = await TeamMember.findOne({ _id: req.params.id, company: req.session.user._id }).exec()
  if (!member) return res.status(404).json({ error: 'Not found' })
  member.status = 'deactivated'
  await member.save()
  res.json({ message: 'Member deactivated' })
})

module.exports = router

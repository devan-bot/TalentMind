const router = require('express').Router(); const ta = require('time-ago'); const marked = require('marked'); const _ = require('underscore'); const path = require('path'); const mv = require('mv'); const fs = require('fs')
const { Application, Company, Job, User } = require('../models')
const formParser = require('../utils/parsers/form-parser')
router.get('/', async (req, res) => {
  try { var users = await User.find({}).exec() } catch (e) { return res.status(500).render('error', { error: new Error('Database error') }) }
  try { var companies = await Company.find({}).exec() } catch (e) { return res.status(500).render('error', { error: new Error('Database error') }) }
  res.render('user/list', { title: req.app.config.name, users, companies })
})
router.get('/user/@:username', async (req, res) => {
  try { var user = await (await User.findOne({ username: req.params.username }).populate('followers').populate('posts')).execPopulate() } catch (e) { return res.status(500).send({ message: 'Database error!' }) }
  if (!user) { return res.status(404).render('error', { error: new Error('No user found with that username.') }) }
  res.render('user/user-profile', { title: req.app.config.title, user: req.session.user, searchUser: user })
})
router.get('/user/@:username/resume', async (req, res) => {
  try { var user = await User.findOne({ username: req.params.username }).exec() } catch (e) { return res.status(404).render('error', { error: new Error('No user found with that username!') }) }
  res.render('user/resume', { title: 'Resume | ' + user.username, user })
})
router.get('/company/@:username', async (req, res) => {
  try { var company = await (await Company.findOne({ username: req.params.username }).populate('followers').populate('jobListings').populate({ path: 'posts', options: { lean: true } })).execPopulate() } catch (e) { return res.status(500).send({ message: 'Database error!' }) }
  if (!company) { return res.status(404).render('error', { error: new Error('No user found with that username.') }) }
  var jobs = await Job.find({ company: company._id }).populate({ path: 'applications', populate: { path: 'by' } }).exec()
  jobs = _.each(jobs, j => { j.description = marked(j.description) })
  res.render('user/company-profile', { title: req.app.config.title, company, user: req.session.user, jobs })
})
router.post('/upload/resume', formParser, async (req, res) => {
  if (!req.files || !req.files.resume) { return res.status(400).render('error', { error: new Error('No resume file uploaded') }) }
  const uploadDir = path.join(__dirname, '..', 'public', 'uploads', 'resumes')
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true })
  const ext = path.extname(req.files.resume.name); const filename = req.session.user._id + '_' + Date.now() + ext; const dest = path.join(uploadDir, filename)
  mv(req.files.resume.path, dest, async (err) => {
    if (err) return res.status(500).render('error', { error: new Error('Failed to save file') })
    try {
      const parser = require('../utils/resume-parser'); const data = await parser.parseResume(dest)
      const user = await User.findById(req.session.user._id).exec()
      if (data.name) user.resume.basics.name = data.name; if (data.email) user.resume.basics.email = data.email; if (data.phone) user.resume.basics.phone = data.phone; if (data.summary) user.resume.basics.summary = data.summary
      if (data.skills) user.resume.skills = data.skills.map(s => typeof s === 'string' ? { name: s, level: 'intermediate', keywords: [] } : s)
      if (data.work) user.resume.work = data.work; if (data.education) user.resume.education = data.education
      await user.save(); req.session.user = user; res.redirect('/users/user/@' + user.username)
    } catch (e) { return res.status(500).render('error', { error: new Error('Failed to parse resume: ' + e.message) }) }
  })
})
module.exports = router

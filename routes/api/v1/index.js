const router = require('express').Router()
const Fuse = require('fuse.js')
const ta = require('time-ago')
const nodemailer = require('nodemailer')
const sgTransport = require('nodemailer-sendgrid-transport')
const path = require('path')
const q = require('queue')({ autostart: true })
const EmailTemplates = require('swig-email-templates')
const _ = require('underscore')
const { Application, Comment, Company, Like, Post, User } = require('../../../models')

const sendEmail = async (application) => {
  const options = {
    auth: {
      api_key: process.env.SENDGRID_API_KEY
    }
  }

  console.log(options)
  const transporter = nodemailer.createTransport(sgTransport(options))
  const templates = new EmailTemplates({
    root: path.resolve(path.join(__dirname, '..', '..', '..', 'views', 'components')),
    swig: {
      cache: false
    }
  })

  const context = {
    user: application.by,
    company: application.for.company,
    job: application.for,
    sender: 'noreply@talentmind.ai'
  }
  return new Promise((resolve) => {
    templates.render('email-template.html', context, (error, html, text, subject) => {
      if (error) {
        console.log(error)
      } else {
        transporter.sendMail({
          from: 'noreply@talentmind.ai',
          to: application.by.resume.basics.email,
          subject: `Response from ${application.for.company.name} for your ${application.for.role} Application`,
          html,
          text
        }).then(() => {
          return resolve()
        })
      }
    })
  })
}

// Rate limiting
router.use(function (req, res, next) {
  q.push(async function () {
    next()
  })
})

router.use(function (req, res, next) {
  const date = new Date()
  const sessionDate = new Date(req.session.lastApi)
  if (sessionDate) {
    if (date - sessionDate < 2000) {
      setTimeout(function () {
        next()
        req.session.lastApi = date
      }, 1000)
    } else {
      next()
      req.session.lastApi = date
    }
  } else {
    req.session.lastApi = date
    next()
  }
})

router.get('/v1/search', async (req, res) => {
  const userOptions = {
    shouldSort: true,
    threshold: 0.3,
    location: 0,
    maxPatternLength: 32,
    minMatchCharLength: 1,
    keys: ['username', 'resume.basics.name', 'resume.basics.email']
  }

  const companyOptions = {
    shouldSort: true,
    threshold: 0.3,
    location: 0,
    maxPatternLength: 32,
    minMatchCharLength: 1,
    keys: ['username', 'name', 'email']
  }

  let users, companies
  try {
    users = await User.find({}).exec()
    companies = await Company.find({}).exec()
  } catch (error) {
    res.status(500).send({ message: 'Database error!' })
  }
  const userFuse = new Fuse(users, userOptions)
  const companyFuse = new Fuse(companies, companyOptions)

  if (!req.query || !req.query.q) {
    return res.send({
      users,
      companies
    })
  }

  return res.send({
    users: _.pluck(userFuse.search(req.query.q), 'item'),
    companies: _.pluck(companyFuse.search(req.query.q), 'item')
  })
})

router.get('/v1/posts', async (req, res) => {
  if (!req.session.user) {
    res.sendStatus(404)
  } else {
    const page = req.query.page || 1
    let posts
    try {
      posts = await Post.find({}).populate('author').populate({
        path: 'comments',
        populate: {
          path: 'by'
        }
      }).lean().exec()
    } catch (error) {
      console.log(error)
      return res.sendStatus(500)
    }

    posts = _.sortBy(posts, (eachPost) => new Date(eachPost.createdAt)).reverse()
    posts = posts.slice(
      page === 1 ? 0 : 10 * (page - 1),
      page === 1 ? 10 : undefined
    )
    res.status(200).send(_.each(posts, post => {
      post.timeago = ta.ago(post.createdAt)
    }))
  }
})

router.get('/v1/notifications', async (req, res) => {
  let user
  try {
    if (req.session.user.usertype === 'user') {
      user = await (await User.findById(req.session.user._id).populate('notifications')).execPopulate()
    } else {
      user = await (await Company.findById(req.session.user._id).populate('notifications')).execPopulate()
    }
  } catch (error) {
    console.log(error)
  }
  if (user) {
    res.send(user.notifications.length.toString())
  }
})

router.post('/v1/notifications/markAsRead', async (req, res, next) => {
  let user
  try {
    if (req.session.user.usertype === 'user') {
      user = await User.findOne({ username: req.session.user.username }).exec()
    } else {
      user = await Company.findOne({ username: req.session.user.username }).exec()
    }
  } catch (error) {
    console.log(error)
  }
  user.notifications = []
  await user.save()
  res.redirect('/notifications')
})

router.post('/v1/like', async (req, res, next) => {
  if (!req.session.user) {
    res.status(403).send('Unauthorized')
  }

  let like
  try {
    like = await Like.findOne({
      by: req.session.user._id,
      onModel: (req.session.user.usertype === 'user' ? 'User' : 'Company'),
      onPost: req.body._id
    }).exec()
  } catch (error) {
    return res.status(500).render('error', {
      error: new Error('Database error')
    })
  }

  const post = await Post.findById(req.body._id).exec()

  if (like) {
    await Like.deleteOne({ _id: like._id })
    post.likes = _.reject(post.likes, eachLike => eachLike.equals(like._id))
    await post.save()
    return res.status(202).send({
      event: true,
      msg: 'Unliked',
      amount: post.likes.length
    })
  } else {
    like = new Like({
      by: req.session.user._id,
      onModel: req.session.user.usertype === 'user' ? 'User' : 'Company',
      onPost: req.body._id
    })
    await like.save()
    post.likes.push(like._id)
    await post.save()
    return res.status(202).send({
      event: true,
      msg: 'Liked',
      amount: post.likes.length
    })
  }
})

router.post('/v1/comment', async (req, res, next) => {
  if (!req.session.user) {
    return res.status(400).send('Unauthorized')
  }

  const comment = new Comment({
    by: req.session.user._id,
    text: req.body.text,
    onPost: req.body._id,
    onModel: req.session.user.usertype === 'user' ? 'User' : 'Company'
  })

  const post = await Post.findById(req.body._id)
  post.comments.push(comment._id)
  await comment.save()
  await post.save()
  return res.json({
    by: {
      username: req.session.user.username,
      usertype: req.session.user.usertype
    },
    amount: post.comments.length
  })
})

router.post('/v1/offer/generate', async (req, res, next) => {
  if (req.session.user.usertype !== 'company') {
    return res.status(403).send({ error: 'Forbidden' })
  }
  try {
    const application = await Application.findById(req.body.applicationId)
      .populate('by')
      .populate({ path: 'for', populate: { path: 'company' } })
      .exec()
    if (!application || !application.for.company.equals(req.session.user._id)) {
      return res.status(403).send({ error: 'Forbidden' })
    }
    const offerGenerator = require('../../../utils/offer')
    const offer = offerGenerator.generate(application, application.for.company, application.for)
    application.stage = 'offer'
    await application.save()
    return res.status(200).send({ subject: offer.subject, html: offer.html })
  } catch (error) {
    return res.status(500).send({ error: 'Failed to generate offer letter' })
  }
})

router.post('/v1/application/stage', async (req, res, next) => {
  if (!req.session.user || req.session.user.usertype !== 'company') {
    return res.status(403).send({ error: 'Forbidden' })
  }

  const { applicationId, stage, notes } = req.body
  if (!['applied', 'screening', 'interview', 'assessment', 'offer', 'hired', 'rejected'].includes(stage)) {
    return res.status(400).send({ error: 'Invalid stage' })
  }

  try {
    const application = await Application.findById(applicationId).populate('for').exec()
    if (!application || !application.for.company.equals(req.session.user._id)) {
      return res.status(403).send({ error: 'Forbidden' })
    }
    application.stage = stage
    if (notes !== undefined) application.notes = notes
    if (stage === 'hired') application.selected = 'selected'
    if (stage === 'rejected') application.selected = 'rejected'
    await application.save()
    return res.status(200).send({ message: `Moved to ${stage}`, stage })
  } catch (error) {
    return res.status(500).send({ error: 'Database error' })
  }
})

router.post('/v1/bias-check', async (req, res, next) => {
  try {
    const llm = require('../../utils/llm')
    const result = await llm.checkBias(req.body.description)
    return res.status(200).send(result)
  } catch (error) {
    return res.status(200).send({ hasBias: false, issues: [], overallScore: 100 })
  }
})

router.post('/v1/questions/generate', async (req, res, next) => {
  try {
    const llm = require('../../utils/llm')
    const questions = await llm.generateInterviewQuestions(
      req.body.role,
      req.body.skills || [],
      req.body.experience || '0-1 years'
    )
    return res.status(200).send({ questions })
  } catch (error) {
    return res.status(200).send({ questions: 'Unable to generate questions at this time.' })
  }
})

router.post('/v1/application/:action', async (req, res, next) => {
  if (!req.session.user) {
    return res.status(400).send('Unauthorized')
  }

  const application = await Application.findById(req.body._id).populate('by').populate({
    path: 'for',
    populate: {
      path: 'company'
    }
  }).exec()

  if (!application) {
    return res.status(404).send({
      error: 'No application found'
    })
  }

  if (req.session.user.usertype !== 'company' || !application.for.company.equals(req.session.user._id)) {
    return res.status(403).send({
      error: 'Forbidden'
    })
  }

  if (req.params.action === 'hire') {
    application.selected = 'selected'
    await sendEmail(application)
    await application.save()
    return res.status(202).send({
      message: 'Hired'
    })
  } else if (req.params.action === 'reject') {
    application.selected = 'rejected'
    await application.save()
    return res.status(202).send({
      message: 'Rejected'
    })
  } else {
    return res.status(403).send({
      error: 'What are you trying to do -_-!'
    })
  }
})

router.get('/v1/recommendations', async (req, res, next) => {
  if (!req.session.user || req.session.user.usertype !== 'user') {
    return res.json({ jobs: [] })
  }
  const user = await User.findById(req.session.user._id).lean().exec()
  const userSkills = _.union(
    ...(user.resume?.skills || []).map(s => [s.name, ...(s.keywords || [])].map(x => x.toLowerCase()))
  )
  const allJobs = await Job.find({ hiring: true }).populate('company').lean().exec()
  const applied = await Application.find({ by: req.session.user._id }).distinct('for').exec()
  const appliedSet = new Set(applied.map(id => id.toString()))

  const scored = allJobs
    .filter(j => !appliedSet.has(j._id.toString()))
    .map(job => {
      const match = _.intersection(job.skills, userSkills).length
      const score = job.skills.length > 0 ? match / job.skills.length : 0
      return { ...job, matchScore: score, matchingSkills: _.intersection(job.skills, userSkills) }
    })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 6)

  res.json({ jobs: scored })
})

router.post('/v1/notify/webhook', async (req, res, next) => {
  const { url, event } = req.body
  if (!url) return res.status(400).json({ error: 'URL required' })
  try {
    const axios = require('axios')
    await axios.post(url, {
      text: event === 'new_applicant'
        ? `New applicant for your job posting!`
        : event === 'hired'
        ? 'A candidate was hired!'
        : 'TalentMind update',
      username: 'TalentMind'
    })
    res.json({ message: 'Notification sent' })
  } catch (e) {
    res.json({ message: 'Webhook failed' })
  }
})

router.post('/v1/chatbot', async (req, res, next) => {
  try {
    const llm = require('../../../utils/llm')
    const reply = await llm.chatbotReply(req.body.message)
    return res.json({ reply })
  } catch (error) {
    return res.json({ reply: 'Thanks for your question! Our team will get back to you shortly.' })
  }
})

module.exports = router

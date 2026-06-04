const router = require('express').Router()
const path = require('path')
const fs = require('fs')
const mv = require('mv')
const { VideoInterview, Application, Job } = require('../models')
const formParser = require('../utils/parsers/form-parser')

router.get('/submit/:applicationId', async (req, res, next) => {
  const application = await Application.findById(req.params.applicationId)
    .populate('for')
    .exec()
  if (!application || !application.by.equals(req.session.user._id)) {
    return res.status(403).render('error', { error: new Error('Forbidden') })
  }
  res.render('video/submit', {
    title: req.app.config.title,
    user: req.session.user,
    application,
    job: application.for
  })
})

router.post('/upload', formParser, async (req, res, next) => {
  if (!req.files || !req.files.video) {
    return res.status(400).json({ error: 'No video file' })
  }
  const { applicationId } = req.body
  const application = await Application.findById(applicationId).exec()
  if (!application || !application.by.equals(req.session.user._id)) {
    return res.status(403).json({ error: 'Forbidden' })
  }

  const uploadDir = path.join(__dirname, '..', 'public', 'uploads', 'videos')
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true })

  const ext = '.webm'
  const filename = `${req.session.user._id}_${Date.now()}${ext}`
  const dest = path.join(uploadDir, filename)

  mv(req.files.video.path, dest, async (error) => {
    if (error) return res.status(500).json({ error: 'Failed to save video' })

    const video = new VideoInterview({
      application: applicationId,
      by: req.session.user._id,
      job: application.for,
      url: `/uploads/videos/${filename}`,
      duration: req.body.duration || 0
    })
    await video.save()

    application.stage = 'interview'
    await application.save()

    res.json({ url: video.url, id: video._id })
  })
})

router.post('/:id/transcribe', async (req, res, next) => {
  const video = await VideoInterview.findById(req.params.id).populate('application').exec()
  if (!video) return res.status(404).json({ error: 'Not found' })

  const { transcript } = req.body
  video.transcript = transcript

  try {
    const llm = require('../utils/llm')
    const analysis = await llm.analyzeVideoTranscript(transcript)
    video.analysis = analysis
  } catch (e) {
    video.analysis = {
      confidence: 0.7,
      clarity: 0.7,
      enthusiasm: 0.7,
      overall: 70,
      feedback: 'Analysis unavailable. Transcript recorded.'
    }
  }

  await video.save()
  res.json(video.analysis)
})

router.get('/review/:applicationId', async (req, res, next) => {
  if (req.session.user.usertype !== 'company') {
    return res.status(403).render('error', { error: new Error('Forbidden') })
  }

  const application = await Application.findById(req.params.applicationId)
    .populate('by')
    .populate({ path: 'for', populate: { path: 'company' } })
    .exec()

  if (!application || !application.for.company.equals(req.session.user._id)) {
    return res.status(403).render('error', { error: new Error('Forbidden') })
  }

  const video = await VideoInterview.findOne({ application: req.params.applicationId }).exec()

  res.render('video/review', {
    title: req.app.config.title,
    user: req.session.user,
    application,
    video
  })
})

module.exports = router

const { bgBlueBright } = require('chalk')
const path = require('path')
const marked = require('marked')
const mv = require('mv')
const mime = require('mime-types')
const router = require('express').Router()
const _ = require('underscore')
const formParser = require('../../utils/parsers/form-parser')
const { Application, Company, Job, Post, User } = require('../../models')

const validFileTypes = ['png', 'jpeg', 'gif', 'jpg', 'mov', 'mp4']

const getRandomColor = () => {
  var letters = '0123456789ABCDEF'.split('')
  var color = '#'
  for (var i = 0; i < 6; i++) {
    color += letters[Math.floor(Math.random() * 16)]
  }
  return color
}

router.get('/upload', (req, res, next) => {
  res.render('post/upload', {
    title: req.app.config.name,
    user: req.session.user
  })
})

router.post('/upload', formParser, async (req, res, next) => {
  let finalLocation, mimetype
  const randomId = Date.now()

  if (req.files.filetoupload.name) {
    const oldpath = req.files.filetoupload.path
    const type = req.files.filetoupload.name.split('.').slice(-1)[0].toLowerCase()
    if (!validFileTypes.includes(type)) {
      return res.status(403).render('error', {
        error: new Error('Unsupported file format!')
      })
    }
    const newpath = path.join(__dirname, '..', '..', 'public', 'feeds', `${req.session.user._id}_${randomId}.${type}`)
    finalLocation = `/feeds/${req.session.user._id}_${randomId}.${type}`

    mimetype = mime.lookup(req.files.filetoupload.name).split('/')[1]
    mv(oldpath, newpath, (error) => {
      if (error) {
        console.log(error)
      }
    })
  }

  const newPost = new Post({
    author: req.session.user._id,
    staticUrl: finalLocation,
    caption: req.body.caption ? marked(req.body.caption) : "",
    category: req.body.type,
    type: mimetype,
    createdAt: new Date(),
    onModel: req.session.user.usertype === 'user' ? 'User' : 'Company'
  })

  try {
    await newPost.save()
  } catch (error) {
    return res.status(500).render('error', {
      error: new Error('Failed to save post. Please try again!')
    })
  }

  let user

  if (req.session.user.usertype === 'user') {
    user = await User.findById(req.session.user._id).exec()
  } else {
    user = await Company.findById(req.session.user._id).exec()
  }

  user.posts.push(newPost._id)
  await user.save()
  console.log(bgBlueBright('Post saved successfully'))
  res.redirect('/')
})

router.get('/delete/:id', async (req, res, next) => {
  try {
    await Post.findOneAndDelete({ _id: req.params.id })
  } catch (error) {
    res.status(500).render('error', {
      error: new Error('Error deleting post.')
    })
  }

  let user
  if (req.session.user.usertype === 'user') {
    user = await User.findById(req.session.user._id).exec()
  } else {
    user = await Company.findById(req.session.user._id).exec()
  }

  user.posts = _.without(user.posts, (post) => post._id.equals(req.params.id))
  await user.save()

  res.redirect('/')
})

router.get('/job', (req, res, next) => {
  if (req.session.user.usertype !== 'company') {
    return res.status(403).render('error', {
      error: new Error('Forbidden')
    })
  } else {
    res.render('post/job', {
      title: req.app.config.name,
      user: req.session.user
    })
  }
})

router.post('/job', async (req, res, next) => {
  const skills = _.map(req.body.skills.split(','), (skill) => skill.trim().toLowerCase())
  const job = new Job({
    company: req.session.user._id,
    role: req.body.role,
    experience: req.body.experience,
    skills,
    description: req.body.description,
    pay: req.body.pay
  })

  const user = await Company.findById(req.session.user._id).exec()
  user.jobListings.push(job._id)
  try {
    await job.save()
  } catch (error) {
    return res.status(500).render('error', {
      error: new Error('Failed to upload job. Please try again!')
    })
  }

  await user.save()

  console.log(bgBlueBright('Job uploaded successfully'))
  return res.redirect('/?' + Date.now().toString().substring(0, 5))
})

router.get('/job/list', async (req, res, next) => {
  if (req.session.user.type === 'company') {
    res.status(403).render('error', {
      error: new Error('Forbidden')
    })
  }
  let jobs = await Job.find({ hiring: true }).populate('company').populate('applications').lean().exec()

  jobs = _.reject(jobs, (job) => {
    const found = _.find(job.applications, (application) => application.by.equals(req.session.user._id))
    return found
  })

  jobs = _.sortBy(jobs, (job) => {
    return _.intersection(job.skills, req.session.user.resume.skills).length
  })

  jobs = _.each(jobs, (job) => {
    job.description = marked(job.description)
  })

  res.render('jobs/index', {
    title: req.app.config.title,
    user: req.session.user,
    jobs: jobs.reverse()
  })
})

router.get('/job/applied', async (req, res, next) => {
  if (req.session.user.usertype === 'company') {
    return res.status(403).render('error', {
      error: new Error('Forbidden')
    })
  }

  const applications = await Application.find({ by: req.session.user._id }).populate('for').exec()

  res.render('jobs/applied', {
    title: req.app.config.name,
    user: req.session.user,
    applications
  })
})

router.get('/job/apply/:id', async (req, res, next) => {
  if (req.session.user.usertype === 'company') {
    return res.status(403).render('error', {
      error: new Error('Forbidden')
    })
  }

  const hasApplied = await Application.findOne({ for: req.params.id, by: req.session.user._id }).exec()

  if (hasApplied) {
    res.status(403).render('error', {
      error: new Error('You have already completed this round. It may take sometime till the company gets back to you. Please stay tuned.')
    })
  }

  res.render('chat/bot', {
    title: req.app.config.title,
    user: req.session.user,
    jobId: req.params.id
  })
})

router.get('/job/details/:id', async (req, res, next) => {
  const job = await Job.findById(req.params.id)
    .populate({
      path: 'applications',
      populate: {
        path: 'by',
        options: {
          lean: true
        }
      }
    })
    .lean()
    .exec()

  if (!job) {
    return res.status(404).send('error', {
      error: new Error('No such job found')
    })
  }

  if (req.session.user.usertype !== 'company' || !job.company.equals(req.session.user.id)) {
    return res.status(403).send('error', {
      error: new Error('Forbidden')
    })
  }

  job.description = marked(job.description)

  _.each(job.applications, (application) => {
    const { openness, conscientiousness, extraversion, agreeableness, neuroticism } = application.personality
    const candidateSkills = _.union(..._.pluck(application.by.resume.skills, 'keywords')).map(s => s.toLowerCase())
    const candidateSkillNames = _.pluck(application.by.resume.skills, 'name').map(s => s.toLowerCase())
    application.matchingSkills = _.intersection(job.skills, _.union(candidateSkills, candidateSkillNames))

    const skillScore = job.skills.length > 0 ? application.matchingSkills.length / job.skills.length : 0
    const personalityScore = (openness + conscientiousness + extraversion + agreeableness + (1 - neuroticism)) / 5
    const toneBonus = application.tone && application.tone.score ? application.tone.score * 0.1 : 0

    application.rating = (skillScore * 0.5 + personalityScore * 0.4 + toneBonus) * 100
    application.rating = Math.round(application.rating * 100) / 100
  })

  job.applications = _.sortBy(job.applications, application => application.rating).reverse()

  const barChartDataset = _.map(job.applications, application => {
    const skillRatio = job.skills.length > 0 ? application.matchingSkills.length / job.skills.length : 0
    return {
      label: `${application.by.username} (${application.rating}%)`,
      backgroundColor: getRandomColor(),
      data: [
        skillRatio,
        application.personality.openness,
        application.personality.conscientiousness,
        application.personality.extraversion,
        application.personality.agreeableness,
        application.personality.neuroticism
      ]
    }
  })

  res.render('jobs/details', {
    title: req.app.config.name,
    user: req.session.user,
    job,
    barChartDataset,
    chartLabels: ['Skills Match', 'Openness', 'Conscientiousness', 'Extraversion', 'Agreeableness', 'Neuroticism']
  })
})

router.get('/analytics', async (req, res, next) => {
  if (req.session.user.usertype !== 'company') {
    return res.status(403).render('error', { error: new Error('Forbidden') })
  }

  const jobs = await Job.find({ company: req.session.user._id })
    .populate({
      path: 'applications',
      populate: { path: 'by', options: { lean: true } }
    })
    .lean()
    .exec()

  const totalApplicants = jobs.reduce((sum, j) => sum + j.applications.length, 0)
  const hired = jobs.reduce((sum, j) => sum + j.applications.filter(a => a.stage === 'hired' || a.selected === 'selected').length, 0)
  const rejected = jobs.reduce((sum, j) => sum + j.applications.filter(a => a.stage === 'rejected' || a.selected === 'rejected').length, 0)
  const inPipeline = totalApplicants - hired - rejected
  const conversionRate = totalApplicants > 0 ? ((hired / totalApplicants) * 100).toFixed(1) : 0
  const avgRating = totalApplicants > 0
    ? (jobs.reduce((sum, j) => {
        const ratings = j.applications.map(a => {
          const skillRatio = j.skills.length > 0
            ? (a.matchingSkills || []).length / j.skills.length : 0
          const p = a.personality || {}
          const ps = (p.openness || 0.5) + (p.conscientiousness || 0.5) + (p.extraversion || 0.5) + (p.agreeableness || 0.5) + (1 - (p.neuroticism || 0.5))
          return skillRatio * 0.5 + (ps / 5) * 0.4
        })
        return sum + (ratings.length > 0 ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0)
      }, 0) / jobs.length * 100).toFixed(1)
    : 0

  const stageCounts = { applied: 0, screening: 0, interview: 0, assessment: 0, offer: 0, hired: 0, rejected: 0 }
  jobs.forEach(j => j.applications.forEach(a => {
    const s = a.stage || 'applied'
    stageCounts[s] = (stageCounts[s] || 0) + 1
  }))

  res.render('jobs/analytics', {
    title: req.app.config.title,
    user: req.session.user,
    jobs,
    stats: { totalApplicants, hired, rejected, inPipeline, conversionRate, avgRating, stageCounts }
  })
})

router.get('/job/pipeline/:id', async (req, res, next) => {
  const job = await Job.findById(req.params.id)
    .populate({
      path: 'applications',
      populate: {
        path: 'by',
        options: { lean: true }
      }
    })
    .lean()
    .exec()

  if (!job) return res.status(404).send('error', { error: new Error('No such job found') })
  if (req.session.user.usertype !== 'company' || !job.company.equals(req.session.user.id)) {
    return res.status(403).send('error', { error: new Error('Forbidden') })
  }

  const stages = ['applied', 'screening', 'interview', 'assessment', 'offer', 'hired']
  const pipeline = {}
  stages.forEach(s => { pipeline[s] = [] })
  pipeline.rejected = []

  job.applications.forEach(app => {
    const stage = app.stage || 'applied'
    if (pipeline[stage]) pipeline[stage].push(app)
    else pipeline.applied.push(app)
  })

  res.render('jobs/pipeline', {
    title: req.app.config.title,
    user: req.session.user,
    job,
    pipeline,
    stages
  })
})

module.exports = router

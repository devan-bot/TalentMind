const router = require('express').Router()
const _ = require('underscore')
const { Application, Job } = require('../models')

const analyzeWithLLM = async (text) => {
  try {
    const llm = require('../utils/llm')
    const [personality, tone] = await Promise.all([
      llm.analyzePersonality(text),
      llm.analyzeTone(text)
    ])
    return { personality, tone }
  } catch (error) {
    console.warn('LLM analysis failed, using defaults:', error.message)
    return {
      personality: {
        openness: 0.5,
        conscientiousness: 0.5,
        extraversion: 0.5,
        agreeableness: 0.5,
        'emotional range': 0.5
      },
      tone: { name: 'analytical', score: 0.5 }
    }
  }
}

router.post('/:jobId/:userId', async (req, res, next) => {
  const responseText = _.without(req.body.text, '', 'proceed', 'end interview', 'yes')
  const joined = responseText.join(' ')

  const { personality, tone } = await analyzeWithLLM(joined)

  const application = new Application({
    createdOn: Date.now(),
    for: req.params.jobId,
    by: req.session.user._id,
    personality: {
      wholeText: responseText,
      openness: personality.openness,
      conscientiousness: personality.conscientiousness,
      extraversion: personality.extraversion,
      agreeableness: personality.agreeableness,
      neuroticism: personality['emotional range']
    },
    tone: {
      name: tone.name,
      score: tone.score
    }
  })

  await application.save()

  const job = await Job.findById(req.params.jobId).exec()
  job.applications.push(application._id)
  await job.save()

  return res.status(200).send({
    message: 'Application received'
  })
})

module.exports = router

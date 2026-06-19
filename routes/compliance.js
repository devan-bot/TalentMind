const router = require('express').Router()
const { AuditLog } = require('../models')

router.get('/logs', async (req, res, next) => {
  if (req.session.user.usertype !== 'company') {
    return res.status(403).render('error', { error: new Error('Forbidden') })
  }

  const logs = await AuditLog.find({ actor: req.session.user._id })
    .sort({ timestamp: -1 })
    .limit(100)
    .lean()
    .exec()

  res.render('compliance/logs', {
    title: req.app.config.title,
    user: req.session.user,
    logs
  })
})

module.exports = router

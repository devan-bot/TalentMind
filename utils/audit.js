const { AuditLog } = require('../models')

module.exports = (action, target = null) => {
  return async (req, res, next) => {
    const originalSend = res.json.bind(res)
    res.json = function (body) {
      if (res.statusCode < 400) {
        const log = new AuditLog({
          action,
          actor: req.session.user?._id,
          actorModel: req.session.user?.usertype === 'user' ? 'User' : 'Company',
          target,
          targetId: req.params.id || req.body._id,
          details: { method: req.method, path: req.originalUrl, body: req.body },
          ip: req.ip,
          userAgent: req.get('User-Agent')
        })
        log.save().catch(() => {})
      }
      return originalSend(body)
    }
    next()
  }
}

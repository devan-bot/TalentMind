const mongoose = require('mongoose')

const auditSchema = mongoose.Schema({
  action: String,
  actor: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'actorModel'
  },
  actorModel: {
    type: String,
    enum: ['User', 'Company']
  },
  target: String,
  targetId: mongoose.Schema.Types.ObjectId,
  details: mongoose.Schema.Types.Mixed,
  ip: String,
  userAgent: String,
  timestamp: {
    type: Date,
    default: Date.now
  }
})

module.exports = mongoose.model('AuditLog', auditSchema)

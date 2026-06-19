const mongoose = require('mongoose')

const teamMemberSchema = mongoose.Schema({
  company: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company'
  },
  email: String,
  name: String,
  role: {
    type: String,
    enum: ['admin', 'recruiter', 'hiring_manager'],
    default: 'recruiter'
  },
  invitedAt: {
    type: Date,
    default: Date.now
  },
  joinedAt: Date,
  status: {
    type: String,
    enum: ['invited', 'active', 'deactivated'],
    default: 'invited'
  }
})

module.exports = mongoose.model('TeamMember', teamMemberSchema)

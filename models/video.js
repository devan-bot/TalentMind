const mongoose = require('mongoose')

const videoSchema = mongoose.Schema({
  application: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Application'
  },
  by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  job: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job'
  },
  url: String,
  duration: Number,
  transcript: String,
  analysis: {
    confidence: Number,
    clarity: Number,
    enthusiasm: Number,
    overall: Number,
    feedback: String
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
})

module.exports = mongoose.model('VideoInterview', videoSchema)

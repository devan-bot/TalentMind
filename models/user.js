const { db: { connectionUri } } = require('../config/app'); const mongoose = require('mongoose'); const validator = require('validator')
mongoose.connect(connectionUri, { useNewUrlParser: true, useUnifiedTopology: true })
const notificationSchema = mongoose.Schema({ msg: String, time: Date, link: String, for: { type: mongoose.Schema.Types.ObjectId, refPath: 'onModel' }, onModel: { type: String, enum: ['User', 'Company'] } })
const User = mongoose.Schema({
  username: String, accessToken: String, refreshToken: String,
  resume: { basics: { name: { type: String, required: true }, label: String, picture: String, email: { type: String, required: true, validate: { validator: (v) => validator.isEmail(v) } }, phone: { type: String, validate: { validator: (v) => validator.isMobilePhone(v) } }, website: String, summary: { type: String, default: 'Connect with me on TalentMind' }, location: { address: String, postalCode: String, city: String, countryCode: String, region: String }, profiles: { type: Array, default: [] } }, work: { type: Array, default: [] }, education: { type: Array, default: [] }, awards: { type: Array, default: [] }, skills: { type: Array, default: [] }, references: { type: Array, default: [] } },
  followers: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, hirable: { type: Boolean, default: true }, usertype: { type: String, default: 'user' },
  chats: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Room' }], notifications: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Notification' }]
})
module.exports = mongoose.model('User', User)
module.exports.Notification = mongoose.model('Notification', notificationSchema)

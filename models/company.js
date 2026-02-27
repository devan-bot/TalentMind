const { db: { connectionUri } } = require('../config/app'); const mongoose = require('mongoose'); const validator = require('validator')
mongoose.connect(connectionUri, { useNewUrlParser: true, useUnifiedTopology: true })
const companySchema = mongoose.Schema({
  name: { type: String, required: true, unique: true }, password: String, username: { type: String, required: true, unique: true },
  logo: String, website: { type: String, validate: { validator: (v) => validator.isURL(v) } }, email: { type: String, required: true, validate: { validator: (v) => validator.isEmail(v) } },
  size: Number, description: String, usertype: { type: String, default: 'company' },
  location: { address: String, countryCode: String, postalCode: Number, area: String, city: String },
  followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  posts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Post' }],
  jobListings: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Job' }],
  chats: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Room' }],
  notifications: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Notification' }]
})
module.exports = mongoose.model('Company', companySchema)

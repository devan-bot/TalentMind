const router = require('express').Router()
const ta = require('time-ago'); const marked = require('marked'); const _ = require('underscore'); const path = require('path'); const mv = require('mv'); const fs = require('fs')
const { Application, Company, Job, User } = require('../models')
const formParser = require('../utils/parsers/form-parser')
router.get('/', async (req, res) => {
  try { var users = await User.find({}).exec() } catch (e) { return res.status(500).render('error', { error: new Error('Database error') }) }
  try { var companies = await Company.find({}).exec() } catch (e) { return res.status(500).render('error', { error: new Error('Database error') }) }
  res.render('user/list', { title: req.app.config.name, users, companies })
})
router.get('/user/@:username', async (req, res) => {
  try { var user = await (await User.findOne({ username: req.params.username }).populate('followers').populate('posts')).execPopulate() } catch (e) { return res.status(500).send({ message: 'Database error!' }) }
  if (!user) { return res.status(404).render('error', { error: new Error('No user found with that username.') }) }
  res.render('user/user-profile', { title: req.app.config.title, user: req.session.user, searchUser: user })
})
router.get('/user/@:username/resume', async (req, res) => {
  try { var user = await User.findOne({ username: req.params.username }).exec() } catch (e) { return res.status(404).render('error', { error: new Error('No user found with that username!') }) }
  res.render('user/resume', { title: 'Resume | ' + user.username, user })
})
router.get('/company/@:username', async (req, res) => {
  try { var company = await (await Company.findOne({ username: req.params.username }).populate('followers').populate('jobListings').populate({ path: 'posts', options: { lean: true } })).execPopulate() } catch (e) { return res.status(500).send({ message: 'Database error!' }) }
  if (!company) { return res.status(404).render('error', { error: new Error('No user found with that username.') }) }
  var jobs = await Job.find({ company: company._id }).populate({ path: 'applications', populate: { path: 'by' } }).exec()
  jobs = _.each(jobs, j => { j.description = marked(j.description) })
  res.render('user/company-profile', { title: req.app.config.title, company, user: req.session.user, jobs })
})
module.exports = router

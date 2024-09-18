const { bgBlueBright } = require('chalk'); const path = require('path'); const marked = require('marked'); const mv = require('mv'); const mime = require('mime-types')
const router = require('express').Router(); const _ = require('underscore')
const formParser = require('../../utils/parsers/form-parser')
const { Company, Post, User } = require('../../models')
const validFileTypes = ['png', 'jpeg', 'gif', 'jpg', 'mov', 'mp4']
router.get('/upload', (req, res) => { res.render('post/upload', { title: req.app.config.name, user: req.session.user }) })
router.post('/upload', formParser, async (req, res) => {
  let finalLocation, mimetype; const randomId = Date.now()
  if (req.files.filetoupload.name) {
    const type = req.files.filetoupload.name.split('.').slice(-1)[0].toLowerCase()
    if (!validFileTypes.includes(type)) { return res.status(403).render('error', { error: new Error('Unsupported file format!') }) }
    const newpath = path.join(__dirname, '..', '..', 'public', 'feeds', req.session.user._id + '_' + randomId + '.' + type)
    finalLocation = '/feeds/' + req.session.user._id + '_' + randomId + '.' + type; mimetype = mime.lookup(req.files.filetoupload.name).split('/')[1]
    mv(req.files.filetoupload.path, newpath, (e) => { if (e) console.log(e) })
  }
  const newPost = new Post({ author: req.session.user._id, staticUrl: finalLocation, caption: req.body.caption || '', type: mimetype, createdAt: new Date(), onModel: req.session.user.usertype === 'user' ? 'User' : 'Company' })
  try { await newPost.save() } catch (e) { return res.status(500).render('error', { error: new Error('Failed to save post.') }) }
  var user = req.session.user.usertype === 'user' ? await User.findById(req.session.user._id).exec() : await Company.findById(req.session.user._id).exec()
  user.posts.push(newPost._id); await user.save(); res.redirect('/')
})
router.get('/delete/:id', async (req, res, next) => {
  try { await Post.findOneAndDelete({ _id: req.params.id }) } catch (error) { res.status(500).render('error', { error: new Error('Error deleting post.') }) }
  let user
  if (req.session.user.usertype === 'user') { user = await User.findById(req.session.user._id).exec() } else { user = await Company.findById(req.session.user._id).exec() }
  user.posts = _.without(user.posts, (post) => post._id.equals(req.params.id)); await user.save()
  res.redirect('/')
})
module.exports = router

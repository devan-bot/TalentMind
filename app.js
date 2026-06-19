const bodyParser = require('body-parser'); const cookieParser = require('cookie-parser'); const express = require('express'); const createError = require('http-errors'); const logger = require('morgan'); const path = require('path'); const passport = require('passport'); const session = require('express-session'); const MongoStore = require('connect-mongo')(session)
const { Company, Notification, User } = require('./models')
const { AccountRouter, ApiRouter, BotRouter, ChatRouter, ComplianceRouter, IndexRouter, NotificationRouter, PostRouter, ScheduleRouter, SourcingRouter, TeamRouter, UserRouter, VideoRouter } = require('./routes')
const app = express()
require('dotenv').config(); app.config = require('./config/app'); app.set('views', path.join(__dirname, 'views')); app.set('view engine', 'ejs')
require('./utils/passport/google'); app.set('trust proxy', 1)
const cooky = { secret: 'work hard', resave: true, expires: new Date() * 60 * 60 * 24 * 7, saveUninitialized: true, store: new MongoStore({ url: app.config.db.connectionUri }) }
app.sessionMiddleware = session(cooky)
if (process.env.NODE_ENV === 'production') { const compression = require('compression'); const minify = require('express-minify'); app.use(compression()); app.use(minify({ cache: path.join(__dirname, 'public', 'cache'), uglifyJS: true })); app.use((req, res, next) => { res.setHeader('Cache-Control', 'public, max-age=86400'); next() }) }
app.use(app.sessionMiddleware)
app.use(logger('tiny')); app.use(bodyParser.json()); app.use(bodyParser.urlencoded({ extended: false })); app.use(cookieParser())
app.use(passport.initialize())
app.use(async (req, res, next) => { res.locals.user = req.session.user ? req.session.user : false; res.locals.where = req.url; next() })
app.use(passport.initialize()); app.use(passport.session())
app.use(require('./utils/i18n'))
app.use(express.static(path.join(__dirname, 'public'), process.env.NODE_ENV === 'production' ? { maxAge: 31557600 } : {}))
app.use('/', IndexRouter); app.use('/account/', AccountRouter); app.use('/api/', ApiRouter); app.use('/bot/', BotRouter); app.use('/chat/', ChatRouter); app.use('/compliance/', ComplianceRouter); app.use('/notifications/', NotificationRouter); app.use('/post/', PostRouter); app.use('/schedule/', ScheduleRouter); app.use('/sourcing/', SourcingRouter); app.use('/team/', TeamRouter); app.use('/users/', UserRouter); app.use('/video/', VideoRouter)
app.get('/delete_notif/:id', async (req, res) => { let user; const nid = req.params.id; try { if (req.session.user.usertype === 'user') { user = await User.findById(req.session.user._id).exec() } else { user = await Company.findById(req.session.user._id).exec() } } catch (e) { console.log(e) }; if (user) { user.notifications.pull(nid); await user.save(); await Notification.findByIdAndDelete(nid).exec() }; res.redirect('/notifications') })
app.use(async (req, res, next) => {
  if (req.session.user) {
    let user
    try { if (req.session.user.usertype === 'user') { user = await User.findOne({ username: req.session.user.username }).exec() } else { user = await Company.findOne({ email: req.session.user.email }).exec() } } catch (error) { next(new Error('Could not restore User from Session.')) }
    if (user) { req.session.user = user; return next() } else { return next(new Error('Could not restore User from Session.')) }
  } else { res.redirect('/') }
})
app.use((req, res, next) => { next(createError(404)) })
app.use((error, req, res, next) => { res.locals.message = error.message; res.locals.error = req.app.get('env') === 'development' ? error : {}; res.status(error.status || 500); res.render('error') })
module.exports = app

const en = require('./en.json')

const translations = { en }

module.exports = (req, res, next) => {
  const lang = (req.query.lang || req.cookies.lang || 'en').slice(0, 5)
  const strings = translations[lang] || translations.en
  res.locals.t = (key, replacements = {}) => {
    let val = strings[key] || key
    for (const [k, v] of Object.entries(replacements)) {
      val = val.replace(new RegExp(`{${k}}`, 'g'), v)
    }
    return val
  }
  res.locals.currentLang = lang
  next()
}

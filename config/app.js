require('dotenv').config()
const dbHost = process.env.DBHOST || 'mongodb://localhost:27017/talentmind'
module.exports = {
  name: 'talentmind',
  title: 'TalentMind',
  http: { host: process.env.HOST || 'localhost', port: process.env.PORT || 80 },
  author: 'TalentMind Team',
  version: '1.0.0',
  db: { connectionUri: dbHost, params: {}, collections: ['moment', 'user', 'feeling', 'ask'] }
}

#!/usr/bin/env node
const app = require('../app'); const debug = require('debug')('talentmind:server'); const http = require('http'); const sio = require('socket.io')
const normalizePort = (val) => { const port = parseInt(val, 10); if (isNaN(port)) return val; if (port >= 0) return port; return false }
const port = normalizePort(app.config.http.port)
app.set('port', normalizePort(port))
const server = http.createServer(app)
const io = sio(server)
module.exports = io
if (process.env.NODE_ENV === 'production') { const appEnv = require('cfenv').getAppEnv(); server.listen(appEnv.port, appEnv.bind, () => { console.log('Server started on ' + appEnv.url) }) } else { server.listen(port) }
server.on('error', (error) => { if (error.syscall !== 'listen') throw error; var bind = typeof port === 'string' ? 'Pipe ' + port : 'Port ' + port; if (error.code === 'EACCES') { console.error(bind + ' requires elevated privileges'); process.exit(1) } else if (error.code === 'EADDRINUSE') { console.error(bind + ' is already in use'); process.exit(1) } else throw error })
server.on('listening', () => { const addr = server.address(); const bind = typeof addr === 'string' ? 'pipe ' + addr : 'port ' + addr.port; debug('Listening on ' + bind); console.log('\n' + app.config.name + ' is listening on http://' + app.config.http.host + ':' + addr.port + '\n') })

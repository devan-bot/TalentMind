const { red } = require('chalk'); const { sessionMiddleware } = require('../../app'); const sio = require('../../bin/www'); const { Company, Message, Room, User } = require('../../models')
const logError = (error) => { console.log(red(error)) }
sio.use((socket, next) => { sessionMiddleware(socket.request, socket.request.res, next) })
const sendMsg = async (socket, chat) => {
  const time = new Date(); let room = socket.room
  const message = new Message({ txt: chat.txt, by: socket.session.user._id, time, onModel: socket.session.user.usertype === 'user' ? 'User' : 'Company' })
  await message.save(); room.messages.push(message._id); await room.save()
  sio.to(socket.session.socket.room).emit('new msg', { txt: chat.txt, by: socket.session.user, time })
}
sio.on('connection', async (socket) => {
  const session = socket.request.session; socket.session = session; socket.join(session.socket.room)
  const room = await Room.findById(session.socket.room).populate({ path: 'messages', populate: { path: 'by' } }).exec()
  if (!room) { return socket.disconnect('unauthorized') } else { socket.room = room }
  socket.on('msg', (data) => { sendMsg(socket, data) })
})
module.exports = sio

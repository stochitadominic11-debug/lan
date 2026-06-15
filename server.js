const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET','POST'] }
});

const rooms = {};

io.on('connection', (socket) => {
  console.log('Giocatore connesso:', socket.id);

  socket.on('create-room', ({ playerName, platform }) => {
    const code = Math.random().toString(36).substr(2,6).toUpperCase();
    rooms[code] = {
      host: socket.id,
      players: [{ id: socket.id, name: playerName, platform }]
    };
    socket.join(code);
    socket.emit('room-created', { code, players: rooms[code].players });
    console.log('Stanza creata:', code);
  });

  socket.on('join-room', ({ code, playerName, platform }) => {
    const room = rooms[code];
    if (!room) { socket.emit('error', 'Stanza non trovata'); return; }
    room.players.push({ id: socket.id, name: playerName, platform });
    socket.join(code);
    io.to(code).emit('player-joined', { players: room.players });
    console.log(playerName, 'entrato in stanza', code);
  });

  socket.on('launch-game', ({ code, game }) => {
    io.to(code).emit('game-launching', { game });
  });

  socket.on('disconnect', () => {
    for (const code in rooms) {
      const room = rooms[code];
      room.players = room.players.filter(p => p.id !== socket.id);
      if (room.players.length === 0) { delete rooms[code]; }
      else { io.to(code).emit('player-left', { players: room.players }); }
    }
    console.log('Giocatore disconnesso:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('Server avviato su porta', PORT));
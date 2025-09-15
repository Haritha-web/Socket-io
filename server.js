// server.js
import express from 'express';
import http from 'http';
import { Server as IOServer } from 'socket.io';
import dotenv from 'dotenv';
import cors from 'cors';

import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import roomRoutes from './routes/roomRoutes.js';
import socketHandler from './sockets/index.js';
import jwt from 'jsonwebtoken';

dotenv.config();
const app = express();
connectDB();

app.use(cors());
app.use(express.json());

// routes
app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);

// start http + socket.io
const server = http.createServer(app);
const io = new IOServer(server, {
  cors: { origin: 'http://localhost:3000', methods: ['GET', 'POST'] }
});

// Socket.IO auth middleware: requires token in handshake: auth: { token }
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication error: no token'));
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // attach user info to socket
    socket.user = { id: decoded.id, name: decoded.name, email: decoded.email };
    return next();
  } catch (err) {
    console.error('Socket auth error', err);
    return next(new Error('Authentication error: invalid token'));
  }
});

// wire handler
io.on('connection', (socket) => {
  console.log('Socket connected', socket.id, 'userId:', socket.user?.id);
  socketHandler(io, socket);
});

// start server
const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`Server listening on ${PORT}`));

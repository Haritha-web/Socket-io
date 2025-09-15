// socketHandler.js
import Room from '../models/Room.js';
import Message from '../models/Message.js';

const onlineUsers = new Map(); // userId -> socketId

export default function socketHandler(io, socket) {
  const user = socket.user; // { id, name, email }

  // ===============================
  // REGISTER ONLINE USER
  // ===============================
  onlineUsers.set(user.id, socket.id);
  console.log("User connected:", user.name, user.id, "socket:", socket.id);

  // ===============================
  // JOIN ROOM
  // ===============================
  socket.on("join-room", async ({ roomId, name, mode }) => {
    const room = await Room.findById(roomId);
    if (!room) return;

    let participant = room.participants.find(p => String(p.user) === String(user.id));
    if (participant) {
      participant.socketId = socket.id;
    } else {
      participant = {
        user: user.id,
        name,
        socketId: socket.id,
        mode,
        mic: true,
        cam: mode === "video"
      };
      room.participants.push(participant);
      socket.to(roomId).emit("user-joined", participant);
    }

    await room.save();
    socket.join(roomId);

    io.to(roomId).emit("participants-updated", room.participants);
    socket.emit("joined-success", { roomId, participants: room.participants });
  });

  // ===============================
  // START CALL
  // ===============================
  socket.on("start-call", async ({ roomId, type, participantId }) => {
    const targetSocketId = onlineUsers.get(participantId);

    if (targetSocketId) {
      io.to(targetSocketId).emit("incoming-call", {
        roomId,
        caller: { id: user.id, name: user.name },
        type,
        callerSocketId: socket.id
      });
    } else {
      console.warn("Target user not online:", participantId);
    }
  });

  // ===============================
  // CALL ACCEPTED / REJECTED / ENDED
  // ===============================
  socket.on("call-accepted", ({ roomId, callerSocketId, type }) => {
    if (callerSocketId) {
      io.to(callerSocketId).emit("call-accepted", {
        roomId,
        acceptedBy: { id: user.id, name: user.name },
        type
      });
    }
    io.to(roomId).emit("call-started", {
      roomId,
      startedBy: { id: user.id, name: user.name },
      type
    });
  });

  socket.on("call-rejected", ({ roomId, from }) => {
    io.to(roomId).emit("call-rejected", { roomId, from, rejectedBy: { id: user.id, name: user.name } });
  });

  socket.on("end-call", ({ roomId }) => {
    io.to(roomId).emit("call-ended", {
      roomId,
      endedBy: { id: user.id, name: user.name },
    });
  });

  // ... (keep your signaling, chat, toggle-media handlers as is) ...

  // ===============================
  // LEAVE / DISCONNECT
  // ===============================
  const handleLeave = async () => {
    try {
      onlineUsers.delete(user.id); // ✅ remove from global map
      await Room.updateMany(
        { 'participants.socketId': socket.id },
        { $pull: { participants: { socketId: socket.id } } }
      );
      const rooms = Array.from(socket.rooms).filter(r => r !== socket.id);
      for (const roomId of rooms) {
        socket.to(roomId).emit('user-left', { socketId: socket.id, userId: user.id });
      }
      socket.leaveAll();
    } catch (err) {
      console.error('handleLeave error', err);
    }
  };

  socket.on('leave-room', async ({ roomId }) => {
    await Room.updateOne(
      { _id: roomId },
      { $pull: { participants: { socketId: socket.id } } }
    );
    socket.leave(roomId);
    socket.to(roomId).emit('user-left', { socketId: socket.id, userId: user.id });
  });

  socket.on('disconnect', async (reason) => {
    console.log('socket disconnect', socket.id, reason);
    await handleLeave();
  });
}

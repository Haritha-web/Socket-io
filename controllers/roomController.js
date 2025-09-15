import Room from '../models/Room.js';
import Message from '../models/Message.js';
import CallHistory from '../models/CallHistory.js';

/**
 * Create a new room
 */
const createRoom = async (req, res) => {
  try {
    const { name, type = "group" } = req.body;

    if (!name) return res.status(400).json({ success: false, message: "Room name required" });

    if (!["group", "private"].includes(type)) {
      return res.status(400).json({ success: false, message: "Invalid room type" });
    }

    const existing = await Room.findOne({ name });
    if (existing) return res.status(400).json({ success: false, message: "Room name already exists" });

    const room = await Room.create({
      name,
      type,
      createdBy: req.user.id
    });

    return res.status(201).json({ success: true, room });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * List all rooms
 */
const listRooms = async (req, res) => {
  try {
    const rooms = await Room.find().select('-participants').sort({ createdAt: -1 });
    return res.json({ success: true, rooms });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * Send message to a room
 */
const sendMessage = async (req, res) => {
  try {
    const { roomId } = req.params;
    const { content, receiverId, type = "text" } = req.body;

    if (!content) {
      return res.status(400).json({ success: false, message: 'Content required' });
    }

    const messageData = {
      room: roomId,
      sender: req.user.id,
      content,
      type
    };

    if (receiverId) {
      messageData.receiver = receiverId; // ✅ for 1-1 chat
    }

    const message = await Message.create(messageData);

    return res.status(201).json({ success: true, message });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * Get messages of a room
 */
const getMessages = async (req, res) => {
  try {
    const { roomId } = req.params;
    const messages = await Message.find({ room: roomId })
      .populate('sender', 'name email')
      .populate('receiver', 'name email')
      .sort({ createdAt: 1 });

    return res.json({ success: true, messages });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * Join a room
 */
const joinRoom = async (req, res) => {
  try {
    const { roomId } = req.params;

    const room = await Room.findById(roomId);
    if (!room) return res.status(404).json({ success: false, message: "Room not found" });

    const alreadyJoined = room.participants.some(
      (p) => p.user?.toString() === req.user.id
    );
    if (!alreadyJoined) {
    }

    return res.json({
      success: true,
      message: "Ready to join via socket",
      room
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// Leave Room
const leaveRoom = async (req, res) => {
  try {
    const { roomId } = req.params;

    const room = await Room.findById(roomId);
    if (!room) return res.status(404).json({ success: false, message: "Room not found" });

    const beforeCount = room.participants.length;
    room.participants = room.participants.filter(
      (p) => p.user?.toString() !== req.user.id
    );

    if (beforeCount === room.participants.length) {
      return res.status(400).json({ success: false, message: "User not in room" });
    }

    await room.save();

    return res.json({
      success: true,
      message: "Left room successfully",
      room,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// PATCH /rooms/:roomId/participants/toggle
const toggleMedia = async (req, res) => {
  const { roomId } = req.params;
  const { mic, cam } = req.body;

  const room = await Room.findById(roomId);
  if (!room) return res.status(404).json({ success: false, message: "Room not found" });

  const participant = room.participants.find(p => p.user.toString() === req.user.id);
  if (!participant) return res.status(404).json({ success: false, message: "Not in room" });

  if (mic !== undefined) participant.mic = mic;
  if (cam !== undefined) participant.cam = cam;

  await room.save();
  return res.json({ success: true, room });
};

// POST /calls/start
const startCall = async (req, res) => {
  try {
    const { roomId, calleeId, type } = req.body;

    if (!["audio", "video"].includes(type)) {
      return res.status(400).json({ success: false, message: "Invalid call type" });
    }

    const room = await Room.findById(roomId);
    if (!room) {
      return res.status(404).json({ success: false, message: "Room not found" });
    }

    const call = await CallHistory.create({
      room: roomId,
      caller: req.user.id,
      callee: calleeId || null,
      type,
      status: "answered",
      participants: room.participants.map(p => ({
        user: p.user,
        name: p.name,
        mode: p.mode,
        mic: p.mic,
        cam: p.cam
      }))
    });

    return res.status(201).json({ success: true, call });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// PATCH /calls/:id/end
const endCall = async (req, res) => {
  try {
    const { id } = req.params;

    const call = await CallHistory.findById(id);
    if (!call) return res.status(404).json({ success: false, message: "Call not found" });

    call.status = "ended";
    call.endedAt = new Date();

    await call.save();

    return res.json({ success: true, call });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// GET /calls/my
const getMyCalls = async (req, res) => {
  try {
    const userId = req.user.id;

    const calls = await CallHistory.find({
      $or: [{ caller: userId }, { callee: userId }, { "participants.user": userId }]
    })
      .populate("caller", "name email")
      .populate("callee", "name email")
      .populate("participants.user", "name email")
      .populate("room", "name type")
      .sort({ startedAt: -1 });

    return res.json({ success: true, calls });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export {
    createRoom,
    listRooms,
    sendMessage,
    getMessages,
    joinRoom,
    leaveRoom,
    toggleMedia,
    startCall,
    endCall,
    getMyCalls
}

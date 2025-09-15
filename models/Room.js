// models/Room.js
import mongoose from 'mongoose';

const participantSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  name: String,
  socketId: String,
  mic: { type: Boolean, default: true },
  cam: { type: Boolean, default: true },
  mode: { type: String, enum: ["audio", "video"], default: "audio" }
});

const roomSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  type: { type: String, enum: ['group', 'private'], default: 'group' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  participants: [participantSchema],
  createdAt: { type: Date, default: Date.now }
});
export default mongoose.model('Room', roomSchema);
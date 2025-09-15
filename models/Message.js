// models/Message.js
import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  receiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // optional for private messages
  content: { type: String },
  // you can extend type for files, system messages, etc.
  type: { type: String, enum: ['text', 'file', 'system'], default: 'text' },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Message', messageSchema);

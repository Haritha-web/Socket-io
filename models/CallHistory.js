// models/CallHistory.js
import mongoose from "mongoose";

const CallHistorySchema = new mongoose.Schema({
  room: { type: mongoose.Schema.Types.ObjectId, ref: "Room", required: true },
  caller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  callee: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // for 1-1 calls
  participants: [
    {
      user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      name: String,
      mode: { type: String, enum: ["audio", "video"] },
      mic: { type: Boolean, default: true },
      cam: { type: Boolean, default: false }
    }
  ],
  type: { type: String, enum: ["audio", "video"], required: true },
  status: { type: String, enum: ["ringing", "missed", "answered", "declined", "ended"], default: "ringing" },
  startedAt: { type: Date },
  endedAt: { type: Date },
  duration: { type: Number, default: 0 }
});
export default mongoose.model("CallHistory", CallHistorySchema);
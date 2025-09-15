import express from 'express';
import { verifyToken } from '../middleware/authMiddleware.js';
import {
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
} from '../controllers/roomController.js';

const router = express.Router();

// Room routes
router.post('/create', verifyToken, createRoom);
router.get('/', verifyToken, listRooms);
router.post('/messages/:roomId', verifyToken, sendMessage);
router.get('/:roomId/messages', verifyToken, getMessages);
router.post('/:roomId/join', verifyToken, joinRoom);
router.post('/leave/:roomId', verifyToken, leaveRoom);
router.patch('/toggle/:roomId', verifyToken, toggleMedia);

router.post('/calls/start', verifyToken, startCall);
router.patch('/calls/:id/end', verifyToken, endCall);
router.get('/calls/my', verifyToken, getMyCalls);

export default router;

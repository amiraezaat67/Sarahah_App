import { Router } from "express";
import * as services from './Services/message.service.js'
const router = Router();

router.post('/send/:receiverId' , services.sendMessageService)
router.get('/' , services.getMessagesService)

export default router;

// src/routes/agentRoutes.ts
import express from 'express';
import { runAgent } from '../controllers/agent.controller';
const router = express.Router();

router.post('/run', runAgent);

export default router;

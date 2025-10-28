// src/routes/task.routes.ts
import { Router } from "express";
import { createTask, listTasks, getTask, updateTask, deleteTask } from "../controllers/task.controller";
import { authenticate } from "../middleware/auth";
import { requireRole } from "../middleware/rbac";

const router = Router();

router.get("/", authenticate, listTasks);
router.post("/", authenticate, createTask);
router.get("/:id", authenticate, getTask);

// admin-only update/delete
router.put("/:id", authenticate, requireRole("admin"), updateTask);
router.delete("/:id", authenticate, requireRole("admin"), deleteTask);

export default router;

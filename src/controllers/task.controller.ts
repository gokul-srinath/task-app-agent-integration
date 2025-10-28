// src/controllers/task.controller.ts
import { Request, Response } from "express";
import { AuthRequest } from "../middleware/auth";
import TaskService from "../service/task.service";

export const createTask = async (req: AuthRequest, res: Response) => {
  try {
    const { title, description, dueDate } = req.body;
    const ownerId = req.user?.id ?? null;
    const task = await TaskService.createTask({ title, description, dueDate, ownerId });
    return res.status(201).json(task);
  } catch (err) {
    console.error("createTask error", err);
    return res.status(500).json({ message: "Server error" });
  }
};

export const listTasks = async (_req: Request, res: Response) => {
  try {
    const tasks = await TaskService.listTasks();
    return res.json(tasks);
  } catch (err) {
    console.error("listTasks error", err);
    return res.status(500).json({ message: "Server error" });
  }
};

export const getTask = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const task = await TaskService.getTaskById(id);
    if (!task) return res.status(404).json({ message: "Not found" });
    return res.json(task);
  } catch (err) {
    console.error("getTask error", err);
    return res.status(500).json({ message: "Server error" });
  }
};

export const updateTask = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const updates = req.body;
    const task = await TaskService.updateTask(id, updates);
    if (!task) return res.status(404).json({ message: "Not found" });
    return res.json(task);
  } catch (err) {
    console.error("updateTask error", err);
    return res.status(500).json({ message: "Server error" });
  }
};

export const deleteTask = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    await TaskService.deleteTask(id);
    return res.status(204).send();
  } catch (err) {
    console.error("deleteTask error", err);
    return res.status(500).json({ message: "Server error" });
  }
};

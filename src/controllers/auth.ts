// src/controllers/auth.controller.ts
import { Request, Response } from "express";
import AuthService from "../service/auth.service";

export const login = async (req: Request, res: Response) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ message: "username & password required" });

  try {
    const result = await AuthService.login(username, password);
    if (!result) return res.status(401).json({ message: "Invalid credentials" });

    return res.json(result);
  } catch (err) {
    console.error("login error", err);
    return res.status(500).json({ message: "Server error" });
  }
};

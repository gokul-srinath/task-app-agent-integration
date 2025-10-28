// src/middleware/auth.ts
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import AuthService from "../service/auth.service";

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || "supersecret";

export interface AuthRequest extends Request {
  user?: {
    id: number;
    username: string;
    email?: string;
    roles?: string[];
  };
}

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ message: "Authorization header missing" });
  const parts = header.split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer") return res.status(401).json({ message: "Invalid authorization header" });
  const token = parts[1];

  try {
    const payload = jwt.verify(token, JWT_SECRET) as any;

    // payload contains roles (from login). If you prefer to get fresh roles from DB:
    // const fresh = await AuthService.getUserWithRoles(payload.id);
    // req.user = fresh;

    req.user = {
      id: payload.id,
      username: payload.username,
      email: payload.email,
      roles: payload.roles || []
    };

    return next();
  } catch (err) {
    console.error("authenticate error", err);
    return res.status(401).json({ message: "Invalid token" });
  }
};

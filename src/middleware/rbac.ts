// src/middleware/role.ts
import { Response, NextFunction } from "express";
import { AuthRequest } from "./auth";

export const requireRole = (roleName: string) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const user = req.user;
    if (!user) return res.status(401).json({ message: "Unauthorized" });
    if ((user.roles || []).includes(roleName)) return next();
    return res.status(403).json({ message: "Forbidden - insufficient role" });
  };
};

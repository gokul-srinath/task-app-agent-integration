// src/services/auth.service.ts
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import User from "../models/User";
import UserRole from "../models/UserRole";
import Role from "../models/Role";

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || "supersecret";
const JWT_EXPIRES_IN = Number(process.env.JWT_EXPIRES_IN || 3600);

export interface AuthPayload {
  id: number;
  username: string;
  email?: string;
  roles: string[];
}

export default class AuthService {
  static async login(username: string, password: string) {
    // find user by username (use model)
    const user = await User.findOne({ where: { username } });
    if (!user) return null;

    const match = await bcrypt.compare(password, user.getDataValue("password"));
    if (!match) return null;

    // fetch roles via join using models (no raw queries)
    const userRoles = await UserRole.findAll({ where: { userId: user.id } });
    const roleIds = userRoles.map((r) => r.roleId);
    const roles = (await Role.findAll({ where: { id: roleIds } })).map((r) => r.getDataValue("name"));

    const payload: AuthPayload = {
      id: user.id,
      username: user.getDataValue("username"),
      email: user.getDataValue("email"),
      roles
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    // return token and sanitized user info
    return { token, user: { id: user.id, username: user.username, email: user.email, roles } };
  }

  // optionally: a method to fetch fresh roles for a user (used by middleware if you want re-check)
  static async getUserWithRoles(userId: number) {
    const user = await User.findByPk(userId);
    if (!user) return null;
    const userRoles = await UserRole.findAll({ where: { userId } });
    const roleIds = userRoles.map((r) => r.roleId);
    const roles = (await Role.findAll({ where: { id: roleIds } })).map((r) => r.name);
    return { id: user.id, username: user.username, email: user.email, roles };
  }
}

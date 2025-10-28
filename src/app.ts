// src/app.ts
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.routes";
import taskRoutes from "./routes/task.route";
import agentRoutes from "./routes/agent.routes";
import { authenticate } from "./middleware/auth";

dotenv.config();

const app = express();

// === Middleware ===
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// === Routes ===
app.use("/auth", authRoutes);
app.use("/tasks", taskRoutes);
// in your main app.ts

app.use('/agent', authenticate, agentRoutes);


// === Health check ===
app.get("/", (_req, res) => {
  res.send("Task App API is running!");
});

// === 404 handler ===
app.use((_req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// === Error handler ===
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("Unexpected Error:", err);
  res.status(500).json({ message: "Internal Server Error" });
});

export default app;

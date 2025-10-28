// src/server.ts
import dotenv from "dotenv";
import app from "./app";
import sequelize from "./db/connection";

dotenv.config();

const PORT = process.env.PORT || 3000;

// === Start server ===
(async () => {
  try {
    console.log("🟢 Connecting to database...");
    await sequelize.authenticate();
    console.log("✅ Database connected successfully");

    app.listen(PORT, () => {
      console.log(`🚀 Server is running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("❌ Failed to start server:", err);
    process.exit(1);
  }
})();

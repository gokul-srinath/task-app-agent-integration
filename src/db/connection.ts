// src/db/connection.ts
import { Sequelize } from "sequelize";
import * as dotenv from "dotenv";

dotenv.config();

const sequelize = new Sequelize(
  process.env.DB_NAME || "tasks",
  process.env.DB_USER || "root",
  process.env.DB_PASSWORD || "",
  {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    dialect: "mysql",
    logging: false, // disable SQL logging (set true for debugging)
    define: {
      timestamps: true, // adds createdAt and updatedAt automatically
      underscored: false // use camelCase columns if false, snake_case if true
    }
  }
);

export default sequelize;

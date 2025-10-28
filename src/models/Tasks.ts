import { Model, DataTypes } from "sequelize";
import sequelize from "../db/connection";
import User from "./User";


class Task extends Model {
  public id!: number;
  public title!: string;
  public description?: string;
  public status!: string;
  public ownerId?: number;
  public createdAt!: Date;
  public updatedAt!: Date;
}

Task.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      allowNull: false,
      primaryKey: true
    },
    title: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    status: {
      type: DataTypes.ENUM("pending", "in_progress", "completed"),
      allowNull: false,
      defaultValue: "pending"
    },
    ownerId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      references: { model: "Users", key: "id" },
      onDelete: "SET NULL"
    }
  },
  {
    sequelize,
    modelName: "Task",
    tableName: "Tasks"
  }
);

// optional association
Task.belongsTo(User, { foreignKey: "ownerId", as: "owner" });
User.hasMany(Task, { foreignKey: "ownerId", as: "tasks" });

export default Task;

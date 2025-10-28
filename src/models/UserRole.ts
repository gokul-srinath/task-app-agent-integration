import { Model, DataTypes } from "sequelize";
import sequelize from "../db/connection";
import User from "./User";
import Role from "./Role";

class UserRole extends Model {
  public id!: number;
  public userId!: number;
  public roleId!: number;
}

UserRole.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    userId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      references: { model: "Users", key: "id" },
      onDelete: "CASCADE"
    },
    roleId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      references: { model: "Roles", key: "id" },
      onDelete: "CASCADE"
    }
  },
  { sequelize, modelName: "UserRole", tableName: "UserRoles" }
);

// optional associations
User.belongsToMany(Role, { through: UserRole, foreignKey: "userId" });
Role.belongsToMany(User, { through: UserRole, foreignKey: "roleId" });

export default UserRole;

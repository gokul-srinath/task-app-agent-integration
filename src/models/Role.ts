import { Model, DataTypes } from "sequelize";
import sequelize from "../db/connection";

class Role extends Model {
  public id!: number;
  public name!: string;
}

Role.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(50), allowNull: false, unique: true }
  },
  { sequelize, modelName: "Role", tableName: "Roles" }
);

export default Role;

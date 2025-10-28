// src/models/AuditLog.ts
import { Model, DataTypes } from 'sequelize';
import sequelize from '../db/connection';

class AuditLog extends Model {
  public id!: number;
  public user_id?: number | null;
  public type!: string;
  public payload?: any;
  public readonly created_at!: Date;
}

AuditLog.init({
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  type: { type: DataTypes.STRING(64), allowNull: false },
  payload: { type: DataTypes.JSON, allowNull: true },
  created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, {
  sequelize,
  tableName: 'audit_logs',
  timestamps: false
});

export default AuditLog;

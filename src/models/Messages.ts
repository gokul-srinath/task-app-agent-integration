// src/models/Message.ts
import { Model, DataTypes, Optional } from 'sequelize';
import sequelize from '../db/connection';

export type MessageRole = 'user' | 'assistant' | 'system' | 'tool';

interface MessageAttributes {
  id: number;
  user_id: number;
  role: MessageRole;
  content: string;
  tokens_estimate?: number | null;
  created_at?: Date;
  updated_at?: Date;
}

type MessageCreationAttributes = Optional<MessageAttributes, 'id' | 'tokens_estimate' | 'created_at' | 'updated_at'>;

class Message extends Model<MessageAttributes, MessageCreationAttributes> implements MessageAttributes {
  public id!: number;
  public user_id!: number;
  public role!: MessageRole;
  public content!: string;
  public tokens_estimate?: number | null;
  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

Message.init({
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  role: { type: DataTypes.ENUM('user','assistant','system','tool'), allowNull: false },
  content: { type: DataTypes.TEXT('long'), allowNull: false },
  tokens_estimate: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, {
  sequelize,
  tableName: 'messages',
  timestamps: false
});

export default Message;

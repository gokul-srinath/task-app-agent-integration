import { QueryInterface, DataTypes } from "sequelize";

// migrations/20251028-create-messages.ts
module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.createTable("messages", {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        comment: "FK to users table",
      },
      role: {
        type: DataTypes.ENUM("user", "assistant", "system", "tool"),
        allowNull: false,
      },
      content: { type: DataTypes.TEXT("long"), allowNull: false },
      tokens_estimate: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      updated_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    });
  },

  down: async (queryInterface: QueryInterface) => {
    // Drop enum first on some dialects: Sequelize usually handles it.
    await queryInterface.dropTable("messages");
  },
};

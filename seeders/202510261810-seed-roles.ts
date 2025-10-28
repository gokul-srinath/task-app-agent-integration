import { QueryInterface } from "sequelize";

export = {
  async up(queryInterface: QueryInterface) {
    await queryInterface.bulkInsert("Roles", [
      { name: "admin", createdAt: new Date(), updatedAt: new Date() },
      { name: "user", createdAt: new Date(), updatedAt: new Date() }
    ]);
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.bulkDelete("Roles", {}, {});
  }
};

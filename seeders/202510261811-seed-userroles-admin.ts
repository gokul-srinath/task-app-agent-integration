import { QueryInterface } from "sequelize";
import bcrypt from "bcrypt";
import dotenv from "dotenv";

dotenv.config();

export = {
  async up(queryInterface: QueryInterface) {
    const rounds = Number(process.env.BCRYPT_SALT_ROUNDS || 10);
    const password = await bcrypt.hash("admin123", rounds);

    // insert admin user
    await queryInterface.bulkInsert("Users", [
      {
        username: "admin",
        email: "admin@example.com",
        password,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ]);

    // find inserted user and role
    const [user]: any = await queryInterface.sequelize.query(
      `SELECT id FROM Users WHERE username='admin' LIMIT 1;`
    );
    const [role]: any = await queryInterface.sequelize.query(
      `SELECT id FROM Roles WHERE name='admin' LIMIT 1;`
    );

    if (user[0] && role[0]) {
      await queryInterface.bulkInsert("UserRoles", [
        {
          userId: user[0].id,
          roleId: role[0].id,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ]);
    }
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.bulkDelete("UserRoles", {}, {});
    await queryInterface.bulkDelete("Users", { username: "admin" }, {});
  }
};

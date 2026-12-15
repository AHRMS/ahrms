const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

(async () => {
  const email = "punithhs1995@gmail.com";
  const passwordHash = await bcrypt.hash("Ashwija@2026", 10);
  await prisma.adminUser.upsert({
    where: { email },
    update: { passwordHash, active: true },
    create: { name: "Admin", email, passwordHash, role: "admin", active: true },
  });
  console.log("Admin ready");
  await prisma.$disconnect();
})();
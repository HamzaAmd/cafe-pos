import { PrismaClient } from '@prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import 'dotenv/config';

const adapter = new PrismaLibSql({
  url: `file:${process.env.DATABASE_URL?.replace('file:', '') || '../../data/pos.sqlite'}`,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin user
  const admin = await prisma.user.create({
    data: {
      name: 'Admin',
      pin: '0000',
      role: 'admin',
    },
  });
  console.log('✓ Admin user created');

  // Create categories
  const cafe = await prisma.category.create({
    data: { name: 'Café', sort: 1 },
  });

  const boissons = await prisma.category.create({
    data: { name: 'Boissons', sort: 2 },
  });

  const snacks = await prisma.category.create({
    data: { name: 'Snacks', sort: 3 },
  });
  console.log('✓ Categories created');

  // Create sample products
  await prisma.product.createMany({
    data: [
      // Café
      { name: 'Espresso', price: 2.5, categoryId: cafe.id, active: true },
      { name: 'Cappuccino', price: 3.5, categoryId: cafe.id, active: true },
      { name: 'Café Latte', price: 4.0, categoryId: cafe.id, active: true },
      { name: 'Americano', price: 3.0, categoryId: cafe.id, active: true },

      // Boissons
      { name: 'Coca-Cola', price: 2.5, categoryId: boissons.id, active: true },
      { name: 'Eau Minérale', price: 1.5, categoryId: boissons.id, active: true },
      { name: 'Jus d\'Orange', price: 3.0, categoryId: boissons.id, active: true },
      { name: 'Thé Glacé', price: 2.5, categoryId: boissons.id, active: true },

      // Snacks
      { name: 'Croissant', price: 2.0, categoryId: snacks.id, active: true },
      { name: 'Pain au Chocolat', price: 2.5, categoryId: snacks.id, active: true },
      { name: 'Sandwich Jambon', price: 5.5, categoryId: snacks.id, active: true },
      { name: 'Salade César', price: 7.5, categoryId: snacks.id, active: true },
    ],
  });
  console.log('✓ Products created');

  // Create tables - 8 Salle, 4 Terrasse
  const tables: { name: string; area: string; active: boolean }[] = [];

  // Salle tables
  for (let i = 1; i <= 8; i++) {
    tables.push({
      name: `Table ${i}`,
      area: 'Salle',
      active: true,
    });
  }

  // Terrasse tables
  for (let i = 9; i <= 12; i++) {
    tables.push({
      name: `Table ${i}`,
      area: 'Terrasse',
      active: true,
    });
  }

  await prisma.table.createMany({ data: tables });
  console.log('✓ Tables created (8 Salle, 4 Terrasse)');

  console.log('✅ Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

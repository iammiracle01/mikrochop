import { prisma } from './../src/client';
import * as argon2 from 'argon2';

// ─── helpers ────────────────────────────────────────────────────────────────

async function hashPassword(plain: string) {
  return argon2.hash(plain, { type: argon2.argon2id, memoryCost: 65536, timeCost: 3, parallelism: 4 });
}

function slug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

// ─── data ───────────────────────────────────────────────────────────────────

const TENANTS = [
  { name: 'The Chop House',       type: 'RESTAURANT'    as const, city: 'Lagos',        desc: 'Authentic Nigerian cuisine in the heart of Lagos.' },
  { name: 'Naija Bites Cafe',     type: 'CAFE'          as const, city: 'Abuja',        desc: 'Street-inspired fusion bites and premium coffee.' },
  { name: 'Golden Crumbs Bakery', type: 'BAKERY'        as const, city: 'Lagos',        desc: 'Fresh-baked pastries and artisanal bread daily.' },
  { name: 'Pepper Soup Palace',   type: 'RESTAURANT'    as const, city: 'Port Harcourt',desc: 'The finest pepper soup in the Niger Delta.' },
  { name: 'Abuja Grill And Bar',  type: 'BAR'           as const, city: 'Abuja',        desc: 'Grilled meats and cold drinks under the stars.' },
  { name: 'Suya Station',         type: 'FOOD_TRUCK'    as const, city: 'Kano',         desc: 'Kano favourite roadside suya experience on wheels.' },
  { name: 'Cloud Kitchen NG',     type: 'CLOUD_KITCHEN' as const, city: 'Lagos',        desc: 'Delivery-only kitchen serving multiple brands.' },
  { name: 'Mama Put Kitchen',     type: 'CATERING'      as const, city: 'Ibadan',       desc: 'Home-style cooking for events and daily meals.' },
  { name: 'The Jollof Republic',  type: 'RESTAURANT'    as const, city: 'Lagos',        desc: 'We take the jollof wars seriously.' },
  { name: 'Buka By The Beach',    type: 'RESTAURANT'    as const, city: 'Calabar',      desc: 'Fresh seafood buka on Victoria Island Calabar.' },
];

const CATEGORIES = [
  { name: 'Mains',       icon: '🍽️' },
  { name: 'Small Chops', icon: '🍢' },
  { name: 'Soups',       icon: '🍲' },
  { name: 'Rice Dishes', icon: '🍚' },
  { name: 'Drinks',      icon: '🥤' },
  { name: 'Pastries',    icon: '🥐' },
  { name: 'Grill',       icon: '🔥' },
  { name: 'Desserts',    icon: '🍮' },
];

const PRODUCT_TEMPLATES = [
  { name: 'Jollof Rice',           price: 2500, cat: 'Rice Dishes', prepTime: 15, calories: 520, spice: 2, veg: false, halal: true  },
  { name: 'Fried Rice And Chicken',price: 3200, cat: 'Mains',       prepTime: 20, calories: 680, spice: 1, veg: false, halal: true  },
  { name: 'Egusi Soup',            price: 2800, cat: 'Soups',       prepTime: 25, calories: 450, spice: 2, veg: false, halal: true  },
  { name: 'Pepper Soup Catfish',   price: 3500, cat: 'Soups',       prepTime: 30, calories: 320, spice: 4, veg: false, halal: true  },
  { name: 'Suya 300g',             price: 2000, cat: 'Grill',       prepTime: 20, calories: 410, spice: 3, veg: false, halal: true  },
  { name: 'Puff Puff 6 Pieces',    price:  800, cat: 'Small Chops', prepTime:  8, calories: 290, spice: 0, veg: true,  halal: true  },
  { name: 'Chapman',               price:  900, cat: 'Drinks',      prepTime:  3, calories: 180, spice: 0, veg: true,  halal: true  },
  { name: 'Zobo Drink',            price:  600, cat: 'Drinks',      prepTime:  2, calories: 120, spice: 0, veg: true,  halal: true  },
  { name: 'Chin Chin 200g',        price:  700, cat: 'Pastries',    prepTime:  0, calories: 340, spice: 0, veg: true,  halal: true  },
  { name: 'Boli And Fish',         price: 1800, cat: 'Mains',       prepTime: 15, calories: 380, spice: 1, veg: false, halal: true  },
  { name: 'Moi Moi',               price: 1000, cat: 'Mains',       prepTime: 20, calories: 260, spice: 1, veg: true,  halal: true  },
  { name: 'Akara 5 Pieces',        price:  600, cat: 'Small Chops', prepTime: 10, calories: 210, spice: 1, veg: true,  halal: true  },
];

const INGREDIENT_TEMPLATES = [
  { name: 'Tomatoes',       unit: 'KG'   as const, stock: 50,  min: 10, cost: 500  },
  { name: 'Palm Oil',       unit: 'L'    as const, stock: 30,  min: 5,  cost: 1200 },
  { name: 'Onions',         unit: 'KG'   as const, stock: 40,  min: 8,  cost: 400  },
  { name: 'Scotch Bonnet',  unit: 'KG'   as const, stock: 15,  min: 3,  cost: 800  },
  { name: 'Egusi Ground',   unit: 'KG'   as const, stock: 20,  min: 4,  cost: 1800 },
  { name: 'Rice Local',     unit: 'KG'   as const, stock: 100, min: 20, cost: 900  },
  { name: 'Catfish',        unit: 'KG'   as const, stock: 25,  min: 5,  cost: 3500 },
  { name: 'Beef',           unit: 'KG'   as const, stock: 30,  min: 6,  cost: 4500 },
  { name: 'Groundnut Oil',  unit: 'L'    as const, stock: 20,  min: 4,  cost: 1500 },
  { name: 'Salt',           unit: 'KG'   as const, stock: 10,  min: 2,  cost: 200  },
];

const STAFF_ROLES: Array<{ role: 'ADMIN' | 'MANAGER' | 'CASHIER' | 'KITCHEN' | 'STAFF'; position: string }> = [
  { role: 'ADMIN',   position: 'Operations Manager' },
  { role: 'MANAGER', position: 'Floor Manager'      },
  { role: 'CASHIER', position: 'Cashier'            },
  { role: 'KITCHEN', position: 'Head Chef'          },
  { role: 'STAFF',   position: 'Waiter'             },
];

const CUSTOMER_NAMES = [
  { first: 'Chukwuemeka', last: 'Okafor'  },
  { first: 'Aisha',       last: 'Bello'   },
  { first: 'Tunde',       last: 'Adeyemi' },
  { first: 'Ngozi',       last: 'Eze'     },
  { first: 'Yusuf',       last: 'Garba'   },
  { first: 'Funke',       last: 'Adeleke' },
  { first: 'Emeka',       last: 'Nwosu'   },
  { first: 'Halima',      last: 'Ibrahim' },
  { first: 'Seun',        last: 'Olawale' },
  { first: 'Amara',       last: 'Obi'     },
];

// ─── main ────────────────────────────────────────────────────────────────────

async function main() {
  console.log('🌱 Seeding MikroChop database...\n');

  const pw = await hashPassword('Password123!');

  // ── 1. Super admin ──────────────────────────────────────────────────────
  console.log('👤 Super admin...');
  const superAdmin = await prisma.user.upsert({
    where: { email: 'admin@mikrochop.com' },
    update: {},
    create: {
      email: 'admin@mikrochop.com', passwordHash: pw,
      firstName: 'Super', lastName: 'Admin', username: 'superadmin',
      emailVerified: true, role: 'ADMIN', status: 'ACTIVE', provider: 'LOCAL',
      adminProfile: { create: { adminRole: 'SUPER_ADMIN', title: 'Platform Administrator', isActive: true } },
    },
  });
  void superAdmin;

  // ── 2. Platform users (marketplace customers) ───────────────────────────
  console.log('👥 Platform users...');
  const users: { id: string; firstName: string; lastName: string | null; email: string | null }[] = [];
  for (const [i, c] of CUSTOMER_NAMES.entries()) {
    const email = `${c.first.toLowerCase()}.${c.last.toLowerCase()}@example.com`;
    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email, passwordHash: pw,
        firstName: c.first, lastName: c.last,
        username: `${c.first.toLowerCase()}${i + 1}`,
        emailVerified: true, role: 'USER', status: 'ACTIVE', provider: 'LOCAL',
      },
    });
    users.push(user);
  }

  // ── 3. Tenant owners ───────────────────────────────────────────────────
  console.log('🏪 Tenant owners...');
  const owners: { id: string }[] = [];
  for (const [i, t] of TENANTS.entries()) {
    const email = `owner@${slug(t.name)}.com`;
    const owner = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email, passwordHash: pw,
        firstName: t.name.split(' ')[0], lastName: 'Owner',
        username: `owner_${slug(t.name).replace(/-/g, '_').slice(0, 16)}_${i}`,
        emailVerified: true, role: 'USER', status: 'ACTIVE', provider: 'LOCAL',
      },
    });
    owners.push(owner);
  }

  // ── 4. Tenants ─────────────────────────────────────────────────────────
  console.log('🏬 Tenants...');
  const tenants: { id: string; name: string }[] = [];
  for (const [i, t] of TENANTS.entries()) {
    const tenantSlug = slug(t.name);
    const existing = await prisma.tenant.findUnique({ where: { slug: tenantSlug } });
    const tenant = existing ?? await prisma.tenant.create({
      data: {
        name: t.name, slug: tenantSlug, description: t.desc,
        ownerId: owners[i].id,
        businessType: t.type,
        email: `hello@${tenantSlug}.com`,
        phone: `080${String(i + 1).padStart(8, '0')}`,
        city: t.city,
        state: t.city === 'Lagos' ? 'Lagos' : t.city === 'Abuja' ? 'FCT' : t.city,
        country: 'NG', timezone: 'Africa/Lagos',
        currency: 'NGN', status: 'ACTIVE',
        taxRate: 7.5, avgPrepMinutes: 20,
        enableDineIn: true, enableTakeaway: true, isAcceptingOrders: true,
        openingHours: {
          mon: [{ open: '08:00', close: '22:00' }],
          tue: [{ open: '08:00', close: '22:00' }],
          wed: [{ open: '08:00', close: '22:00' }],
          thu: [{ open: '08:00', close: '22:00' }],
          fri: [{ open: '08:00', close: '23:00' }],
          sat: [{ open: '09:00', close: '23:00' }],
          sun: [{ open: '10:00', close: '21:00' }],
        },
      },
    });
    tenants.push({ id: tenant.id, name: tenant.name });

    // Owner membership
    await prisma.tenantMember.upsert({
      where: { tenantId_userId: { tenantId: tenant.id, userId: owners[i].id } },
      update: {},
      create: {
        tenantId: tenant.id, userId: owners[i].id,
        role: 'OWNER', position: 'Owner', status: 'ACTIVE',
        hireDate: new Date('2024-01-01'),
      },
    });
  }

  const primaryTenant = tenants[0];

  // ── 5. Staff members ───────────────────────────────────────────────────
  console.log('👨‍🍳 Staff members...');
  const staffUsers: { id: string }[] = [];
  for (const [i, sr] of STAFF_ROLES.entries()) {
    const email = `${sr.role.toLowerCase()}.staff${i}@thechophouse.com`;
    const staffUser = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email, passwordHash: pw,
        firstName: CUSTOMER_NAMES[i].first, lastName: 'Staff',
        username: `staff_ch_${i}`,
        emailVerified: true, role: 'USER', status: 'ACTIVE', provider: 'LOCAL',
      },
    });
    staffUsers.push(staffUser);

    await prisma.tenantMember.upsert({
      where: { tenantId_userId: { tenantId: primaryTenant.id, userId: staffUser.id } },
      update: {},
      create: {
        tenantId: primaryTenant.id, userId: staffUser.id,
        role: sr.role, position: sr.position, status: 'ACTIVE',
        hireDate: new Date('2024-06-01'),
        hourlyRate: [5000, 4000, 3000, 3500, 2500][i],
      },
    });
  }

  // ── 6. Categories ──────────────────────────────────────────────────────
  console.log('📂 Categories...');
  const catMap: Record<string, string> = {};
  for (const [i, cat] of CATEGORIES.entries()) {
    const catSlug = slug(cat.name);
    const existing = await prisma.category.findUnique({
      where: { tenantId_slug: { tenantId: primaryTenant.id, slug: catSlug } },
    });
    const created = existing ?? await prisma.category.create({
      data: {
        tenantId: primaryTenant.id, name: cat.name, slug: catSlug,
        icon: cat.icon, sortOrder: i, isActive: true,
      },
    });
    catMap[cat.name] = created.id;
  }

  // ── 7. Suppliers ───────────────────────────────────────────────────────
  console.log('🏭 Suppliers...');
  const supplierDefs = [
    { name: 'Lagos Fresh Farms', contact: 'Emeka Obi',    phone: '08031234567', terms: 'Net 7'  },
    { name: 'Eko Spice Traders', contact: 'Halima Sule',  phone: '08041234567', terms: 'COD'    },
    { name: 'Delta Fish Market', contact: 'Victor Amadi', phone: '08051234567', terms: 'Net 14' },
  ];
  const suppliers: { id: string }[] = [];
  for (const s of supplierDefs) {
    const existing = await prisma.supplier.findUnique({
      where: { tenantId_name: { tenantId: primaryTenant.id, name: s.name } },
    });
    const sup = existing ?? await prisma.supplier.create({
      data: {
        tenantId: primaryTenant.id, name: s.name,
        contactPerson: s.contact, phone: s.phone,
        address: 'Lagos, Nigeria', paymentTerms: s.terms, isActive: true,
      },
    });
    suppliers.push({ id: sup.id });
  }

  // ── 8. Ingredients ─────────────────────────────────────────────────────
  console.log('🥬 Ingredients...');
  const ingredientIds: string[] = [];
  for (const [i, ing] of INGREDIENT_TEMPLATES.entries()) {
    const existing = await prisma.ingredient.findUnique({
      where: { tenantId_name: { tenantId: primaryTenant.id, name: ing.name } },
    });
    const created = existing ?? await prisma.ingredient.create({
      data: {
        tenantId: primaryTenant.id, name: ing.name,
        unit: ing.unit, currentStock: ing.stock, minStock: ing.min,
        costPerUnit: ing.cost,
        supplierId: suppliers[i % suppliers.length].id,
        isActive: true,
      },
    });
    ingredientIds.push(created.id);
  }

  // ── 9. Products ────────────────────────────────────────────────────────
  console.log('🍽️  Products...');
  const productIds: string[] = [];
  for (const [i, pt] of PRODUCT_TEMPLATES.entries()) {
    const productSlug = slug(pt.name);
    const catId = catMap[pt.cat];
    const existing = await prisma.product.findUnique({
      where: { tenantId_slug: { tenantId: primaryTenant.id, slug: productSlug } },
    });
    const prod = existing ?? await prisma.product.create({
      data: {
        tenantId: primaryTenant.id, categoryId: catId ?? null,
        name: pt.name, slug: productSlug,
        description: `Our signature ${pt.name} prepared fresh to order.`,
        price: pt.price, costPrice: Math.round(pt.price * 0.4),
        status: 'ACTIVE', isFeatured: i < 4, isAvailable: true,
        sortOrder: i, prepTime: pt.prepTime, calories: pt.calories,
        spiceLevel: pt.spice, isVegetarian: pt.veg, isVegan: false,
        isGlutenFree: false, isHalal: pt.halal,
        availableDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
      },
    });
    productIds.push(prod.id);

    // Variants for first 6 products
    if (i < 6) {
      const variantExisting = await prisma.productVariant.findFirst({ where: { productId: prod.id } });
      if (!variantExisting) {
        await prisma.productVariant.createMany({
          data: [
            { productId: prod.id, name: 'Regular', price: pt.price,                    sortOrder: 0, isActive: true },
            { productId: prod.id, name: 'Large',   price: Math.round(pt.price * 1.4), sortOrder: 1, isActive: true },
            { productId: prod.id, name: 'Family',  price: Math.round(pt.price * 2.2), sortOrder: 2, isActive: true },
          ],
          skipDuplicates: true,
        });
      }
    }

    // Link 2 ingredients to each product
    const ingA = ingredientIds[i % ingredientIds.length];
    const ingB = ingredientIds[(i + 1) % ingredientIds.length];
    await prisma.productIngredient.upsert({
      where: { productId_ingredientId: { productId: prod.id, ingredientId: ingA } },
      update: {}, create: { productId: prod.id, ingredientId: ingA, quantity: 0.25 },
    });
    await prisma.productIngredient.upsert({
      where: { productId_ingredientId: { productId: prod.id, ingredientId: ingB } },
      update: {}, create: { productId: prod.id, ingredientId: ingB, quantity: 0.1 },
    });
  }

  // ── 10. Tables ─────────────────────────────────────────────────────────
  console.log('🪑 Tables...');
  const tableData = [
    { name: 'Table 1', section: 'Main Hall',  capacity: 4 },
    { name: 'Table 2', section: 'Main Hall',  capacity: 4 },
    { name: 'Table 3', section: 'Main Hall',  capacity: 6 },
    { name: 'Table 4', section: 'Outdoor',    capacity: 4 },
    { name: 'Table 5', section: 'Outdoor',    capacity: 2 },
    { name: 'VIP-01',  section: 'VIP Lounge', capacity: 8 },
    { name: 'VIP-02',  section: 'VIP Lounge', capacity: 8 },
    { name: 'Bar 1',   section: 'Bar',         capacity: 2 },
    { name: 'Bar 2',   section: 'Bar',         capacity: 2 },
    { name: 'Bar 3',   section: 'Bar',         capacity: 2 },
  ];
  const tableIds: string[] = [];
  for (const [i, td] of tableData.entries()) {
    const existing = await prisma.table.findUnique({
      where: { tenantId_name: { tenantId: primaryTenant.id, name: td.name } },
    });
    const table = existing ?? await prisma.table.create({
      data: {
        tenantId: primaryTenant.id, name: td.name,
        section: td.section, capacity: td.capacity,
        status: 'AVAILABLE', sortOrder: i, isActive: true,
      },
    });
    tableIds.push(table.id);
  }

  // ── 11. Customers ──────────────────────────────────────────────────────
  console.log('🙋 Tenant customers...');
  const customerIds: string[] = [];
  for (const u of users.slice(0, 8)) {
    const existing = await prisma.tenantCustomer.findFirst({
      where: { tenantId: primaryTenant.id, userId: u.id },
    });
    const cust = existing ?? await prisma.tenantCustomer.create({
      data: {
        tenantId: primaryTenant.id, userId: u.id,
        fullName: `${u.firstName} ${u.lastName ?? ''}`.trim(),
        email: u.email ?? undefined,
        totalOrders: Math.floor(Math.random() * 15) + 1,
        totalSpent: Math.round(Math.random() * 50000 + 5000),
        lastOrderAt: new Date(Date.now() - Math.random() * 30 * 86400000),
        isGuest: false,
      },
    });
    customerIds.push(cust.id);
  }
  // 2 guest customers
  for (const guestName of ['Dele Olusanya', 'Bisi Afolabi']) {
    const g = await prisma.tenantCustomer.create({
      data: {
        tenantId: primaryTenant.id, fullName: guestName,
        phone: `070${Math.floor(Math.random() * 90000000 + 10000000)}`,
        isGuest: true, totalOrders: 1, totalSpent: 3200,
      },
    }).catch(() => null);
    if (g) customerIds.push(g.id);
  }

  // ── 12. Orders ─────────────────────────────────────────────────────────
  console.log('📦 Orders...');
  const firstMembership = await prisma.tenantMember.findFirst({
    where: { tenantId: primaryTenant.id, role: { not: 'OWNER' } },
  });

  type OStatus = 'COMPLETED' | 'PREPARING' | 'CONFIRMED' | 'READY' | 'CANCELLED';
  type OSource = 'POS' | 'ONLINE';
  type OType   = 'DINE_IN' | 'TAKEAWAY';
  type PMethod = 'CASH' | 'CARD' | 'BANK_TRANSFER' | 'ONLINE';

  const orderScenarios: { status: OStatus; source: OSource; type: OType; payment: PMethod; tableIdx: number }[] = [
    { status: 'COMPLETED', source: 'POS',    type: 'DINE_IN',  payment: 'CASH',          tableIdx: 0  },
    { status: 'COMPLETED', source: 'POS',    type: 'TAKEAWAY', payment: 'CARD',           tableIdx: -1 },
    { status: 'COMPLETED', source: 'ONLINE', type: 'TAKEAWAY', payment: 'ONLINE',         tableIdx: -1 },
    { status: 'COMPLETED', source: 'ONLINE', type: 'DINE_IN',  payment: 'BANK_TRANSFER',  tableIdx: 1  },
    { status: 'PREPARING', source: 'POS',    type: 'DINE_IN',  payment: 'CASH',           tableIdx: 2  },
    { status: 'CONFIRMED', source: 'ONLINE', type: 'TAKEAWAY', payment: 'ONLINE',         tableIdx: -1 },
    { status: 'COMPLETED', source: 'POS',    type: 'DINE_IN',  payment: 'CASH',           tableIdx: 3  },
    { status: 'COMPLETED', source: 'ONLINE', type: 'TAKEAWAY', payment: 'ONLINE',         tableIdx: -1 },
    { status: 'CANCELLED', source: 'POS',    type: 'TAKEAWAY', payment: 'CASH',           tableIdx: -1 },
    { status: 'READY',     source: 'ONLINE', type: 'DINE_IN',  payment: 'ONLINE',         tableIdx: 4  },
  ];

  const orderIds: string[] = [];
  for (const [i, scenario] of orderScenarios.entries()) {
    const customerId = customerIds[i % customerIds.length];
    const customer = await prisma.tenantCustomer.findUnique({ where: { id: customerId } });
    const orderNumber = `ORD-${String(i + 1).padStart(5, '0')}`;

    const existingOrder = await prisma.order.findUnique({
      where: { tenantId_orderNumber: { tenantId: primaryTenant.id, orderNumber } },
    });
    if (existingOrder) { orderIds.push(existingOrder.id); continue; }

    const itemCount = 2 + (i % 2);
    const picks = productIds.slice(i % 5, (i % 5) + itemCount);
    const products = await prisma.product.findMany({ where: { id: { in: picks } } });
    if (products.length === 0) { orderIds.push(''); continue; }

    const subtotal = products.reduce((acc, p) => acc + Number(p.price), 0);
    const tax = Math.round(subtotal * 0.075);
    const total = subtotal + tax;
    const orderDate = new Date(Date.now() - (orderScenarios.length - i) * 3 * 86400000);

    const isConfirmed = ['CONFIRMED', 'PREPARING', 'READY', 'COMPLETED'].includes(scenario.status);
    const isPreparing = ['PREPARING', 'READY', 'COMPLETED'].includes(scenario.status);
    const isReady     = ['READY', 'COMPLETED'].includes(scenario.status);

    const order = await prisma.order.create({
      data: {
        tenantId: primaryTenant.id, orderNumber,
        source: scenario.source, type: scenario.type, status: scenario.status,
        customerId,
        userId: customer?.userId ?? null,
        createdByMemberId: scenario.source === 'POS' ? (firstMembership?.id ?? null) : null,
        customerName: customer?.fullName,
        customerEmail: customer?.email,
        tableId: scenario.tableIdx >= 0 ? tableIds[scenario.tableIdx] : null,
        subtotal, tax, total, currency: 'NGN',
        confirmedAt: isConfirmed ? orderDate : null,
        preparingAt: isPreparing ? new Date(orderDate.getTime() + 5 * 60000) : null,
        readyAt:     isReady     ? new Date(orderDate.getTime() + 20 * 60000) : null,
        completedAt: scenario.status === 'COMPLETED' ? new Date(orderDate.getTime() + 30 * 60000) : null,
        cancelledAt: scenario.status === 'CANCELLED'  ? new Date(orderDate.getTime() + 5 * 60000)  : null,
        cancelReason: scenario.status === 'CANCELLED' ? 'Customer changed their mind' : null,
        createdAt: orderDate,
        items: {
          create: products.map((p) => ({
            productId: p.id,
            productName: p.name,
            unitPrice: p.price,
            quantity: 1 + (i % 2),
            subtotal: Number(p.price) * (1 + (i % 2)),
            status: scenario.status === 'COMPLETED' ? 'SERVED' as const
                  : scenario.status === 'CANCELLED' ? 'CANCELLED' as const
                  : 'PENDING' as const,
          })),
        },
      },
    });
    orderIds.push(order.id);

    // Payment
    if (scenario.status !== 'CANCELLED') {
      await prisma.payment.create({
        data: {
          orderId: order.id, amount: total, currency: 'NGN',
          method: scenario.payment,
          status: scenario.status === 'COMPLETED' ? 'COMPLETED' : 'PENDING',
          provider: scenario.payment === 'ONLINE' ? 'paystack' : scenario.payment === 'CASH' ? 'cash' : 'bank',
          paidAt: scenario.status === 'COMPLETED' ? new Date(orderDate.getTime() + 31 * 60000) : null,
        },
      });
    }

    // Receipt for completed orders
    if (scenario.status === 'COMPLETED') {
      const receiptNumber = `REC-${String(i + 1).padStart(5, '0')}`;
      const existingReceipt = await prisma.receipt.findUnique({
        where: { tenantId_receiptNumber: { tenantId: primaryTenant.id, receiptNumber } },
      });
      if (!existingReceipt) {
        const receipt = await prisma.receipt.create({
          data: {
            tenantId: primaryTenant.id, orderId: order.id,
            customerId, receiptNumber, status: 'PAID',
            customerName: customer?.fullName ?? 'Guest',
            customerEmail: customer?.email,
            subtotal, tax, total, amountPaid: total,
            currency: 'NGN', paidAt: new Date(orderDate.getTime() + 31 * 60000),
          },
        });
        await prisma.receiptItem.createMany({
          data: products.map((p, ri) => ({
            receiptId: receipt.id,
            description: p.name,
            quantity: 1 + (i % 2),
            unitPrice: p.price,
            total: Number(p.price) * (1 + (i % 2)),
            sortOrder: ri,
          })),
        });
      }
    }
  }

  // ── 13. Reviews ────────────────────────────────────────────────────────
  console.log('⭐ Reviews...');
  const comments = [
    'Absolutely amazing jollof rice! Best in Lagos without a doubt.',
    'Great food and fast service. Will definitely come back.',
    'The pepper soup was out of this world. Highly recommend!',
    'Good food overall. The portion sizes could be larger though.',
    'Decent place. Service was a bit slow but the food was good.',
  ];
  let reviewCount = 0;
  for (const [i, orderId] of orderIds.entries()) {
    if (!orderId || orderScenarios[i]?.status !== 'COMPLETED' || reviewCount >= 5) continue;
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) continue;
    const existing = await prisma.review.findUnique({ where: { orderId } });
    if (existing) { reviewCount++; continue; }
    await prisma.review.create({
      data: {
        orderId, tenantId: primaryTenant.id,
        customerId: order.customerId, userId: order.userId,
        rating: [5, 4, 5, 4, 3][reviewCount],
        foodRating: [5, 4, 5, 3, 3][reviewCount],
        serviceRating: [4, 5, 5, 4, 4][reviewCount],
        ambienceRating: [5, 4, 4, 4, 3][reviewCount],
        comment: comments[reviewCount],
        isVisible: true,
        createdAt: new Date(Date.now() - (5 - reviewCount) * 2 * 86400000),
      },
    });
    reviewCount++;
  }

  // ── 14. Reservations ───────────────────────────────────────────────────
  console.log('📅 Reservations...');
  const resData = [
    { guest: 'Bola Tinubu',    count: 4, daysFromNow: 2,  status: 'CONFIRMED' as const },
    { guest: 'Ngozi Okonkwo',  count: 2, daysFromNow: 3,  status: 'PENDING'   as const },
    { guest: 'Emeka Eze',      count: 8, daysFromNow: 7,  status: 'CONFIRMED' as const },
    { guest: 'Fatima Yusuf',   count: 6, daysFromNow: 1,  status: 'CONFIRMED' as const },
    { guest: 'Chidi Anichebe', count: 3, daysFromNow: 14, status: 'PENDING'   as const },
  ];
  for (const [i, r] of resData.entries()) {
    const start = new Date(Date.now() + r.daysFromNow * 86400000);
    start.setHours(19, 0, 0, 0);
    const end = new Date(start.getTime() + 2 * 3600000);
    await prisma.reservation.create({
      data: {
        tenantId: primaryTenant.id,
        tableId: tableIds[i % tableIds.length],
        customerId: customerIds[i % customerIds.length],
        guestName: r.guest, guestCount: r.count,
        startsAt: start, endsAt: end, status: r.status,
        notes: i % 2 === 0 ? 'Anniversary dinner, please arrange flowers.' : null,
      },
    }).catch(() => null);
  }

  // ── 15. Expenses ───────────────────────────────────────────────────────
  console.log('💰 Expenses...');
  const expenseData = [
    { cat: 'INGREDIENTS' as const, amount: 45000,  desc: 'Weekly produce from Lagos Fresh Farms', vendor: 'Lagos Fresh Farms'  },
    { cat: 'UTILITIES'   as const, amount: 28000,  desc: 'Electricity bill — June',               vendor: 'EKEDC'              },
    { cat: 'RENT'        as const, amount: 150000, desc: 'Monthly rent — June',                   vendor: 'Lekki Properties'   },
    { cat: 'SALARIES'    as const, amount: 320000, desc: 'Staff payroll — June',                  vendor: null                 },
    { cat: 'EQUIPMENT'   as const, amount: 85000,  desc: 'Commercial blender replacement',        vendor: 'Thermocool NG'      },
    { cat: 'MARKETING'   as const, amount: 15000,  desc: 'Instagram ads — June',                  vendor: 'Meta'               },
    { cat: 'INGREDIENTS' as const, amount: 22000,  desc: 'Spice restock from Eko Spice Traders',  vendor: 'Eko Spice Traders'  },
    { cat: 'TRANSPORT'   as const, amount: 8000,   desc: 'Delivery motorbike fuel',               vendor: null                 },
    { cat: 'MAINTENANCE' as const, amount: 12000,  desc: 'Refrigerator service',                  vendor: 'CoolTech Services'  },
    { cat: 'LICENSES'    as const, amount: 25000,  desc: 'NAFDAC annual renewal',                 vendor: 'NAFDAC'             },
  ];
  for (const [i, e] of expenseData.entries()) {
    const date = new Date();
    date.setDate(date.getDate() - (expenseData.length - i) * 3);
    await prisma.tenantExpense.create({
      data: {
        tenantId: primaryTenant.id, category: e.cat,
        amount: e.amount, currency: 'NGN',
        description: e.desc, vendor: e.vendor ?? null, date,
        recordedByMemberId: firstMembership?.id ?? null,
      },
    });
  }

  // ── 16. Stock movements ────────────────────────────────────────────────
  console.log('📊 Stock movements...');
  for (const [i, ingId] of ingredientIds.slice(0, 6).entries()) {
    await prisma.stockMovement.create({
      data: {
        tenantId: primaryTenant.id, ingredientId: ingId,
        type: 'RESTOCK', quantity: INGREDIENT_TEMPLATES[i].stock,
        reason: 'Initial stock load',
        reference: `INV-${String(i + 1).padStart(4, '0')}`,
        createdByMemberId: firstMembership?.id ?? null,
      },
    });
  }

  // ── 17. Shifts ─────────────────────────────────────────────────────────
  console.log('🕐 Shifts...');
  const allMembers = await prisma.tenantMember.findMany({
    where: { tenantId: primaryTenant.id, role: { not: 'OWNER' } },
  });
  for (const [i, member] of allMembers.slice(0, 5).entries()) {
    const start = new Date();
    start.setDate(start.getDate() + i - 2);
    start.setHours(9, 0, 0, 0);
    const end = new Date(start.getTime() + 8 * 3600000);
    await prisma.shift.create({
      data: {
        tenantId: primaryTenant.id, memberId: member.id,
        scheduledStart: start, scheduledEnd: end,
        status: i < 2 ? 'CLOCKED_OUT' : i === 2 ? 'CLOCKED_IN' : 'SCHEDULED',
        clockedInAt:  i < 3 ? new Date(start.getTime() + 5 * 60000) : null,
        clockedOutAt: i < 2 ? end : null,
        breakMinutes: 30,
      },
    });
  }

  // ── Summary ────────────────────────────────────────────────────────────
  console.log('\n✅ Seed complete!\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('  Super Admin   admin@mikrochop.com              Password123!');
  console.log('  Tenant Owner  owner@the-chop-house.com         Password123!');
  console.log('  Admin Staff   admin.staff0@thechophouse.com    Password123!');
  console.log('  Customer      chukwuemeka.okafor@example.com   Password123!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`  Tenants:      ${tenants.length}`);
  console.log(`  Users:        ${users.length + owners.length + staffUsers.length + 1} (incl. super admin)`);
  console.log(`  Products:     ${PRODUCT_TEMPLATES.length} (variants on first 6)`);
  console.log(`  Ingredients:  ${INGREDIENT_TEMPLATES.length}`);
  console.log(`  Orders:       ${orderIds.filter(Boolean).length} (POS + Online, Dine-in + Takeaway)`);
  console.log(`  Customers:    ${customerIds.length} (${customerIds.length - 2} registered + 2 guests)`);
  console.log(`  Tables:       ${tableData.length}`);
  console.log(`  Reservations: ${resData.length}`);
  console.log(`  Expenses:     ${expenseData.length}`);
  console.log(`  Shifts:       up to ${allMembers.slice(0, 5).length}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

main()
  .catch((e) => { console.error('❌ Seed failed:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());

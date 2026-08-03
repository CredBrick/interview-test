import '../load-env';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Fixed so the seed is idempotent and the ids can be pasted into requests.
const CLIENT_ID =
  process.env.DEFAULT_CLIENT_ID || '11111111-1111-1111-1111-111111111111';

const CUSTOMERS = [
  {
    customer_id: '22222222-2222-2222-2222-222222222222',
    name: 'Aditi Sharma',
    mobile: '9876543210',
    email: 'aditi.sharma@example.com',
    lead_id: '33333333-3333-3333-3333-333333333333',
    branch: 'Delhi',
  },
  {
    customer_id: '44444444-4444-4444-4444-444444444444',
    name: 'Rahul Verma',
    mobile: '9812345678',
    email: 'rahul.verma@example.com',
    lead_id: '55555555-5555-5555-5555-555555555555',
    branch: 'Mumbai',
  },
];

async function main() {
  for (const customer of CUSTOMERS) {
    await prisma.customers.upsert({
      where: { customer_id: customer.customer_id },
      update: {},
      create: {
        customer_id: customer.customer_id,
        name: customer.name,
        mobile: customer.mobile,
        email: customer.email,
        client_id: CLIENT_ID,
      },
    });

    await prisma.leads.upsert({
      where: { lead_id: customer.lead_id },
      update: {},
      create: {
        lead_id: customer.lead_id,
        customer_id: customer.customer_id,
        branch: customer.branch,
        status: 'Documents_Received',
        client_id: CLIENT_ID,
      },
    });
  }

  console.log('Seed complete');
  console.log(`client-id: ${CLIENT_ID}`);
  CUSTOMERS.forEach(c => console.log(`lead-id (${c.name}): ${c.lead_id}`));
}

main()
  .catch(err => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

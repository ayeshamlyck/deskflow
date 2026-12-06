require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const Tenant = require('../models/tenant.model');
const User = require('../models/user.model');
require('../models/refreshToken.model');
const Ticket = require('../models/ticket.model');
require('../models/comment.model');
const { nextSequence } = require('../models/counter.model');
const { runWithTenant } = require('../utils/tenantContext');

const PASSWORD = 'Password123';

const COMPANIES = [
  { name: 'Acme', domain: 'acme.com' },
  { name: 'Globex', domain: 'globex.com' },
];

const TICKET_IDEAS = [
  { title: 'Cannot reset my password', description: 'The reset email never arrives', priority: 'high', status: 'open' },
  { title: 'Invoice shows the wrong amount', description: 'Last month invoice has a double charge', priority: 'medium', status: 'in_progress' },
  { title: 'App crashes on login', description: 'It closes right after I tap login', priority: 'high', status: 'in_progress' },
  { title: 'Request for dark mode', description: 'Please add a dark theme', priority: 'low', status: 'resolved' },
  { title: 'Change my account email', description: 'I need to move to my new work email', priority: 'low', status: 'closed' },
];

async function wipeAll() {
  // Native collection calls skip the tenant plugin, which is what we want for a full reset
  for (const model of Object.values(mongoose.models)) {
    await model.collection.deleteMany({});
  }
}

async function seedCompany(company, passwordHash) {
  const tenant = await Tenant.create({ name: company.name });

  const make = (name, email, role) =>
    User.create({ tenantId: tenant._id, name, email, passwordHash, role });

  const admin = await make(`${company.name} Admin`, `admin@${company.domain}`, 'admin');
  const agent1 = await make(`${company.name} Agent 1`, `agent1@${company.domain}`, 'agent');
  const agent2 = await make(`${company.name} Agent 2`, `agent2@${company.domain}`, 'agent');
  const customer1 = await make(`${company.name} Customer 1`, `customer1@${company.domain}`, 'customer');
  const customer2 = await make(`${company.name} Customer 2`, `customer2@${company.domain}`, 'customer');

  const agents = [agent1, agent2];
  const customers = [customer1, customer2];

  // Tickets are created inside the tenant context, like real requests
  await runWithTenant(tenant._id, async () => {
    for (let i = 0; i < TICKET_IDEAS.length; i += 1) {
      const idea = TICKET_IDEAS[i];
      const number = await nextSequence(`ticket:${tenant._id}`);
      await Ticket.create({
        number,
        title: idea.title,
        description: idea.description,
        priority: idea.priority,
        status: idea.status,
        assigneeId: idea.status === 'open' ? null : agents[i % 2]._id,
        createdBy: customers[i % 2]._id,
      });
    }
  });

  return { tenant, admin };
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  await wipeAll();
  console.log('Old data removed');

  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  for (const company of COMPANIES) {
    const { tenant } = await seedCompany(company, passwordHash);
    console.log(`Seeded ${company.name} (tenant id ${tenant._id})`);
  }

  console.log('\nDone. Every user has the password: ' + PASSWORD);
  console.log('Logins: admin@acme.com, agent1@acme.com, customer1@acme.com (same for globex.com)');

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Seed failed:', err);
  await mongoose.disconnect();
  process.exit(1);
});
// Proves that a user of tenant A cannot read, update or delete data of tenant B.
// Usage: node tenantTest.js   (the server must be running and the database seeded)

const BASE = process.env.BASE_URL || 'http://localhost:3000/api/v1';
const PASSWORD = 'Password123';

let passed = 0;
let failed = 0;

async function api(method, path, token, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  return { status: res.status, data };
}

async function login(email) {
  const res = await api('POST', '/auth/login', null, { email, password: PASSWORD });
  if (res.status !== 200) {
    throw new Error(`Login failed for ${email} (status ${res.status}). Did you run "npm run seed"?`);
  }
  return res.data.accessToken;
}

function tenantIdFromToken(token) {
  return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).tenantId;
}

function check(name, actual, expected) {
  if (actual === expected) {
    passed += 1;
    console.log(`  PASS  ${name} -> ${actual}`);
  } else {
    failed += 1;
    console.log(`  FAIL  ${name} -> got ${actual}, expected ${expected}`);
  }
}

async function main() {
  console.log('DeskFlow tenant isolation test\n');

  const acmeAdmin = await login('admin@acme.com');
  const acmeAgent = await login('agent1@acme.com');
  const globexAdmin = await login('admin@globex.com');

  // A real Globex ticket that Acme must never reach
  const globexList = await api('GET', '/tickets?limit=100', globexAdmin);
  const globexTickets = globexList.data.items;
  const target = globexTickets[0];
  console.log(`Target: Globex ticket #${target.number} (id ${target.id})`);
  console.log('Attacker: users of Acme\n');

  console.log('1. Acme tries to READ a Globex ticket');
  check('Acme admin  GET ticket', (await api('GET', `/tickets/${target.id}`, acmeAdmin)).status, 404);
  check('Acme agent  GET ticket', (await api('GET', `/tickets/${target.id}`, acmeAgent)).status, 404);
  check(
    'Acme admin  GET its comments',
    (await api('GET', `/tickets/${target.id}/comments`, acmeAdmin)).status,
    404
  );

  console.log('\n2. Acme tries to UPDATE a Globex ticket');
  check(
    'Acme admin  PATCH ticket',
    (await api('PATCH', `/tickets/${target.id}`, acmeAdmin, { title: 'Hacked by Acme' })).status,
    404
  );
  check(
    'Acme agent  PATCH status',
    (await api('PATCH', `/tickets/${target.id}`, acmeAgent, { status: 'in_progress' })).status,
    404
  );
  check(
    'Acme admin  POST comment',
    (await api('POST', `/tickets/${target.id}/comments`, acmeAdmin, { body: 'Hello from Acme' })).status,
    404
  );

  console.log('\n3. Acme tries to DELETE a Globex ticket');
  check('Acme admin  DELETE ticket', (await api('DELETE', `/tickets/${target.id}`, acmeAdmin)).status, 404);

  console.log('\n4. Acme lists its own tickets');
  const acmeList = await api('GET', '/tickets?limit=100', acmeAdmin);
  const acmeIds = new Set(acmeList.data.items.map((t) => t.id));
  const leaked = globexTickets.filter((t) => acmeIds.has(t.id)).length;
  check('Globex tickets visible in the Acme list', leaked, 0);

  console.log('\n5. The tenantId in the request body is ignored (it comes from the token)');
  const globexTenantId = tenantIdFromToken(globexAdmin);
  const forged = await api('POST', '/tickets', acmeAdmin, {
    title: 'Ticket with a forged tenantId',
    description: 'Acme tries to create a ticket inside Globex',
    tenantId: globexTenantId,
  });
  check('Create ticket with forged tenantId', forged.status, 201);
  check('Acme can see the new ticket (it stayed in Acme)', (await api('GET', `/tickets/${forged.data.id}`, acmeAdmin)).status, 200);
  check('Globex cannot see it (it did not land in Globex)', (await api('GET', `/tickets/${forged.data.id}`, globexAdmin)).status, 404);

  console.log('\n6. The Globex ticket is untouched');
  const after = await api('GET', `/tickets/${target.id}`, globexAdmin);
  check('Globex admin can still read it', after.status, 200);
  check('Title unchanged', after.data.title, target.title);
  check('Status unchanged', after.data.status, target.status);

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  console.log(failed === 0 ? 'TENANT ISOLATION OK' : 'TENANT ISOLATION BROKEN');
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error('Test could not run:', err.message);
  process.exit(1);
});
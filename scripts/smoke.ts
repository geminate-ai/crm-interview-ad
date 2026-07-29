import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { closeDb, resetDb } from '../src/server/db'

const port = 4179
const baseUrl = `http://127.0.0.1:${port}`
const checks: string[] = []

const pass = (name: string) => {
  checks.push(name)
  console.info(`PASS  ${name}`)
}

async function expectOk(name: string, response: Response) {
  if (!response.ok) {
    throw new Error(`${name} failed with HTTP ${response.status}`)
  }
  pass(name)
  return response
}

resetDb()
closeDb()
pass('database reset and seed')

const server = spawn(
  process.execPath,
  ['.output/server/index.mjs'],
  {
    cwd: process.cwd(),
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  },
)

let serverError = ''
server.stderr.on('data', (chunk) => {
  serverError += String(chunk)
})

try {
  let ready = false
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      const response = await fetch(`${baseUrl}/api/health`)
      if (response.ok) {
        ready = true
        break
      }
    } catch {
      await delay(250)
    }
  }
  if (!ready) throw new Error(`server did not become ready\n${serverError}`)
  pass('application boot')

  const login = await expectOk(
    'customer login',
    await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'nimali@example.test',
        password: 'Nimali!210',
      }),
    }),
  )
  const cookie = login.headers.get('set-cookie')?.split(';')[0]
  if (!cookie) throw new Error('login did not return a session cookie')
  const headers = { cookie }

  await expectOk('GET /api/crm/me', await fetch(`${baseUrl}/api/crm/me`, { headers }))
  const purchaseResponse = await expectOk(
    'GET /api/crm/me/purchases',
    await fetch(`${baseUrl}/api/crm/me/purchases`, { headers }),
  )
  const purchaseBody = (await purchaseResponse.json()) as {
    purchases: Array<{ id: string }>
  }
  const purchaseId = purchaseBody.purchases[0]?.id
  if (!purchaseId) throw new Error('seeded customer has no purchase')

  await expectOk(
    'GET /api/crm/me/purchases/:purchaseId',
    await fetch(`${baseUrl}/api/crm/me/purchases/${purchaseId}`, { headers }),
  )
  await expectOk(
    'GET /api/crm/me/complaints',
    await fetch(`${baseUrl}/api/crm/me/complaints`, { headers }),
  )

  const createdComplaint = await expectOk(
    'POST /api/crm/me/complaints',
    await fetch(`${baseUrl}/api/crm/me/complaints`, {
      method: 'POST',
      headers: { ...headers, 'content-type': 'application/json' },
      body: JSON.stringify({
        purchaseId,
        title: 'Smoke test complaint',
        description: 'Automated smoke verification complaint for the starter.',
        symptoms: ['Smoke test symptom'],
        troubleshootingAttempted: ['Smoke test check'],
        category: 'OTHER',
      }),
    }),
  )
  const createdComplaintBody = (await createdComplaint.json()) as { id: string }
  await expectOk(
    'GET /api/crm/me/complaints/:complaintId',
    await fetch(
      `${baseUrl}/api/crm/me/complaints/${createdComplaintBody.id}`,
      { headers },
    ),
  )

  const chat = await expectOk(
    'POST /api/agent/chat streaming baseline',
    await fetch(`${baseUrl}/api/agent/chat`, {
      method: 'POST',
      headers: { ...headers, 'content-type': 'application/json' },
      body: JSON.stringify({
        conversationId: 'smoke-conversation',
        message: 'My printer keeps jamming.',
      }),
    }),
  )
  const text = await chat.text()
  if (!text.includes('starter chat is connected')) {
    throw new Error('chat baseline returned unexpected content')
  }

  const adminLogin = await expectOk(
    'administrator login',
    await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@lankaprint.test',
        password: 'Admin!2026',
      }),
    }),
  )
  const adminCookie = adminLogin.headers.get('set-cookie')?.split(';')[0]
  if (!adminCookie) throw new Error('admin login did not return a session cookie')
  const adminHeaders = { cookie: adminCookie }
  await expectOk(
    'GET /api/admin/me',
    await fetch(`${baseUrl}/api/admin/me`, { headers: adminHeaders }),
  )
  await expectOk(
    'GET /api/admin/overview',
    await fetch(`${baseUrl}/api/admin/overview`, { headers: adminHeaders }),
  )
  await expectOk(
    'GET /api/admin/customers',
    await fetch(`${baseUrl}/api/admin/customers`, { headers: adminHeaders }),
  )
  await expectOk(
    'GET /api/admin/products',
    await fetch(`${baseUrl}/api/admin/products`, { headers: adminHeaders }),
  )
  await expectOk(
    'GET /api/admin/purchases',
    await fetch(`${baseUrl}/api/admin/purchases`, { headers: adminHeaders }),
  )
  await expectOk(
    'GET /api/admin/complaints',
    await fetch(`${baseUrl}/api/admin/complaints`, { headers: adminHeaders }),
  )

  const adminCustomerResponse = await expectOk(
    'POST /api/admin/customers',
    await fetch(`${baseUrl}/api/admin/customers`, {
      method: 'POST',
      headers: { ...adminHeaders, 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Smoke Test Customer',
        email: 'smoke.customer@example.test',
        password: 'SmokeTest!2026',
      }),
    }),
  )
  const adminCustomer = (await adminCustomerResponse.json()) as {
    customer: { id: string }
  }
  const adminPurchaseResponse = await expectOk(
    'POST /api/admin/purchases',
    await fetch(`${baseUrl}/api/admin/purchases`, {
      method: 'POST',
      headers: { ...adminHeaders, 'content-type': 'application/json' },
      body: JSON.stringify({
        customerId: adminCustomer.customer.id,
        productId: 'prod-lp210',
        serialNumber: 'SMOKE-LP210-01',
        purchasedAt: '2026-07-29',
        warrantyStatus: 'IN_WARRANTY',
      }),
    }),
  )
  const adminPurchase = (await adminPurchaseResponse.json()) as {
    purchase: { id: string }
  }
  await expectOk(
    'POST /api/admin/complaints',
    await fetch(`${baseUrl}/api/admin/complaints`, {
      method: 'POST',
      headers: { ...adminHeaders, 'content-type': 'application/json' },
      body: JSON.stringify({
        purchaseId: adminPurchase.purchase.id,
        title: 'Admin smoke complaint',
        description: 'Complaint created through the administrator API smoke check.',
        symptoms: ['Test symptom'],
        troubleshootingAttempted: [],
        category: 'OTHER',
        status: 'OPEN',
      }),
    }),
  )

  console.info(`\nSmoke passed: ${checks.length} checks.`)
} finally {
  server.kill('SIGTERM')
}

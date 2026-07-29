import { createHash, randomUUID, scryptSync } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { count } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-sqlite'
import { migrate as runMigrations } from 'drizzle-orm/node-sqlite/migrator'
import {
  admins,
  adminSessions,
  apiCredentials,
  complaints,
  conversationMessages,
  conversations,
  customers,
  products,
  purchases,
  sessions,
} from './schema'

let sqlite: DatabaseSync | undefined
let database: ReturnType<typeof drizzle> | undefined

const pathForDatabase = () =>
  resolve(process.cwd(), process.env.DATABASE_PATH ?? './data/lankaprint.db')

export const hashPassword = (password: string) =>
  scryptSync(password, 'lankaprint-assessment-v2', 32).toString('hex')
export const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex')
export const newId = (prefix: string) => `${prefix}-${randomUUID()}`

export function getDb() {
  if (!database) {
    const path = pathForDatabase()
    mkdirSync(dirname(path), { recursive: true })
    sqlite = new DatabaseSync(path)
    sqlite.exec('PRAGMA foreign_keys = ON')
    database = drizzle({ client: sqlite })
    runMigrations(database, {
      migrationsFolder: resolve(process.cwd(), 'drizzle'),
    })
    seed(database)
  }
  return database
}

export function closeDb() {
  sqlite?.close()
  sqlite = undefined
  database = undefined
}

export function resetDb() {
  const db = getDb()
  db.delete(conversationMessages).run()
  db.delete(conversations).run()
  db.delete(apiCredentials).run()
  db.delete(sessions).run()
  db.delete(adminSessions).run()
  db.delete(complaints).run()
  db.delete(purchases).run()
  db.delete(products).run()
  db.delete(customers).run()
  db.delete(admins).run()
  seed(db)
}

type Db = ReturnType<typeof drizzle>

function seed(db: Db) {
  const customerCount = db.select({ value: count() }).from(customers).get()
  if ((customerCount?.value ?? 0) === 0) {
    db.insert(customers)
      .values([
        { id: 'cus-nimali', name: 'Nimali Perera', email: 'nimali@example.test', passwordHash: hashPassword('Nimali!210') },
        { id: 'cus-kasun', name: 'Kasun Silva', email: 'kasun@example.test', passwordHash: hashPassword('Kasun!420') },
        { id: 'cus-amara', name: 'Amara Fernando', email: 'amara@example.test', passwordHash: hashPassword('Amara!900') },
      ])
      .run()

    db.insert(products)
      .values([
        { id: 'prod-lp210', model: 'LP Laser 210', family: 'Laser', summary: 'Compact monochrome laser printer' },
        { id: 'prod-lp210w', model: 'LP Laser 210W', family: 'Laser', summary: 'Wireless monochrome laser printer' },
        { id: 'prod-lp310dn', model: 'LP Laser 310DN', family: 'Laser', summary: 'Duplex network laser printer' },
        { id: 'prod-ip420', model: 'LP InkPro 420', family: 'Inkjet', summary: 'Colour inkjet printer' },
        { id: 'prod-ip420p', model: 'LP InkPro 420 Plus', family: 'Inkjet', summary: 'Colour multifunction printer' },
        { id: 'prod-dm900', model: 'LP DotMatrix 900', family: 'Impact', summary: 'Heavy-duty impact printer' },
      ])
      .run()

    db.insert(purchases)
      .values([
        { id: 'pur-nimali-210w', customerId: 'cus-nimali', productId: 'prod-lp210w', serialNumber: 'LP210W-NP-10482', purchasedAt: '2026-02-14', warrantyStatus: 'IN_WARRANTY' },
        { id: 'pur-kasun-420', customerId: 'cus-kasun', productId: 'prod-ip420', serialNumber: 'IP420-KS-44109', purchasedAt: '2024-03-03', warrantyStatus: 'OUT_OF_WARRANTY' },
        { id: 'pur-kasun-420p', customerId: 'cus-kasun', productId: 'prod-ip420p', serialNumber: 'IP420P-KS-55721', purchasedAt: '2026-05-18', warrantyStatus: 'IN_WARRANTY' },
        { id: 'pur-amara-dm900', customerId: 'cus-amara', productId: 'prod-dm900', serialNumber: 'DM900-AF-99120', purchasedAt: '2025-01-12', warrantyStatus: 'OUT_OF_WARRANTY' },
        { id: 'pur-amara-310dn', customerId: 'cus-amara', productId: 'prod-lp310dn', serialNumber: null, purchasedAt: '2026-06-02', warrantyStatus: 'IN_WARRANTY' },
      ])
      .run()

    db.insert(complaints)
      .values({
        id: 'cmp-kasun-faded',
        customerId: 'cus-kasun',
        purchaseId: 'pur-kasun-420',
        title: 'Faded colour output',
        description: 'Colour output remained faded after cleaning the print head.',
        symptomsJson: JSON.stringify(['Faded cyan and magenta']),
        troubleshootingJson: JSON.stringify(['Ran print-head cleaning', 'Replaced ink cartridges']),
        category: 'PRINT_QUALITY',
        status: 'RESOLVED',
        createdAt: '2025-08-20T09:15:00.000Z',
      })
      .run()
  }

  const adminCount = db.select({ value: count() }).from(admins).get()
  if ((adminCount?.value ?? 0) === 0) {
    db.insert(admins)
      .values({
        id: 'adm-support',
        name: 'Support Administrator',
        email: 'admin@lankaprint.test',
        passwordHash: hashPassword('Admin!2026'),
      })
      .run()
  }
}

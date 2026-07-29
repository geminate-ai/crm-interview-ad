import { randomBytes } from 'node:crypto'
import { and, eq, gt } from 'drizzle-orm'
import { getDb, hashPassword, hashToken } from '../db'
import {
  admins,
  adminSessions,
  apiCredentials,
  customers,
  sessions,
} from '../db/schema'
import type { Admin, Customer } from '~/shared/domain'

const SESSION_COOKIE = 'lp_session'
const ADMIN_SESSION_COOKIE = 'lp_admin_session'
const SESSION_TTL_MS = 8 * 60 * 60 * 1000
const CREDENTIAL_TTL_MS = 5 * 60 * 1000

const parseCookies = (request: Request) =>
  Object.fromEntries(
    (request.headers.get('cookie') ?? '')
      .split(';')
      .map((part) => part.trim().split('='))
      .filter(([key, value]) => key && value)
      .map(([key, value]) => [key, decodeURIComponent(value)]),
  )

export function verifyLogin(email: string, password: string) {
  const row = getDb()
    .select()
    .from(customers)
    .where(eq(customers.email, email.toLowerCase()))
    .get()
  if (!row || row.passwordHash !== hashPassword(password)) return null
  return { id: row.id, name: row.name, email: row.email }
}

export function verifyAdminLogin(email: string, password: string) {
  const row = getDb()
    .select()
    .from(admins)
    .where(eq(admins.email, email.toLowerCase()))
    .get()
  if (!row || row.passwordHash !== hashPassword(password)) return null
  return { id: row.id, name: row.name, email: row.email }
}

export function createSession(customerId: string) {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS)
  getDb().insert(sessions).values({
    tokenHash: hashToken(token),
    customerId,
    expiresAt: expiresAt.toISOString(),
  }).run()
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`
}

export function clearSession(request: Request) {
  const token = parseCookies(request)[SESSION_COOKIE]
  if (token) {
    getDb().delete(sessions).where(eq(sessions.tokenHash, hashToken(token))).run()
  }
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`
}

export function createAdminSession(adminId: string) {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS)
  getDb()
    .insert(adminSessions)
    .values({
      tokenHash: hashToken(token),
      adminId,
      expiresAt: expiresAt.toISOString(),
    })
    .run()
  return `${ADMIN_SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`
}

export function clearAdminSession(request: Request) {
  const token = parseCookies(request)[ADMIN_SESSION_COOKIE]
  if (token) {
    getDb()
      .delete(adminSessions)
      .where(eq(adminSessions.tokenHash, hashToken(token)))
      .run()
  }
  return `${ADMIN_SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`
}

export function customerFromSession(request: Request): Customer | null {
  const token = parseCookies(request)[SESSION_COOKIE]
  if (!token) return null
  const row = getDb()
    .select({ id: customers.id, name: customers.name, email: customers.email })
    .from(sessions)
    .innerJoin(customers, eq(customers.id, sessions.customerId))
    .where(
      and(
        eq(sessions.tokenHash, hashToken(token)),
        gt(sessions.expiresAt, new Date().toISOString()),
      ),
    )
    .get()
  return (row as Customer | undefined) ?? null
}

export function adminFromSession(request: Request): Admin | null {
  const token = parseCookies(request)[ADMIN_SESSION_COOKIE]
  if (!token) return null
  const row = getDb()
    .select({ id: admins.id, name: admins.name, email: admins.email })
    .from(adminSessions)
    .innerJoin(admins, eq(admins.id, adminSessions.adminId))
    .where(
      and(
        eq(adminSessions.tokenHash, hashToken(token)),
        gt(adminSessions.expiresAt, new Date().toISOString()),
      ),
    )
    .get()
  return (row as Admin | undefined) ?? null
}

export function issueScopedCredential(customerId: string) {
  const token = `lp_${randomBytes(32).toString('base64url')}`
  const expiresAt = new Date(Date.now() + CREDENTIAL_TTL_MS)
  getDb().insert(apiCredentials).values({
    tokenHash: hashToken(token),
    customerId,
    expiresAt: expiresAt.toISOString(),
  }).run()
  return { token, expiresAt }
}

export function customerFromCrmRequest(request: Request): Customer | null {
  const authorization = request.headers.get('authorization')
  if (!authorization?.startsWith('Bearer ')) return customerFromSession(request)
  const row = getDb()
    .select({ id: customers.id, name: customers.name, email: customers.email })
    .from(apiCredentials)
    .innerJoin(customers, eq(customers.id, apiCredentials.customerId))
    .where(
      and(
        eq(
          apiCredentials.tokenHash,
          hashToken(authorization.slice('Bearer '.length)),
        ),
        gt(apiCredentials.expiresAt, new Date().toISOString()),
      ),
    )
    .get()
  return (row as Customer | undefined) ?? null
}

export const unauthorized = () =>
  Response.json({ error: 'Authentication required' }, { status: 401 })

export const adminUnauthorized = () =>
  Response.json({ error: 'Administrator authentication required' }, { status: 401 })

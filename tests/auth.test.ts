import { beforeEach, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import {
  customerFromCrmRequest,
  issueScopedCredential,
} from '../src/server/auth'
import { getDb, resetDb } from '../src/server/db'
import { apiCredentials } from '../src/server/db/schema'

describe('short-lived scoped CRM credentials', () => {
  beforeEach(() => resetDb())

  it('resolves only a valid issued credential', () => {
    const credential = issueScopedCredential('cus-nimali')
    const request = new Request('http://local.test/api/crm/me', {
      headers: { authorization: `Bearer ${credential.token}` },
    })
    expect(customerFromCrmRequest(request)?.id).toBe('cus-nimali')
    expect(
      customerFromCrmRequest(
        new Request('http://local.test/api/crm/me', {
          headers: { authorization: 'Bearer lp_invalid' },
        }),
      ),
    ).toBeNull()
  })

  it('rejects an expired credential', () => {
    const credential = issueScopedCredential('cus-nimali')
    getDb()
      .update(apiCredentials)
      .set({ expiresAt: '2000-01-01T00:00:00.000Z' })
      .where(eq(apiCredentials.customerId, 'cus-nimali'))
      .run()
    const request = new Request('http://local.test/api/crm/me', {
      headers: { authorization: `Bearer ${credential.token}` },
    })
    expect(customerFromCrmRequest(request)).toBeNull()
  })
})

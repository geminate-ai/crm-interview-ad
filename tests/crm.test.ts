import { beforeEach, describe, expect, it } from 'vitest'
import { resetDb } from '../src/server/db'
import {
  createComplaint,
  getPurchase,
  listComplaints,
  listPurchases,
} from '../src/server/crm'

describe('customer-scoped CRM domain', () => {
  beforeEach(() => resetDb())

  it('returns only the authenticated customer purchases', () => {
    const purchases = listPurchases('cus-nimali')
    expect(purchases).toHaveLength(1)
    expect(purchases[0].productModel).toBe('LP Laser 210W')
  })

  it('does not disclose another customer purchase', () => {
    expect(getPurchase('cus-nimali', 'pur-kasun-420')).toBeNull()
  })

  it('creates a complete complaint using CRM warranty status', () => {
    const complaint = createComplaint(
      {
        id: 'cus-nimali',
        name: 'Nimali Perera',
        email: 'nimali@example.test',
      },
      {
        purchaseId: 'pur-nimali-210w',
        title: 'Recurring paper jam',
        description: 'Paper still jams after reloading the input tray.',
        symptoms: ['Paper stops near tray one'],
        troubleshootingAttempted: ['Reloaded flat paper'],
        category: 'PAPER_FEED',
      },
    )
    expect(complaint?.warrantyStatus).toBe('IN_WARRANTY')
    expect(listComplaints('cus-nimali')).toHaveLength(1)
  })

  it('rejects complaint creation for a foreign purchase', () => {
    const complaint = createComplaint(
      {
        id: 'cus-nimali',
        name: 'Nimali Perera',
        email: 'nimali@example.test',
      },
      {
        purchaseId: 'pur-kasun-420',
        title: 'Foreign purchase attempt',
        description: 'This purchase belongs to another seeded customer.',
        symptoms: ['Not owned'],
        troubleshootingAttempted: [],
        category: 'OTHER',
      },
    )
    expect(complaint).toBeNull()
  })
})

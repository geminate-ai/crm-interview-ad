import { beforeEach, describe, expect, it } from 'vitest'
import {
  adminFromSession,
  createAdminSession,
  createSession,
  verifyAdminLogin,
} from '../src/server/auth'
import { resetDb } from '../src/server/db'
import {
  AdminRecordError,
  createAdminComplaint,
  createAdminCustomer,
  createAdminPurchase,
  getAdminOverview,
  listAdminComplaints,
  listAdminCustomers,
  listAdminPurchases,
} from '../src/server/admin'

describe('administrator portal boundary', () => {
  beforeEach(() => resetDb())

  it('authenticates the seeded administrator separately', () => {
    const admin = verifyAdminLogin(
      'admin@lankaprint.test',
      'Admin!2026',
    )
    expect(admin?.id).toBe('adm-support')
    expect(
      verifyAdminLogin('nimali@example.test', 'Nimali!210'),
    ).toBeNull()
  })

  it('does not accept a customer session as an admin session', () => {
    const customerCookie = createSession('cus-nimali').split(';')[0]
    const customerRequest = new Request('http://local.test/api/admin/me', {
      headers: { cookie: customerCookie },
    })
    expect(adminFromSession(customerRequest)).toBeNull()

    const adminCookie = createAdminSession('adm-support').split(';')[0]
    const adminRequest = new Request('http://local.test/api/admin/me', {
      headers: { cookie: adminCookie },
    })
    expect(adminFromSession(adminRequest)?.email).toBe(
      'admin@lankaprint.test',
    )
  })

  it('returns the seeded administrative overview', () => {
    expect(listAdminCustomers()).toHaveLength(3)
    expect(listAdminPurchases()).toHaveLength(5)
    expect(listAdminComplaints()).toHaveLength(1)
    expect(getAdminOverview().stats).toEqual({
      customers: 3,
      purchases: 5,
      complaints: 1,
      openComplaints: 0,
      inWarranty: 3,
    })
  })

  it('creates a customer and rejects a duplicate email case-insensitively', () => {
    const created = createAdminCustomer({
      name: 'Tharushi Jayasinghe',
      email: 'Tharushi@Example.Test',
      password: 'Temporary!42',
    })
    expect(created).toMatchObject({
      name: 'Tharushi Jayasinghe',
      email: 'tharushi@example.test',
      purchaseCount: 0,
      complaintCount: 0,
    })
    expect(created).not.toHaveProperty('password')
    expect(created).not.toHaveProperty('passwordHash')

    expect(() =>
      createAdminCustomer({
        name: 'Duplicate Customer',
        email: 'THARUSHI@EXAMPLE.TEST',
        password: 'Temporary!43',
      }),
    ).toThrowError(AdminRecordError)
    expect(listAdminCustomers()).toHaveLength(4)
  })

  it('creates a purchase with an explicit CRM warranty status', () => {
    const purchase = createAdminPurchase({
      customerId: 'cus-nimali',
      productId: 'prod-lp310dn',
      serialNumber: '',
      purchasedAt: '2026-07-29',
      warrantyStatus: 'OUT_OF_WARRANTY',
    })
    expect(purchase).toMatchObject({
      customerId: 'cus-nimali',
      productModel: 'LP Laser 310DN',
      serialNumber: null,
      purchasedAt: '2026-07-29',
      warrantyStatus: 'OUT_OF_WARRANTY',
    })
  })

  it('derives a new complaint customer from the selected purchase', () => {
    const complaint = createAdminComplaint({
      purchaseId: 'pur-amara-310dn',
      title: 'Repeated network disconnects',
      description: 'The printer disconnects from the network every few minutes.',
      symptoms: ['Connection drops during print jobs'],
      troubleshootingAttempted: ['Restarted the router'],
      category: 'CONNECTIVITY',
      status: 'OPEN',
    })
    expect(complaint).toMatchObject({
      customerId: 'cus-amara',
      purchaseId: 'pur-amara-310dn',
      productModel: 'LP Laser 310DN',
      status: 'OPEN',
    })
  })

  it('does not insert records with missing references or invalid dates', () => {
    expect(() =>
      createAdminPurchase({
        customerId: 'cus-does-not-exist',
        productId: 'prod-lp210',
        serialNumber: 'INVALID-01',
        purchasedAt: '2026-07-29',
        warrantyStatus: 'IN_WARRANTY',
      }),
    ).toThrowError('The selected customer does not exist.')
    expect(() =>
      createAdminPurchase({
        customerId: 'cus-nimali',
        productId: 'prod-lp210',
        serialNumber: 'INVALID-02',
        purchasedAt: '2026-02-31',
        warrantyStatus: 'IN_WARRANTY',
      }),
    ).toThrow()
    expect(() =>
      createAdminComplaint({
        purchaseId: 'pur-does-not-exist',
        title: 'Unknown purchased printer',
        description: 'The referenced purchase record cannot be found.',
        symptoms: ['Unknown device'],
        troubleshootingAttempted: [],
        category: 'OTHER',
        status: 'OPEN',
      }),
    ).toThrowError('The selected purchase does not exist.')
    expect(listAdminPurchases()).toHaveLength(5)
    expect(listAdminComplaints()).toHaveLength(1)
  })
})

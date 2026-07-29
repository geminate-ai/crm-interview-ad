import { asc, desc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { getDb, hashPassword, newId } from '../db'
import {
  complaints,
  customers,
  products,
  purchases,
} from '../db/schema'
import { complaintCreateSchema, warrantyStatuses } from '~/shared/domain'
import type { WarrantyStatus } from '~/shared/domain'

export type AdminCustomerRow = {
  id: string
  name: string
  email: string
  purchaseCount: number
  complaintCount: number
}

export type AdminPurchaseRow = {
  id: string
  customerId: string
  customerName: string
  customerEmail: string
  productModel: string
  serialNumber: string | null
  purchasedAt: string
  warrantyStatus: WarrantyStatus
}

export type AdminComplaintRow = {
  id: string
  customerId: string
  customerName: string
  customerEmail: string
  purchaseId: string
  productModel: string
  title: string
  category: string
  status: 'OPEN' | 'RESOLVED'
  warrantyStatus: WarrantyStatus
  createdAt: string
}

export type AdminProductRow = {
  id: string
  model: string
  family: string
}

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date in YYYY-MM-DD format.')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`)
    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    )
  }, 'Enter a valid purchase date.')

export const adminCustomerCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(8).max(128),
})

export const adminPurchaseCreateSchema = z.object({
  customerId: z.string().trim().min(1),
  productId: z.string().trim().min(1),
  serialNumber: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((value) => value || null),
  purchasedAt: isoDate,
  warrantyStatus: z.enum(warrantyStatuses),
})

export const adminComplaintCreateSchema = complaintCreateSchema.extend({
  status: z.enum(['OPEN', 'RESOLVED']).default('OPEN'),
})

export type AdminCustomerCreateInput = z.infer<
  typeof adminCustomerCreateSchema
>
export type AdminPurchaseCreateInput = z.infer<
  typeof adminPurchaseCreateSchema
>
export type AdminComplaintCreateInput = z.infer<
  typeof adminComplaintCreateSchema
>

export class AdminRecordError extends Error {
  constructor(
    message: string,
    public readonly status: 400 | 404 | 409,
  ) {
    super(message)
  }
}

export function listAdminProducts(): AdminProductRow[] {
  return getDb()
    .select({
      id: products.id,
      model: products.model,
      family: products.family,
    })
    .from(products)
    .orderBy(asc(products.model))
    .all()
}

export function listAdminCustomers(): AdminCustomerRow[] {
  const customerRows = getDb()
    .select({
      id: customers.id,
      name: customers.name,
      email: customers.email,
    })
    .from(customers)
    .orderBy(asc(customers.name))
    .all()
  const purchaseOwners = getDb()
    .select({ customerId: purchases.customerId })
    .from(purchases)
    .all()
  const complaintOwners = getDb()
    .select({ customerId: complaints.customerId })
    .from(complaints)
    .all()
  return customerRows.map((customer) => ({
    ...customer,
    purchaseCount: purchaseOwners.filter(
      (purchase) => purchase.customerId === customer.id,
    ).length,
    complaintCount: complaintOwners.filter(
      (complaint) => complaint.customerId === customer.id,
    ).length,
  }))
}

export function listAdminPurchases(): AdminPurchaseRow[] {
  return getDb()
    .select({
      id: purchases.id,
      customerId: customers.id,
      customerName: customers.name,
      customerEmail: customers.email,
      productModel: products.model,
      serialNumber: purchases.serialNumber,
      purchasedAt: purchases.purchasedAt,
      warrantyStatus: purchases.warrantyStatus,
    })
    .from(purchases)
    .innerJoin(customers, eq(customers.id, purchases.customerId))
    .innerJoin(products, eq(products.id, purchases.productId))
    .orderBy(desc(purchases.purchasedAt))
    .all()
}

export function listAdminComplaints(): AdminComplaintRow[] {
  return getDb()
    .select({
      id: complaints.id,
      customerId: customers.id,
      customerName: customers.name,
      customerEmail: customers.email,
      purchaseId: purchases.id,
      productModel: products.model,
      title: complaints.title,
      category: complaints.category,
      status: complaints.status,
      warrantyStatus: purchases.warrantyStatus,
      createdAt: complaints.createdAt,
    })
    .from(complaints)
    .innerJoin(customers, eq(customers.id, complaints.customerId))
    .innerJoin(purchases, eq(purchases.id, complaints.purchaseId))
    .innerJoin(products, eq(products.id, purchases.productId))
    .orderBy(desc(complaints.createdAt))
    .all()
}

export function getAdminOverview() {
  const customerRows = listAdminCustomers()
  const purchaseRows = listAdminPurchases()
  const complaintRows = listAdminComplaints()
  return {
    stats: {
      customers: customerRows.length,
      purchases: purchaseRows.length,
      complaints: complaintRows.length,
      openComplaints: complaintRows.filter(
        (complaint) => complaint.status === 'OPEN',
      ).length,
      inWarranty: purchaseRows.filter(
        (purchase) => purchase.warrantyStatus === 'IN_WARRANTY',
      ).length,
    },
    recentComplaints: complaintRows.slice(0, 5),
  }
}

export function createAdminCustomer(input: AdminCustomerCreateInput) {
  const parsed = adminCustomerCreateSchema.parse(input)
  const existing = getDb()
    .select({ id: customers.id })
    .from(customers)
    .where(eq(customers.email, parsed.email))
    .get()
  if (existing) {
    throw new AdminRecordError(
      'A customer with this email already exists.',
      409,
    )
  }

  const id = newId('cus')
  try {
    getDb()
      .insert(customers)
      .values({
        id,
        name: parsed.name,
        email: parsed.email,
        passwordHash: hashPassword(parsed.password),
      })
      .run()
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('UNIQUE constraint failed: customers.email')
    ) {
      throw new AdminRecordError(
        'A customer with this email already exists.',
        409,
      )
    }
    throw error
  }
  return listAdminCustomers().find((customer) => customer.id === id)!
}

export function createAdminPurchase(input: AdminPurchaseCreateInput) {
  const parsed = adminPurchaseCreateSchema.parse(input)
  const customer = getDb()
    .select({ id: customers.id })
    .from(customers)
    .where(eq(customers.id, parsed.customerId))
    .get()
  if (!customer) {
    throw new AdminRecordError('The selected customer does not exist.', 404)
  }
  const product = getDb()
    .select({ id: products.id })
    .from(products)
    .where(eq(products.id, parsed.productId))
    .get()
  if (!product) {
    throw new AdminRecordError('The selected product does not exist.', 404)
  }

  const id = newId('pur')
  getDb()
    .insert(purchases)
    .values({
      id,
      customerId: parsed.customerId,
      productId: parsed.productId,
      serialNumber: parsed.serialNumber,
      purchasedAt: parsed.purchasedAt,
      warrantyStatus: parsed.warrantyStatus,
    })
    .run()
  return listAdminPurchases().find((purchase) => purchase.id === id)!
}

export function createAdminComplaint(input: AdminComplaintCreateInput) {
  const parsed = adminComplaintCreateSchema.parse(input)
  const id = newId('cmp')
  getDb().transaction((tx) => {
    const purchase = tx
      .select({
        id: purchases.id,
        customerId: purchases.customerId,
      })
      .from(purchases)
      .where(eq(purchases.id, parsed.purchaseId))
      .get()
    if (!purchase) {
      throw new AdminRecordError(
        'The selected purchase does not exist.',
        404,
      )
    }
    tx.insert(complaints)
      .values({
        id,
        customerId: purchase.customerId,
        purchaseId: purchase.id,
        title: parsed.title,
        description: parsed.description,
        symptomsJson: JSON.stringify(parsed.symptoms),
        troubleshootingJson: JSON.stringify(
          parsed.troubleshootingAttempted,
        ),
        category: parsed.category,
        status: parsed.status,
        createdAt: new Date().toISOString(),
      })
      .run()
    })
  return listAdminComplaints().find((complaint) => complaint.id === id)!
}

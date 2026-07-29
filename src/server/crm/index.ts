import { and, desc, eq } from 'drizzle-orm'
import { getDb, newId } from '../db'
import {
  complaints,
  products,
  purchases,
} from '../db/schema'
import { complaintCreateSchema } from '~/shared/domain'
import type {
  Complaint,
  ComplaintCreateInput,
  Customer,
  Purchase,
} from '~/shared/domain'

const purchaseSelection = {
  id: purchases.id,
  customerId: purchases.customerId,
  productId: purchases.productId,
  productModel: products.model,
  serialNumber: purchases.serialNumber,
  purchasedAt: purchases.purchasedAt,
  warrantyStatus: purchases.warrantyStatus,
}

export function listPurchases(customerId: string): Purchase[] {
  return getDb()
    .select(purchaseSelection)
    .from(purchases)
    .innerJoin(products, eq(products.id, purchases.productId))
    .where(eq(purchases.customerId, customerId))
    .orderBy(desc(purchases.purchasedAt))
    .all()
}

export function getPurchase(
  customerId: string,
  purchaseId: string,
): Purchase | null {
  return (
    getDb()
      .select(purchaseSelection)
      .from(purchases)
      .innerJoin(products, eq(products.id, purchases.productId))
      .where(
        and(
          eq(purchases.customerId, customerId),
          eq(purchases.id, purchaseId),
        ),
      )
      .get() ?? null
  )
}

const complaintSelection = {
  id: complaints.id,
  customerId: complaints.customerId,
  purchaseId: complaints.purchaseId,
  productId: purchases.productId,
  productModel: products.model,
  serialNumber: purchases.serialNumber,
  title: complaints.title,
  description: complaints.description,
  symptomsJson: complaints.symptomsJson,
  troubleshootingJson: complaints.troubleshootingJson,
  warrantyStatus: purchases.warrantyStatus,
  category: complaints.category,
  status: complaints.status,
  createdAt: complaints.createdAt,
}

type ComplaintSelection = ReturnType<typeof selectComplaintRows>[number]

function selectComplaintRows(customerId: string) {
  return getDb()
    .select(complaintSelection)
    .from(complaints)
    .innerJoin(purchases, eq(purchases.id, complaints.purchaseId))
    .innerJoin(products, eq(products.id, purchases.productId))
    .where(eq(complaints.customerId, customerId))
    .orderBy(desc(complaints.createdAt))
    .all()
}

const mapComplaint = (row: ComplaintSelection): Complaint => ({
  id: row.id,
  customerId: row.customerId,
  purchaseId: row.purchaseId,
  productId: row.productId,
  productModel: row.productModel,
  serialNumber: row.serialNumber,
  title: row.title,
  description: row.description,
  symptoms: JSON.parse(row.symptomsJson) as string[],
  troubleshootingAttempted: JSON.parse(
    row.troubleshootingJson,
  ) as string[],
  warrantyStatus: row.warrantyStatus,
  category: row.category,
  status: row.status,
  createdAt: row.createdAt,
})

export function listComplaints(customerId: string) {
  return selectComplaintRows(customerId).map(mapComplaint)
}

export function getComplaint(customerId: string, complaintId: string) {
  const row = getDb()
    .select(complaintSelection)
    .from(complaints)
    .innerJoin(purchases, eq(purchases.id, complaints.purchaseId))
    .innerJoin(products, eq(products.id, purchases.productId))
    .where(
      and(
        eq(complaints.customerId, customerId),
        eq(complaints.id, complaintId),
      ),
    )
    .get()
  return row ? mapComplaint(row) : null
}

export function createComplaint(
  customer: Customer,
  input: ComplaintCreateInput,
) {
  const parsed = complaintCreateSchema.parse(input)
  const purchase = getPurchase(customer.id, parsed.purchaseId)
  if (!purchase) return null
  const id = newId('cmp')
  getDb()
    .insert(complaints)
    .values({
      id,
      customerId: customer.id,
      purchaseId: purchase.id,
      title: parsed.title,
      description: parsed.description,
      symptomsJson: JSON.stringify(parsed.symptoms),
      troubleshootingJson: JSON.stringify(parsed.troubleshootingAttempted),
      category: parsed.category,
      status: 'OPEN',
      createdAt: new Date().toISOString(),
    })
    .run()
  return getComplaint(customer.id, id)
}

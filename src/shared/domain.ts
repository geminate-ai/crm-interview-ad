import { z } from 'zod'

export const warrantyStatuses = ['IN_WARRANTY', 'OUT_OF_WARRANTY'] as const
export type WarrantyStatus = (typeof warrantyStatuses)[number]

export type Customer = { id: string; name: string; email: string }
export type Admin = { id: string; name: string; email: string }

export type Purchase = {
  id: string
  customerId: string
  productId: string
  productModel: string
  serialNumber: string | null
  purchasedAt: string
  warrantyStatus: WarrantyStatus
}

export type Complaint = {
  id: string
  customerId: string
  purchaseId: string
  productId: string
  productModel: string
  serialNumber: string | null
  title: string
  description: string
  symptoms: string[]
  troubleshootingAttempted: string[]
  warrantyStatus: WarrantyStatus
  category: string
  status: 'OPEN' | 'RESOLVED'
  createdAt: string
}

export const complaintCreateSchema = z.object({
  purchaseId: z.string().min(1),
  title: z.string().trim().min(5).max(120),
  description: z.string().trim().min(10).max(4000),
  symptoms: z.array(z.string().trim().min(1)).min(1).max(20),
  troubleshootingAttempted: z.array(z.string().trim().min(1)).max(20),
  category: z.enum([
    'PAPER_FEED',
    'CONNECTIVITY',
    'PRINT_QUALITY',
    'POWER',
    'SAFETY',
    'OTHER',
  ]),
})
export type ComplaintCreateInput = z.infer<typeof complaintCreateSchema>

export const chatRequestSchema = z.object({
  conversationId: z.string().min(3).max(120),
  message: z.string().trim().min(1).max(4000),
})

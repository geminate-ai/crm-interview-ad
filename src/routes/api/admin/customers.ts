import { createFileRoute } from '@tanstack/react-router'
import {
  AdminRecordError,
  adminCustomerCreateSchema,
  createAdminCustomer,
  listAdminCustomers,
} from '~/server/admin'
import { adminFromSession, adminUnauthorized } from '~/server/auth'

export const Route = createFileRoute('/api/admin/customers')({
  server: {
    handlers: {
      GET: ({ request }) =>
        adminFromSession(request)
          ? Response.json({ customers: listAdminCustomers() })
          : adminUnauthorized(),
      POST: async ({ request }) => {
        if (!adminFromSession(request)) return adminUnauthorized()
        const parsed = adminCustomerCreateSchema.safeParse(
          await request.json().catch(() => null),
        )
        if (!parsed.success) {
          return Response.json(
            { error: parsed.error.issues[0]?.message ?? 'Invalid customer.' },
            { status: 400 },
          )
        }
        try {
          return Response.json(
            { customer: createAdminCustomer(parsed.data) },
            { status: 201 },
          )
        } catch (error) {
          if (error instanceof AdminRecordError) {
            return Response.json(
              { error: error.message },
              { status: error.status },
            )
          }
          throw error
        }
      },
    },
  },
})

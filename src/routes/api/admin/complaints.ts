import { createFileRoute } from '@tanstack/react-router'
import {
  AdminRecordError,
  adminComplaintCreateSchema,
  createAdminComplaint,
  listAdminComplaints,
} from '~/server/admin'
import { adminFromSession, adminUnauthorized } from '~/server/auth'

export const Route = createFileRoute('/api/admin/complaints')({
  server: {
    handlers: {
      GET: ({ request }) =>
        adminFromSession(request)
          ? Response.json({ complaints: listAdminComplaints() })
          : adminUnauthorized(),
      POST: async ({ request }) => {
        if (!adminFromSession(request)) return adminUnauthorized()
        const parsed = adminComplaintCreateSchema.safeParse(
          await request.json().catch(() => null),
        )
        if (!parsed.success) {
          return Response.json(
            { error: parsed.error.issues[0]?.message ?? 'Invalid complaint.' },
            { status: 400 },
          )
        }
        try {
          return Response.json(
            { complaint: createAdminComplaint(parsed.data) },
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

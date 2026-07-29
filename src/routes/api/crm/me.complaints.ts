import { createFileRoute } from '@tanstack/react-router'
import { ZodError } from 'zod'
import { customerFromCrmRequest, unauthorized } from '~/server/auth'
import { createComplaint, listComplaints } from '~/server/crm'
import type { ComplaintCreateInput } from '~/shared/domain'

export const Route = createFileRoute('/api/crm/me/complaints')({
  server: {
    handlers: {
      GET: ({ request }) => {
        const customer = customerFromCrmRequest(request)
        return customer
          ? Response.json({ complaints: listComplaints(customer.id) })
          : unauthorized()
      },
      POST: async ({ request }) => {
        const customer = customerFromCrmRequest(request)
        if (!customer) return unauthorized()
        try {
          const complaint = createComplaint(
            customer,
            (await request.json()) as ComplaintCreateInput,
          )
          return complaint
            ? Response.json(complaint, { status: 201 })
            : Response.json({ error: 'Purchase not found' }, { status: 404 })
        } catch (error) {
          if (error instanceof ZodError) {
            return Response.json(
              { error: 'Incomplete complaint payload', fields: error.issues },
              { status: 400 },
            )
          }
          throw error
        }
      },
    },
  },
})

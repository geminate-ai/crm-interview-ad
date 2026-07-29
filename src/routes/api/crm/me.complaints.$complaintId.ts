import { createFileRoute } from '@tanstack/react-router'
import { customerFromCrmRequest, unauthorized } from '~/server/auth'
import { getComplaint } from '~/server/crm'

export const Route = createFileRoute('/api/crm/me/complaints/$complaintId')({
  server: {
    handlers: {
      GET: ({ request, params }) => {
        const customer = customerFromCrmRequest(request)
        if (!customer) return unauthorized()
        const complaint = getComplaint(customer.id, params.complaintId)
        return complaint
          ? Response.json(complaint)
          : Response.json({ error: 'Complaint not found' }, { status: 404 })
      },
    },
  },
})

import { createFileRoute } from '@tanstack/react-router'
import { customerFromCrmRequest, unauthorized } from '~/server/auth'

export const Route = createFileRoute('/api/crm/me')({
  server: {
    handlers: {
      GET: ({ request }) => {
        const customer = customerFromCrmRequest(request)
        return customer ? Response.json(customer) : unauthorized()
      },
    },
  },
})

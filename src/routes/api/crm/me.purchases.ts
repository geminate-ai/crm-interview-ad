import { createFileRoute } from '@tanstack/react-router'
import { customerFromCrmRequest, unauthorized } from '~/server/auth'
import { listPurchases } from '~/server/crm'

export const Route = createFileRoute('/api/crm/me/purchases')({
  server: {
    handlers: {
      GET: ({ request }) => {
        const customer = customerFromCrmRequest(request)
        return customer
          ? Response.json({ purchases: listPurchases(customer.id) })
          : unauthorized()
      },
    },
  },
})

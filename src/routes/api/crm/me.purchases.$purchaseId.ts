import { createFileRoute } from '@tanstack/react-router'
import { customerFromCrmRequest, unauthorized } from '~/server/auth'
import { getPurchase } from '~/server/crm'

export const Route = createFileRoute('/api/crm/me/purchases/$purchaseId')({
  server: {
    handlers: {
      GET: ({ request, params }) => {
        const customer = customerFromCrmRequest(request)
        if (!customer) return unauthorized()
        const purchase = getPurchase(customer.id, params.purchaseId)
        return purchase
          ? Response.json(purchase)
          : Response.json({ error: 'Purchase not found' }, { status: 404 })
      },
    },
  },
})

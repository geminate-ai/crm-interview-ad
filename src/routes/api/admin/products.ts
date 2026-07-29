import { createFileRoute } from '@tanstack/react-router'
import { listAdminProducts } from '~/server/admin'
import { adminFromSession, adminUnauthorized } from '~/server/auth'

export const Route = createFileRoute('/api/admin/products')({
  server: {
    handlers: {
      GET: ({ request }) =>
        adminFromSession(request)
          ? Response.json({ products: listAdminProducts() })
          : adminUnauthorized(),
    },
  },
})

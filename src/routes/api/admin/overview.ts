import { createFileRoute } from '@tanstack/react-router'
import { getAdminOverview } from '~/server/admin'
import { adminFromSession, adminUnauthorized } from '~/server/auth'

export const Route = createFileRoute('/api/admin/overview')({
  server: {
    handlers: {
      GET: ({ request }) =>
        adminFromSession(request)
          ? Response.json(getAdminOverview())
          : adminUnauthorized(),
    },
  },
})

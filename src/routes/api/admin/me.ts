import { createFileRoute } from '@tanstack/react-router'
import { adminFromSession, adminUnauthorized } from '~/server/auth'

export const Route = createFileRoute('/api/admin/me')({
  server: {
    handlers: {
      GET: ({ request }) => {
        const admin = adminFromSession(request)
        return admin ? Response.json(admin) : adminUnauthorized()
      },
    },
  },
})

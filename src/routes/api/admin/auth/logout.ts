import { createFileRoute } from '@tanstack/react-router'
import { clearAdminSession } from '~/server/auth'

export const Route = createFileRoute('/api/admin/auth/logout')({
  server: {
    handlers: {
      POST: ({ request }) =>
        Response.json(
          { ok: true },
          { headers: { 'Set-Cookie': clearAdminSession(request) } },
        ),
    },
  },
})

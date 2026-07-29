import { createFileRoute } from '@tanstack/react-router'
import { clearSession } from '~/server/auth'

export const Route = createFileRoute('/api/auth/logout')({
  server: {
    handlers: {
      POST: ({ request }) =>
        Response.json(
          { ok: true },
          { headers: { 'Set-Cookie': clearSession(request) } },
        ),
    },
  },
})

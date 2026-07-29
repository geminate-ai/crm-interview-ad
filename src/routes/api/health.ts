import { createFileRoute } from '@tanstack/react-router'
import { getDb } from '~/server/db'

export const Route = createFileRoute('/api/health')({
  server: {
    handlers: {
      GET: () => {
        getDb()
        return Response.json({ status: 'ok' })
      },
    },
  },
})

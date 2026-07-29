import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import {
  createAdminSession,
  verifyAdminLogin,
} from '~/server/auth'

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export const Route = createFileRoute('/api/admin/auth/login')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = loginSchema.safeParse(
          await request.json().catch(() => null),
        )
        if (!parsed.success) {
          return Response.json(
            { error: 'Email and password are required.' },
            { status: 400 },
          )
        }
        const admin = verifyAdminLogin(
          parsed.data.email,
          parsed.data.password,
        )
        if (!admin) {
          return Response.json(
            { error: 'Invalid administrator credentials.' },
            { status: 401 },
          )
        }
        return Response.json(
          { admin },
          { headers: { 'Set-Cookie': createAdminSession(admin.id) } },
        )
      },
    },
  },
})

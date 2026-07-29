import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { createSession, verifyLogin } from '~/server/auth'

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export const Route = createFileRoute('/api/auth/login')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = loginSchema.safeParse(await request.json().catch(() => null))
        if (!parsed.success) {
          return Response.json({ error: 'Email and password are required.' }, { status: 400 })
        }
        const customer = verifyLogin(parsed.data.email, parsed.data.password)
        if (!customer) {
          return Response.json({ error: 'Invalid email or password.' }, { status: 401 })
        }
        return Response.json(
          { customer },
          { headers: { 'Set-Cookie': createSession(customer.id) } },
        )
      },
    },
  },
})

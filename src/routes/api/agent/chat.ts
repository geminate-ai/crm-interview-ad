import { createFileRoute } from '@tanstack/react-router'
import { customerFromSession, issueScopedCredential, unauthorized } from '~/server/auth'
import { chatRequestSchema } from '~/shared/domain'
import { createCrmClient } from '~/agent/crm/client'
import { respondToTurn } from '~/agent/implementation/respond'
import { saveMessage } from '~/server/conversations'

const streamText = (text: string) => {
  const encoder = new TextEncoder()
  return new ReadableStream({
    async start(controller) {
      for (const word of text.split(/(\s+)/)) {
        controller.enqueue(encoder.encode(word))
        await new Promise((resolve) => setTimeout(resolve, 8))
      }
      controller.close()
    },
  })
}

const recordStream = (
  source: ReadableStream<Uint8Array>,
  onComplete: (text: string) => void,
) => {
  const reader = source.getReader()
  const decoder = new TextDecoder()
  let complete = ''
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { value, done } = await reader.read()
      if (done) {
        complete += decoder.decode()
        onComplete(complete)
        controller.close()
        return
      }
      complete += decoder.decode(value, { stream: true })
      controller.enqueue(value)
    },
    cancel(reason) {
      return reader.cancel(reason)
    },
  })
}

export const Route = createFileRoute('/api/agent/chat')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const customer = customerFromSession(request)
        if (!customer) return unauthorized()
        const parsed = chatRequestSchema.safeParse(
          await request.json().catch(() => null),
        )
        if (!parsed.success) {
          return Response.json({ error: 'Invalid chat request' }, { status: 400 })
        }

        const { conversationId, message } = parsed.data
        saveMessage(customer.id, conversationId, 'user', message)
        const credential = issueScopedCredential(customer.id)
        const origin = new URL(request.url).origin

        let response: Response
        if (process.env.AGENT_SERVICE_URL) {
          response = await fetch(process.env.AGENT_SERVICE_URL, {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              'x-lankaprint-crm-token': credential.token,
              'x-agent-service-secret':
                process.env.AGENT_SERVICE_SHARED_SECRET ?? '',
            },
            body: JSON.stringify({
              conversationId,
              message,
              customer: { id: customer.id, name: customer.name },
              crmBaseUrl: origin,
            }),
          })
          if (!response.ok || !response.body) {
            return Response.json(
              { error: 'The support assistant is temporarily unavailable.' },
              { status: 502 },
            )
          }
        } else {
          const text = await respondToTurn({
            conversationId,
            message,
            customer: { id: customer.id, name: customer.name },
            crm: createCrmClient(origin, credential.token),
          })
          response = new Response(streamText(text))
        }

        if (!response.body) {
          return Response.json(
            { error: 'The support assistant is temporarily unavailable.' },
            { status: 502 },
          )
        }
        return new Response(
          recordStream(response.body, (text) =>
            saveMessage(customer.id, conversationId, 'assistant', text),
          ),
          {
            headers: {
              'content-type': 'text/plain; charset=utf-8',
              'cache-control': 'no-store',
            },
          },
        )
      },
    },
  },
})

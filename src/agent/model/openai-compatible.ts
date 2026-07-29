export type ModelMessage = {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export type ModelConfig = {
  apiKey: string
  baseUrl: string
  model: string
}

export function getModelConfig(): ModelConfig {
  const apiKey = process.env.OPENAI_API_KEY
  const model = process.env.OPENAI_MODEL
  if (!apiKey || !model) {
    throw new Error(
      'Model provider is not configured. Set OPENAI_API_KEY and OPENAI_MODEL.',
    )
  }
  return {
    apiKey,
    model,
    baseUrl: (process.env.OPENAI_BASE_URL ?? 'https://api.openai.com/v1').replace(
      /\/$/,
      '',
    ),
  }
}

/**
 * Minimal OpenAI-compatible seam. Candidates may replace this with any SDK or agent
 * framework, provided the three environment variables continue to work.
 */
export async function completeText(messages: ModelMessage[]) {
  const config = getModelConfig()
  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${config.apiKey}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ model: config.model, messages }),
  })
  if (!response.ok) {
    throw new Error(`Model provider request failed (${response.status})`)
  }
  const body = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>
  }
  const content = body.choices?.[0]?.message?.content
  if (!content) throw new Error('Model provider returned no text.')
  return content
}

import type { CrmClient } from '../crm/client'

export type AgentTurn = {
  conversationId: string
  message: string
  customer: { id: string; name: string }
  crm: CrmClient
}

/**
 * Candidate-owned entry point.
 *
 * Replace this baseline reply with the complaint workflow described in BRIEF.md.
 * Keep all CRM access through `turn.crm` and use the supplied knowledge search.
 */
export async function respondToTurn(turn: AgentTurn): Promise<string> {
  const purchases = await turn.crm.purchases()
  const productWord = purchases.length === 1 ? 'printer' : 'printers'
  return `Hello ${turn.customer.name.split(' ')[0]}. I can help with your ${purchases.length} registered ${productWord}. The starter chat is connected and streaming; replace src/agent/implementation/respond.ts with your agent workflow.`
}

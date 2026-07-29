import { getDb, newId } from '../db'
import { asc, and, eq, sql } from 'drizzle-orm'
import {
  conversationMessages,
  conversations,
} from '../db/schema'

export function saveMessage(
  customerId: string,
  conversationId: string,
  role: 'user' | 'assistant',
  content: string,
) {
  const db = getDb()
  const now = new Date().toISOString()
  db.insert(conversations)
    .values({
      id: conversationId,
      customerId,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [conversations.id, conversations.customerId],
      set: { updatedAt: sql`excluded.updated_at` },
    })
    .run()
  db.insert(conversationMessages)
    .values({
      id: newId('msg'),
      conversationId,
      customerId,
      role,
      content,
      createdAt: now,
    })
    .run()
}

export function getMessages(customerId: string, conversationId: string) {
  return getDb()
    .select({
      role: conversationMessages.role,
      content: conversationMessages.content,
      createdAt: conversationMessages.createdAt,
    })
    .from(conversationMessages)
    .where(
      and(
        eq(conversationMessages.customerId, customerId),
        eq(conversationMessages.conversationId, conversationId),
      ),
    )
    .orderBy(asc(conversationMessages.createdAt))
    .all()
}

import {
  index,
  foreignKey,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'

export const customers = sqliteTable(
  'customers',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    passwordHash: text('password_hash').notNull(),
  },
  (table) => [uniqueIndex('customers_email_idx').on(table.email)],
)

export const admins = sqliteTable(
  'admins',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    passwordHash: text('password_hash').notNull(),
  },
  (table) => [uniqueIndex('admins_email_idx').on(table.email)],
)

export const products = sqliteTable(
  'products',
  {
    id: text('id').primaryKey(),
    model: text('model').notNull(),
    family: text('family').notNull(),
    summary: text('summary').notNull(),
  },
  (table) => [uniqueIndex('products_model_idx').on(table.model)],
)

export const purchases = sqliteTable(
  'purchases',
  {
    id: text('id').primaryKey(),
    customerId: text('customer_id')
      .notNull()
      .references(() => customers.id),
    productId: text('product_id')
      .notNull()
      .references(() => products.id),
    serialNumber: text('serial_number'),
    purchasedAt: text('purchased_at').notNull(),
    warrantyStatus: text('warranty_status', {
      enum: ['IN_WARRANTY', 'OUT_OF_WARRANTY'],
    }).notNull(),
  },
  (table) => [index('purchases_customer_idx').on(table.customerId)],
)

export const complaints = sqliteTable(
  'complaints',
  {
    id: text('id').primaryKey(),
    customerId: text('customer_id')
      .notNull()
      .references(() => customers.id),
    purchaseId: text('purchase_id')
      .notNull()
      .references(() => purchases.id),
    title: text('title').notNull(),
    description: text('description').notNull(),
    symptomsJson: text('symptoms_json').notNull(),
    troubleshootingJson: text('troubleshooting_json').notNull(),
    category: text('category').notNull(),
    status: text('status', { enum: ['OPEN', 'RESOLVED'] }).notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('complaints_customer_idx').on(table.customerId)],
)

export const sessions = sqliteTable('sessions', {
  tokenHash: text('token_hash').primaryKey(),
  customerId: text('customer_id')
    .notNull()
    .references(() => customers.id),
  expiresAt: text('expires_at').notNull(),
})

export const adminSessions = sqliteTable('admin_sessions', {
  tokenHash: text('token_hash').primaryKey(),
  adminId: text('admin_id')
    .notNull()
    .references(() => admins.id),
  expiresAt: text('expires_at').notNull(),
})

export const apiCredentials = sqliteTable('api_credentials', {
  tokenHash: text('token_hash').primaryKey(),
  customerId: text('customer_id')
    .notNull()
    .references(() => customers.id),
  expiresAt: text('expires_at').notNull(),
})

export const conversations = sqliteTable(
  'conversations',
  {
    id: text('id').notNull(),
    customerId: text('customer_id')
      .notNull()
      .references(() => customers.id),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [primaryKey({ columns: [table.id, table.customerId] })],
)

export const conversationMessages = sqliteTable(
  'conversation_messages',
  {
    id: text('id').primaryKey(),
    conversationId: text('conversation_id').notNull(),
    customerId: text('customer_id').notNull(),
    role: text('role', { enum: ['user', 'assistant'] }).notNull(),
    content: text('content').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.conversationId, table.customerId],
      foreignColumns: [conversations.id, conversations.customerId],
    }),
  ],
)

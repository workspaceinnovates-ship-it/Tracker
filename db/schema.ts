import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
export const workspaces=sqliteTable('workspaces',{
 userId:text('user_id').primaryKey(),
 stateJson:text('state_json').notNull(),
 revision:integer('revision').notNull(),
 updatedAt:text('updated_at').notNull(),
});
export const pinSessions=sqliteTable('pin_sessions',{
 tokenHash:text('token_hash').primaryKey(),
 expiresAt:integer('expires_at').notNull(),
 createdAt:integer('created_at').notNull(),
});
export const pinAttempts=sqliteTable('pin_attempts',{
 bucket:text('bucket').primaryKey(),
 failures:integer('failures').notNull(),
 expiresAt:integer('expires_at').notNull(),
});

import { sql } from "drizzle-orm";
import { pgTable, text, varchar, jsonb, real, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const faqs = pgTable("faqs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  category: text("category"),
  keywords: jsonb("keywords").default([]),
  processedQuestion: text("processed_question"), // preprocessed text for matching
  createdAt: timestamp("created_at").defaultNow(),
});

export const chatSessions = pgTable("chat_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: text("session_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").references(() => chatSessions.id),
  message: text("message").notNull(),
  response: text("response"),
  confidence: real("confidence"),
  matchedFaqId: varchar("matched_faq_id").references(() => faqs.id),
  isUser: boolean("is_user").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const nlpSettings = pgTable("nlp_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  similarityThreshold: real("similarity_threshold").default(0.7),
  enableStemming: boolean("enable_stemming").default(true),
  removeStopwords: boolean("remove_stopwords").default(true),
  enableLemmatization: boolean("enable_lemmatization").default(false),
  algorithm: text("algorithm").default("cosine"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertFaqSchema = createInsertSchema(faqs).omit({
  id: true,
  processedQuestion: true,
  createdAt: true,
});

export const insertChatSessionSchema = createInsertSchema(chatSessions).omit({
  id: true,
  createdAt: true,
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  createdAt: true,
});

export const insertNlpSettingsSchema = createInsertSchema(nlpSettings).omit({
  id: true,
  updatedAt: true,
});

export type InsertFaq = z.infer<typeof insertFaqSchema>;
export type Faq = typeof faqs.$inferSelect;
export type InsertChatSession = z.infer<typeof insertChatSessionSchema>;
export type ChatSession = typeof chatSessions.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertNlpSettings = z.infer<typeof insertNlpSettingsSchema>;
export type NlpSettings = typeof nlpSettings.$inferSelect;

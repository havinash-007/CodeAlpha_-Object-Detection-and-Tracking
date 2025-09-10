import { type Faq, type InsertFaq, type ChatSession, type InsertChatSession, type ChatMessage, type InsertChatMessage, type NlpSettings, type InsertNlpSettings } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // FAQ operations
  getFaqs(): Promise<Faq[]>;
  getFaq(id: string): Promise<Faq | undefined>;
  createFaq(faq: InsertFaq): Promise<Faq>;
  createFaqs(faqs: InsertFaq[]): Promise<Faq[]>;
  deleteFaq(id: string): Promise<void>;
  clearFaqs(): Promise<void>;
  
  // Chat session operations
  getChatSession(sessionId: string): Promise<ChatSession | undefined>;
  createChatSession(session: InsertChatSession): Promise<ChatSession>;
  
  // Chat message operations
  getChatMessages(sessionId: string): Promise<ChatMessage[]>;
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
  
  // NLP settings operations
  getNlpSettings(): Promise<NlpSettings>;
  updateNlpSettings(settings: InsertNlpSettings): Promise<NlpSettings>;
}

export class MemStorage implements IStorage {
  private faqs: Map<string, Faq>;
  private chatSessions: Map<string, ChatSession>;
  private chatMessages: Map<string, ChatMessage[]>;
  private nlpSettings: NlpSettings;

  constructor() {
    this.faqs = new Map();
    this.chatSessions = new Map();
    this.chatMessages = new Map();
    this.nlpSettings = {
      id: randomUUID(),
      similarityThreshold: 0.7,
      enableStemming: true,
      removeStopwords: true,
      enableLemmatization: false,
      algorithm: "cosine",
      updatedAt: new Date(),
    };

    // Initialize with some sample FAQs
    this.initializeSampleFaqs();
  }

  private async initializeSampleFaqs() {
    const sampleFaqs: InsertFaq[] = [
      {
        question: "How do I reset my password?",
        answer: "To reset your password, follow these steps:\n1. Go to the login page\n2. Click 'Forgot Password?'\n3. Enter your email address\n4. Check your email for reset instructions\n5. Follow the link and create a new password",
        category: "Account Management",
        keywords: ["password", "reset", "forgot", "login"],
      },
      {
        question: "What are your business hours?",
        answer: "Our customer support is available Monday through Friday, 9 AM to 6 PM EST. For urgent issues outside these hours, you can submit a ticket through our support portal.",
        category: "Support Hours",
        keywords: ["business", "hours", "support", "available"],
      },
      {
        question: "How do I create an account?",
        answer: "To create an account:\n1. Click the 'Sign Up' button on our homepage\n2. Enter your email address and choose a strong password\n3. Verify your email address by clicking the link sent to you\n4. Complete your profile information\n5. Start using our services!",
        category: "Account Management",
        keywords: ["create", "account", "signup", "register"],
      },
      {
        question: "What payment methods do you accept?",
        answer: "We accept all major credit cards (Visa, MasterCard, American Express), PayPal, bank transfers, and digital wallets like Apple Pay and Google Pay. All transactions are secured with 256-bit SSL encryption.",
        category: "Billing",
        keywords: ["payment", "credit card", "paypal", "billing"],
      },
      {
        question: "How do I cancel my subscription?",
        answer: "To cancel your subscription:\n1. Log into your account\n2. Go to 'Account Settings'\n3. Click on 'Subscription'\n4. Select 'Cancel Subscription'\n5. Confirm your cancellation\nYour subscription will remain active until the end of your current billing period.",
        category: "Subscription",
        keywords: ["cancel", "subscription", "billing", "account"],
      },
    ];

    for (const faq of sampleFaqs) {
      await this.createFaq(faq);
    }
  }

  async getFaqs(): Promise<Faq[]> {
    return Array.from(this.faqs.values());
  }

  async getFaq(id: string): Promise<Faq | undefined> {
    return this.faqs.get(id);
  }

  async createFaq(insertFaq: InsertFaq): Promise<Faq> {
    const id = randomUUID();
    const faq: Faq = {
      ...insertFaq,
      id,
      category: insertFaq.category || null,
      keywords: insertFaq.keywords || null,
      processedQuestion: null,
      createdAt: new Date(),
    };
    this.faqs.set(id, faq);
    return faq;
  }

  async createFaqs(insertFaqs: InsertFaq[]): Promise<Faq[]> {
    const faqs: Faq[] = [];
    for (const insertFaq of insertFaqs) {
      const faq = await this.createFaq(insertFaq);
      faqs.push(faq);
    }
    return faqs;
  }

  async deleteFaq(id: string): Promise<void> {
    this.faqs.delete(id);
  }

  async clearFaqs(): Promise<void> {
    this.faqs.clear();
  }

  async getChatSession(sessionId: string): Promise<ChatSession | undefined> {
    return this.chatSessions.get(sessionId);
  }

  async createChatSession(insertSession: InsertChatSession): Promise<ChatSession> {
    const id = randomUUID();
    const session: ChatSession = {
      ...insertSession,
      id,
      createdAt: new Date(),
    };
    this.chatSessions.set(id, session);
    this.chatMessages.set(id, []);
    return session;
  }

  async getChatMessages(sessionId: string): Promise<ChatMessage[]> {
    return this.chatMessages.get(sessionId) || [];
  }

  async createChatMessage(insertMessage: InsertChatMessage): Promise<ChatMessage> {
    const id = randomUUID();
    const message: ChatMessage = {
      ...insertMessage,
      id,
      sessionId: insertMessage.sessionId || null,
      response: insertMessage.response || null,
      confidence: insertMessage.confidence || null,
      matchedFaqId: insertMessage.matchedFaqId || null,
      createdAt: new Date(),
    };
    
    if (insertMessage.sessionId) {
      const messages = this.chatMessages.get(insertMessage.sessionId) || [];
      messages.push(message);
      this.chatMessages.set(insertMessage.sessionId, messages);
    }
    
    return message;
  }

  async getNlpSettings(): Promise<NlpSettings> {
    return this.nlpSettings;
  }

  async updateNlpSettings(settings: InsertNlpSettings): Promise<NlpSettings> {
    this.nlpSettings = {
      ...this.nlpSettings,
      ...settings,
      updatedAt: new Date(),
    };
    return this.nlpSettings;
  }
}

export const storage = new MemStorage();

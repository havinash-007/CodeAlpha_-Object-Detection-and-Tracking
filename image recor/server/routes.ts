import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { nlpService } from "./services/nlp";
import { insertFaqSchema, insertChatSessionSchema, insertChatMessageSchema, insertNlpSettingsSchema } from "@shared/schema";
import multer from "multer";
import csv from "csv-parser";
import { Readable } from "stream";

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Initialize NLP service with existing FAQs
  const initializeNLP = async () => {
    const faqs = await storage.getFaqs();
    const settings = await storage.getNlpSettings();
    nlpService.initializeWithFaqs(faqs, {
      enableStemming: settings.enableStemming || true,
      removeStopwords: settings.removeStopwords || true,
      enableLemmatization: settings.enableLemmatization || false,
    });
  };

  await initializeNLP();

  // FAQ Routes
  app.get("/api/faqs", async (req, res) => {
    try {
      const faqs = await storage.getFaqs();
      res.json(faqs);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve FAQs" });
    }
  });

  app.post("/api/faqs", async (req, res) => {
    try {
      const validatedData = insertFaqSchema.parse(req.body);
      const faq = await storage.createFaq(validatedData);
      
      // Reinitialize NLP service with updated FAQs
      await initializeNLP();
      
      res.status(201).json(faq);
    } catch (error) {
      res.status(400).json({ message: "Invalid FAQ data", error });
    }
  });

  app.delete("/api/faqs/:id", async (req, res) => {
    try {
      await storage.deleteFaq(req.params.id);
      
      // Reinitialize NLP service
      await initializeNLP();
      
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete FAQ" });
    }
  });

  app.delete("/api/faqs", async (req, res) => {
    try {
      await storage.clearFaqs();
      
      // Reinitialize NLP service
      await initializeNLP();
      
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to clear FAQs" });
    }
  });

  // File upload route for FAQ datasets
  app.post("/api/faqs/upload", upload.single("dataset"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const fileContent = req.file.buffer.toString();
      const faqs: any[] = [];

      if (req.file.mimetype === "application/json" || req.file.originalname?.endsWith('.json')) {
        // Parse JSON
        const jsonData = JSON.parse(fileContent);
        if (Array.isArray(jsonData)) {
          faqs.push(...jsonData);
        } else {
          faqs.push(jsonData);
        }
      } else if (req.file.mimetype === "text/csv" || req.file.originalname?.endsWith('.csv')) {
        // Parse CSV
        return new Promise((resolve, reject) => {
          const stream = Readable.from(fileContent);
          stream
            .pipe(csv())
            .on('data', (data) => faqs.push(data))
            .on('end', async () => {
              try {
                // Clear existing FAQs if requested
                if (req.body.clearExisting === 'true') {
                  await storage.clearFaqs();
                }

                // Validate and create FAQs
                const validatedFaqs = faqs.map(faq => insertFaqSchema.parse(faq));
                const createdFaqs = await storage.createFaqs(validatedFaqs);
                
                // Reinitialize NLP service
                await initializeNLP();
                
                res.status(201).json({ 
                  message: `Successfully uploaded ${createdFaqs.length} FAQs`,
                  faqs: createdFaqs 
                });
                resolve(undefined);
              } catch (error) {
                res.status(400).json({ message: "Invalid FAQ data in file", error });
                reject(error);
              }
            })
            .on('error', (error) => {
              res.status(400).json({ message: "Failed to parse CSV file", error });
              reject(error);
            });
        });
      } else {
        return res.status(400).json({ message: "Unsupported file format. Please upload CSV or JSON files." });
      }

      // Clear existing FAQs if requested
      if (req.body.clearExisting === 'true') {
        await storage.clearFaqs();
      }

      // Validate and create FAQs
      const validatedFaqs = faqs.map(faq => insertFaqSchema.parse(faq));
      const createdFaqs = await storage.createFaqs(validatedFaqs);
      
      // Reinitialize NLP service
      await initializeNLP();
      
      res.status(201).json({ 
        message: `Successfully uploaded ${createdFaqs.length} FAQs`,
        faqs: createdFaqs 
      });
    } catch (error) {
      res.status(400).json({ message: "Failed to process uploaded file", error });
    }
  });

  // Chat Session Routes
  app.post("/api/chat/sessions", async (req, res) => {
    try {
      const validatedData = insertChatSessionSchema.parse(req.body);
      const session = await storage.createChatSession(validatedData);
      res.status(201).json(session);
    } catch (error) {
      res.status(400).json({ message: "Invalid session data", error });
    }
  });

  app.get("/api/chat/sessions/:sessionId/messages", async (req, res) => {
    try {
      const messages = await storage.getChatMessages(req.params.sessionId);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve messages" });
    }
  });

  // Chat message processing route
  app.post("/api/chat/process", async (req, res) => {
    try {
      const { message, sessionId } = req.body;
      
      if (!message || !sessionId) {
        return res.status(400).json({ message: "Message and sessionId are required" });
      }

      // Get current NLP settings
      const settings = await storage.getNlpSettings();
      
      // Find best matching FAQ
      const match = nlpService.findBestMatch(message, {
        similarityThreshold: settings.similarityThreshold || 0.7,
        enableStemming: settings.enableStemming || true,
        removeStopwords: settings.removeStopwords || true,
        enableLemmatization: settings.enableLemmatization || false,
        algorithm: settings.algorithm || "cosine",
      });

      let response: string;
      let confidence: number = 0;
      let matchedFaqId: string | null = null;

      if (match && match.confidence >= (settings.similarityThreshold || 0.7) * 100) {
        response = match.faq.answer;
        confidence = match.confidence;
        matchedFaqId = match.faq.id;
      } else {
        response = "I couldn't find a relevant answer in our FAQ database for your question. Would you like me to connect you with a human support agent, or could you rephrase your question?";
        confidence = match?.confidence || 0;
      }

      // Save user message
      await storage.createChatMessage({
        sessionId,
        message,
        response: null,
        confidence: null,
        matchedFaqId: null,
        isUser: true,
      });

      // Save bot response
      const botMessage = await storage.createChatMessage({
        sessionId,
        message: response,
        response,
        confidence,
        matchedFaqId,
        isUser: false,
      });

      // Get similar questions for suggestions
      const suggestions = nlpService.findMatches(message, {
        similarityThreshold: 0.1, // Lower threshold for suggestions
        enableStemming: settings.enableStemming || true,
        removeStopwords: settings.removeStopwords || true,
        enableLemmatization: settings.enableLemmatization || false,
        algorithm: settings.algorithm || "cosine",
      }, 3);

      res.json({
        response,
        confidence,
        matchedFaq: match?.faq || null,
        suggestions: suggestions.map(s => ({ 
          question: s.faq.question, 
          confidence: s.confidence 
        })),
        messageId: botMessage.id,
      });

    } catch (error) {
      res.status(500).json({ message: "Failed to process message", error });
    }
  });

  // NLP Settings Routes
  app.get("/api/settings/nlp", async (req, res) => {
    try {
      const settings = await storage.getNlpSettings();
      res.json(settings);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve NLP settings" });
    }
  });

  app.patch("/api/settings/nlp", async (req, res) => {
    try {
      const validatedData = insertNlpSettingsSchema.parse(req.body);
      const settings = await storage.updateNlpSettings(validatedData);
      
      // Reinitialize NLP service with new settings
      await initializeNLP();
      
      res.json(settings);
    } catch (error) {
      res.status(400).json({ message: "Invalid settings data", error });
    }
  });

  // Statistics route
  app.get("/api/stats", async (req, res) => {
    try {
      const faqs = await storage.getFaqs();
      // In a real implementation, you would calculate these from actual data
      const stats = {
        totalFaqs: faqs.length,
        totalQueries: 1247, // This would come from chat messages
        avgResponseTime: "0.23s", // This would be calculated from processing times
        matchRate: "94.3%", // This would be calculated from successful matches
      };
      
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve statistics" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

import natural from 'natural';
import { type Faq } from '@shared/schema';

// TF-IDF and document processing
const TfIdf = natural.TfIdf;
const tokenizer = new natural.WordTokenizer();
const stemmer = natural.PorterStemmer;
const stopwords = natural.stopwords;

export interface ProcessedFaq extends Faq {
  vector?: number[];
}

export interface MatchResult {
  faq: Faq;
  confidence: number;
  similarity: number;
}

export class NLPService {
  private tfidf: any;
  private processedFaqs: ProcessedFaq[] = [];

  constructor() {
    this.tfidf = new TfIdf();
  }

  // Preprocess text: tokenize, remove stopwords, stem
  preprocessText(text: string, options: {
    removeStopwords?: boolean;
    enableStemming?: boolean;
    enableLemmatization?: boolean;
  } = {}): string {
    const {
      removeStopwords = true,
      enableStemming = true,
      enableLemmatization = false
    } = options;

    // Convert to lowercase and tokenize
    let tokens = tokenizer.tokenize(text.toLowerCase()) || [];

    // Remove punctuation and non-alphabetic tokens
    tokens = tokens.filter(token => /^[a-zA-Z]+$/.test(token));

    // Remove stopwords
    if (removeStopwords) {
      tokens = tokens.filter(token => !stopwords.includes(token));
    }

    // Apply stemming
    if (enableStemming) {
      tokens = tokens.map(token => stemmer.stem(token));
    }

    // Note: Lemmatization would require additional libraries like compromise
    // For now, we'll use stemming as the primary normalization technique

    return tokens.join(' ');
  }

  // Initialize the NLP model with FAQ data
  initializeWithFaqs(faqs: Faq[], settings: {
    enableStemming: boolean;
    removeStopwords: boolean;
    enableLemmatization: boolean;
  }) {
    this.tfidf = new TfIdf();
    this.processedFaqs = [];

    for (const faq of faqs) {
      const processedQuestion = this.preprocessText(faq.question, settings);
      const processedFaq: ProcessedFaq = {
        ...faq,
        processedQuestion,
      };

      this.processedFaqs.push(processedFaq);
      this.tfidf.addDocument(processedQuestion);
    }
  }

  // Compute cosine similarity between two vectors
  private cosineSimilarity(vecA: number[], vecB: number[]): number {
    const dotProduct = vecA.reduce((sum, a, i) => sum + a * (vecB[i] || 0), 0);
    const magnitudeA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
    const magnitudeB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
    
    if (magnitudeA === 0 || magnitudeB === 0) return 0;
    return dotProduct / (magnitudeA * magnitudeB);
  }

  // Get TF-IDF vector for a document
  private getTfIdfVector(docIndex: number): number[] {
    const vector: number[] = [];
    const terms = this.tfidf.listTerms(docIndex);
    
    // Create a consistent vector size based on all terms
    const allTerms = new Set<string>();
    for (let i = 0; i < this.tfidf.documents.length; i++) {
      this.tfidf.listTerms(i).forEach((term: any) => allTerms.add(term.term));
    }
    
    const termsList = Array.from(allTerms).sort();
    
    for (const term of termsList) {
      const tfidf = this.tfidf.tfidf(term, docIndex);
      vector.push(tfidf);
    }
    
    return vector;
  }

  // Find the best matching FAQ for a user question
  findBestMatch(userQuestion: string, settings: {
    similarityThreshold: number;
    enableStemming: boolean;
    removeStopwords: boolean;
    enableLemmatization: boolean;
    algorithm: string;
  }): MatchResult | null {
    if (this.processedFaqs.length === 0) {
      return null;
    }

    const processedUserQuestion = this.preprocessText(userQuestion, settings);
    
    // Add user question as a temporary document to compute TF-IDF
    const userDocIndex = this.tfidf.documents.length;
    this.tfidf.addDocument(processedUserQuestion);
    
    const userVector = this.getTfIdfVector(userDocIndex);
    let bestMatch: MatchResult | null = null;
    let bestSimilarity = 0;

    // Compare with each FAQ
    for (let i = 0; i < this.processedFaqs.length; i++) {
      const faqVector = this.getTfIdfVector(i);
      const similarity = this.cosineSimilarity(userVector, faqVector);
      
      if (similarity > bestSimilarity && similarity >= settings.similarityThreshold) {
        bestSimilarity = similarity;
        bestMatch = {
          faq: this.processedFaqs[i],
          confidence: Math.round(similarity * 100),
          similarity,
        };
      }
    }

    // Remove the temporary document
    this.tfidf.documents.pop();

    return bestMatch;
  }

  // Get multiple matching FAQs (for suggestion purposes)
  findMatches(userQuestion: string, settings: {
    similarityThreshold: number;
    enableStemming: boolean;
    removeStopwords: boolean;
    enableLemmatization: boolean;
    algorithm: string;
  }, limit: number = 3): MatchResult[] {
    if (this.processedFaqs.length === 0) {
      return [];
    }

    const processedUserQuestion = this.preprocessText(userQuestion, settings);
    
    // Add user question as a temporary document
    const userDocIndex = this.tfidf.documents.length;
    this.tfidf.addDocument(processedUserQuestion);
    
    const userVector = this.getTfIdfVector(userDocIndex);
    const matches: MatchResult[] = [];

    // Compare with each FAQ
    for (let i = 0; i < this.processedFaqs.length; i++) {
      const faqVector = this.getTfIdfVector(i);
      const similarity = this.cosineSimilarity(userVector, faqVector);
      
      if (similarity >= 0.1) { // Lower threshold for suggestions
        matches.push({
          faq: this.processedFaqs[i],
          confidence: Math.round(similarity * 100),
          similarity,
        });
      }
    }

    // Remove the temporary document
    this.tfidf.documents.pop();

    // Sort by similarity and return top matches
    return matches
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit);
  }
}

export const nlpService = new NLPService();

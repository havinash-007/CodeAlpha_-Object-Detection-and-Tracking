# FAQ Chatbot Application

## Overview

This is a modern AI-powered FAQ chatbot web application built with React and Express. The system allows users to interact with an intelligent chatbot that can answer questions based on a curated FAQ database. It features natural language processing capabilities to match user queries with relevant FAQ entries, an admin interface for managing FAQ content, and real-time chat functionality with confidence scoring.

The application uses a modern tech stack with TypeScript throughout, Tailwind CSS for styling, and shadcn/ui components for a polished user interface. The backend implements NLP algorithms for text similarity matching and provides RESTful APIs for FAQ management.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for development
- **UI Library**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Theme System**: Context-based dark/light mode with localStorage persistence

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ESM modules
- **API Design**: RESTful APIs with JSON responses
- **Error Handling**: Centralized error middleware with proper HTTP status codes
- **Request Logging**: Custom middleware for API request/response logging
- **Development**: Hot reload with Vite middleware integration in development mode

### Data Storage Solutions
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Migrations**: Drizzle Kit for schema migrations and database management
- **Connection**: Neon Database serverless PostgreSQL for cloud hosting
- **Fallback Storage**: In-memory storage implementation for development/testing
- **Schema**: Structured tables for FAQs, chat sessions, chat messages, and NLP settings

### Natural Language Processing
- **NLP Engine**: Custom implementation using the Natural.js library
- **Text Processing**: Tokenization, stemming, stopword removal, and lemmatization
- **Similarity Algorithms**: TF-IDF vectorization with cosine similarity matching
- **Confidence Scoring**: Numerical confidence scores for match quality assessment
- **Query Suggestions**: Alternative FAQ suggestions based on similarity scores

### Authentication and Authorization
- **Session Management**: Express sessions with PostgreSQL session store
- **Security**: No explicit authentication system implemented (designed for public FAQ access)
- **CORS**: Configured for cross-origin requests in development

## External Dependencies

### Core Framework Dependencies
- **@neondatabase/serverless**: Serverless PostgreSQL database connection
- **drizzle-orm**: Type-safe ORM for database operations
- **drizzle-kit**: Database schema management and migrations
- **express**: Web application framework for Node.js
- **natural**: Natural language processing library for text analysis

### UI and Frontend Libraries
- **@radix-ui/***: Comprehensive set of UI primitives for accessible components
- **@tanstack/react-query**: Server state management and data fetching
- **tailwindcss**: Utility-first CSS framework
- **class-variance-authority**: Component variant management utility
- **clsx**: Conditional className utility
- **lucide-react**: Icon library with React components

### Development and Build Tools
- **vite**: Fast build tool and development server
- **typescript**: Static type checking
- **tsx**: TypeScript execution engine for Node.js
- **esbuild**: JavaScript bundler for production builds
- **@replit/vite-plugin-runtime-error-modal**: Error overlay for development
- **@replit/vite-plugin-cartographer**: Replit-specific development tools

### File Processing and Utilities
- **multer**: Multipart form data handling for file uploads
- **csv-parser**: CSV file parsing for bulk FAQ imports
- **date-fns**: Date manipulation and formatting utilities
- **nanoid**: Unique ID generation for sessions and entities

### Additional Libraries
- **wouter**: Lightweight routing library for React
- **react-hook-form**: Form state management and validation
- **zod**: Runtime type validation and schema definition
- **cmdk**: Command palette component for search functionality
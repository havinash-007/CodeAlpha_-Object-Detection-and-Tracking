import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Bot, User, Send, Settings, Paperclip, Mic, ExternalLink, AlertTriangle } from "lucide-react";

interface ChatMessage {
  id: string;
  message: string;
  response?: string | null;
  confidence?: number | null;
  matchedFaqId?: string | null;
  isUser: boolean;
  createdAt: string;
}

interface ChatSession {
  id: string;
  sessionId: string;
}

interface ProcessMessageResponse {
  response: string;
  confidence: number;
  matchedFaq: any;
  suggestions: Array<{ question: string; confidence: number }>;
  messageId: string;
}

const SUGGESTED_QUESTIONS = [
  "How do I create an account?",
  "What payment methods do you accept?",
  "How do I cancel my subscription?",
  "What are your business hours?",
  "How do I reset my password?",
];

export function ChatInterface() {
  const [currentSessionId, setCurrentSessionId] = useState<string>("");
  const [userMessage, setUserMessage] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastConfidence, setLastConfidence] = useState<number>(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Generate session ID on mount
  useEffect(() => {
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    setCurrentSessionId(sessionId);
    
    // Create chat session
    createSessionMutation.mutate({ sessionId });
  }, []);

  // Create chat session mutation
  const createSessionMutation = useMutation({
    mutationFn: async (session: { sessionId: string }) => {
      const response = await apiRequest("POST", "/api/chat/sessions", session);
      return response.json();
    },
  });

  // Fetch chat messages
  const { data: messages = [], refetch: refetchMessages } = useQuery<ChatMessage[]>({
    queryKey: ["/api/chat/sessions", currentSessionId, "messages"],
    enabled: !!currentSessionId,
  });

  // Process message mutation
  const processMessageMutation = useMutation({
    mutationFn: async (data: { message: string; sessionId: string }) => {
      const response = await apiRequest("POST", "/api/chat/process", data);
      return response.json();
    },
    onSuccess: (data: ProcessMessageResponse) => {
      setLastConfidence(data.confidence);
      refetchMessages();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to process your message. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [userMessage]);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector("[data-radix-scroll-area-viewport]");
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [messages, isProcessing]);

  const handleSendMessage = async () => {
    if (!userMessage.trim() || !currentSessionId || isProcessing) return;

    const messageToSend = userMessage.trim();
    setUserMessage("");
    setIsProcessing(true);

    try {
      await processMessageMutation.mutateAsync({
        message: messageToSend,
        sessionId: currentSessionId,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const useSuggestedQuestion = (question: string) => {
    setUserMessage(question);
    textareaRef.current?.focus();
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return "text-green-600";
    if (confidence >= 60) return "text-yellow-600";
    return "text-red-600";
  };

  const getConfidenceBarColor = (confidence: number) => {
    if (confidence >= 80) return "bg-green-500";
    if (confidence >= 60) return "bg-yellow-500";
    return "bg-red-500";
  };

  return (
    <div className="flex-1 flex flex-col">
      {/* Chat Header */}
      <div className="p-4 border-b border-border bg-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
              <Bot className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">AI FAQ Assistant</h2>
              <p className="text-xs text-muted-foreground">
                Powered by NLP • <span className="text-green-600">Online</span>
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            {/* Confidence Display */}
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Last Match Confidence</p>
              <p 
                className={`text-sm font-mono ${getConfidenceColor(lastConfidence)}`}
                data-testid="text-last-confidence"
              >
                {lastConfidence.toFixed(1)}%
              </p>
            </div>
            
            {/* Settings */}
            <Button variant="ghost" size="icon" data-testid="button-settings">
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Chat Messages Container */}
      <ScrollArea className="flex-1" ref={scrollAreaRef} data-testid="chat-messages-container">
        <div className="p-4 space-y-4">
          {/* Welcome Message */}
          <div className="flex items-start space-x-3" data-testid="message-welcome">
            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
              <Bot className="h-4 w-4 text-primary-foreground" />
            </div>
            <div className="flex-1">
              <Card className="bg-secondary max-w-md">
                <CardContent className="p-3">
                  <p className="text-sm text-secondary-foreground">
                    Hello! I'm your AI FAQ assistant. Ask me anything about our products or services, 
                    and I'll find the most relevant answer from our knowledge base.
                  </p>
                </CardContent>
              </Card>
              <p className="text-xs text-muted-foreground mt-1">Just now</p>
            </div>
          </div>

          {/* Chat Messages */}
          {messages.map((message) => (
            <div key={message.id}>
              {message.isUser ? (
                <div className="flex items-start space-x-3 justify-end" data-testid={`message-user-${message.id}`}>
                  <div className="flex-1 text-right">
                    <Card className="bg-primary max-w-md ml-auto">
                      <CardContent className="p-3">
                        <p className="text-sm text-primary-foreground">{message.message}</p>
                      </CardContent>
                    </Card>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(message.createdAt).toLocaleTimeString()}
                    </p>
                  </div>
                  <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center flex-shrink-0">
                    <User className="h-4 w-4 text-accent-foreground" />
                  </div>
                </div>
              ) : (
                <div className="flex items-start space-x-3 animate-in slide-in-from-bottom-5" data-testid={`message-bot-${message.id}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    (message.confidence || 0) < 50 ? "bg-yellow-500" : "bg-primary"
                  }`}>
                    {(message.confidence || 0) < 50 ? (
                      <AlertTriangle className="h-4 w-4 text-white" />
                    ) : (
                      <Bot className="h-4 w-4 text-primary-foreground" />
                    )}
                  </div>
                  <div className="flex-1">
                    <Card className={`max-w-md ${
                      (message.confidence || 0) < 50 
                        ? "bg-yellow-50 border-yellow-200 dark:bg-yellow-950 dark:border-yellow-800" 
                        : "bg-secondary"
                    }`}>
                      <CardContent className="p-3">
                        <p className={`text-sm whitespace-pre-line ${
                          (message.confidence || 0) < 50 
                            ? "text-yellow-800 dark:text-yellow-200" 
                            : "text-secondary-foreground"
                        }`}>
                          {message.response || message.message}
                        </p>
                      </CardContent>
                    </Card>
                    
                    {/* Confidence Indicator */}
                    {typeof message.confidence === "number" && (
                      <div className="mt-2 flex items-center space-x-2">
                        <div className="flex-1 bg-muted rounded-full h-1.5">
                          <div 
                            className={`h-1.5 rounded-full transition-all duration-500 ${getConfidenceBarColor(message.confidence)}`}
                            style={{ width: `${message.confidence}%` }}
                          />
                        </div>
                        <span 
                          className={`text-xs font-mono ${getConfidenceColor(message.confidence)}`}
                          data-testid={`confidence-${message.id}`}
                        >
                          {message.confidence.toFixed(0)}% match
                        </span>
                      </div>
                    )}
                    
                    {/* Source Reference */}
                    {message.matchedFaqId && (
                      <div className="mt-2 text-xs text-muted-foreground flex items-center">
                        <ExternalLink className="h-3 w-3 mr-1" />
                        Source: FAQ #{message.matchedFaqId.slice(-8)}
                      </div>
                    )}
                    
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(message.createdAt).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ))}

          {/* Typing Indicator */}
          {isProcessing && (
            <div className="flex items-start space-x-3 animate-pulse" data-testid="typing-indicator">
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                <Bot className="h-4 w-4 text-primary-foreground" />
              </div>
              <div className="flex-1">
                <Card className="bg-secondary max-w-md">
                  <CardContent className="p-3">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" />
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{animationDelay: '0.1s'}} />
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{animationDelay: '0.2s'}} />
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Message Input Area */}
      <div className="p-4 border-t border-border bg-card">
        <div className="flex items-end space-x-3">
          <div className="flex-1">
            <div className="relative">
              <Textarea
                ref={textareaRef}
                value={userMessage}
                onChange={(e) => setUserMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                className="w-full pr-12 resize-none min-h-[44px] max-h-[120px]"
                placeholder="Ask me anything about our FAQs..."
                disabled={isProcessing}
                data-testid="textarea-message-input"
              />
              
              {/* Send Button */}
              <Button
                size="icon"
                className="absolute right-2 bottom-2"
                onClick={handleSendMessage}
                disabled={!userMessage.trim() || isProcessing}
                data-testid="button-send-message"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
            
            {/* Input Status */}
            <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
              <div className="flex items-center space-x-4">
                <span data-testid="text-character-count">
                  {userMessage.length} / 500 characters
                </span>
                <span className="flex items-center">
                  <div className="w-2 h-2 bg-green-500 rounded-full mr-1" />
                  NLP Processing Ready
                </span>
              </div>
              
              {/* Quick Actions */}
              <div className="flex items-center space-x-2">
                <Button variant="ghost" size="icon" className="h-6 w-6" title="Attach file" data-testid="button-attach-file">
                  <Paperclip className="h-3 w-3" />
                </Button>
                <Button variant="ghost" size="icon" className="h-6 w-6" title="Voice input" data-testid="button-voice-input">
                  <Mic className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </div>
        </div>
        
        {/* Suggested Questions */}
        <div className="mt-3">
          <p className="text-xs text-muted-foreground mb-2">Suggested questions:</p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_QUESTIONS.map((question, index) => (
              <Button
                key={index}
                variant="secondary"
                size="sm"
                className="text-xs h-7"
                onClick={() => useSuggestedQuestion(question)}
                data-testid={`button-suggestion-${index}`}
              >
                {question}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

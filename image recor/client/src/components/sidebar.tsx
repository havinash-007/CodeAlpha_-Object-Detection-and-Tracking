import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTheme } from "./theme-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Bot, Upload, Settings, Download, Trash2, Sun, Moon } from "lucide-react";

interface NlpSettings {
  similarityThreshold: number;
  enableStemming: boolean;
  removeStopwords: boolean;
  enableLemmatization: boolean;
  algorithm: string;
}

interface Stats {
  totalFaqs: number;
  totalQueries: number;
  avgResponseTime: string;
  matchRate: string;
}

export function Sidebar() {
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Fetch NLP settings
  const { data: nlpSettings, isLoading: settingsLoading } = useQuery<NlpSettings>({
    queryKey: ["/api/settings/nlp"],
  });

  // Fetch stats
  const { data: stats } = useQuery<Stats>({
    queryKey: ["/api/stats"],
  });

  // Update NLP settings mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async (settings: Partial<NlpSettings>) => {
      const response = await apiRequest("PATCH", "/api/settings/nlp", settings);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings/nlp"] });
      toast({
        title: "Settings Updated",
        description: "NLP settings have been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update NLP settings.",
        variant: "destructive",
      });
    },
  });

  // Upload dataset mutation
  const uploadDatasetMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch("/api/faqs/upload", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        throw new Error("Upload failed");
      }
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/faqs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Upload Successful",
        description: `Successfully uploaded ${data.faqs?.length || 0} FAQs.`,
      });
    },
    onError: () => {
      toast({
        title: "Upload Failed",
        description: "Failed to upload dataset. Please check the file format.",
        variant: "destructive",
      });
    },
  });

  // Clear FAQs mutation
  const clearFaqsMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("DELETE", "/api/faqs");
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/faqs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "FAQs Cleared",
        description: "All FAQs have been removed from the system.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to clear FAQs.",
        variant: "destructive",
      });
    },
  });

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("dataset", file);
    formData.append("clearExisting", "true");

    setIsUploading(true);
    try {
      await uploadDatasetMutation.mutateAsync(formData);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleSettingChange = (key: keyof NlpSettings, value: any) => {
    updateSettingsMutation.mutate({ [key]: value });
  };

  return (
    <div className="w-80 bg-card border-r border-border flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Bot className="h-4 w-4 text-primary-foreground" />
          </div>
          <h1 className="text-lg font-semibold text-foreground">FAQ Chatbot</h1>
        </div>
        
        {/* Theme Toggle */}
        <Button
          variant="secondary"
          className="w-full justify-between"
          onClick={toggleTheme}
          data-testid="button-theme-toggle"
        >
          <span className="text-sm font-medium">Dark Mode</span>
          <div className="flex items-center">
            {theme === "dark" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </div>
        </Button>
      </div>

      {/* FAQ Dataset Management */}
      <div className="p-6 border-b border-border">
        <h2 className="text-sm font-semibold text-foreground mb-4">Dataset Management</h2>
        
        {/* Upload Area */}
        <Card 
          className="border-2 border-dashed border-border hover:border-primary transition-colors cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
          data-testid="upload-dataset-area"
        >
          <CardContent className="p-4 text-center">
            <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground mb-1">Upload FAQ Dataset</p>
            <p className="text-xs text-muted-foreground">CSV or JSON format</p>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".csv,.json"
              onChange={handleFileUpload}
              data-testid="input-file-upload"
            />
          </CardContent>
        </Card>

        {/* Dataset Status */}
        <Card className="mt-4">
          <CardContent className="p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Current Dataset</span>
              <Badge variant="default" data-testid="badge-dataset-status">
                {stats?.totalFaqs ? "Active" : "Empty"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground" data-testid="text-dataset-name">
              {stats?.totalFaqs ? `${stats.totalFaqs} FAQ entries loaded` : "No dataset loaded"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* NLP Settings */}
      <div className="p-6 border-b border-border">
        <h2 className="text-sm font-semibold text-foreground mb-4">NLP Configuration</h2>
        
        {settingsLoading ? (
          <div className="space-y-4">
            <div className="h-4 bg-muted rounded animate-pulse" />
            <div className="h-4 bg-muted rounded animate-pulse" />
            <div className="h-4 bg-muted rounded animate-pulse" />
          </div>
        ) : nlpSettings ? (
          <div className="space-y-4">
            {/* Similarity Threshold */}
            <div>
              <Label className="text-xs font-medium text-muted-foreground block mb-2">
                Similarity Threshold
              </Label>
              <div className="flex items-center space-x-3">
                <Slider
                  value={[nlpSettings.similarityThreshold]}
                  onValueChange={(value) => handleSettingChange("similarityThreshold", value[0])}
                  min={0.1}
                  max={1}
                  step={0.1}
                  className="flex-1"
                  data-testid="slider-similarity-threshold"
                />
                <span 
                  className="text-xs font-mono bg-muted px-2 py-1 rounded"
                  data-testid="text-threshold-value"
                >
                  {nlpSettings.similarityThreshold.toFixed(1)}
                </span>
              </div>
            </div>

            {/* Preprocessing Options */}
            <div>
              <Label className="text-xs font-medium text-muted-foreground block mb-2">
                Text Preprocessing
              </Label>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="stemming" className="text-xs">Enable Stemming</Label>
                  <Switch
                    id="stemming"
                    checked={nlpSettings.enableStemming}
                    onCheckedChange={(value) => handleSettingChange("enableStemming", value)}
                    data-testid="switch-stemming"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="stopwords" className="text-xs">Remove Stop Words</Label>
                  <Switch
                    id="stopwords"
                    checked={nlpSettings.removeStopwords}
                    onCheckedChange={(value) => handleSettingChange("removeStopwords", value)}
                    data-testid="switch-stopwords"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="lemmatization" className="text-xs">Lemmatization</Label>
                  <Switch
                    id="lemmatization"
                    checked={nlpSettings.enableLemmatization}
                    onCheckedChange={(value) => handleSettingChange("enableLemmatization", value)}
                    data-testid="switch-lemmatization"
                  />
                </div>
              </div>
            </div>

            {/* Matching Algorithm */}
            <div>
              <Label className="text-xs font-medium text-muted-foreground block mb-2">
                Matching Algorithm
              </Label>
              <Select
                value={nlpSettings.algorithm}
                onValueChange={(value) => handleSettingChange("algorithm", value)}
                data-testid="select-algorithm"
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cosine">Cosine Similarity</SelectItem>
                  <SelectItem value="tfidf">TF-IDF Vectorization</SelectItem>
                  <SelectItem value="bert">BERT Embeddings</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        ) : null}
      </div>

      {/* Statistics */}
      <div className="p-6 flex-1">
        <h2 className="text-sm font-semibold text-foreground mb-4">Performance Stats</h2>
        
        {stats && (
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Total FAQs</span>
              <span className="text-xs font-mono" data-testid="text-total-faqs">
                {stats.totalFaqs}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Total Queries</span>
              <span className="text-xs font-mono" data-testid="text-total-queries">
                {stats.totalQueries}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Avg Response Time</span>
              <span className="text-xs font-mono" data-testid="text-avg-response-time">
                {stats.avgResponseTime}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Match Rate</span>
              <span className="text-xs font-mono text-green-600" data-testid="text-match-rate">
                {stats.matchRate}
              </span>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="mt-6 space-y-2">
          <Button
            variant="secondary"
            size="sm"
            className="w-full justify-start"
            disabled={clearFaqsMutation.isPending}
            onClick={() => clearFaqsMutation.mutate()}
            data-testid="button-clear-faqs"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Clear FAQs
          </Button>
        </div>
      </div>
    </div>
  );
}

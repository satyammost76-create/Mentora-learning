import { useState, useRef } from "react";
import { useCreateOpenaiConversation, useListDoubts, useSaveDoubt, useDeleteDoubt, getListDoubtsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { BrainCircuit, Copy, Trash2, Bookmark, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";

export default function DoubtSolver() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [copied, setCopied] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: doubts = [] } = useListDoubts();
  const createConv = useCreateOpenaiConversation();
  const saveDoubt = useSaveDoubt();
  const deleteDoubt = useDeleteDoubt();

  const handleAsk = async () => {
    if (!question.trim()) return;
    
    setIsStreaming(true);
    setAnswer("");
    
    try {
      const conv = await createConv.mutateAsync({ data: { title: question.substring(0, 50) } });
      
      const response = await fetch(`/api/openai/conversations/${conv.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: question }),
      });
      
      if (!response.body) throw new Error("No response body");
      
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      
      let fullAnswer = '';
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const text = decoder.decode(value, { stream: true });
        const lines = text.split('\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.content) {
                fullAnswer += data.content;
                setAnswer(fullAnswer);
              }
            } catch (e) {
              // ignore parse errors for partial chunks if any
            }
          }
        }
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to get an answer. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsStreaming(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(answer);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ description: "Answer copied to clipboard" });
  };

  const handleSave = () => {
    if (!question || !answer) return;
    saveDoubt.mutate({
      data: {
        question,
        answer,
        language: "Bilingual"
      }
    }, {
      onSuccess: () => {
        toast({ description: "Doubt saved successfully" });
        queryClient.invalidateQueries({ queryKey: getListDoubtsQueryKey() });
      }
    });
  };

  const handleDelete = (id: number) => {
    deleteDoubt.mutate({ id }, {
      onSuccess: () => {
        toast({ description: "Doubt deleted" });
        queryClient.invalidateQueries({ queryKey: getListDoubtsQueryKey() });
      }
    });
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-2 flex items-center justify-center gap-2">
          <BrainCircuit className="h-8 w-8 text-primary" /> AI Doubt Solver
        </h1>
        <p className="text-muted-foreground">Type your question below and get an instant, step-by-step solution in Hindi and English.</p>
      </div>

      <Card className="mb-12 border-primary/20 shadow-md">
        <CardContent className="p-6">
          <Textarea 
            placeholder="Type your math, science, or any other question here... (e.g. Newton's laws of motion in simple terms)"
            className="min-h-[120px] text-lg resize-y mb-4"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <Button 
            size="lg" 
            className="w-full sm:w-auto"
            onClick={handleAsk}
            disabled={isStreaming || !question.trim()}
          >
            {isStreaming ? "Generating answer..." : "Solve My Doubt"}
          </Button>

          {(answer || isStreaming) && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-8 bg-muted/50 rounded-xl p-6 border"
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-lg text-primary">Solution:</h3>
                {answer && !isStreaming && (
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handleCopy}>
                      {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
                      Copy
                    </Button>
                    <Button variant="default" size="sm" onClick={handleSave} disabled={saveDoubt.isPending}>
                      <Bookmark className="h-4 w-4 mr-2" />
                      Save
                    </Button>
                  </div>
                )}
              </div>
              <div className="prose prose-sm md:prose-base dark:prose-invert max-w-none whitespace-pre-wrap font-sans">
                {answer}
                {isStreaming && <span className="inline-block w-2 h-4 bg-primary animate-pulse ml-1" />}
              </div>
            </motion.div>
          )}
        </CardContent>
      </Card>

      {doubts.length > 0 && (
        <div className="mt-12">
          <h2 className="text-2xl font-bold mb-6">Saved Doubts</h2>
          <div className="grid grid-cols-1 gap-6">
            {doubts.map((doubt) => (
              <Card key={doubt.id}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg font-medium leading-relaxed">{doubt.question}</CardTitle>
                </CardHeader>
                <CardContent className="pb-3">
                  <p className="text-muted-foreground line-clamp-3 text-sm">{doubt.answer}</p>
                </CardContent>
                <CardFooter className="flex justify-between pt-0 border-t mt-4 py-3 bg-muted/20">
                  <span className="text-xs text-muted-foreground">
                    {new Date(doubt.createdAt).toLocaleDateString()}
                  </span>
                  <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(doubt.id)}>
                    <Trash2 className="h-4 w-4 mr-2" /> Delete
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

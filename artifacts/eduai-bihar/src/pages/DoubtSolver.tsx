import { useState, useRef, useCallback } from "react";
import { useCreateOpenaiConversation, useListDoubts, useSaveDoubt, useDeleteDoubt, getListDoubtsQueryKey, getGetCreditsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { BrainCircuit, Copy, Trash2, Bookmark, Check, Mic, MicOff, Volume2, VolumeX, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function DoubtSolver() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [copied, setCopied] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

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

      const response = await fetch(`${basePath}/api/openai/conversations/${conv.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: question }),
      });

      if (response.status === 402) {
        const data = await response.json() as { currentCredits: number; required: number };
        toast({ title: "Not enough credits", description: `You need ${data.required} credits to ask a question. You have ${data.currentCredits} credit${data.currentCredits === 1 ? "" : "s"} left.`, variant: "destructive" });
        setIsStreaming(false);
        return;
      }

      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullAnswer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = decoder.decode(value, { stream: true });
        const lines = text.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.content) {
                fullAnswer += data.content;
                setAnswer(fullAnswer);
              }
            } catch {
              // ignore partial chunk parse errors
            }
          }
        }
      }
      queryClient.invalidateQueries({ queryKey: getGetCreditsQueryKey() });
    } catch {
      toast({
        title: "Error",
        description: "Failed to get an answer. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsStreaming(false);
    }
  };

  const handleStartRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      audioChunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
        : "";

      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;

        const blob = new Blob(audioChunksRef.current, { type: mimeType || "audio/webm" });
        setIsTranscribing(true);

        try {
          const arrayBuffer = await blob.arrayBuffer();
          const uint8 = new Uint8Array(arrayBuffer);
          let binary = "";
          for (let i = 0; i < uint8.byteLength; i++) binary += String.fromCharCode(uint8[i]);
          const base64Audio = btoa(binary);

          const res = await fetch(`${basePath}/api/openai/transcribe`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ audio: base64Audio, mimeType: mimeType || "audio/webm" }),
          });

          if (!res.ok) throw new Error("Transcription failed");
          const { transcript } = await res.json();

          if (transcript?.trim()) {
            setQuestion((prev) => (prev ? `${prev} ${transcript.trim()}` : transcript.trim()));
            toast({ description: "Voice recorded — review and submit your question." });
          } else {
            toast({ description: "No speech detected. Please try again.", variant: "destructive" });
          }
        } catch {
          toast({
            title: "Transcription failed",
            description: "Could not convert your voice to text. Please try again.",
            variant: "destructive",
          });
        } finally {
          setIsTranscribing(false);
        }
      };

      recorder.start();
      setIsRecording(true);
    } catch {
      toast({
        title: "Microphone access denied",
        description: "Please allow microphone access in your browser to use voice input.",
        variant: "destructive",
      });
    }
  }, [toast]);

  const handleStopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  }, []);

  const handleListen = useCallback(() => {
    if (!answer) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(answer);

    const hindiVoice = window.speechSynthesis
      .getVoices()
      .find((v) => v.lang.startsWith("hi"));
    if (hindiVoice) utterance.voice = hindiVoice;
    utterance.rate = 0.9;
    utterance.pitch = 1;

    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }, [answer, isSpeaking]);

  const handleCopy = () => {
    navigator.clipboard.writeText(answer);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ description: "Answer copied to clipboard" });
  };

  const handleSave = () => {
    if (!question || !answer) return;
    saveDoubt.mutate(
      { data: { question, answer, language: "Bilingual" } },
      {
        onSuccess: () => {
          toast({ description: "Doubt saved successfully" });
          queryClient.invalidateQueries({ queryKey: getListDoubtsQueryKey() });
        },
      }
    );
  };

  const handleDelete = (id: number) => {
    deleteDoubt.mutate(
      { id },
      {
        onSuccess: () => {
          toast({ description: "Doubt deleted" });
          queryClient.invalidateQueries({ queryKey: getListDoubtsQueryKey() });
        },
      }
    );
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-2 flex items-center justify-center gap-2">
          <BrainCircuit className="h-8 w-8 text-primary" /> AI Doubt Solver
        </h1>
        <p className="text-muted-foreground">
          Type or speak your question and get a bilingual step-by-step solution in Hindi and English.
        </p>
      </div>

      <Card className="mb-12 border-primary/20 shadow-md">
        <CardContent className="p-6">
          <div className="relative mb-4">
            <Textarea
              placeholder="Type your math, science, or any other question here... or use the mic to speak it."
              className="min-h-[120px] text-lg resize-y pr-14"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
            />
            <div className="absolute bottom-3 right-3">
              <AnimatePresence mode="wait">
                {isTranscribing ? (
                  <motion.div
                    key="transcribing"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                  >
                    <Button variant="ghost" size="icon" disabled className="rounded-full h-9 w-9">
                      <Loader2 className="h-5 w-5 animate-spin text-primary" />
                    </Button>
                  </motion.div>
                ) : isRecording ? (
                  <motion.div
                    key="recording"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                  >
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleStopRecording}
                      className="rounded-full h-9 w-9 bg-red-100 hover:bg-red-200 dark:bg-red-900/30 dark:hover:bg-red-900/50"
                      title="Stop recording"
                    >
                      <motion.div
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ repeat: Infinity, duration: 1 }}
                      >
                        <MicOff className="h-5 w-5 text-red-500" />
                      </motion.div>
                    </Button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="idle"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                  >
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleStartRecording}
                      className="rounded-full h-9 w-9 hover:bg-primary/10"
                      title="Record your question"
                    >
                      <Mic className="h-5 w-5 text-muted-foreground hover:text-primary transition-colors" />
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <AnimatePresence>
            {isRecording && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-4 overflow-hidden"
              >
                <div className="flex items-center gap-3 px-4 py-2.5 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                  <motion.div
                    animate={{ scale: [1, 1.4, 1], opacity: [1, 0.5, 1] }}
                    transition={{ repeat: Infinity, duration: 1.2 }}
                    className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0"
                  />
                  <p className="text-sm font-medium text-red-700 dark:text-red-400">
                    Recording — speak your question clearly, then press the mic button to stop.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              size="lg"
              onClick={handleAsk}
              disabled={isStreaming || !question.trim()}
            >
              {isStreaming ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Generating answer...
                </>
              ) : (
                "Solve My Doubt"
              )}
            </Button>
            {isTranscribing && (
              <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Converting speech to text...
              </p>
            )}
          </div>

          {(answer || isStreaming) && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-8 bg-muted/50 rounded-xl p-6 border"
            >
              <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
                <h3 className="font-semibold text-lg text-primary">Solution:</h3>
                {answer && !isStreaming && (
                  <div className="flex gap-2 flex-wrap">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleListen}
                      className={cn(isSpeaking && "border-primary text-primary bg-primary/5")}
                      title={isSpeaking ? "Stop listening" : "Listen to answer"}
                    >
                      {isSpeaking ? (
                        <>
                          <VolumeX className="h-4 w-4 mr-2" />
                          Stop
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-4 w-4 mr-2" />
                          Listen
                        </>
                      )}
                    </Button>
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

              <AnimatePresence>
                {isSpeaking && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mb-4 overflow-hidden"
                  >
                    <div className="flex items-center gap-3 px-4 py-2.5 rounded-lg bg-primary/5 border border-primary/20">
                      <div className="flex items-end gap-0.5 h-4 shrink-0">
                        {[0, 0.15, 0.3, 0.15, 0].map((delay, i) => (
                          <motion.div
                            key={i}
                            animate={{ scaleY: [0.4, 1, 0.4] }}
                            transition={{ repeat: Infinity, duration: 0.8, delay }}
                            className="w-1 bg-primary rounded-full origin-bottom"
                            style={{ height: "100%" }}
                          />
                        ))}
                      </div>
                      <p className="text-sm text-primary font-medium">Reading answer aloud...</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="prose prose-sm md:prose-base dark:prose-invert max-w-none whitespace-pre-wrap font-sans">
                {answer}
                {isStreaming && (
                  <span className="inline-block w-2 h-4 bg-primary animate-pulse ml-1" />
                )}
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
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={() => handleDelete(doubt.id)}
                  >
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

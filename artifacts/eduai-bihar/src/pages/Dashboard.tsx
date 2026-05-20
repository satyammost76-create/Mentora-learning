import { useState } from "react";
import { useLocation } from "wouter";
import { useUser } from "@clerk/react";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { 
  useGetMcqStats, 
  useListMcqScores, 
  useListDoubts, 
  useDeleteDoubt,
  getListDoubtsQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { SubjectBadge } from "@/components/SubjectBadge";
import { useToast } from "@/hooks/use-toast";
import { 
  BrainCircuit, 
  Trophy, 
  Clock, 
  Target, 
  Trash2, 
  ChevronDown, 
  ChevronUp,
  Play,
  MessageCircleQuestion,
  FileText,
  AlertCircle
} from "lucide-react";
import { cn } from "@/lib/utils";

const formatTime = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
};

const timeAgo = (dateStr: string) => {
  const date = new Date(dateStr);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (diffInSeconds < 60) return "Just now";
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
  if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)} days ago`;
  return date.toLocaleDateString();
};

export default function Dashboard() {
  const { user, isLoaded } = useUser();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: stats, isLoading: isLoadingStats, isError: isErrorStats } = useGetMcqStats();
  const { data: scores, isLoading: isLoadingScores, isError: isErrorScores } = useListMcqScores();
  const { data: doubts, isLoading: isLoadingDoubts, isError: isErrorDoubts } = useListDoubts();
  
  const deleteDoubt = useDeleteDoubt();

  const [expandedDoubts, setExpandedDoubts] = useState<Record<number, boolean>>({});
  const [showAllDoubts, setShowAllDoubts] = useState(false);

  const toggleDoubt = (id: number) => {
    setExpandedDoubts(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDeleteDoubt = (id: number) => {
    deleteDoubt.mutate({ id }, {
      onSuccess: () => {
        toast({ description: "Doubt removed" });
        queryClient.invalidateQueries({ queryKey: getListDoubtsQueryKey() });
      },
      onError: () => {
        toast({ description: "Failed to remove doubt", variant: "destructive" });
      }
    });
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  const userName = user?.firstName || user?.emailAddresses?.[0]?.emailAddress?.split("@")[0] || "Student";

  if (!isLoaded || isLoadingStats || isLoadingScores || isLoadingDoubts) {
    return (
      <div className="container mx-auto px-4 py-8">
        <LoadingSkeleton count={4} />
      </div>
    );
  }

  const displayedDoubts = showAllDoubts ? doubts : doubts?.slice(0, 5);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <motion.div 
        className="mb-10 bg-gradient-to-r from-primary/10 to-primary/5 rounded-3xl p-8 border border-primary/10"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-3xl md:text-4xl font-bold font-serif mb-2">
          {getGreeting()}, <span className="text-primary">{userName}!</span>
        </h1>
        <p className="text-muted-foreground text-lg">
          Welcome to your personal study room. Here's your learning progress so far.
        </p>
      </motion.div>

      <motion.div 
        className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-12"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.div variants={itemVariants}>
          <Card className="bg-card shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-6 flex flex-col items-center text-center">
              <div className="p-3 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full mb-4">
                <Target className="h-6 w-6" />
              </div>
              <h3 className="text-3xl font-bold font-serif mb-1">{stats?.totalQuizzes || 0}</h3>
              <p className="text-sm text-muted-foreground font-medium">Quizzes Taken</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card className="bg-card shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-6 flex flex-col items-center text-center">
              <div className="p-3 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-full mb-4">
                <BrainCircuit className="h-6 w-6" />
              </div>
              <h3 className="text-3xl font-bold font-serif mb-1">
                {stats?.averageScore ? stats.averageScore.toFixed(1) : 0}%
              </h3>
              <p className="text-sm text-muted-foreground font-medium">Average Score</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card className="bg-card shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-6 flex flex-col items-center text-center">
              <div className="p-3 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400 rounded-full mb-4">
                <Trophy className="h-6 w-6" />
              </div>
              <h3 className="text-3xl font-bold font-serif mb-1">
                {stats?.bestScore ? stats.bestScore.toFixed(1) : 0}%
              </h3>
              <p className="text-sm text-muted-foreground font-medium">Best Score</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card className="bg-card shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-6 flex flex-col items-center text-center">
              <div className="p-3 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-full mb-4">
                <MessageCircleQuestion className="h-6 w-6" />
              </div>
              <h3 className="text-3xl font-bold font-serif mb-1">{doubts?.length || 0}</h3>
              <p className="text-sm text-muted-foreground font-medium">Doubts Saved</p>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Recent Quiz History */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold font-serif">Recent Quizzes</h2>
              <Button variant="ghost" size="sm" onClick={() => setLocation('/mcq')}>
                Practice More
              </Button>
            </div>

            {isErrorScores ? (
              <Card className="bg-destructive/5 border-destructive/20">
                <CardContent className="p-6 flex items-center gap-3 text-destructive">
                  <AlertCircle className="h-5 w-5" />
                  <p>Failed to load quiz history.</p>
                </CardContent>
              </Card>
            ) : !scores || scores.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center justify-center p-10 text-center">
                  <div className="bg-muted rounded-full p-4 mb-4">
                    <Target className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">No quizzes taken yet</h3>
                  <p className="text-muted-foreground mb-6">Start practicing to track your progress here.</p>
                  <Button onClick={() => setLocation('/mcq')}>
                    <Play className="h-4 w-4 mr-2" /> Start a Quiz
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {scores.slice(0, 5).map((score) => {
                  const percent = Math.round((score.correctAnswers / score.totalQuestions) * 100);
                  const isGood = percent >= 70;
                  const isOk = percent >= 40 && percent < 70;
                  
                  return (
                    <Card key={score.id} className="overflow-hidden hover:border-primary/30 transition-colors">
                      <div className={cn(
                        "h-1 w-full",
                        isGood ? "bg-green-500" : isOk ? "bg-yellow-500" : "bg-red-500"
                      )} />
                      <CardContent className="p-5 flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
                        <div className="space-y-2 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <SubjectBadge subject={score.subject} />
                            <Badge variant="outline" className="text-xs">Class {score.class}</Badge>
                            <span className="text-xs text-muted-foreground">{score.board}</span>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {formatTime(score.timeTakenSeconds)}
                            </span>
                            <span>•</span>
                            <span>{timeAgo(score.createdAt)}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 sm:w-1/3">
                          <div className="flex-1">
                            <div className="flex justify-between text-sm mb-1 font-medium">
                              <span>{score.correctAnswers}/{score.totalQuestions}</span>
                              <span className={cn(
                                isGood ? "text-green-600 dark:text-green-400" : 
                                isOk ? "text-yellow-600 dark:text-yellow-400" : 
                                "text-red-600 dark:text-red-400"
                              )}>{percent}%</span>
                            </div>
                            <Progress 
                              value={percent} 
                              className={cn(
                                "h-2",
                                isGood ? "[&>div]:bg-green-500" : 
                                isOk ? "[&>div]:bg-yellow-500" : 
                                "[&>div]:bg-red-500"
                              )}
                            />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>

          {/* Saved Doubts */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold font-serif">Saved Doubts</h2>
              <Button variant="ghost" size="sm" onClick={() => setLocation('/doubt-solver')}>
                Ask New
              </Button>
            </div>

            {isErrorDoubts ? (
              <Card className="bg-destructive/5 border-destructive/20">
                <CardContent className="p-6 flex items-center gap-3 text-destructive">
                  <AlertCircle className="h-5 w-5" />
                  <p>Failed to load saved doubts.</p>
                </CardContent>
              </Card>
            ) : !doubts || doubts.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center justify-center p-10 text-center">
                  <div className="bg-muted rounded-full p-4 mb-4">
                    <MessageCircleQuestion className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">No saved doubts</h3>
                  <p className="text-muted-foreground mb-6">Ask the AI Doubt Solver and save important answers here.</p>
                  <Button onClick={() => setLocation('/doubt-solver')}>
                    <BrainCircuit className="h-4 w-4 mr-2" /> AI Doubt Solver
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {displayedDoubts?.map((doubt) => (
                  <Card key={doubt.id} className="overflow-hidden">
                    <CardHeader className="p-5 pb-3">
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          {doubt.subject && (
                            <SubjectBadge subject={doubt.subject} />
                          )}
                          <CardTitle className="text-base font-medium leading-snug">
                            {doubt.question.length > 100 && !expandedDoubts[doubt.id]
                              ? `${doubt.question.substring(0, 100)}...`
                              : doubt.question}
                          </CardTitle>
                        </div>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="text-muted-foreground hover:text-destructive shrink-0 -mt-1 -mr-2"
                          onClick={() => handleDeleteDoubt(doubt.id)}
                          disabled={deleteDoubt.isPending}
                        >
                          <Trash2 className="h-4 w-4" />
                          <span className="sr-only">Delete doubt</span>
                        </Button>
                      </div>
                    </CardHeader>

                    <AnimatePresence>
                      {expandedDoubts[doubt.id] && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <CardContent className="px-5 pb-4 pt-0">
                            <div className="bg-muted/50 p-4 rounded-xl text-sm whitespace-pre-wrap">
                              {doubt.answer}
                            </div>
                          </CardContent>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <CardFooter className="px-5 py-3 bg-muted/20 border-t flex justify-between items-center">
                      <span className="text-xs text-muted-foreground">
                        {timeAgo(doubt.createdAt)}
                      </span>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => toggleDoubt(doubt.id)}
                        className="h-8 text-xs font-medium"
                      >
                        {expandedDoubts[doubt.id] ? (
                          <>Hide Answer <ChevronUp className="ml-1 h-3 w-3" /></>
                        ) : (
                          <>View Answer <ChevronDown className="ml-1 h-3 w-3" /></>
                        )}
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
                
                {doubts && doubts.length > 5 && (
                  <Button 
                    variant="outline" 
                    className="w-full" 
                    onClick={() => setShowAllDoubts(!showAllDoubts)}
                  >
                    {showAllDoubts ? "Show less" : `Show ${doubts.length - 5} more`}
                  </Button>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Sidebar: Quick Actions */}
        <div>
          <h2 className="text-2xl font-bold font-serif mb-4">Quick Actions</h2>
          <div className="flex flex-col gap-4 sticky top-24">
            <Card 
              className="bg-primary/5 hover:bg-primary/10 border-primary/20 cursor-pointer transition-colors"
              onClick={() => setLocation('/mcq')}
            >
              <CardContent className="p-6 flex items-center gap-4">
                <div className="bg-primary text-primary-foreground p-3 rounded-xl">
                  <Play className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">Practice MCQ</h3>
                  <p className="text-sm text-muted-foreground">Test your knowledge</p>
                </div>
              </CardContent>
            </Card>

            <Card 
              className="bg-purple-500/5 hover:bg-purple-500/10 border-purple-500/20 cursor-pointer transition-colors dark:bg-purple-900/10 dark:hover:bg-purple-900/20"
              onClick={() => setLocation('/doubt-solver')}
            >
              <CardContent className="p-6 flex items-center gap-4">
                <div className="bg-purple-500 text-white p-3 rounded-xl">
                  <BrainCircuit className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">Ask a Doubt</h3>
                  <p className="text-sm text-muted-foreground">Get instant AI solutions</p>
                </div>
              </CardContent>
            </Card>

            <Card 
              className="bg-blue-500/5 hover:bg-blue-500/10 border-blue-500/20 cursor-pointer transition-colors dark:bg-blue-900/10 dark:hover:bg-blue-900/20"
              onClick={() => setLocation('/notes')}
            >
              <CardContent className="p-6 flex items-center gap-4">
                <div className="bg-blue-500 text-white p-3 rounded-xl">
                  <FileText className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">Browse Notes</h3>
                  <p className="text-sm text-muted-foreground">Access study materials</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

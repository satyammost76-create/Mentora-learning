import { useState, useMemo, useEffect } from "react";
import { useGetStudyProgress } from "@workspace/api-client-react";
import { useUser } from "@clerk/react";
import { motion } from "framer-motion";
import { Link, useLocation } from "wouter";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { cn } from "@/lib/utils";
import { Target, Trophy, MessageCircle, BookOpen, Lock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function ProgressPage() {
  const { user, isLoaded: isAuthLoaded } = useUser();
  const [, setLocation] = useLocation();
  const { data: progressData, isLoading } = useGetStudyProgress();

  const [boardFilter, setBoardFilter] = useState<string>("All");
  const [classFilter, setClassFilter] = useState<number | "All">("All");
  const [animatedCompletion, setAnimatedCompletion] = useState(0);

  const entries = progressData || [];

  const availableClasses = useMemo(() => {
    const classes = new Set<number>();
    entries.forEach((e) => classes.add(e.class));
    return Array.from(classes).sort((a, b) => a - b);
  }, [entries]);

  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      if (boardFilter !== "All" && entry.board !== boardFilter) return false;
      if (classFilter !== "All" && entry.class !== classFilter) return false;
      return true;
    });
  }, [entries, boardFilter, classFilter]);

  const stats = useMemo(() => {
    const total = filteredEntries.length;
    const started = filteredEntries.filter(
      (e) => e.mcqAttempts > 0 || e.doubtsAsked > 0
    ).length;
    const completed = filteredEntries.filter((e) => e.progressLevel !== "not_started").length;
    const completionPct = total > 0 ? (completed / total) * 100 : 0;
    
    let sumBestScores = 0;
    let subjectsWithScores = 0;
    filteredEntries.forEach(e => {
      if (e.bestMcqScore !== null) {
        sumBestScores += e.bestMcqScore;
        subjectsWithScores++;
      }
    });
    const avgBestScore = subjectsWithScores > 0 ? sumBestScores / subjectsWithScores : 0;

    return { total, started, completionPct, avgBestScore };
  }, [filteredEntries]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedCompletion(stats.completionPct);
    }, 100);
    return () => clearTimeout(timer);
  }, [stats.completionPct]);

  if (isLoading || !isAuthLoaded) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <LoadingSkeleton count={4} />
      </div>
    );
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.06
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <div className="mb-8">
        <h1 className="text-4xl font-bold font-serif mb-2">Study Progress</h1>
        <p className="text-muted-foreground text-lg mb-6">Your syllabus coverage across all subjects</p>

        {!user && (
          <Card className="bg-primary/5 border-primary/20 mb-8">
            <CardContent className="p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 p-3 rounded-full">
                  <Lock className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">Sign in to track your personal study progress</h3>
                  <p className="text-muted-foreground text-sm">Create an account to save your scores, notes, and activity.</p>
                </div>
              </div>
              <Button onClick={() => setLocation("/sign-in")} className="shrink-0">
                Sign In
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="flex bg-muted p-1 rounded-lg w-max">
            {["All", "Bihar Board", "CBSE"].map((board) => (
              <button
                key={board}
                onClick={() => setBoardFilter(board)}
                className={cn(
                  "px-4 py-1.5 text-sm font-medium rounded-md transition-all",
                  boardFilter === board ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {board}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 items-center bg-muted p-1 rounded-lg w-max">
            <button
              onClick={() => setClassFilter("All")}
              className={cn(
                "px-3 py-1.5 text-sm font-medium rounded-md transition-all",
                classFilter === "All" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              All Classes
            </button>
            {availableClasses.map((c) => (
              <button
                key={c}
                onClick={() => setClassFilter(c)}
                className={cn(
                  "px-3 py-1.5 text-sm font-medium rounded-md transition-all",
                  classFilter === c ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}
              >
                Class {c}
              </button>
            ))}
          </div>
        </div>

        {/* Summary Bar */}
        <div className="bg-card border rounded-xl p-6 mb-10 shadow-sm">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium text-muted-foreground">Subjects Tracked</span>
              <span className="text-2xl font-bold">{stats.total}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium text-muted-foreground">Started</span>
              <span className="text-2xl font-bold">{stats.started}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium text-muted-foreground">Completion</span>
              <span className="text-2xl font-bold">{stats.completionPct.toFixed(0)}%</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium text-muted-foreground">Avg Best Score</span>
              <span className="text-2xl font-bold">{stats.avgBestScore > 0 ? stats.avgBestScore.toFixed(1) + "%" : "—"}</span>
            </div>
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between text-sm font-medium">
              <span>Overall Progress</span>
              <span>{animatedCompletion.toFixed(0)}%</span>
            </div>
            <Progress value={animatedCompletion} className="h-3" />
          </div>
        </div>

        {/* Cards Grid */}
        {filteredEntries.length === 0 ? (
          <div className="text-center py-16 border rounded-xl bg-muted/20">
            <p className="text-muted-foreground text-lg">No subjects available. Check back soon!</p>
          </div>
        ) : (
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            {filteredEntries.map((entry) => {
              const level = entry.progressLevel;
              const isNotStarted = level === "not_started";
              const isBeginner = level === "beginner";
              const isIntermediate = level === "intermediate";
              const isAdvanced = level === "advanced";

              const borderClass = isNotStarted ? "border-muted-foreground/20" 
                : isBeginner ? "border-amber-400"
                : isIntermediate ? "border-blue-400"
                : "border-green-500";

              const bgClass = isAdvanced ? "bg-green-50/30 dark:bg-green-950/10" : "bg-card";
              const opacityClass = isNotStarted ? "opacity-80" : "opacity-100";

              const badgeProps = isNotStarted ? { variant: "secondary" as const, className: "bg-muted text-muted-foreground border-transparent" }
                : isBeginner ? { variant: "outline" as const, className: "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/30 dark:text-amber-300" }
                : isIntermediate ? { variant: "outline" as const, className: "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/30 dark:text-blue-300" }
                : { variant: "outline" as const, className: "bg-green-100 text-green-800 border-green-400 dark:bg-green-900/30 dark:text-green-300" };

              const progressColorClass = isNotStarted ? "bg-muted"
                : isBeginner ? "bg-amber-400"
                : isIntermediate ? "bg-blue-400"
                : "bg-green-500";
              
              const scoreColorClass = entry.bestMcqScore === null ? "text-muted-foreground"
                : entry.bestMcqScore >= 80 ? "text-green-600 dark:text-green-400"
                : entry.bestMcqScore >= 50 ? "text-amber-600 dark:text-amber-400"
                : "text-red-600 dark:text-red-400";

              return (
                <motion.div key={`${entry.subject}-${entry.class}-${entry.board}`} variants={itemVariants}>
                  <Card className={cn("overflow-hidden transition-all duration-300 hover:shadow-md", borderClass, bgClass, opacityClass)}>
                    <CardHeader className="pb-4 flex flex-row items-start justify-between space-y-0">
                      <div>
                        <div className="flex items-center gap-2 mb-1.5">
                          <h3 className="text-xl font-bold">{entry.subject}</h3>
                          <Badge variant="outline" className="text-xs shrink-0">Class {entry.class}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{entry.board}</p>
                      </div>
                      <Badge {...badgeProps} className={cn("shrink-0 capitalize", badgeProps.className)}>
                        {level.replace("_", " ")}
                      </Badge>
                    </CardHeader>

                    <CardContent className="pb-5">
                      <div className="grid grid-cols-3 gap-3 mb-6 bg-muted/30 rounded-lg p-3">
                        <div className="flex flex-col items-center justify-center text-center">
                          <Target className={cn("h-4 w-4 mb-1", entry.mcqAttempts > 0 ? "text-primary" : "text-muted-foreground")} />
                          <span className="text-xs text-muted-foreground mb-0.5">MCQs</span>
                          <span className="font-semibold text-sm">{entry.mcqAttempts}</span>
                        </div>
                        <div className="flex flex-col items-center justify-center text-center border-x border-muted/50">
                          <Trophy className={cn("h-4 w-4 mb-1", entry.bestMcqScore !== null ? scoreColorClass : "text-muted-foreground")} />
                          <span className="text-xs text-muted-foreground mb-0.5">Best</span>
                          <span className={cn("font-semibold text-sm", scoreColorClass)}>
                            {entry.bestMcqScore !== null ? `${entry.bestMcqScore.toFixed(0)}%` : "—"}
                          </span>
                        </div>
                        <div className="flex flex-col items-center justify-center text-center">
                          <MessageCircle className={cn("h-4 w-4 mb-1", entry.doubtsAsked > 0 ? "text-primary" : "text-muted-foreground")} />
                          <span className="text-xs text-muted-foreground mb-0.5">Doubts</span>
                          <span className="font-semibold text-sm">{entry.doubtsAsked}</span>
                        </div>
                      </div>

                      <div className="mb-4">
                        <div className="flex justify-between items-center mb-1.5">
                          <Link href={`/notes?subject=${encodeURIComponent(entry.subject)}&class=${entry.class}&board=${encodeURIComponent(entry.board)}`} className="text-xs font-medium text-muted-foreground hover:text-primary flex items-center gap-1.5 transition-colors">
                            <BookOpen className="h-3.5 w-3.5" />
                            {entry.notesAvailable} {entry.notesAvailable === 1 ? "note" : "notes"} available
                          </Link>
                          <span className="text-xs font-semibold">{entry.bestMcqScore !== null ? entry.bestMcqScore.toFixed(0) : 0}%</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                          <div 
                            className={cn("h-full rounded-full transition-all duration-1000", progressColorClass)} 
                            style={{ width: `${entry.bestMcqScore !== null ? entry.bestMcqScore : 0}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex gap-2 mb-4">
                        <Button 
                          variant={isNotStarted ? "default" : "outline"} 
                          size="sm" 
                          className="flex-1"
                          onClick={() => setLocation(`/mcq?subject=${encodeURIComponent(entry.subject)}&class=${entry.class}&board=${encodeURIComponent(entry.board)}`)}
                        >
                          Practice MCQ
                        </Button>
                        {entry.notesAvailable > 0 && (
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="flex-1"
                            onClick={() => setLocation(`/notes?subject=${encodeURIComponent(entry.subject)}&class=${entry.class}&board=${encodeURIComponent(entry.board)}`)}
                          >
                            View Notes
                          </Button>
                        )}
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="shrink-0 px-3"
                          onClick={() => setLocation(`/doubt-solver?subject=${encodeURIComponent(entry.subject)}`)}
                          title="Ask a Doubt"
                        >
                          <MessageCircle className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="text-center">
                        <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">
                          {entry.lastActivityAt 
                            ? `Last studied ${formatDistanceToNow(new Date(entry.lastActivityAt))} ago` 
                            : "Never studied"}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </div>
    </div>
  );
}

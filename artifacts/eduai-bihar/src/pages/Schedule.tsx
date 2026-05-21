import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getGetCreditsQueryKey } from "@workspace/api-client-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Clock,
  BookOpen,
  Lightbulb,
  Loader2,
  Sparkles,
  Target,
} from "lucide-react";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

const BOARDS = ["Bihar Board", "CBSE"] as const;
const CLASSES = [6, 7, 8, 9, 10, 11, 12] as const;

const SUBJECTS_BY_CLASS: Record<string, string[]> = {
  "6-8": ["Mathematics", "Science", "Hindi", "English", "Social Science", "Sanskrit"],
  "9-10": ["Mathematics", "Science", "Hindi", "English", "Social Science", "Sanskrit"],
  "11-12-science": ["Physics", "Chemistry", "Mathematics", "Biology", "English", "Hindi"],
  "11-12-commerce": ["Accountancy", "Business Studies", "Economics", "Mathematics", "English", "Hindi"],
  "11-12-arts": ["History", "Geography", "Political Science", "Economics", "English", "Hindi"],
};

function getSubjectsForClass(cls: number): string[] {
  if (cls <= 8) return SUBJECTS_BY_CLASS["6-8"];
  if (cls <= 10) return SUBJECTS_BY_CLASS["9-10"];
  return [
    ...new Set([
      ...SUBJECTS_BY_CLASS["11-12-science"],
      ...SUBJECTS_BY_CLASS["11-12-commerce"],
      ...SUBJECTS_BY_CLASS["11-12-arts"],
    ]),
  ];
}

const SUBJECT_COLORS: Record<string, string> = {
  Mathematics: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  Science: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  Hindi: "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300",
  English: "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300",
  "Social Science": "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300",
  Sanskrit: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300",
  Physics: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/40 dark:text-cyan-300",
  Chemistry: "bg-lime-100 text-lime-800 dark:bg-lime-900/40 dark:text-lime-300",
  Biology: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
  Accountancy: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  "Business Studies": "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300",
  Economics: "bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300",
  History: "bg-pink-100 text-pink-800 dark:bg-pink-900/40 dark:text-pink-300",
  Geography: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300",
  "Political Science": "bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300",
};

function subjectColor(subject: string) {
  return SUBJECT_COLORS[subject] ?? "bg-muted text-muted-foreground";
}

type Session = { subject: string; duration: string; topics: string[]; tip: string };
type Day = { day: string; sessions: Session[] };
type Week = { week: number; theme: string; days: Day[] };
type Schedule = {
  title: string;
  totalDays: number;
  totalWeeks: number;
  weeklyPlan: Week[];
  generalTips: string[];
};

export default function SchedulePage() {
  const queryClient = useQueryClient();
  const [board, setBoard] = useState<string>("Bihar Board");
  const [cls, setCls] = useState<number>(10);
  const [examDate, setExamDate] = useState("");
  const [weakSubjects, setWeakSubjects] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [error, setError] = useState("");
  const [expandedWeeks, setExpandedWeeks] = useState<Set<number>>(new Set([1]));

  const availableSubjects = getSubjectsForClass(cls);

  const toggleSubject = (subject: string) => {
    setWeakSubjects((prev) =>
      prev.includes(subject) ? prev.filter((s) => s !== subject) : [...prev, subject]
    );
  };

  const toggleWeek = (week: number) => {
    setExpandedWeeks((prev) => {
      const next = new Set(prev);
      if (next.has(week)) next.delete(week);
      else next.add(week);
      return next;
    });
  };

  const today = new Date();
  const minDate = new Date(today);
  minDate.setDate(minDate.getDate() + 1);
  const minDateStr = minDate.toISOString().split("T")[0];

  const daysLeft = examDate
    ? Math.max(0, Math.floor((new Date(examDate).getTime() - today.getTime()) / 86400000))
    : null;

  const handleGenerate = async () => {
    if (!examDate) {
      setError("Please select your exam date.");
      return;
    }
    setError("");
    setIsLoading(true);
    setSchedule(null);

    try {
      const res = await fetch(`${basePath}/api/openai/schedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ board, class: cls, examDate, weakSubjects }),
      });

      if (res.status === 402) {
        const data = await res.json().catch(() => ({})) as { currentCredits?: number; required?: number };
        const msg = data.required !== undefined ? `You need ${data.required} credits to generate a schedule. You have ${data.currentCredits ?? 0} credit${data.currentCredits === 1 ? "" : "s"} left.` : "Not enough credits to generate a schedule.";
        setError(msg);
        return;
      }

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((data as { error?: string }).error ?? "Failed to generate schedule");
      }

      const data: Schedule = await res.json();
      setSchedule(data);
      queryClient.invalidateQueries({ queryKey: getGetCreditsQueryKey() });
      setExpandedWeeks(new Set([1]));
      setTimeout(() => {
        document.getElementById("schedule-result")?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary/10 mb-4">
          <CalendarDays className="h-7 w-7 text-primary" />
        </div>
        <h1 className="text-3xl font-bold mb-2">AI Study Schedule Generator</h1>
        <p className="text-muted-foreground max-w-xl mx-auto">
          Tell us your exam date and the subjects you find difficult — our AI will build a
          personalised day-by-day study plan just for you.
        </p>
      </div>

      <Card className="border-primary/20 shadow-md mb-8">
        <CardContent className="p-6 space-y-6">
          {/* Board */}
          <div>
            <label className="block text-sm font-medium mb-2">Select Board</label>
            <div className="flex gap-3">
              {BOARDS.map((b) => (
                <button
                  key={b}
                  onClick={() => setBoard(b)}
                  className={cn(
                    "flex-1 py-2.5 rounded-lg border text-sm font-medium transition-all",
                    board === b
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border hover:border-primary/50"
                  )}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>

          {/* Class */}
          <div>
            <label className="block text-sm font-medium mb-2">Class</label>
            <div className="flex flex-wrap gap-2">
              {CLASSES.map((c) => (
                <button
                  key={c}
                  onClick={() => {
                    setCls(c);
                    setWeakSubjects([]);
                  }}
                  className={cn(
                    "w-12 h-10 rounded-lg border text-sm font-medium transition-all",
                    cls === c
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border hover:border-primary/50"
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Exam Date */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Exam / Board Date
              {daysLeft !== null && daysLeft > 0 && (
                <span className="ml-2 text-xs font-normal text-primary">
                  ({daysLeft} days away)
                </span>
              )}
            </label>
            <input
              type="date"
              min={minDateStr}
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="w-full sm:w-60 px-3 py-2 rounded-lg border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>

          {/* Weak Subjects */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Weak Subjects{" "}
              <span className="text-xs font-normal text-muted-foreground">
                (select the ones you need extra help with)
              </span>
            </label>
            <div className="flex flex-wrap gap-2 mt-2">
              {availableSubjects.map((subject) => {
                const selected = weakSubjects.includes(subject);
                return (
                  <button
                    key={subject}
                    onClick={() => toggleSubject(subject)}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-sm font-medium border transition-all",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border hover:border-primary/40"
                    )}
                  >
                    {subject}
                  </button>
                );
              })}
            </div>
            {weakSubjects.length > 0 && (
              <p className="mt-2 text-xs text-muted-foreground">
                {weakSubjects.length} subject{weakSubjects.length > 1 ? "s" : ""} selected — the AI will give these more time.
              </p>
            )}
          </div>

          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

          <Button
            size="lg"
            className="w-full sm:w-auto"
            onClick={handleGenerate}
            disabled={isLoading || !examDate}
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Building your schedule...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 mr-2" />
                Generate My Study Schedule
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Loading animation */}
      <AnimatePresence>
        {isLoading && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="text-center py-16"
          >
            <div className="inline-flex flex-col items-center gap-4">
              <div className="relative w-16 h-16">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                  className="w-16 h-16 rounded-full border-4 border-primary/20 border-t-primary"
                />
                <CalendarDays className="absolute inset-0 m-auto h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="font-semibold text-lg">AI is building your plan...</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Analysing your syllabus and creating a personalised schedule
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Schedule result */}
      <AnimatePresence>
        {schedule && (
          <motion.div
            id="schedule-result"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            {/* Header */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold">{schedule.title}</h2>
                <p className="text-muted-foreground text-sm mt-0.5">
                  {schedule.totalWeeks} weeks — {schedule.totalDays} days until your exam
                </p>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Badge variant="outline" className="gap-1.5">
                  <Target className="h-3.5 w-3.5" />
                  {schedule.totalWeeks} Weeks
                </Badge>
                <Badge variant="outline" className="gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {schedule.totalDays} Days
                </Badge>
              </div>
            </div>

            {/* General Tips */}
            {schedule.generalTips?.length > 0 && (
              <Card className="mb-6 border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-900/10">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Lightbulb className="h-4 w-4 text-amber-500" />
                    Study Tips for You
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <ul className="space-y-2">
                    {schedule.generalTips.map((tip, i) => (
                      <motion.li
                        key={i}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.08 }}
                        className="flex items-start gap-2 text-sm"
                      >
                        <span className="mt-0.5 flex-shrink-0 w-5 h-5 rounded-full bg-amber-200 dark:bg-amber-800 text-amber-800 dark:text-amber-200 text-xs flex items-center justify-center font-semibold">
                          {i + 1}
                        </span>
                        <span>{tip}</span>
                      </motion.li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* Weekly Plan */}
            <div className="space-y-3">
              {schedule.weeklyPlan.map((week, wi) => {
                const isOpen = expandedWeeks.has(week.week);
                return (
                  <motion.div
                    key={week.week}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: wi * 0.06 }}
                  >
                    <Card className={cn("overflow-hidden", isOpen && "border-primary/30")}>
                      <button
                        onClick={() => toggleWeek(week.week)}
                        className="w-full px-5 py-4 flex items-center justify-between hover:bg-muted/30 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0">
                            W{week.week}
                          </div>
                          <div className="text-left">
                            <p className="font-semibold text-sm">Week {week.week}</p>
                            <p className="text-xs text-muted-foreground">{week.theme}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-muted-foreground hidden sm:block">
                            {week.days.length} days
                          </span>
                          {isOpen ? (
                            <ChevronUp className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                          )}
                        </div>
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.25 }}
                            className="overflow-hidden"
                          >
                            <div className="px-5 pb-5 border-t">
                              <div className="grid sm:grid-cols-2 gap-3 mt-4">
                                {week.days.map((day, di) => (
                                  <motion.div
                                    key={di}
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: di * 0.04 }}
                                    className="bg-muted/30 rounded-xl p-3 border"
                                  >
                                    <p className="font-semibold text-sm mb-2 flex items-center gap-1.5">
                                      <CalendarDays className="h-3.5 w-3.5 text-primary" />
                                      {day.day}
                                    </p>
                                    <div className="space-y-2">
                                      {day.sessions.map((session, si) => (
                                        <div
                                          key={si}
                                          className="bg-background rounded-lg p-2.5 border"
                                        >
                                          <div className="flex items-center justify-between mb-1.5 flex-wrap gap-1">
                                            <span
                                              className={cn(
                                                "px-2 py-0.5 rounded-full text-xs font-medium",
                                                subjectColor(session.subject)
                                              )}
                                            >
                                              {session.subject}
                                            </span>
                                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                                              <Clock className="h-3 w-3" />
                                              {session.duration}
                                            </span>
                                          </div>
                                          {session.topics.length > 0 && (
                                            <div className="flex flex-wrap gap-1 mb-1.5">
                                              {session.topics.map((topic, ti) => (
                                                <span
                                                  key={ti}
                                                  className="flex items-center gap-0.5 text-xs text-muted-foreground"
                                                >
                                                  <BookOpen className="h-2.5 w-2.5" />
                                                  {topic}
                                                </span>
                                              ))}
                                            </div>
                                          )}
                                          {session.tip && (
                                            <p className="text-xs text-muted-foreground italic border-t pt-1.5 mt-1.5 flex items-start gap-1">
                                              <Lightbulb className="h-3 w-3 shrink-0 mt-0.5 text-amber-500" />
                                              {session.tip}
                                            </p>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  </motion.div>
                                ))}
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </Card>
                  </motion.div>
                );
              })}
            </div>

            <div className="mt-8 text-center">
              <Button
                variant="outline"
                onClick={() => {
                  setSchedule(null);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                Generate a New Schedule
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

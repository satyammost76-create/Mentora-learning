import { useGetMcqLeaderboard, getGetMcqLeaderboardQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useUser } from "@clerk/react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { cn } from "@/lib/utils";
import { Trophy, Medal, Award, RefreshCw, Users, Target } from "lucide-react";

export default function Leaderboard() {
  const { user } = useUser();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { data: leaderboard, isLoading, isRefetching, refetch } = useGetMcqLeaderboard();

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: getGetMcqLeaderboardQueryKey() });
    refetch();
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <LoadingSkeleton count={4} />
      </div>
    );
  }

  const entries = leaderboard || [];
  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3, 20);
  const userEntry = entries.find(e => e.userId === user?.id);
  const isUserRanked = userEntry && userEntry.rank <= 20;

  // Podium order: 2nd, 1st, 3rd
  const podium = [top3[1], top3[0], top3[2]].filter(Boolean);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
        <div>
          <h1 className="text-4xl font-bold font-serif mb-2 flex items-center gap-3 text-primary">
            <Trophy className="h-10 w-10" />
            Leaderboard
          </h1>
          <p className="text-muted-foreground text-lg">Top MCQ performers across all students</p>
        </div>
        <Button 
          variant="outline" 
          onClick={handleRefresh} 
          disabled={isRefetching}
          className="bg-card shadow-sm"
        >
          <RefreshCw className={cn("h-4 w-4 mr-2", isRefetching && "animate-spin")} />
          Refresh Rankings
        </Button>
      </div>

      {entries.length === 0 ? (
        <Card className="border-dashed py-12 text-center bg-card shadow-sm">
          <CardContent>
            <div className="bg-muted w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-2xl font-semibold mb-2">No scores yet</h3>
            <p className="text-muted-foreground mb-6">Be the first to secure a spot on the leaderboard!</p>
            <Button size="lg" onClick={() => setLocation('/mcq')}>
              Take a Quiz Now
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Podium */}
          {podium.length > 0 && (
            <div className="flex flex-row justify-center items-end gap-2 md:gap-6 mb-16 mt-8 h-64 md:h-72">
              {podium.map((entry) => {
                const isFirst = entry.rank === 1;
                const isSecond = entry.rank === 2;
                const isThird = entry.rank === 3;
                
                const heightClass = isFirst ? "h-56 md:h-64" : isSecond ? "h-48 md:h-56" : "h-40 md:h-48";
                const bgClass = isFirst 
                  ? "bg-gradient-to-t from-amber-500/20 to-amber-300/10 border-amber-300 shadow-amber-500/20" 
                  : isSecond 
                  ? "bg-gradient-to-t from-slate-400/20 to-slate-300/10 border-slate-300 shadow-slate-400/20" 
                  : "bg-gradient-to-t from-orange-700/20 to-orange-500/10 border-orange-500 shadow-orange-700/20";
                
                const iconColor = isFirst ? "text-amber-500" : isSecond ? "text-slate-400" : "text-orange-600";
                const badgeClass = isFirst ? "bg-amber-500 text-white hover:bg-amber-600 border-transparent" : isSecond ? "bg-slate-400 text-white hover:bg-slate-500 border-transparent" : "bg-orange-600 text-white hover:bg-orange-700 border-transparent";

                return (
                  <motion.div 
                    key={entry.userId}
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: isFirst ? 0 : isSecond ? 0.1 : 0.2 }}
                    className={cn(
                      "flex flex-col items-center justify-end w-1/3 max-w-[200px] rounded-t-xl border-t border-l border-r shadow-lg relative",
                      heightClass,
                      bgClass,
                      isFirst && "z-10 shadow-xl"
                    )}
                  >
                    <div className="absolute -top-12 flex flex-col items-center w-full">
                      {isFirst ? (
                        <Trophy className={cn("h-12 w-12 mb-2 drop-shadow-md", iconColor)} />
                      ) : isSecond ? (
                        <Medal className={cn("h-10 w-10 mb-2 drop-shadow-md", iconColor)} />
                      ) : (
                        <Award className={cn("h-8 w-8 mb-2 drop-shadow-md", iconColor)} />
                      )}
                      
                      <div className="text-center w-full px-2">
                        <p className="font-bold text-sm md:text-base truncate max-w-full overflow-hidden text-ellipsis">
                          {entry.displayName || "Anonymous"}
                        </p>
                        <Badge className={cn("mt-1", badgeClass)}>
                          {entry.bestScore.toFixed(1)}%
                        </Badge>
                      </div>
                    </div>
                    
                    <div className="pb-4 pt-10 flex flex-col items-center">
                      <span className={cn("text-3xl md:text-5xl font-black opacity-40", iconColor)}>
                        {entry.rank}
                      </span>
                      <span className="text-xs text-muted-foreground mt-2">{entry.totalQuizzes} quizzes</span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Table */}
          {rest.length > 0 && (
            <Card className="bg-card shadow-md border overflow-hidden">
              <div className="grid grid-cols-12 gap-4 p-4 border-b bg-muted/30 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                <div className="col-span-2 md:col-span-1 text-center">Rank</div>
                <div className="col-span-5 md:col-span-4">Student</div>
                <div className="col-span-2 md:col-span-2 text-right">Best</div>
                <div className="hidden md:block col-span-2 text-right">Avg</div>
                <div className="col-span-3 md:col-span-2 text-right">Quizzes</div>
                <div className="hidden md:block col-span-1 text-right">Acc</div>
              </div>
              
              <motion.div 
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="divide-y"
              >
                {rest.map((entry) => {
                  const isYou = entry.userId === user?.id;
                  const acc = entry.totalQuestions > 0 ? (entry.totalCorrect / entry.totalQuestions) * 100 : 0;
                  
                  return (
                    <motion.div 
                      key={entry.userId}
                      variants={itemVariants}
                      className={cn(
                        "grid grid-cols-12 gap-4 p-4 items-center hover:bg-muted/10 transition-colors",
                        isYou && "bg-primary/5 hover:bg-primary/10"
                      )}
                    >
                      <div className="col-span-2 md:col-span-1 text-center font-bold text-muted-foreground">
                        {entry.rank}
                      </div>
                      <div className="col-span-5 md:col-span-4 flex items-center gap-2 overflow-hidden">
                        <span className={cn("font-medium truncate", isYou && "text-primary font-bold")}>
                          {entry.displayName || "Anonymous Student"}
                        </span>
                        {isYou && <Badge variant="default" className="text-[10px] h-4 px-1.5 py-0 flex-shrink-0">You</Badge>}
                      </div>
                      <div className="col-span-2 md:col-span-2 text-right">
                        <span className={cn(
                          "font-bold",
                          entry.bestScore >= 80 ? "text-green-600 dark:text-green-400" :
                          entry.bestScore >= 60 ? "text-yellow-600 dark:text-yellow-400" :
                          "text-red-600 dark:text-red-400"
                        )}>
                          {entry.bestScore.toFixed(1)}%
                        </span>
                      </div>
                      <div className="hidden md:block col-span-2 text-right text-muted-foreground text-sm">
                        {entry.averageScore.toFixed(1)}%
                      </div>
                      <div className="col-span-3 md:col-span-2 text-right">
                        <Badge variant="outline" className="font-normal">{entry.totalQuizzes}</Badge>
                      </div>
                      <div className="hidden md:block col-span-1 text-right text-muted-foreground text-sm">
                        {acc.toFixed(1)}%
                      </div>
                    </motion.div>
                  );
                })}
              </motion.div>
            </Card>
          )}

          {/* You highlight if not in top 20 */}
          {user && !isUserRanked && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="mt-8"
            >
              <Card className="bg-primary/5 border-primary/20">
                <CardContent className="p-6 flex flex-col md:flex-row items-center justify-between gap-4">
                  <div>
                    <h3 className="font-semibold text-lg flex items-center gap-2">
                      <Target className="h-5 w-5 text-primary" />
                      You're not ranked yet!
                    </h3>
                    <p className="text-muted-foreground text-sm mt-1">
                      Take more quizzes and score high to appear on the leaderboard.
                    </p>
                  </div>
                  <Button onClick={() => setLocation('/mcq')}>
                    Take a Quiz
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </>
      )}
    </div>
  );
}

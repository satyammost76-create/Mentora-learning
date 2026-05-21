import { useState, useEffect } from "react";
import { useListMcqCategories, useListMcqQuestions, useSubmitMcqScore, useGetMcqStats, getListMcqQuestionsQueryKey } from "@workspace/api-client-react";
import { useUser } from "@clerk/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from "@/components/ui/card";
import { SubjectBadge } from "@/components/SubjectBadge";
import { Trophy, Clock, CheckCircle2, XCircle, ArrowRight, Play, RotateCcw } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Progress } from "@/components/ui/progress";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";

export default function McqPractice() {
  const { data: categories, isLoading: isCategoriesLoading } = useListMcqCategories();
  const { data: stats } = useGetMcqStats();
  
  const [selectedCategory, setSelectedCategory] = useState<any | null>(null);
  const [quizStarted, setQuizStarted] = useState(false);
  
  if (!quizStarted) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold mb-2">MCQ Practice</h1>
            <p className="text-muted-foreground">Test your knowledge with chapter-wise timed quizzes.</p>
          </div>
          {stats && (
            <Card className="w-full md:w-auto bg-primary/5 border-primary/20">
              <CardContent className="p-4 flex items-center gap-6">
                <div>
                  <p className="text-sm text-muted-foreground font-medium">Avg Score</p>
                  <p className="text-2xl font-bold text-primary">{Math.round(stats.averageScore)}%</p>
                </div>
                <div className="w-px h-10 bg-border"></div>
                <div>
                  <p className="text-sm text-muted-foreground font-medium">Best</p>
                  <p className="text-2xl font-bold text-primary">{Math.round(stats.bestScore)}%</p>
                </div>
                <div className="w-px h-10 bg-border"></div>
                <div>
                  <p className="text-sm text-muted-foreground font-medium">Quizzes</p>
                  <p className="text-2xl font-bold">{stats.totalQuizzes}</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <h2 className="text-xl font-semibold mb-6">Select a Topic</h2>
        
        {isCategoriesLoading ? (
          <LoadingSkeleton count={6} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {categories?.map((cat) => (
              <Card key={cat.id} className="hover:border-primary transition-colors cursor-pointer group" onClick={() => setSelectedCategory(cat)}>
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-center mb-2">
                    <SubjectBadge subject={cat.subject} />
                    <span className="text-xs font-medium text-muted-foreground bg-muted px-2 py-1 rounded">
                      Class {cat.class}
                    </span>
                  </div>
                  <CardTitle className="text-lg group-hover:text-primary transition-colors">{cat.subject} - {cat.board}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground flex items-center gap-2">
                    <Trophy className="h-4 w-4" /> {cat.questionCount} Questions available
                  </p>
                </CardContent>
                <CardFooter className="pt-2">
                  <Button 
                    className="w-full" 
                    variant={selectedCategory?.id === cat.id ? "default" : "outline"}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCategory(cat);
                      setQuizStarted(true);
                    }}
                  >
                    <Play className="h-4 w-4 mr-2" /> Start Quiz
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <QuizRunner 
      category={selectedCategory} 
      onExit={() => {
        setQuizStarted(false);
        setSelectedCategory(null);
      }} 
    />
  );
}

function QuizRunner({ category, onExit }: { category: any, onExit: () => void }) {
  const { data: questions, isLoading } = useListMcqQuestions({
    subject: category.subject,
    class: category.class,
    board: category.board,
    limit: 10
  }, { query: { enabled: !!category, queryKey: getListMcqQuestionsQueryKey({ subject: category.subject, class: category.class, board: category.board, limit: 10 }) } });

  const submitScore = useSubmitMcqScore();
  const { user } = useUser();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [isFinished, setIsFinished] = useState(false);
  const [timeTakenTotal, setTimeTakenTotal] = useState(0);

  useEffect(() => {
    if (isAnswered || isFinished || isLoading || !questions) return;
    
    if (timeLeft === 0) {
      handleAnswer(-1); // timeout
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft(prev => prev - 1);
      setTimeTakenTotal(prev => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, isAnswered, isFinished, isLoading, questions]);

  if (isLoading) {
    return <div className="container mx-auto px-4 py-20 flex justify-center"><LoadingSkeleton count={1} /></div>;
  }

  if (!questions || questions.length === 0) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold mb-4">No questions found</h2>
        <Button onClick={onExit}>Go Back</Button>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  
  const handleAnswer = (optionIndex: number) => {
    if (isAnswered) return;
    
    setSelectedOption(optionIndex);
    setIsAnswered(true);
    
    if (optionIndex === currentQuestion.correctIndex) {
      setScore(prev => prev + 1);
    }
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
      setTimeLeft(30);
    } else {
      setIsFinished(true);
      const displayName = user?.firstName
        ? `${user.firstName}${user.lastName ? " " + user.lastName : ""}`
        : user?.emailAddresses?.[0]?.emailAddress?.split("@")[0] ?? undefined;
      submitScore.mutate({
        data: {
          subject: category.subject,
          class: category.class,
          board: category.board,
          totalQuestions: questions.length,
          correctAnswers: score + (selectedOption === currentQuestion.correctIndex ? 1 : 0),
          timeTakenSeconds: timeTakenTotal,
          displayName,
        }
      });
    }
  };

  if (isFinished) {
    const finalScore = score;
    const percentage = Math.round((finalScore / questions.length) * 100);
    const passed = percentage >= 60;

    return (
      <div className="container mx-auto px-4 py-12 max-w-2xl text-center">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-card border rounded-2xl p-8 shadow-sm"
        >
          <div className="w-24 h-24 mx-auto bg-muted rounded-full flex items-center justify-center mb-6">
            {passed ? (
              <Trophy className="h-12 w-12 text-yellow-500" />
            ) : (
              <XCircle className="h-12 w-12 text-destructive" />
            )}
          </div>
          
          <h2 className="text-3xl font-bold mb-2">
            {passed ? "Great Job!" : "Keep Practicing!"}
          </h2>
          <p className="text-muted-foreground mb-8">
            You completed the {category.subject} Quiz for Class {category.class}
          </p>
          
          <div className="grid grid-cols-2 gap-4 mb-8">
            <div className="bg-primary/5 rounded-xl p-4">
              <div className="text-sm text-muted-foreground mb-1">Score</div>
              <div className="text-3xl font-bold text-primary">{finalScore}/{questions.length}</div>
            </div>
            <div className="bg-primary/5 rounded-xl p-4">
              <div className="text-sm text-muted-foreground mb-1">Accuracy</div>
              <div className="text-3xl font-bold text-primary">{percentage}%</div>
            </div>
          </div>
          
          <div className="flex gap-4 justify-center">
            <Button variant="outline" onClick={onExit}>
              All Topics
            </Button>
            <Button onClick={() => {
              setCurrentIndex(0);
              setSelectedOption(null);
              setIsAnswered(false);
              setScore(0);
              setTimeLeft(30);
              setIsFinished(false);
              setTimeTakenTotal(0);
            }}>
              <RotateCcw className="h-4 w-4 mr-2" /> Retry Quiz
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <div className="flex items-center justify-between mb-8">
        <Button variant="ghost" onClick={onExit} size="sm">Exit Quiz</Button>
        <div className="flex items-center gap-2 font-medium bg-muted px-3 py-1.5 rounded-full">
          <Clock className={`h-4 w-4 ${timeLeft < 10 ? 'text-destructive animate-pulse' : 'text-primary'}`} />
          <span className={timeLeft < 10 ? 'text-destructive' : ''}>00:{timeLeft.toString().padStart(2, '0')}</span>
        </div>
      </div>

      <div className="mb-6">
        <div className="flex justify-between text-sm text-muted-foreground mb-2">
          <span>Question {currentIndex + 1} of {questions.length}</span>
          <span>{score} Correct</span>
        </div>
        <Progress value={((currentIndex) / questions.length) * 100} className="h-2" />
      </div>

      <Card className="mb-8 border-primary/20 shadow-md">
        <CardContent className="p-6 md:p-8">
          <h3 className="text-xl md:text-2xl font-semibold mb-8 leading-relaxed">
            {currentQuestion.question}
          </h3>

          <div className="space-y-3">
            {currentQuestion.options.map((option, idx) => {
              let btnVariant: "outline" | "default" | "destructive" | "secondary" = "outline";
              let btnClass = "w-full justify-start h-auto py-4 px-6 text-left whitespace-normal font-normal text-base";
              
              if (isAnswered) {
                if (idx === currentQuestion.correctIndex) {
                  btnVariant = "default";
                  btnClass += " bg-green-600 hover:bg-green-700 text-white border-green-600";
                } else if (idx === selectedOption) {
                  btnVariant = "destructive";
                } else {
                  btnClass += " opacity-50";
                }
              } else if (idx === selectedOption) {
                btnVariant = "secondary";
              }

              return (
                <Button
                  key={idx}
                  variant={btnVariant}
                  className={btnClass}
                  onClick={() => handleAnswer(idx)}
                  disabled={isAnswered}
                >
                  <span className="mr-4 text-muted-foreground opacity-70 w-6 font-mono font-bold">
                    {String.fromCharCode(65 + idx)}.
                  </span>
                  {option}
                  {isAnswered && idx === currentQuestion.correctIndex && (
                    <CheckCircle2 className="ml-auto h-5 w-5 opacity-100" />
                  )}
                  {isAnswered && idx === selectedOption && idx !== currentQuestion.correctIndex && (
                    <XCircle className="ml-auto h-5 w-5 opacity-100" />
                  )}
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <AnimatePresence>
        {isAnswered && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <Card className={`border-l-4 ${selectedOption === currentQuestion.correctIndex ? 'border-l-green-500 bg-green-50/50 dark:bg-green-950/20' : 'border-l-red-500 bg-red-50/50 dark:bg-red-950/20'}`}>
              <CardContent className="p-6">
                <h4 className="font-semibold mb-2 flex items-center gap-2">
                  {selectedOption === currentQuestion.correctIndex ? (
                    <><span className="text-green-600 dark:text-green-400">Correct!</span></>
                  ) : (
                    <><span className="text-red-600 dark:text-red-400">Incorrect</span></>
                  )}
                </h4>
                {currentQuestion.explanation && (
                  <p className="text-muted-foreground">
                    {currentQuestion.explanation}
                  </p>
                )}
                
                <div className="mt-6 flex justify-end">
                  <Button onClick={handleNext} size="lg">
                    {currentIndex < questions.length - 1 ? "Next Question" : "Finish Quiz"} <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

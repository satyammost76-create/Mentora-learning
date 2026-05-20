import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight, BookOpen, BrainCircuit, GraduationCap, Languages } from "lucide-react";
import { motion } from "framer-motion";
import { Footer } from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="py-20 px-4 md:py-32 overflow-hidden relative">
        <div className="absolute inset-0 bg-primary/5 -z-10" />
        <div className="container mx-auto max-w-6xl">
          <div className="flex flex-col items-center text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight text-foreground mb-6">
                AI Study Helper for <br className="hidden md:block" />
                <span className="text-primary">Bihar Board & CBSE</span> Students
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
                Ask any question and get instant step-by-step solutions in Hindi and English. Your 24/7 personal AI tutor.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button size="lg" className="text-base px-8 h-14" asChild>
                  <Link href="/doubt-solver">
                    Start Learning <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" className="text-base px-8 h-14" asChild>
                  <Link href="/mcq">Practice MCQ</Link>
                </Button>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 bg-background">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Everything you need to succeed</h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              We bring world-class AI technology tailored for the specific needs of our students.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <FeatureCard 
              icon={<BrainCircuit className="h-10 w-10 text-primary" />}
              title="AI Doubt Solver"
              description="Get instant, accurate, and step-by-step solutions to any question from any subject."
              delay={0.1}
            />
            <FeatureCard 
              icon={<BookOpen className="h-10 w-10 text-primary" />}
              title="Study Notes"
              description="Access curated, high-quality notes for both Bihar Board and CBSE syllabus."
              delay={0.2}
            />
            <FeatureCard 
              icon={<GraduationCap className="h-10 w-10 text-primary" />}
              title="MCQ Practice"
              description="Test your knowledge with timed quizzes and instant explanations."
              delay={0.3}
            />
            <FeatureCard 
              icon={<Languages className="h-10 w-10 text-primary" />}
              title="Bilingual Support"
              description="Learn comfortably with full support for both Hindi and English mediums."
              delay={0.4}
            />
          </div>
        </div>
      </section>

      {/* Select Class Section */}
      <section className="py-20 px-4 bg-muted/30">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Select your class</h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Jump straight to resources curated for your grade.
            </p>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((grade, index) => (
              <motion.div
                key={grade}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
              >
                <Link href={`/notes?class=${grade}`}>
                  <Card className="hover:border-primary hover:shadow-md transition-all cursor-pointer text-center group h-full">
                    <CardContent className="p-6 h-full flex items-center justify-center">
                      <div className="text-2xl font-bold text-foreground group-hover:text-primary transition-colors">
                        Class {grade}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 px-4">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Loved by Students</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <TestimonialCard 
              quote="This AI tutor is amazing! It explains complex math problems in simple Hindi. My doubts are cleared instantly."
              name="Rahul K."
              grade="Class 10, Bihar Board"
            />
            <TestimonialCard 
              quote="The MCQ practice feature helped me score 95% in my science exams. The explanations are very detailed."
              name="Priya S."
              grade="Class 12, CBSE"
            />
            <TestimonialCard 
              quote="Best app for notes and quick revision. Now I don't need expensive coaching classes."
              name="Amit R."
              grade="Class 11, Bihar Board"
            />
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

function FeatureCard({ icon, title, description, delay }: { icon: React.ReactNode, title: string, description: string, delay: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay }}
      className="bg-card border rounded-xl p-6 hover:shadow-lg transition-shadow"
    >
      <div className="mb-4 bg-primary/10 w-16 h-16 rounded-lg flex items-center justify-center">
        {icon}
      </div>
      <h3 className="text-xl font-semibold mb-2">{title}</h3>
      <p className="text-muted-foreground">{description}</p>
    </motion.div>
  );
}

function TestimonialCard({ quote, name, grade }: { quote: string, name: string, grade: string }) {
  return (
    <Card className="bg-card h-full">
      <CardContent className="p-6 flex flex-col h-full">
        <div className="flex-1 mb-6">
          <p className="italic text-muted-foreground">"{quote}"</p>
        </div>
        <div>
          <p className="font-semibold text-foreground">{name}</p>
          <p className="text-sm text-primary">{grade}</p>
        </div>
      </CardContent>
    </Card>
  );
}

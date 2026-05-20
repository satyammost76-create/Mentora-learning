import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";

export default function About() {
  return (
    <div className="flex flex-col min-h-screen">
      <div className="flex-1 container mx-auto px-4 py-12 max-w-4xl">
        <h1 className="text-4xl font-bold text-center mb-8">About EduAI Bihar</h1>
        
        <div className="prose prose-lg dark:prose-invert mx-auto">
          <p className="lead text-xl text-muted-foreground text-center mb-12">
            We are on a mission to democratize quality education for every student in Bihar and beyond through the power of Artificial Intelligence.
          </p>
          
          <div className="bg-primary/5 border rounded-2xl p-8 mb-12">
            <h2 className="text-2xl font-semibold mb-4 text-primary">Our Vision</h2>
            <p>
              Every student deserves a world-class tutor who understands their syllabus, speaks their language, and is available whenever they need help. We built EduAI Bihar to be that companion. Whether you are preparing for the Bihar Board exams or CBSE, our AI is tuned to help you grasp concepts deeply rather than just memorizing them.
            </p>
          </div>
          
          <h2 className="text-2xl font-semibold mb-4">Why we built this</h2>
          <p>
            Students in tier-2 and tier-3 cities often lack access to expensive coaching institutes or personalized tutoring. Language is often a barrier when using global AI tools. EduAI Bihar bridges this gap by providing high-quality, bilingual explanations (Hindi and English) perfectly aligned with local curriculums.
          </p>

          <div className="grid sm:grid-cols-3 gap-6 my-12">
            <div className="text-center p-6 bg-card border rounded-xl shadow-sm">
              <div className="text-4xl font-bold text-primary mb-2">24/7</div>
              <div className="text-sm font-medium text-muted-foreground">Availability</div>
            </div>
            <div className="text-center p-6 bg-card border rounded-xl shadow-sm">
              <div className="text-4xl font-bold text-primary mb-2">1-12</div>
              <div className="text-sm font-medium text-muted-foreground">Classes Covered</div>
            </div>
            <div className="text-center p-6 bg-card border rounded-xl shadow-sm">
              <div className="text-4xl font-bold text-primary mb-2">100%</div>
              <div className="text-sm font-medium text-muted-foreground">Syllabus Aligned</div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}

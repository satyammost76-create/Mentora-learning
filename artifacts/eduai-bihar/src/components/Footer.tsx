export function Footer() {
  return (
    <footer className="border-t bg-card mt-16">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <h2 className="text-xl font-bold text-primary mb-2">Mentora Learning</h2>
            <p className="text-muted-foreground text-sm max-w-sm">
              The smartest AI study companion for Bihar Board and CBSE students.
              Get instant doubt solutions, access high-quality notes, and practice MCQs.
            </p>
          </div>
          <div>
            <h3 className="font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><a href="/doubt-solver" className="hover:text-primary transition-colors">Doubt Solver</a></li>
              <li><a href="/notes" className="hover:text-primary transition-colors">Study Notes</a></li>
              <li><a href="/mcq" className="hover:text-primary transition-colors">MCQ Practice</a></li>
            </ul>
          </div>
          <div>
            <h3 className="font-semibold mb-4">Company</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><a href="/about" className="hover:text-primary transition-colors">About Us</a></li>
              <li><a href="/contact" className="hover:text-primary transition-colors">Contact</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Privacy Policy</a></li>
            </ul>
          </div>
        </div>
        <div className="mt-8 pt-8 border-t text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} Mentora Learning. All rights reserved.
        </div>
      </div>
    </footer>
  );
}

import { Link, useLocation } from "wouter";
import { BrainCircuit, Menu, Moon, Sun, X, LogIn, LogOut, User, Coins } from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { useState } from "react";
import { Button } from "./ui/button";
import { Show, useClerk, useUser } from "@clerk/react";
import { useGetCredits } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";

function CreditBadge() {
  const { data: creditsData } = useGetCredits();
  const count = creditsData?.credits ?? null;
  if (count === null) return null;
  return (
    <span
      title={`${count} credits remaining`}
      className={cn(
        "inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full border",
        count <= 0
          ? "border-red-300 text-red-600 bg-red-50 dark:bg-red-900/20 dark:text-red-400"
          : count < 5
          ? "border-amber-300 text-amber-600 bg-amber-50 dark:bg-amber-900/20 dark:text-amber-400"
          : "border-primary/30 text-primary bg-primary/5"
      )}
    >
      <Coins className="h-3 w-3" />
      {count}
    </span>
  );
}

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export function Navbar() {
  const { theme, setTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const { signOut } = useClerk();
  const { user } = useUser();
  const [, setLocation] = useLocation();

  const navLinks = [
    { name: "Home", href: "/" },
    { name: "Dashboard", href: "/dashboard", auth: true },
    { name: "Doubt Solver", href: "/doubt-solver" },
    { name: "Notes", href: "/notes" },
    { name: "MCQ Practice", href: "/mcq" },
    { name: "Leaderboard", href: "/leaderboard" },
    { name: "Progress", href: "/progress" },
    { name: "Schedule", href: "/schedule" },
    { name: "About", href: "/about" },
    { name: "Contact", href: "/contact" },
  ];

  return (
    <nav className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-bold text-xl text-primary">
          <BrainCircuit className="h-6 w-6" />
          <span className="hidden sm:inline-block">Mentora Learning</span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-6">
          {navLinks.map((link) => {
            const linkContent = (
              <Link
                key={link.name}
                href={link.href}
                className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
              >
                {link.name}
              </Link>
            );

            if (link.auth) {
              return (
                <Show when="signed-in" key={`auth-${link.name}`}>
                  {linkContent}
                </Show>
              );
            }

            return linkContent;
          })}

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
          >
            <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            <span className="sr-only">Toggle theme</span>
          </Button>

          <Show when="signed-out">
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/sign-in">Sign In</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/sign-up">Sign Up</Link>
              </Button>
            </div>
          </Show>

          <Show when="signed-in">
            <div className="flex items-center gap-2">
              <CreditBadge />
              <span className="text-sm text-muted-foreground flex items-center gap-1">
                <User className="h-4 w-4" />
                {user?.firstName || user?.emailAddresses?.[0]?.emailAddress?.split("@")[0]}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => signOut({ redirectUrl: basePath || "/" })}
                className="flex items-center gap-1"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </Show>
        </div>

        {/* Mobile Nav Toggle */}
        <div className="md:hidden flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
          >
            <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            <span className="sr-only">Toggle theme</span>
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setIsOpen(!isOpen)}>
            {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </Button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden border-b bg-background">
          <div className="container mx-auto px-4 py-4 flex flex-col gap-4">
            {navLinks.map((link) => {
              const linkContent = (
                <Link
                  key={link.name}
                  href={link.href}
                  className="text-sm font-medium text-foreground hover:text-primary transition-colors"
                  onClick={() => setIsOpen(false)}
                >
                  {link.name}
                </Link>
              );

              if (link.auth) {
                return (
                  <Show when="signed-in" key={`auth-mobile-${link.name}`}>
                    {linkContent}
                  </Show>
                );
              }

              return linkContent;
            })}
            <Show when="signed-in">
              <Link
                href="/dashboard"
                className="text-sm font-medium text-foreground hover:text-primary transition-colors"
                onClick={() => setIsOpen(false)}
              >
                Dashboard
              </Link>
            </Show>
            <div className="pt-2 border-t flex flex-col gap-2">
              <Show when="signed-out">
                <Button variant="outline" size="sm" asChild className="w-full">
                  <Link href="/sign-in" onClick={() => setIsOpen(false)}>
                    <LogIn className="h-4 w-4 mr-2" />
                    Sign In
                  </Link>
                </Button>
                <Button size="sm" asChild className="w-full">
                  <Link href="/sign-up" onClick={() => setIsOpen(false)}>Sign Up</Link>
                </Button>
              </Show>
              <Show when="signed-in">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setIsOpen(false);
                    signOut({ redirectUrl: basePath || "/" });
                  }}
                  className="w-full"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Sign Out
                </Button>
              </Show>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}

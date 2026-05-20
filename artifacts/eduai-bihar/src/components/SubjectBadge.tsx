import { Badge } from "@/components/ui/badge";

const subjectColors: Record<string, string> = {
  Math: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  Science: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  Physics: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  Chemistry: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  Biology: "bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300",
  English: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
  Hindi: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
  History: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  Geography: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  Civics: "bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-300",
  Economics: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-300",
};

export function SubjectBadge({ subject, className }: { subject: string, className?: string }) {
  const colorClass = subjectColors[subject] || "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300";
  return (
    <Badge variant="outline" className={`${colorClass} border-transparent font-medium ${className}`}>
      {subject}
    </Badge>
  );
}

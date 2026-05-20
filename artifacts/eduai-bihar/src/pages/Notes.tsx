import { useState } from "react";
import { useListNotes, getListNotesQueryKey } from "@workspace/api-client-react";
import { useLocation, useSearch } from "wouter";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, FileText, Search } from "lucide-react";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { SubjectBadge } from "@/components/SubjectBadge";

export default function Notes() {
  const [location, setLocation] = useLocation();
  const searchString = useSearch();
  const searchParams = new URLSearchParams(searchString);
  
  const classParam = searchParams.get("class") ? parseInt(searchParams.get("class")!) : undefined;
  
  const [searchTerm, setSearchTerm] = useState("");
  const [boardFilter, setBoardFilter] = useState<string>("all");
  const [classFilter, setClassFilter] = useState<string>(classParam ? classParam.toString() : "all");

  const { data: notes, isLoading } = useListNotes({
    search: searchTerm || undefined,
    board: boardFilter !== "all" ? boardFilter : undefined,
    class: classFilter !== "all" ? parseInt(classFilter) : undefined,
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 text-center max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-4">Study Notes Library</h1>
        <p className="text-muted-foreground">Access high-quality, curated notes for Bihar Board and CBSE across all subjects.</p>
      </div>

      <div className="bg-card border rounded-xl p-4 mb-8 shadow-sm flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search topics, chapters..." 
            className="pl-9"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-4">
          <Select value={boardFilter} onValueChange={setBoardFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Boards" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Boards</SelectItem>
              <SelectItem value="Bihar Board">Bihar Board</SelectItem>
              <SelectItem value="CBSE">CBSE</SelectItem>
            </SelectContent>
          </Select>

          <Select value={classFilter} onValueChange={setClassFilter}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="All Classes" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Classes</SelectItem>
              {Array.from({ length: 12 }, (_, i) => i + 1).map(c => (
                <SelectItem key={c} value={c.toString()}>Class {c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <LoadingSkeleton count={8} />
      ) : notes && notes.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {notes.map((note) => (
            <Card key={note.id} className="flex flex-col hover:border-primary/50 transition-colors">
              <CardHeader className="pb-3 flex-1">
                <div className="flex justify-between items-start mb-2 gap-2">
                  <SubjectBadge subject={note.subject} />
                  <span className="text-xs font-medium bg-muted px-2 py-1 rounded text-muted-foreground whitespace-nowrap">
                    {note.medium}
                  </span>
                </div>
                <CardTitle className="text-lg line-clamp-2 leading-tight">{note.title}</CardTitle>
                <div className="text-sm text-muted-foreground mt-2">
                  Class {note.class} • {note.board}
                </div>
              </CardHeader>
              <CardFooter className="pt-4 border-t bg-muted/10">
                <Button 
                  variant={note.pdfUrl ? "default" : "secondary"} 
                  className="w-full" 
                  disabled={!note.pdfUrl}
                  onClick={() => note.pdfUrl && window.open(note.pdfUrl, '_blank')}
                >
                  <Download className="h-4 w-4 mr-2" />
                  {note.pdfUrl ? "Download PDF" : "Coming Soon"}
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-muted/20 rounded-xl border border-dashed">
          <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4 opacity-50" />
          <h3 className="text-lg font-semibold mb-2">No notes found</h3>
          <p className="text-muted-foreground">Try adjusting your filters or search term.</p>
        </div>
      )}
    </div>
  );
}

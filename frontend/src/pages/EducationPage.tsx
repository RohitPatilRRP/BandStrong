import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Clock, Sparkles, X } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import type { EducationArticle } from "@/types/api";

export const EducationPage: React.FC = () => {
  const [beginnerOnly, setBeginnerOnly] = useState(false);
  const [activeArticle, setActiveArticle] = useState<EducationArticle | null>(null);

  const { data: articles = [] } = useQuery({
    queryKey: ["education-articles", beginnerOnly],
    queryFn: () =>
      apiRequest<EducationArticle[]>(
        `/education/articles${beginnerOnly ? "?beginner_path_only=true" : ""}`
      ),
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-zinc-100">Fitness Knowledge Centre</h1>
          <p className="text-xs text-zinc-400">Evidence-based guides on resistance bands, hypertrophy, and Indian nutrition</p>
        </div>
        <Button
          size="sm"
          variant={beginnerOnly ? "primary" : "secondary"}
          onClick={() => setBeginnerOnly((v) => !v)}
        >
          <Sparkles className="h-4 w-4" /> Beginner Learning Path
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {articles.map((art) => (
          <Card key={art.id} onClick={() => setActiveArticle(art)} className="flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Badge tone="cyan">{art.category}</Badge>
                <span className="text-[11px] text-zinc-500 flex items-center gap-1">
                  <Clock className="h-3 w-3" /> {art.reading_time_minutes} min
                </span>
              </div>
              <h3 className="font-semibold text-zinc-100 text-sm leading-snug">{art.title}</h3>
              <p className="text-xs text-zinc-400 line-clamp-3">{art.description}</p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-zinc-800 text-[11px] text-emerald-400">
              <span className="capitalize">{art.difficulty}</span>
              {art.is_beginner_path && <span>Beginner Path</span>}
            </div>
          </Card>
        ))}
      </div>

      {activeArticle && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-brand-surface border border-brand-border rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Badge tone="cyan">{activeArticle.category}</Badge>
                <h2 className="text-xl font-bold text-zinc-100 mt-1.5">{activeArticle.title}</h2>
              </div>
              <button onClick={() => setActiveArticle(null)} className="p-2 rounded-xl bg-zinc-900 text-zinc-400 hover:text-zinc-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="prose prose-invert prose-sm max-w-none text-zinc-300 whitespace-pre-line leading-relaxed text-sm">
              {activeArticle.content_markdown}
            </div>

            {activeArticle.references.length > 0 && (
              <div className="pt-3 border-t border-zinc-800 text-xs text-zinc-400 space-y-1">
                <div className="font-semibold text-zinc-300 flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5" /> References
                </div>
                {activeArticle.references.map((r, i) => (
                  <div key={i}>• {r}</div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

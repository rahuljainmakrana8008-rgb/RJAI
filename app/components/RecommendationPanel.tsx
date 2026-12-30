
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BrainCircuit,
  Lightbulb,
  CalendarCheck,
  Monitor,
  Sparkles,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";

type AIProvider = "gemini" | "openai";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type Recommendation = {
  id: number;
  category: string;
  title: string;
  description: string;
  reason: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
  icon: string;
};

type Props = {
  provider: AIProvider;
  messages: ChatMessage[];
};

const iconMap = {
  lightbulb: Lightbulb,
  brain: BrainCircuit,
  calendar: CalendarCheck,
  monitor: Monitor,
  sparkles: Sparkles,
};

export default function RecommendationPanel({
  provider,
  messages,
}: Props) {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const generateRecommendations = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/recommendations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          provider,
          messages,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Could not generate recommendations."
        );
      }

      if (!Array.isArray(data.recommendations)) {
        throw new Error("Invalid recommendation response.");
      }

      setRecommendations(data.recommendations);
      setExpanded(data.recommendations[0]?.id ?? null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, [provider, messages]);

  useEffect(() => {
    generateRecommendations();
  }, [generateRecommendations]);

  const dismissRecommendation = (id: number) => {
    setRecommendations((current) =>
      current.filter((item) => item.id !== id)
    );

    if (expanded === id) {
      setExpanded(null);
    }
  };

  return (
    <section className="rounded-2xl border border-cyan-500/20 bg-[#0a1222] p-5 shadow-xl shadow-cyan-950/10">

      {/* HEADER */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-400/10">
            <BrainCircuit className="text-cyan-300" size={23} />
          </div>

          <div>
            <h2 className="text-sm font-bold tracking-wider text-white">
              SMART RECOMMENDATIONS
            </h2>

            <p className="mt-1 text-[10px] tracking-widest text-cyan-400">
              RJAI INTELLIGENCE ENGINE
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-full border border-green-400/20 bg-green-400/10 px-3 py-1.5 text-[9px] text-green-300">
            <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
            {loading ? "ANALYZING" : "ACTIVE"}
          </span>

          <button
            onClick={generateRecommendations}
            disabled={loading}
            title="Generate fresh AI recommendations"
            className="rounded-lg border border-white/10 p-2 text-slate-400 transition hover:border-cyan-400/40 hover:text-cyan-300 disabled:opacity-40"
          >
            <RefreshCw
              size={15}
              className={loading ? "animate-spin" : ""}
            />
          </button>
        </div>
      </div>

      {/* INTRODUCTION */}
      <div className="mb-5 rounded-xl border border-cyan-400/10 bg-cyan-400/[0.04] p-4">
        <div className="flex items-center gap-2 text-cyan-300">
          <Sparkles size={16} />
          <span className="text-xs font-semibold">
            Hello Sir, here are my AI suggestions.
          </span>
        </div>

        <p className="mt-2 text-xs leading-6 text-slate-400">
          RJAI is analyzing your conversation and generating
          personalized recommendations using {provider === "gemini" ? "Google Gemini" : "OpenAI"}.
        </p>
      </div>

      {/* LOADING */}
      {loading && (
        <div className="rounded-xl border border-cyan-400/10 p-6 text-center">
          <RefreshCw
            size={25}
            className="mx-auto mb-3 animate-spin text-cyan-400"
          />
          <p className="text-sm text-white">
            RJAI is analyzing your activity...
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Generating intelligent recommendations.
          </p>
        </div>
      )}

      {/* ERROR */}
      {!loading && error && (
        <div className="rounded-xl border border-red-400/20 bg-red-400/5 p-4">
          <p className="text-xs text-red-300">
            Recommendation Error: {error}
          </p>

          <button
            onClick={generateRecommendations}
            className="mt-3 rounded-lg border border-red-400/20 px-3 py-2 text-xs text-red-300 hover:bg-red-400/10"
          >
            TRY AGAIN
          </button>
        </div>
      )}

      {/* RECOMMENDATION LIST */}
      {!loading && !error && (
        <div className="space-y-3">
          {recommendations.length === 0 ? (
            <div className="rounded-xl border border-white/10 p-6 text-center">
              <CheckCircle2
                size={30}
                className="mx-auto mb-2 text-green-400"
              />
              <p className="text-sm text-white">
                All recommendations reviewed.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Generate fresh suggestions anytime.
              </p>
            </div>
          ) : (
            recommendations.map((item) => {
              const Icon =
                iconMap[item.icon as keyof typeof iconMap] || Lightbulb;

              const isExpanded = expanded === item.id;

              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-white/10 bg-[#101c30] p-4 transition hover:border-cyan-400/30"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-cyan-400/10 text-cyan-300">
                      <Icon size={20} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex flex-wrap items-center gap-2">
                        <span className="text-[9px] font-semibold tracking-widest text-cyan-400">
                          {item.category}
                        </span>

                        <span
                          className={`rounded-full px-2 py-0.5 text-[8px] ${
                            item.priority === "HIGH"
                              ? "bg-red-400/10 text-red-300"
                              : item.priority === "MEDIUM"
                              ? "bg-yellow-400/10 text-yellow-300"
                              : "bg-slate-400/10 text-slate-400"
                          }`}
                        >
                          {item.priority} PRIORITY
                        </span>
                      </div>

                      <h3 className="text-sm font-semibold text-white">
                        {item.title}
                      </h3>

                      <p className="mt-1 text-xs leading-5 text-slate-400">
                        {item.description}
                      </p>
                    </div>

                    <button
                      onClick={() =>
                        setExpanded(isExpanded ? null : item.id)
                      }
                      title="View details"
                      className="shrink-0 rounded-lg p-1 text-slate-400 hover:text-cyan-300"
                    >
                      {isExpanded ? (
                        <ChevronUp size={18} />
                      ) : (
                        <ChevronDown size={18} />
                      )}
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 border-t border-white/10 pt-3">
                      <p className="text-[10px] font-semibold tracking-widest text-cyan-400">
                        WHY THIS SUGGESTION?
                      </p>

                      <p className="mt-2 text-xs leading-6 text-slate-300">
                        {item.reason}
                      </p>

                      <button
                        onClick={() =>
                          dismissRecommendation(item.id)
                        }
                        className="mt-3 rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-3 py-2 text-[10px] font-semibold text-cyan-300 transition hover:bg-cyan-400/20"
                      >
                        MARK AS REVIEWED
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* FOOTER */}
      <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
        <span className="text-[9px] tracking-widest text-slate-500">
          POWERED BY RJAI AI
        </span>

        <span className="text-[10px] text-cyan-400">
          {recommendations.length} SUGGESTIONS
        </span>
      </div>
    </section>
  );
}


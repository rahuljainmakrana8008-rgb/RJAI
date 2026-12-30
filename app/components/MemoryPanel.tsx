
"use client";

import { useCallback, useEffect, useState } from "react";
import { Brain, Plus, Trash2, RefreshCw } from "lucide-react";

type Memory = {
  id: string;
  content: string;
  category: string;
  createdAt: string;
  updatedAt: string;
};

export default function MemoryPanel() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("general");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadMemories = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/memory", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load memories");
      }

      setMemories(data.memories || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Memory loading failed"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  
useEffect(() => {
  loadMemories();

  const handleMemoryUpdate = () => {
    loadMemories();
  };

  window.addEventListener(
    "jarvis-memory-updated",
    handleMemoryUpdate
  );

  return () => {
    window.removeEventListener(
      "jarvis-memory-updated",
      handleMemoryUpdate
    );
  };
}, [loadMemories]);

  const addMemory = async () => {
    if (!content.trim()) return;

    setSaving(true);
    setError("");

    try {
      const response = await fetch("/api/memory", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content: content.trim(),
          category,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to save memory");
      }

      setContent("");
      await loadMemories();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Memory save failed"
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteMemory = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this memory?")) {
      return;
    }

    setError("");

    try {
      const response = await fetch("/api/memory", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to delete memory");
      }

      await loadMemories();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Memory delete failed"
      );
    }
  };

  return (
    <div className="rounded-2xl border border-cyan-500/20 bg-slate-950/70 p-5 shadow-lg shadow-cyan-950/10">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-cyan-400/10 p-3">
            <Brain className="text-cyan-400" size={22} />
          </div>

          <div>
            <h2 className="text-sm font-bold tracking-widest text-white">
              LONG-TERM MEMORY
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              RJAI Personal Knowledge Storage
            </p>
          </div>
        </div>

        <button
          onClick={loadMemories}
          disabled={loading}
          className="rounded-lg border border-cyan-400/20 p-2 text-cyan-400 hover:bg-cyan-400/10 disabled:opacity-50"
          title="Refresh memories"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      <div className="mb-5 rounded-xl border border-cyan-500/10 bg-slate-900/70 p-4">
        <p className="mb-3 text-xs font-semibold tracking-wider text-cyan-300">
          SAVE NEW MEMORY
        </p>

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="What should RJAI remember?"
          rows={3}
          className="w-full resize-none rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-400/50"
        />

        <div className="mt-3 flex flex-wrap gap-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-300 outline-none"
          >
            <option value="general">General</option>
            <option value="personal_preferences">Personal Preferences</option>
            <option value="work">Work</option>
            <option value="projects">Projects</option>
            <option value="important">Important</option>
          </select>

          <button
            onClick={addMemory}
            disabled={saving || !content.trim()}
            className="flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={15} />
            {saving ? "SAVING..." : "SAVE MEMORY"}
          </button>
        </div>
      </div>

      {error && (
        <p className="mb-4 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-400">
          {error}
        </p>
      )}

      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs font-semibold tracking-wider text-slate-400">
          STORED MEMORIES
        </p>
        <span className="rounded-full bg-cyan-400/10 px-3 py-1 text-xs text-cyan-300">
          {memories.length} TOTAL
        </span>
      </div>

      {loading && memories.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-500">
          Loading memories...
        </p>
      ) : memories.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-700 py-8 text-center text-xs text-slate-500">
          No memories stored yet.
        </p>
      ) : (
        <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
          {memories.map((memory) => (
            <div
              key={memory.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3"
            >
              <div className="min-w-0">
                <span className="mb-2 inline-block rounded-md bg-cyan-400/10 px-2 py-1 text-[9px] font-semibold uppercase tracking-wider text-cyan-300">
                  {memory.category}
                </span>

                <p className="break-words text-sm leading-relaxed text-slate-300">
                  {memory.content}
                </p>

                <p className="mt-2 text-[10px] text-slate-600">
                  {new Date(memory.createdAt).toLocaleString()}
                </p>
              </div>

              <button
                onClick={() => deleteMemory(memory.id)}
                className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-red-500/10 hover:text-red-400"
                title="Delete memory"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}


"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";

type GuideBody = {
  steps?: unknown;
  risks?: unknown;
  version?: unknown;
};

type PublishedGuide = {
  id: string;
  slug: string;
  title: string;
  kind: string;
  summary: string;
  body: GuideBody | null;
  source_status: string;
  created_at: string;
};

const kindLabels: Record<string, string> = {
  "hero-build": "Build",
  strategy: "Strategy",
  counter: "Counter",
  economy: "Economy",
  progression: "Progression",
  crafting: "Crafting",
  market: "Market",
  "team-composition": "Team composition",
};

function textList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

export default function PublishedGameGuides({ slug }: { slug: string }) {
  const [guides, setGuides] = useState<PublishedGuide[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const client = getSupabase();

    if (!client) {
      setError("Published guides are unavailable because the database connection is not configured.");
      setLoading(false);
      return;
    }

    const supabase = client;

    async function loadGuides() {
      const { data, error: queryError } = await supabase
        .from("game_guides")
        .select("id,slug,title,kind,summary,body,source_status,created_at,game_catalog!inner(slug)")
        .eq("status", "published")
        .eq("game_catalog.slug", slug)
        .order("created_at", { ascending: false });

      if (cancelled) return;

      if (queryError) {
        setError("Could not load published guides. Please try again later.");
      } else {
        setGuides((data ?? []) as unknown as PublishedGuide[]);
      }
      setLoading(false);
    }

    void loadGuides();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  return (
    <section className="game-card p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="section-kicker">Published in the library</div>
          <h2 className="mt-1 text-xl font-extrabold">Guides, builds and counters</h2>
        </div>
        <Link href="/knowledge" className="text-sm text-purple-300 underline">
          Browse all guides
        </Link>
      </div>

      {loading ? (
        <p className="mt-5 text-sm text-slate-400">Loading published guides…</p>
      ) : error ? (
        <p role="status" className="mt-5 text-sm text-amber-300">{error}</p>
      ) : guides.length === 0 ? (
        <div className="mt-5 rounded-xl border border-white/10 p-5">
          <p className="font-semibold">No approved guides yet</p>
          <p className="mt-2 text-sm text-slate-400">
            Community guides appear here only after an administrator approves them.
          </p>
          <Link href="/knowledge/submit-guide" className="mt-4 inline-flex text-sm text-purple-300 underline">
            Submit a guide
          </Link>
        </div>
      ) : (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {guides.map((guide) => {
            const steps = textList(guide.body?.steps);
            const risks = textList(guide.body?.risks);
            const version = typeof guide.body?.version === "string" ? guide.body.version : "";

            return (
              <article key={guide.id} className="rounded-xl border border-white/10 bg-black/20 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="rounded-full bg-purple-500/15 px-3 py-1 font-semibold text-purple-200">
                    {kindLabels[guide.kind] ?? "Guide"}
                  </span>
                  <span className="text-slate-500">
                    {guide.source_status === "community-submitted" ? "Community contribution" : "Editorial guide"}
                  </span>
                </div>
                <h3 className="mt-3 text-lg font-extrabold">
                  <Link href={`/knowledge/${guide.slug}`} className="transition hover:text-purple-200 focus:outline-none focus:ring-2 focus:ring-purple-400">
                    {guide.title}
                  </Link>
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-400">{guide.summary}</p>
                {steps.length > 0 && (
                  <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-slate-300">
                    {steps.slice(0, 2).map((step, index) => <li key={index}>{step}</li>)}
                  </ol>
                )}
                {risks.length > 0 && (
                  <p className="mt-4 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-xs leading-5 text-amber-100/80">
                    <strong>Limitations:</strong> {risks.join(" ")}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs text-slate-500">
                  <span>{version && <>{version} · </>}Added {new Date(guide.created_at).toLocaleDateString()}</span>
                  <Link href={`/knowledge/${guide.slug}`} className="text-sm font-semibold text-purple-300 underline underline-offset-2">
                    Read full guide →
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

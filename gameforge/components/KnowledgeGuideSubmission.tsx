"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";

type GameOption = { id: string; slug: string; name: string };
type GuideKind =
  | "hero-build"
  | "strategy"
  | "counter"
  | "economy"
  | "progression"
  | "crafting"
  | "market"
  | "team-composition";
type VersionStatus = "current" | "historical" | "evergreen";

const guideKinds: { value: GuideKind; label: string }[] = [
  { value: "hero-build", label: "Build" },
  { value: "strategy", label: "Strategy guide" },
  { value: "counter", label: "Counter" },
  { value: "economy", label: "Money making / economy" },
  { value: "progression", label: "Progression" },
  { value: "crafting", label: "Crafting" },
  { value: "market", label: "Market" },
  { value: "team-composition", label: "Team composition" },
];

const splitLines = (value: string) =>
  value.split("\n").map((line) => line.trim()).filter(Boolean);

export default function KnowledgeGuideSubmission() {
  const [games, setGames] = useState<GameOption[]>([]);
  const [gameId, setGameId] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<GuideKind>("strategy");
  const [summary, setSummary] = useState("");
  const [steps, setSteps] = useState("");
  const [risks, setRisks] = useState("");
  const [version, setVersion] = useState("");
  const [versionStatus, setVersionStatus] = useState<VersionStatus>("evergreen");
  const [sourceUrl, setSourceUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const client = getSupabase();
    if (!client) {
      setError("Database connection is not configured for this preview.");
      setLoading(false);
      return;
    }
    const supabase = client;

    let active = true;
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setUserId(session?.user.id ?? null);
    });

    async function loadForm() {
      const [userResult, gamesResult] = await Promise.all([
        supabase.auth.getUser(),
        supabase.from("game_catalog").select("id,slug,name").order("name"),
      ]);

      if (!active) return;
      setUserId(userResult.data.user?.id ?? null);

      if (gamesResult.error) {
        setError("Could not load the game catalogue. Please retry.");
      } else {
        const availableGames = (gamesResult.data ?? []) as GameOption[];
        setGames(availableGames);
        setGameId(availableGames[0]?.id ?? "");
      }
      setLoading(false);
    }

    void loadForm();
    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setError("");

    const client = getSupabase();
    if (!client) {
      setError("Database connection is not configured.");
      return;
    }

    if (title.trim().length < 3 || title.trim().length > 120) {
      setError("The title must contain 3–120 characters.");
      return;
    }
    if (!gameId) {
      setError("Choose a game from the catalogue.");
      return;
    }
    if (summary.trim().length < 20) {
      setError("Write a summary of at least 20 characters.");
      return;
    }
    const guideSteps = splitLines(steps);
    if (guideSteps.length === 0) {
      setError("Add at least one step or recommendation.");
      return;
    }

    const { data: userResult, error: authError } = await client.auth.getUser();
    const user = userResult.user;
    if (authError || !user) {
      setUserId(null);
      setError("Sign in through the Community page before submitting.");
      return;
    }

    let normalizedSource: string | null = null;
    if (sourceUrl.trim()) {
      try {
        const parsed = new URL(sourceUrl.trim());
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
          throw new Error("Unsupported protocol");
        }
        normalizedSource = parsed.toString();
      } catch {
        setError("Enter a valid http:// or https:// source URL, or leave it blank.");
        return;
      }
    }

    setBusy(true);
    const { error: insertError } = await client.from("game_guide_submissions").insert({
      game_id: gameId,
      submitted_by: user.id,
      title: title.trim(),
      kind,
      claimed_game_version: version.trim() || null,
      source_url: normalizedSource,
      content: {
        summary: summary.trim(),
        body: {
          steps: guideSteps,
          risks: splitLines(risks),
          version: version.trim() || "Version details not supplied",
          knowledgeStatus: versionStatus,
        },
      },
    });
    setBusy(false);

    if (insertError) {
      setError(insertError.message);
      return;
    }

    setNotice("Submitted for moderation. It will appear in the public library only after an admin approves it.");
    setTitle("");
    setSummary("");
    setSteps("");
    setRisks("");
    setVersion("");
    setVersionStatus("evergreen");
    setSourceUrl("");
  }

  return (
    <main className="min-h-screen bg-[#080812] text-white">
      <header className="border-b border-purple-900/40 bg-[#0b0b18]">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5">
          <Link href="/" className="font-black tracking-widest">Strategy Library</Link>
          <Link href="/knowledge" className="text-sm text-purple-300">← Knowledge library</Link>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-5 py-10">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-purple-300">Community contribution</p>
        <h1 className="mt-2 text-3xl font-black">Submit a guide, build or counter</h1>
        <p className="mt-3 text-sm leading-6 text-slate-400">
          Registered players can contribute strategy knowledge. Every submission stays private until an administrator reviews it.
        </p>

        {loading ? (
          <p className="mt-8 text-sm text-slate-400">Loading account and game catalogue…</p>
        ) : !userId ? (
          <section className="mt-7 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5">
            <h2 className="font-bold">Sign in required</h2>
            <p className="mt-2 text-sm text-slate-300">Create a player account or sign in before submitting content.</p>
            <Link href="/community" className="mt-4 inline-flex rounded-lg bg-purple-600 px-4 py-3 text-sm font-bold">
              Open Community sign-in
            </Link>
          </section>
        ) : (
          <form onSubmit={submit} className="mt-7 grid gap-4 rounded-2xl border border-white/10 bg-[#11111f] p-5 sm:grid-cols-2">
            <label className="text-xs text-slate-400">
              Game
              <select required value={gameId} onChange={(event) => setGameId(event.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#090916] p-3 text-white">
                {games.map((game) => <option key={game.id} value={game.id}>{game.name}</option>)}
              </select>
            </label>
            <label className="text-xs text-slate-400">
              Guide type
              <select value={kind} onChange={(event) => setKind(event.target.value as GuideKind)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#090916] p-3 text-white">
                {guideKinds.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            <label className="text-xs text-slate-400 sm:col-span-2">
              Title
              <input required minLength={3} maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#090916] p-3 text-white" placeholder="Example: Beginner jungle rotation" />
            </label>
            <label className="text-xs text-slate-400 sm:col-span-2">
              Short summary
              <textarea required minLength={20} maxLength={280} rows={2} value={summary} onChange={(event) => setSummary(event.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#090916] p-3 text-white" placeholder="Explain what this guide helps players do." />
            </label>
            <label className="text-xs text-slate-400 sm:col-span-2">
              Steps / build recommendations (one per line)
              <textarea required rows={5} value={steps} onChange={(event) => setSteps(event.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#090916] p-3 text-white" placeholder={"1. Choose the correct starting item\n2. Prioritize the key skill\n3. Adapt to the opponent"} />
            </label>
            <label className="text-xs text-slate-400 sm:col-span-2">
              Risks, limitations or matchup notes (one per line)
              <textarea rows={3} value={risks} onChange={(event) => setRisks(event.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#090916] p-3 text-white" placeholder="Mention patch dependence, counters or situations where the advice fails." />
            </label>
            <label className="text-xs text-slate-400">
              Game version / patch
              <input maxLength={80} value={version} onChange={(event) => setVersion(event.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#090916] p-3 text-white" placeholder="Optional but recommended" />
            </label>
            <label className="text-xs text-slate-400">
              Version status
              <select value={versionStatus} onChange={(event) => setVersionStatus(event.target.value as VersionStatus)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#090916] p-3 text-white">
                <option value="evergreen">Evergreen framework</option>
                <option value="current">Current patch</option>
                <option value="historical">Historical</option>
              </select>
            </label>
            <label className="text-xs text-slate-400 sm:col-span-2">
              Source URL (optional)
              <input type="url" value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#090916] p-3 text-white" placeholder="https://official-patch-notes-or-reference…" />
            </label>
            <div className="sm:col-span-2">
              <button type="submit" disabled={busy || games.length === 0} className="rounded-xl bg-purple-600 px-5 py-3 text-sm font-bold disabled:opacity-50">
                {busy ? "Submitting…" : "Submit for admin review"}
              </button>
              {notice && <p role="status" className="mt-3 text-sm text-emerald-300">{notice}</p>}
              {error && <p role="alert" className="mt-3 text-sm text-amber-300">{error}</p>}
            </div>
          </form>
        )}
        {!loading && games.length === 0 && !error && <p className="mt-4 text-sm text-slate-400">No games are available yet. Add a game to the catalogue first.</p>}
      </div>
    </main>
  );
}

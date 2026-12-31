import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

type GuideBody = {
  steps?: unknown;
  risks?: unknown;
  version?: unknown;
  [key: string]: unknown;
};

type GuideAuthor = {
  username: string;
  display_name: string;
};

function stringList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

export default async function PublishedGuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) notFound();

  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: guide, error } = await supabase
    .from("game_guides")
    .select("id,slug,title,kind,summary,body,created_at,created_by,game_catalog!inner(name,slug)")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error || !guide) notFound();

  let author: GuideAuthor | null = null;
  if (guide.created_by) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("username,display_name")
      .eq("id", guide.created_by)
      .maybeSingle();
    if (profile?.username && profile?.display_name) {
      author = profile as GuideAuthor;
    }
  }

  const body = (guide.body ?? {}) as GuideBody;
  const steps = stringList(body.steps);
  const risks = stringList(body.risks);
  const game = Array.isArray(guide.game_catalog)
    ? guide.game_catalog[0]
    : guide.game_catalog;

  const labels: Record<string, string> = {
    "hero-build": "Build",
    strategy: "Strategy",
    counter: "Counter",
    economy: "Economy",
    progression: "Progression",
    crafting: "Crafting",
    market: "Market",
    "team-composition": "Team composition",
  };

  return (
    <main className="site-shell min-h-screen">
      <header className="topbar">
        <div className="container flex h-[72px] items-center justify-between">
          <Link href="/" className="brand">STRATEGY<span> LIBRARY</span></Link>
          <Link href="/knowledge" className="text-link">← All guides</Link>
        </div>
      </header>
      <section className="hero !py-16">
        <div className="container relative z-10">
          <span className="eyebrow">{game?.name ?? "Game guide"} · {labels[guide.kind] ?? "Guide"}</span>
          <h1 className="hero-title !text-4xl sm:!text-6xl">{guide.title}</h1>
          <p className="hero-copy">{guide.summary}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-400">
            <span>Published {new Date(guide.created_at).toLocaleDateString()}</span>
            <span aria-hidden="true">·</span>
            {author ? (
              <span>By <Link className="text-purple-300 hover:text-purple-200 underline underline-offset-4" href={`/players/${author.username}`}>{author.display_name}</Link></span>
            ) : (
              <span>Author not listed · Editorial library entry</span>
            )}
          </div>
        </div>
      </section>
      <section className="section !pt-4">
        <div className="container max-w-4xl space-y-6">
          {steps.length > 0 && (
            <article className="game-card p-6 sm:p-8">
              <h2 className="text-xl font-extrabold">Step-by-step guide</h2>
              <ol className="mt-5 list-decimal space-y-4 pl-5 text-sm leading-7 text-slate-300">
                {steps.map((step, index) => <li key={index}>{step}</li>)}
              </ol>
            </article>
          )}
          {risks.length > 0 && (
            <article className="game-card border-amber-500/20 p-6">
              <h2 className="font-extrabold text-amber-200">Limitations and risks</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-300">
                {risks.map((risk, index) => <li key={index}>{risk}</li>)}
              </ul>
            </article>
          )}
          {steps.length === 0 && risks.length === 0 && (
            <article className="game-card p-6">
              <p className="text-sm leading-6 text-slate-300">
                This published guide has a summary. More detailed steps may be added in a future update.
              </p>
            </article>
          )}
          <Link href={game?.slug ? `/games/${game.slug}` : "/knowledge"} className="text-link">
            ← Return to {game?.name ?? "the library"}
          </Link>
        </div>
      </section>
      <footer className="footer">
        <div className="container flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <Link href="/" className="brand text-base">STRATEGY<span> LIBRARY</span></Link>
          <p>Gaming strategies for PC, mobile and console.</p>
          <Link href="/knowledge" className="text-link">Browse all guides</Link>
        </div>
      </footer>
    </main>
  );
}

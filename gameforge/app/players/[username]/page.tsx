import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

export default async function PublicPlayerPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) notFound();

  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("username,display_name,avatar_url,bio")
    .ilike("username", username)
    .maybeSingle();

  if (error || !profile) notFound();

  return (
    <main className="site-shell min-h-screen">
      <header className="topbar">
        <div className="container flex h-[72px] items-center justify-between">
          <Link href="/" className="brand">STRATEGY<span> LIBRARY</span></Link>
          <Link href="/knowledge" className="text-link">← All guides</Link>
        </div>
      </header>
      <section className="section">
        <div className="container max-w-3xl">
          <article className="game-card p-6 sm:p-8">
            <div className="flex items-center gap-4">
              {profile.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profile.avatar_url} alt="" className="h-20 w-20 rounded-full object-cover" />
              ) : (
                <div className="grid h-20 w-20 place-items-center rounded-full bg-slate-800 text-2xl font-black text-purple-300">
                  {profile.display_name.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div>
                <p className="eyebrow">PLAYER PROFILE</p>
                <h1 className="text-3xl font-black">{profile.display_name}</h1>
                <p className="text-sm text-slate-400">@{profile.username}</p>
              </div>
            </div>
            {profile.bio && <p className="mt-6 whitespace-pre-wrap text-slate-300">{profile.bio}</p>}
            <Link href="/knowledge" className="text-link mt-6 inline-flex">Browse strategy guides →</Link>
          </article>
        </div>
      </section>
    </main>
  );
}

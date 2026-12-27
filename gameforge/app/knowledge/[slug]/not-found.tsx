import Link from "next/link";

export default function GuideNotFound() {
  return (
    <main className="site-shell flex min-h-screen items-center justify-center px-5">
      <section className="game-card w-full max-w-xl p-8 text-center sm:p-10">
        <p className="section-kicker">Knowledge Library</p>
        <h1 className="mt-3 text-3xl font-extrabold">Guide not found</h1>
        <p className="mt-4 text-sm leading-6 text-slate-400">
          This guide may have been removed, is still awaiting approval, or the link may be incorrect.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-4">
          <Link href="/knowledge" className="text-link">Browse published guides</Link>
          <Link href="/" className="text-link">Return home</Link>
        </div>
      </section>
    </main>
  );
}

import Link from "next/link";
import { SiteShell } from "./components/site-shell";

export default function NotFound() {
  return (
    <SiteShell>
      <main className="not-found-page"><p className="eyebrow">A little detour</p><h1>We can’t find that recipe.</h1><p>The page may have moved, but there’s always something good waiting in Amma’s kitchen.</p><div><Link href="/" className="button button-green">Back home</Link><Link href="/recipes" className="text-link">Browse recipes <span aria-hidden="true">→</span></Link></div></main>
    </SiteShell>
  );
}

import Link from "next/link";
import { SiteShell } from "./components/site-shell";

export default function NotFound() {
  return (
    <SiteShell>
      <main className="not-found-page">
        <h1>We can’t find that page.</h1>
        <p>The page may have moved, but there’s always something good waiting in Amma’s kitchen.</p>
        <div>
          <Link href="/shop/all" className="button button-green">Browse the pantry <span aria-hidden="true">→</span></Link>
          <Link href="/" className="text-link">Back home</Link>
          <Link href="/recipes" className="text-link">Browse recipes <span aria-hidden="true">→</span></Link>
        </div>
      </main>
    </SiteShell>
  );
}

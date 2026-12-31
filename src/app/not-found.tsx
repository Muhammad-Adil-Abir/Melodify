import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center px-6 py-16">
      <div className="w-full max-w-lg text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-brand">Error 404</p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">This track skipped</h1>
        <p className="mt-4 text-sm text-muted">
          The page you were looking for doesn&apos;t exist, is private, or was removed by its owner.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/">Back to home</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/search">Search music</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { History, X } from "lucide-react";
import { toast } from "sonner";
import { SectionHeader } from "@/components/ui/misc";

export function SearchHistory({ items }: { items: { id: string; query: string }[] }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [hidden, setHidden] = useState(false);

  if (items.length === 0 || hidden) return null;

  async function clear() {
    setPending(true);
    try {
      const response = await fetch("/api/search", { method: "DELETE" });
      if (!response.ok) throw new Error("failed");
      setHidden(true);
      toast.success("Search history cleared");
      router.refresh();
    } catch {
      toast.error("Could not clear your search history.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section>
      <SectionHeader
        title="Recent searches"
        subtitle="Only you can see your search history"
        action={
          <button
            type="button"
            onClick={() => void clear()}
            disabled={pending}
            className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-muted transition-colors hover:border-white/30 hover:text-white disabled:opacity-50"
          >
            Clear history
          </button>
        }
      />
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <Link
            key={item.id}
            href={`/search?q=${encodeURIComponent(item.query)}`}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-2 px-4 py-2 text-sm text-white transition-colors hover:border-brand/40 hover:text-brand"
          >
            <History className="h-3.5 w-3.5 text-muted-2" />
            {item.query}
            <X className="h-3 w-3 text-muted-2" />
          </Link>
        ))}
      </div>
    </section>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

export function SearchForm({ initialQuery = "" }: { initialQuery?: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initialQuery);

  function submit(term: string) {
    const query = term.trim();
    if (!query) {
      router.push("/search");
      return;
    }
    router.push(`/search?q=${encodeURIComponent(query)}`);
    void fetch("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query }),
    }).catch(() => undefined);
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit(value);
      }}
      className="relative w-full"
    >
      <label htmlFor="search-page-input" className="sr-only">
        Search songs, albums, artists and playlists
      </label>
      <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-2" />
      <input
        id="search-page-input"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Songs, albums, artists, playlists…"
        autoComplete="off"
        className="h-12 w-full rounded-full border border-line bg-surface-2 pl-11 pr-24 text-sm text-white placeholder:text-muted-2 focus:border-brand/60 focus:outline-none"
      />
      {value ? (
        <button
          type="button"
          onClick={() => {
            setValue("");
            router.push("/search");
          }}
          aria-label="Clear search"
          className="absolute right-[92px] top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      ) : null}
      <button
        type="submit"
        className="absolute right-2 top-1/2 h-9 -translate-y-1/2 rounded-full bg-brand px-4 text-xs font-bold text-[#04170c] transition-colors hover:bg-[#4bec95]"
      >
        Search
      </button>
    </form>
  );
}

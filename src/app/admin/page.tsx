import Link from "next/link";
import { Activity, Disc3, Headphones, Music2, PlayCircle, Users } from "lucide-react";
import { CoverArt } from "@/components/music/cover-art";
import { Badge } from "@/components/ui/misc";
import { formatCount, timeAgo } from "@/lib/utils";
import { getAdminCatalogCounts, getAdminStats, getRecentActivity } from "@/services/admin";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const [stats, activity, counts] = await Promise.all([getAdminStats(), getRecentActivity(), getAdminCatalogCounts()]);

  const cards = [
    { label: "Registered users", value: stats.users, icon: Users, hint: "All accounts" },
    { label: "Tracks", value: counts.tracks, icon: Music2, hint: `${counts.unpublished} unpublished` },
    { label: "Albums", value: counts.albums, icon: Disc3, hint: "Albums, EPs & singles" },
    { label: "Artists", value: counts.artists, icon: Headphones, hint: "Active profiles" },
    { label: "Playlists", value: counts.playlists, icon: Activity, hint: "Public & private" },
    { label: "Total plays", value: stats.totalPlays, icon: PlayCircle, hint: `${stats.publishedTracks} published tracks` },
  ];

  const maxDay = Math.max(1, ...stats.playsByDay.map((day) => day.listens));

  return (
    <div className="space-y-10">
      <section>
        <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-brand">Control room</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">Platform overview</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Live metrics straight from PostgreSQL. Everything here is protected by server-side role checks.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-line bg-surface p-5">
            <div className="flex items-center justify-between">
              <card.icon className="h-5 w-5 text-brand" />
              <span className="text-[11px] uppercase tracking-wide text-muted-2">{card.hint}</span>
            </div>
            <p className="mt-4 text-3xl font-extrabold tabular-nums">{formatCount(card.value)}</p>
            <p className="mt-1 text-sm text-muted">{card.label}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <div className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="text-lg font-bold tracking-tight">Listening activity</h2>
          <p className="mt-1 text-sm text-muted">Plays recorded per day (most recent {stats.playsByDay.length} active days).</p>
          {stats.playsByDay.length === 0 ? (
            <p className="mt-6 rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
              No plays recorded yet. Play a track in the app and it will appear here instantly.
            </p>
          ) : (
            <div className="mt-6 flex h-40 items-end gap-2">
              {stats.playsByDay.map((day) => (
                <div key={day.day} className="flex flex-1 flex-col items-center gap-2">
                  <div
                    className="w-full rounded-t-lg bg-gradient-to-t from-brand-dark to-brand transition-all"
                    style={{ height: `${Math.max(6, (day.listens / maxDay) * 100)}%` }}
                    title={`${day.day}: ${day.listens} plays`}
                  />
                  <span className="text-[10px] tabular-nums text-muted-2">{day.day.slice(5)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="text-lg font-bold tracking-tight">Most played tracks</h2>
          <ul className="mt-4 space-y-1">
            {activity.topTracks.map((track, index) => (
              <li key={track.id} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/5">
                <span className="w-5 text-sm tabular-nums text-muted-2">{index + 1}</span>
                <CoverArt src={track.coverUrl} alt={track.title} seed={track.albumId ?? track.id} className="h-10 w-10 shrink-0 rounded-lg" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-white">{track.title}</span>
                  <span className="block truncate text-xs text-muted">{track.artistName}</span>
                </span>
                <span className="text-xs tabular-nums text-muted">{formatCount(track.plays)} plays</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="text-lg font-bold tracking-tight">Recent listening activity</h2>
          {activity.listens.length === 0 ? (
            <p className="mt-4 text-sm text-muted">No listening activity recorded yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {activity.listens.map((listen) => (
                <li key={listen.id} className="flex items-center justify-between gap-3 py-3">
                  <span className="min-w-0">
                    <span className="block truncate text-sm text-white">{listen.trackTitle}</span>
                    <span className="block truncate text-xs text-muted">{listen.userName}</span>
                  </span>
                  <span className="whitespace-nowrap text-xs text-muted-2">{timeAgo(listen.playedAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="text-lg font-bold tracking-tight">Newest members</h2>
          <ul className="mt-4 divide-y divide-line">
            {activity.signups.map((signup) => (
              <li key={signup.id} className="flex items-center justify-between gap-3 py-3">
                <span className="min-w-0">
                  <span className="block truncate text-sm text-white">{signup.displayName}</span>
                  <span className="block truncate text-xs text-muted">{signup.email}</span>
                </span>
                <span className="whitespace-nowrap text-xs text-muted-2">{timeAgo(signup.createdAt)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/admin/tracks" className="rounded-full bg-white/6 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/12">
              Manage tracks
            </Link>
            <Link href="/admin/albums" className="rounded-full bg-white/6 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/12">
              Manage albums
            </Link>
            <Link href="/admin/uploads" className="rounded-full bg-white/6 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/12">
              Upload center
            </Link>
            <Badge tone="neutral">Role enforced server-side</Badge>
          </div>
        </div>
      </section>
    </div>
  );
}

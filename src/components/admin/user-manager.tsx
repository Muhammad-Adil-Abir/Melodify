"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ShieldCheck, ShieldOff, UserCheck, UserX } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/misc";
import { Input } from "@/components/ui/field";
import { initials, timeAgo } from "@/lib/utils";
import type { AdminUser } from "@/services/admin";

export function UserManager({ users, currentUserId }: { users: AdminUser[]; currentUserId: string }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter((user) => user.email.toLowerCase().includes(q) || user.displayName.toLowerCase().includes(q));
  }, [query, users]);

  async function act(user: AdminUser, action: "suspend" | "reactivate" | "promote" | "demote") {
    const confirmations: Record<typeof action, string> = {
      suspend: `Suspend ${user.email}? They will be signed out immediately and cannot sign in again.`,
      reactivate: `Reactivate ${user.email}?`,
      promote: `Give ${user.email} administrator access?`,
      demote: `Remove administrator access from ${user.email}?`,
    };
    if (!window.confirm(confirmations[action])) return;

    setBusyId(user.id);
    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) {
        toast.error(json.error ?? "Could not update that member.");
        return;
      }
      toast.success("Member updated");
      router.refresh();
    } catch {
      toast.error("Could not update that member.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">User management</h1>
        <p className="mt-1 text-sm text-muted">
          {users.length} members · suspend accounts or manage administrator roles. All changes are authorised server-side.
        </p>
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-2" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by name or email…"
          className="pl-10"
          aria-label="Search members"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <ul className="divide-y divide-line">
          {filtered.map((user) => {
            const isSelf = user.id === currentUserId;
            const busy = busyId === user.id;
            return (
              <li key={user.id} className="flex flex-wrap items-center gap-4 px-4 py-4 transition-colors hover:bg-white/[0.03]">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-emerald-800 text-sm font-bold text-[#04170c]">
                  {initials(user.displayName)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-white">
                    <span className="truncate">{user.displayName}</span>
                    {user.role === "admin" ? <Badge tone="brand">Admin</Badge> : <Badge tone="neutral">Member</Badge>}
                    {user.isSuspended ? <Badge tone="danger">Suspended</Badge> : null}
                    {isSelf ? <Badge tone="neutral">You</Badge> : null}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {user.email} · joined {timeAgo(user.createdAt)} · {user.playlistCount} playlists · {user.likedCount} likes
                    {user.emailVerified ? " · verified" : " · unverified"}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {!isSelf ? (
                    <>
                      {user.isSuspended ? (
                        <button
                          type="button"
                          onClick={() => void act(user, "reactivate")}
                          disabled={busy}
                          title="Reactivate account"
                          aria-label={`Reactivate ${user.email}`}
                          className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-brand/15 hover:text-brand disabled:opacity-50"
                        >
                          <UserCheck className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void act(user, "suspend")}
                          disabled={busy || user.role === "admin"}
                          title={user.role === "admin" ? "Demote before suspending" : "Suspend account"}
                          aria-label={`Suspend ${user.email}`}
                          className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-red-500/15 hover:text-red-300 disabled:opacity-30"
                        >
                          <UserX className="h-4 w-4" />
                        </button>
                      )}
                      {user.role === "admin" ? (
                        <button
                          type="button"
                          onClick={() => void act(user, "demote")}
                          disabled={busy}
                          title="Remove admin access"
                          aria-label={`Demote ${user.email}`}
                          className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
                        >
                          <ShieldOff className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void act(user, "promote")}
                          disabled={busy}
                          title="Grant admin access"
                          aria-label={`Promote ${user.email}`}
                          className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-brand/15 hover:text-brand disabled:opacity-50"
                        >
                          <ShieldCheck className="h-4 w-4" />
                        </button>
                      )}
                    </>
                  ) : (
                    <span className="text-xs text-muted-2">Manage your own account from the app</span>
                  )}
                </div>
              </li>
            );
          })}
          {filtered.length === 0 ? <li className="px-4 py-10 text-center text-sm text-muted">No members match “{query}”.</li> : null}
        </ul>
      </div>
    </div>
  );
}

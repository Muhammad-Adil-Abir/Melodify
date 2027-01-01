/**
 * Melodify end-to-end smoke test.
 *
 *   1. npm run build && npm run start
 *   2. node scripts/smoke-test.mjs
 *
 * Exercises auth, catalog, likes, playlists, history, search, uploads and the
 * admin API against a running server (BASE_URL defaults to localhost:3000).
 */
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
let passed = 0;
let failed = 0;

function check(label, condition, detail = "") {
  if (condition) {
    passed += 1;
    console.log(`  PASS  ${label}`);
  } else {
    failed += 1;
    console.log(`  FAIL  ${label}${detail ? ` — ${detail}` : ""}`);
  }
}

function makeClient() {
  const cookies = new Map();
  return {
    cookieHeader() {
      return [...cookies.entries()].map(([key, value]) => `${key}=${value}`).join("; ");
    },
    absorb(response) {
      const list = typeof response.headers.getSetCookie === "function" ? response.headers.getSetCookie() : [];
      for (const raw of list) {
        const [pair] = raw.split(";");
        const index = pair.indexOf("=");
        if (index > 0) cookies.set(pair.slice(0, index), pair.slice(index + 1));
      }
      return response;
    },
    async fetch(path, options = {}) {
      const headers = new Headers(options.headers ?? {});
      if (cookies.size > 0) headers.set("cookie", this.cookieHeader());
      if (options.json !== undefined) {
        headers.set("content-type", "application/json");
        options.body = JSON.stringify(options.json);
      }
      const response = await fetch(`${BASE}${path}`, { redirect: "manual", ...options, headers });
      return this.absorb(response);
    },
    async json(path, options = {}) {
      const response = await this.fetch(path, options);
      let body = null;
      try {
        body = await response.json();
      } catch {
        body = null;
      }
      return { status: response.status, body };
    },
  };
}

async function login(client, email, password) {
  return client.json("/api/auth/login", { method: "POST", json: { email, password } });
}

async function main() {
  const guest = makeClient();
  const demo = makeClient();
  const admin = makeClient();

  console.log("\n▸ Health & guest routing");
  const health = await guest.json("/api/health");
  check("GET /api/health", health.status === 200 && health.body?.ok === true);
  const guestHome = await guest.fetch("/");
  check("guest / redirects to /login", [302, 303, 307, 308].includes(guestHome.status) && (guestHome.headers.get("location") ?? "").includes("/login"), `status ${guestHome.status}`);
  const guestAdmin = await guest.json("/api/admin/stats");
  check("guest admin API is rejected (401)", guestAdmin.status === 401);

  console.log("\n▸ Authentication");
  const badLogin = await login(demo, "demo@melodify.app", "wrong-password");
  check("wrong password rejected (401)", badLogin.status === 401);
  const demoLogin = await login(demo, "demo@melodify.app", "melodify123");
  check("demo listener can sign in", demoLogin.status === 200 && demoLogin.body?.ok === true);
  const adminLogin = await login(admin, "admin@melodify.app", "melodify123");
  check("admin can sign in", adminLogin.status === 200);
  const session = await demo.json("/api/auth/session");
  check("session endpoint returns the user", session.body?.data?.user?.email === "demo@melodify.app");

  console.log("\n▸ Pages render for a signed-in member");
  const home = await demo.fetch("/");
  const homeHtml = await home.text();
  check("GET / (home) renders catalog", home.status === 200 && homeHtml.includes("Trending tracks"));
  const library = await demo.fetch("/library");
  check("GET /library renders", library.status === 200 && (await library.text()).includes("Your Library"));
  const liked = await demo.fetch("/liked");
  check("GET /liked renders", liked.status === 200);
  const search = await demo.fetch("/search?q=neon");
  check("GET /search?q=neon renders results", search.status === 200 && (await search.text()).includes("Neon Tide"));

  console.log("\n▸ Catalog API");
  const tracks = await demo.json("/api/tracks?limit=50");
  const trackList = tracks.body?.data?.tracks ?? [];
  check("catalog lists 18 seeded tracks", trackList.length === 18, `got ${trackList.length}`);
  const first = trackList[0];
  const albumDetail = await demo.json(`/api/albums/${first.albumId}`);
  check("album detail returns tracks", albumDetail.status === 200 && albumDetail.body?.data?.tracks?.length > 0);
  const artistDetail = await demo.json(`/api/artists/${first.artistId}`);
  check("artist detail returns top tracks", artistDetail.status === 200 && artistDetail.body?.data?.topTracks?.length > 0);

  console.log("\n▸ Likes, follows, history");
  const likeOn = await demo.json("/api/likes", { method: "POST", json: { type: "song", id: first.id } });
  const likeOff = await demo.json("/api/likes", { method: "POST", json: { type: "song", id: first.id } });
  check("like toggles on and off", likeOn.body?.data?.liked !== undefined && likeOff.body?.data?.liked === !likeOn.body?.data?.liked);
  const albumLike = await demo.json("/api/likes", { method: "POST", json: { type: "album", id: first.albumId } });
  check("album like toggles", albumLike.body?.ok === true);
  const follow = await demo.json("/api/follows", { method: "POST", json: { artistId: first.artistId } });
  check("artist follow toggles", follow.body?.ok === true);
  await demo.json("/api/follows", { method: "POST", json: { artistId: first.artistId } });
  const history = await demo.json("/api/history", { method: "POST", json: { trackId: first.id, msPlayed: 4200 } });
  check("play history is recorded", history.status === 200 && history.body?.data?.recorded === true);

  console.log("\n▸ Playlist lifecycle");
  const created = await demo.json("/api/playlists", { method: "POST", json: { title: "Smoke Test Playlist", description: "created by smoke test", isPublic: true } });
  const playlistId = created.body?.data?.playlist?.id;
  check("playlist created", created.status === 201 && Boolean(playlistId));
  if (playlistId) {
    const add = await demo.json(`/api/playlists/${playlistId}/tracks`, { method: "POST", json: { trackId: first.id } });
    check("track added to playlist", add.status === 201);
    const second = trackList[1];
    await demo.json(`/api/playlists/${playlistId}/tracks`, { method: "POST", json: { trackId: second.id } });
    const reorder = await demo.json(`/api/playlists/${playlistId}/tracks`, { method: "PATCH", json: { trackIds: [second.id, first.id] } });
    check("playlist reordered", reorder.status === 200);
    const detail = await demo.json(`/api/playlists/${playlistId}`);
    check("playlist detail is ordered correctly", detail.body?.data?.tracks?.[0]?.id === second.id);
    const rename = await demo.json(`/api/playlists/${playlistId}`, { method: "PATCH", json: { title: "Smoke Test Playlist v2" } });
    check("playlist edited", rename.status === 200);
    const remove = await demo.json(`/api/playlists/${playlistId}/tracks`, { method: "DELETE", json: { trackId: second.id } });
    check("track removed from playlist", remove.status === 200);
    const otherMember = makeClient();
    await otherMember.json("/api/auth/register", {
      method: "POST",
      json: { displayName: "Other Member", email: `other-${Date.now()}@melodify.test`, password: "other-member-password" },
    });
    const deny = await otherMember.json(`/api/playlists/${playlistId}/tracks`, { method: "POST", json: { trackId: second.id } });
    check("another member cannot edit the playlist (403)", deny.status === 403, `status ${deny.status}`);
    const denyDelete = await otherMember.json(`/api/playlists/${playlistId}`, { method: "DELETE" });
    check("another member cannot delete the playlist (403)", denyDelete.status === 403, `status ${denyDelete.status}`);
    const deleted = await demo.json(`/api/playlists/${playlistId}`, { method: "DELETE" });
    check("playlist deleted", deleted.status === 200);
  }

  console.log("\n▸ Authorization boundaries");
  const forbiddenTrack = await demo.json("/api/tracks", {
    method: "POST",
    json: { title: "Nope", artistId: first.artistId, audioUrl: "/audio/neon-tide.wav", durationSec: 20 },
  });
  check("member cannot create tracks (403)", forbiddenTrack.status === 403, `status ${forbiddenTrack.status}`);
  const demoAdminPage = await demo.fetch("/admin");
  check("member is redirected away from /admin", [302, 303, 307, 308].includes(demoAdminPage.status), `status ${demoAdminPage.status}`);
  const demoAdminApi = await demo.json("/api/admin/stats");
  check("member cannot read admin stats (403)", demoAdminApi.status === 403);

  console.log("\n▸ Admin catalog management");
  const adminTracks = await admin.json("/api/tracks?scope=admin");
  check("admin can list every track", adminTracks.status === 200 && (adminTracks.body?.data?.tracks?.length ?? 0) >= 18);
  const adminPage = await admin.fetch("/admin");
  check("admin dashboard renders", adminPage.status === 200 && (await adminPage.text()).includes("Platform overview"));
  const newTrack = await admin.json("/api/tracks", {
    method: "POST",
    json: {
      title: "Smoke Test Signal",
      artistId: first.artistId,
      albumId: first.albumId,
      genre: "Electronic",
      audioUrl: "/audio/cassette-sunday.wav",
      durationSec: 22,
      isPublished: false,
    },
  });
  const newTrackId = newTrack.body?.data?.track?.id;
  check("admin creates an unpublished track", newTrack.status === 201 && Boolean(newTrackId), `status ${newTrack.status}`);
  if (newTrackId) {
    const publicList = await demo.json("/api/tracks?limit=100");
    check("unpublished track is hidden from the public catalog", !(publicList.body?.data?.tracks ?? []).some((track) => track.id === newTrackId));
    const publish = await admin.json(`/api/tracks/${newTrackId}`, { method: "PATCH", json: { isPublished: true, title: "Smoke Test Signal (Published)" } });
    check("admin publishes the track", publish.status === 200);
    const afterPublish = await demo.json("/api/tracks?limit=100");
    check("published track appears in the public catalog", (afterPublish.body?.data?.tracks ?? []).some((track) => track.id === newTrackId));
    const removeTrack = await admin.json(`/api/tracks/${newTrackId}`, { method: "DELETE" });
    check("admin deletes the track", removeTrack.status === 200);
  }

  console.log("\n▸ Uploads");
  const coverFile = await fetch(`${BASE}/audio/cassette-sunday.wav`).then((response) => response.blob());
  const memberAudio = new FormData();
  memberAudio.append("file", new File([coverFile], "track.wav", { type: "audio/wav" }));
  memberAudio.append("scope", "track");
  const deniedUpload = await demo.fetch("/api/upload", { method: "POST", body: memberAudio });
  check("member cannot upload catalog audio (403)", deniedUpload.status === 403, `status ${deniedUpload.status}`);

  const adminAudio = new FormData();
  adminAudio.append("file", new File([coverFile], "smoke.wav", { type: "audio/wav" }));
  adminAudio.append("scope", "track");
  const adminUploadResponse = await admin.fetch("/api/upload", { method: "POST", body: adminAudio });
  const adminUpload = await adminUploadResponse.json();
  check("admin uploads audio", adminUploadResponse.status === 201 && Boolean(adminUpload?.data?.url), `status ${adminUploadResponse.status}`);
  if (adminUpload?.data?.url) {
    const streamed = await fetch(`${BASE}${adminUpload.data.url}`);
    check("uploaded file is served", streamed.status === 200 && (streamed.headers.get("content-type") ?? "").startsWith("audio/"));
  }

  const imageBytes = await fetch(`${BASE}/images/covers/neon-tide.jpg`).then((response) => response.blob());
  const playlistArt = new FormData();
  playlistArt.append("file", new File([imageBytes], "cover.jpg", { type: "image/jpeg" }));
  playlistArt.append("scope", "playlist");
  const artResponse = await demo.fetch("/api/upload", { method: "POST", body: playlistArt });
  check("member can upload playlist artwork", artResponse.status === 201, `status ${artResponse.status}`);

  const badType = new FormData();
  badType.append("file", new File([new Blob(["not audio"])], "evil.exe", { type: "application/octet-stream" }));
  badType.append("scope", "track");
  const badResponse = await admin.fetch("/api/upload", { method: "POST", body: badType });
  check("invalid file type is rejected (415)", badResponse.status === 415, `status ${badResponse.status}`);

  console.log("\n▸ Registration, verification and password reset");
  const fresh = makeClient();
  const email = `smoke-${Date.now()}@melodify.test`;
  const registered = await fresh.json("/api/auth/register", { method: "POST", json: { displayName: "Smoke Tester", email, password: "smoke-test-password" } });
  check("registration succeeds", registered.status === 201);
  const verifyToken = new URL(registered.body?.data?.verification?.url ?? "http://x/y?token=none").searchParams.get("token");
  const verified = await fresh.json("/api/auth/verify-email", { method: "POST", json: { token: verifyToken } });
  check("email verification token works", verified.status === 200);
  const reuseToken = await fresh.json("/api/auth/verify-email", { method: "POST", json: { token: verifyToken } });
  check("verification token cannot be reused (400)", reuseToken.status === 400);
  const forgot = await makeClient().json("/api/auth/forgot-password", { method: "POST", json: { email } });
  const resetToken = new URL(forgot.body?.data?.url ?? "http://x/y?token=none").searchParams.get("token");
  const resetResponse = await makeClient().json("/api/auth/reset-password", { method: "POST", json: { token: resetToken, password: "new-smoke-password" } });
  check("password reset succeeds", resetResponse.status === 200);
  const oldPassword = await login(makeClient(), email, "smoke-test-password");
  check("old password no longer works (401)", oldPassword.status === 401);
  const newPassword = await login(makeClient(), email, "new-smoke-password");
  check("new password works", newPassword.status === 200);
  const duplicate = await makeClient().json("/api/auth/register", { method: "POST", json: { displayName: "Dup", email, password: "another-password" } });
  check("duplicate email is rejected (409)", duplicate.status === 409);

  console.log("\n▸ Search");
  const searchApi = await demo.json("/api/search?q=gravity");
  check("search API finds tracks and albums", (searchApi.body?.data?.tracks?.length ?? 0) > 0 && (searchApi.body?.data?.albums?.length ?? 0) > 0);
  const suggestions = await demo.json("/api/search?mode=suggest&q=nov");
  check("search suggestions return artists", (suggestions.body?.data?.artists?.length ?? 0) > 0);
  await demo.json("/api/search", { method: "POST", json: { query: "gravity" } });
  const historyList = await demo.json("/api/search?mode=history");
  check("search history is stored", (historyList.body?.data?.history ?? []).some((item) => item.query === "gravity"));
  await demo.json("/api/search", { method: "DELETE" });
  const clearedHistory = await demo.json("/api/search?mode=history");
  check("search history can be cleared", (clearedHistory.body?.data?.history ?? []).length === 0);

  console.log("\n▸ Demo audio");
  const audioResponse = await fetch(`${BASE}/audio/neon-tide.wav`);
  const audioBuffer = await audioResponse.arrayBuffer();
  check("seeded demo audio is served and non-empty", audioResponse.status === 200 && audioBuffer.byteLength > 100000, `${audioBuffer.byteLength} bytes`);

  console.log(`\n${failed === 0 ? "ALL CHECKS PASSED" : "SOME CHECKS FAILED"} — ${passed} passed, ${failed} failed\n`);
  process.exitCode = failed === 0 ? 0 : 1;
}

main().catch((error) => {
  console.error("smoke test crashed", error);
  process.exitCode = 1;
});

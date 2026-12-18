const site = "https://duckens-y.github.io";
const headers = {
  "Access-Control-Allow-Origin": site,
  "Access-Control-Allow-Methods": "GET, HEAD, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "3600",
  "Cache-Control": "no-store"
};

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const { method } = request;
    const empty = status => new Response(null, { status, headers });
    const route = pathname.match(/^\/api\/(life\/)?messages(?:\/([1-9]\d{0,14}))?$/);
    if (!route) return empty(404);
    const wall = route[1] ? "life" : "death";
    const item = route[2];
    if (method === "OPTIONS") return empty(204);
    if (!item && method === "HEAD") return empty(200);
    if (!item && method === "GET") {
      const { results } = await env.DB.prepare(
        "SELECT id, body FROM messages WHERE wall = ? AND deleted_at IS NULL ORDER BY id DESC LIMIT 100"
      ).bind(wall).all();
      return Response.json(results.reverse(), { headers });
    }
    if (method !== (item ? "DELETE" : "POST")) return empty(405);
    // Public wall. Origin checks only restrict cross-site browser requests.
    if (request.headers.get("Origin") !== site) return empty(403);
    const key = request.headers.get("CF-Connecting-IP") || "local";
    if (!(await env.WRITES.limit({ key })).success) return empty(429);
    if (item) {
      // Preserve the existing shared moderation UI, with recoverable deletion.
      await env.DB.prepare(
        "UPDATE messages SET deleted_at = unixepoch() WHERE wall = ? AND id = ? AND deleted_at IS NULL"
      ).bind(wall, Number(item)).run();
      return empty(204);
    }
    if (request.headers.get("Content-Type")?.split(";")[0].trim() !== "application/json") return empty(415);
    if (Number(request.headers.get("Content-Length")) > 4096) return empty(413);
    const data = await request.json().catch(() => null);
    const body = typeof data?.body === "string" ? data.body.trim() : "";
    if (!body || body.length > 280 || body.includes("\0")) return empty(400);
    const row = await env.DB.prepare(
      "INSERT INTO messages (wall, body) VALUES (?, ?) RETURNING id, body"
    ).bind(wall, body).first();
    return Response.json(row, { status: 201, headers });
  }
};

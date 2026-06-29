export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // CORS
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "*",
      "Access-Control-Allow-Methods": "*"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    // SIMPLE TOKEN (demo)
    const auth = request.headers.get("Authorization");
    const userId = auth ? auth.replace("Bearer ", "") : null;

    // ADD ENTRY
    if (url.pathname === "/api/add" && request.method === "POST") {
      const body = await request.json();

      const id = crypto.randomUUID();

      await env.DB.prepare(
        `INSERT INTO entries (id,user_id,title,content,mood,created_at)
         VALUES (?,?,?,?,?,?)`
      ).bind(
        id,
        userId,
        body.title,
        body.content,
        body.mood || "ok",
        new Date().toISOString()
      ).run();

      return Response.json({ ok: true }, { headers: cors });
    }

    // LIST
    if (url.pathname === "/api/list") {
      const { results } = await env.DB.prepare(
        `SELECT * FROM entries WHERE user_id=? ORDER BY created_at DESC`
      ).bind(userId).all();

      return Response.json(results, { headers: cors });
    }

    // UPLOAD (R2)
    if (url.pathname === "/api/upload") {
      const form = await request.formData();
      const file = form.get("file");

      const key = `${userId}/${crypto.randomUUID()}`;

      await env.R2.put(key, file.stream(), {
        httpMetadata: { contentType: file.type }
      });

      return Response.json({
        url: `https://your-r2-domain/${key}`
      }, { headers: cors });
    }

    return new Response("ok");
  }
};

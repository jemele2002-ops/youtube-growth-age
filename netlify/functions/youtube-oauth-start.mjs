import { randomBytes } from "node:crypto";

export default async (request) => {
  if (request.method !== "GET") return new Response("Method not allowed", { status: 405 });
  const clientId = Netlify.env.get("GOOGLE_CLIENT_ID");
  const redirectUri = Netlify.env.get("GOOGLE_REDIRECT_URI");
  if (!clientId || !redirectUri) {
    return Response.json({ error: "Google OAuth is not configured yet." }, { status: 503 });
  }
  const state = randomBytes(32).toString("hex");
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly",
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state
  });
  const headers = new Headers({ Location: `https://accounts.google.com/o/oauth2/v2/auth?${params}` });
  headers.append("Set-Cookie", `yga_oauth_state=${state}; Path=/.netlify/functions/youtube-oauth-callback; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
  return new Response(null, { status: 302, headers });
};

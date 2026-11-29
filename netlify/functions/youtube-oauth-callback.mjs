import { createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { getStore } from "@netlify/blobs";

const STORE = "youtube-private-auth";

export default async (request) => {
  const url = new URL(request.url);
  const headers = new Headers({ "Cache-Control": "no-store" });
  const clearCookie = "yga_oauth_state=; Path=/.netlify/functions/youtube-oauth-callback; HttpOnly; Secure; SameSite=Lax; Max-Age=0";
  const fail = (message, status = 400) => {
    headers.append("Set-Cookie", clearCookie);
    return new Response(message, { status, headers });
  };
  if (url.searchParams.has("error")) return fail("Google authorization was cancelled or denied. You can close this tab and try again.");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookie = request.headers.get("cookie") || "";
  const cookieState = cookie.match(/(?:^|;\s*)yga_oauth_state=([a-f0-9]+)/)?.[1] || "";
  if (!code || !state || !cookieState || state.length !== cookieState.length ||
      !timingSafeEqual(Buffer.from(state), Buffer.from(cookieState))) {
    return fail("OAuth state check failed. Please restart the connection from the app.");
  }
  const clientId = Netlify.env.get("GOOGLE_CLIENT_ID");
  const clientSecret = Netlify.env.get("GOOGLE_CLIENT_SECRET");
  const redirectUri = Netlify.env.get("GOOGLE_REDIRECT_URI");
  const encryptionKey = Netlify.env.get("YOUTUBE_TOKEN_ENCRYPTION_KEY");
  if (!clientId || !clientSecret || !redirectUri || !encryptionKey) {
    return fail("Google OAuth server settings are incomplete. Return to the app and contact its administrator.", 503);
  }
  try {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri, grant_type: "authorization_code" })
    });
    const tokens = await tokenResponse.json();
    if (!tokenResponse.ok || !tokens.access_token) return fail("Google token exchange failed. Check the OAuth client and redirect URI.", 502);

    const channelResponse = await fetch("https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&mine=true", {
      headers: { Authorization: `Bearer ${tokens.access_token}` }
    });
    const channelData = await channelResponse.json();
    if (!channelResponse.ok || !channelData.items?.length) return fail("Google connected, but no YouTube channel was found on this Google account. Try the Google account that owns BioInside.", 403);

    const key = Buffer.from(encryptionKey, "base64");
    if (key.length !== 32) return fail("The server encryption key must be a base64-encoded 32-byte key.", 500);
    const iv = randomBytes(12);
    const cipher = (await import("node:crypto")).createCipheriv("aes-256-gcm", key, iv);
    const payload = JSON.stringify({
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token || null,
      expires_at: Date.now() + Number(tokens.expires_in || 3600) * 1000,
      scope: tokens.scope || "",
      token_type: tokens.token_type || "Bearer",
      channel: channelData.items[0]
    });
    const encrypted = Buffer.concat([cipher.update(payload, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    const store = getStore(STORE);
    await store.set("primary", Buffer.concat([iv, tag, encrypted]).toString("base64"));
    headers.append("Set-Cookie", clearCookie);
    headers.set("Location", "/?youtube=connected");
    return new Response(null, { status: 302, headers });
  } catch (error) {
    console.error("YouTube OAuth callback error", error);
    return fail("The YouTube connection could not be completed. Please try again.", 500);
  }
};

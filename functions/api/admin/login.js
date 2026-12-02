import {
  makeSession,
  sessionCookie,
  clearCookie
} from "../../_lib/auth.js";

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...headers
    }
  });

export async function onRequestPost({ request, env }) {
  const hasAdminPassword =
    typeof env.ADMIN_PASSWORD === "string" &&
    env.ADMIN_PASSWORD.length > 0;

  const hasSessionSecret =
    typeof env.SESSION_SECRET === "string" &&
    env.SESSION_SECRET.length > 0;

  if (!hasAdminPassword || !hasSessionSecret) {
    return json({
      error: "Admin-Konfiguration unvollständig.",
      diagnostic: {
        ADMIN_PASSWORD: hasAdminPassword ? "vorhanden" : "FEHLT",
        SESSION_SECRET: hasSessionSecret ? "vorhanden" : "FEHLT"
      }
    }, 503);
  }

  try {
    const body = await request.json();

    if (
      typeof body.password !== "string" ||
      body.password !== env.ADMIN_PASSWORD
    ) {
      return json({
        error: "Passwort ist nicht korrekt."
      }, 401);
    }

    const token = await makeSession(env.SESSION_SECRET);

    return json(
      { ok: true },
      200,
      { "Set-Cookie": sessionCookie(token) }
    );
  } catch {
    return json({
      error: "Anmeldung fehlgeschlagen."
    }, 400);
  }
}

export async function onRequestDelete() {
  return json(
    { ok: true },
    200,
    { "Set-Cookie": clearCookie() }
  );
}

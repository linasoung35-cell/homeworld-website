import { getStore } from "@netlify/blobs";

const STORE_NAME = "homeworld-visitor-counter";
const STORE_REGION = "eu-central-1";
const VISITOR_PREFIX = "visitor/";
const LEGACY_BASELINE = 3;
const COOKIE_NAME = "hw_visitor_id";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

function readCookie(request, name) {
  const cookieHeader = request.headers.get("cookie") || "";
  for (const part of cookieHeader.split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return value.join("=");
  }
  return null;
}

function validId(value) {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
  });
}

export default async (request) => {
  if (request.method !== "GET") {
    return json({ error: "Method not allowed" }, 405, { Allow: "GET" });
  }

  try {
    const counterConsent = request.headers.get("x-counter-consent");
    if (counterConsent === "withdraw") {
      return json({ consentWithdrawn: true }, 200, {
        "Set-Cookie": `${COOKIE_NAME}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax`,
      });
    }
    if (counterConsent !== "yes") {
      return json({ consentRequired: true }, 200);
    }
    const url = new URL(request.url);
    // Nur feste, serverseitig erlaubte Zähler-Schlüssel akzeptieren.
    const rawPage = url.searchParams.get("page") || "home";
    const page = /^[a-z0-9-]{1,60}$/i.test(rawPage) ? rawPage.toLowerCase() : "home";
    const store = getStore({
      name: STORE_NAME,
      region: STORE_REGION,
      consistency: "strong",
    });

    let visitorId = readCookie(request, COOKIE_NAME);
    const shouldSetCookie = !validId(visitorId);
    if (shouldSetCookie) visitorId = crypto.randomUUID();

    const prefix = `${VISITOR_PREFIX}${page}/`;
    await store.set(`${prefix}${visitorId}`, new Date().toISOString(), {
      onlyIfNew: true,
    });

    const { blobs } = await store.list({ prefix });
    // Der bisherige Zählerstand wird ausschließlich der Startseite zugerechnet.
    const count = (page === "home" ? LEGACY_BASELINE : 0) + blobs.length;

    const headers = shouldSetCookie
      ? {
          "Set-Cookie": `${COOKIE_NAME}=${visitorId}; Max-Age=${COOKIE_MAX_AGE}; Path=/; HttpOnly; Secure; SameSite=Lax`,
        }
      : {};

    return json({ count, page }, 200, headers);
  } catch (error) {
    console.error("HOMEWORLD visitor counter failed", error);
    return json({ error: "Counter temporarily unavailable" }, 503);
  }
};

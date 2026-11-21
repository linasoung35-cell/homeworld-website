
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
    const store = getStore({
      name: STORE_NAME,
      region: STORE_REGION,
      consistency: "strong",
    });

    let visitorId = readCookie(request, COOKIE_NAME);
    const shouldSetCookie = !validId(visitorId);
    if (shouldSetCookie) visitorId = crypto.randomUUID();

    await store.set(`${VISITOR_PREFIX}${visitorId}`, new Date().toISOString(), {
      onlyIfNew: true,
    });

    const { blobs } = await store.list({ prefix: VISITOR_PREFIX });
    const count = LEGACY_BASELINE + blobs.length;

    const headers = shouldSetCookie
      ? {
          "Set-Cookie": `${COOKIE_NAME}=${visitorId}; Max-Age=${COOKIE_MAX_AGE}; Path=/; HttpOnly; Secure; SameSite=Lax`,
        }
      : {};

    return json({ count }, 200, headers);
  } catch (error) {
    console.error("HOMEWORLD visitor counter failed", error);
    return json({ error: "Counter temporarily unavailable" }, 503);
  }
};

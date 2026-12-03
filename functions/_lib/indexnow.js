const INDEXNOW_KEY = "a8e5e845b4f4aabb87732a2442afb50a";
const SITE = "https://homeworld-jobs.pages.dev";
const GOOGLE_SCOPE = "https://www.googleapis.com/auth/indexing";

function base64url(value) {
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : new Uint8Array(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\\+/g, "-").replace(/\\//g, "_");
}

function pemToBytes(pem) {
  const clean = pem.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\\s/g, "");
  const binary = atob(clean);
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

async function googleAccessToken(serviceAccount) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64url(JSON.stringify({
    iss: serviceAccount.client_email,
    scope: GOOGLE_SCOPE,
    aud: serviceAccount.token_uri || "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600
  }));
  const unsigned = header + "." + claim;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToBytes(serviceAccount.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));
  const assertion = unsigned + "." + base64url(signature);
  const response = await fetch(serviceAccount.token_uri || "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion
    })
  });
  const data = await response.json();
  if (!response.ok || !data.access_token) throw new Error(data.error_description || data.error || "Google OAuth fehlgeschlagen");
  return data.access_token;
}

async function notifyGoogle(urls, env, type = "URL_UPDATED") {
  if (!env?.GOOGLE_SERVICE_ACCOUNT_JSON) return;
  try {
    const serviceAccount = JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON);
    if (!serviceAccount.client_email || !serviceAccount.private_key) {
      throw new Error("Google-Servicekonto-JSON ist unvollständig");
    }
    const token = await googleAccessToken(serviceAccount);
    for (const url of urls) {
      const response = await fetch("https://indexing.googleapis.com/v3/urlNotifications:publish", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: "Bearer " + token
        },
        body: JSON.stringify({ url, type })
      });
      const result = await response.text();
      if (!response.ok) throw new Error("Google Indexing API " + response.status + ": " + result);
    }
  } catch (error) {
    console.error("Google Indexing API submission failed:", error);
  }
}

export async function notifyIndexNow(urls, env, googleType = "URL_UPDATED") {
  const unique = [...new Set((urls || []).filter(Boolean))];
  if (!unique.length) return;
  try {
    await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: "homeworld-jobs.pages.dev",
        key: INDEXNOW_KEY,
        keyLocation: SITE + "/a8e5e845b4f4aabb87732a2442afb50a.txt",
        urlList: unique
      })
    });
  } catch (error) {
    console.error("IndexNow submission failed:", error);
  }
  await notifyGoogle(unique, env, googleType);
}

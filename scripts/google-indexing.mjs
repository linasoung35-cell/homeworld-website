// Notify Google about published Homeworld job pages listed in the live sitemap.
import { google } from "googleapis";
import fs from "node:fs";
import { createHash } from "node:crypto";

const SITE = "https://homeworld-jobs.pages.dev";
const KEY = process.env.GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON;
if (!KEY) throw new Error("Missing GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON secret");

const normalizedKey = KEY.trim().replace(/^\x60{3}(?:json)?\s*/i, "").replace(/\s*\x60{3}$/, "").trim();
const candidates = [normalizedKey];
try { const unwrapped = JSON.parse(normalizedKey); if (typeof unwrapped === "string") candidates.push(unwrapped.trim()); } catch {}
try { const decoded = Buffer.from(normalizedKey, "base64").toString("utf8").trim(); if (decoded.startsWith("{")) candidates.push(decoded); } catch {}
let account;
let parseError;
for (const candidate of candidates) {
  const jsonStart = candidate.indexOf("{");
  const jsonEnd = candidate.lastIndexOf("}");
  if (jsonStart < 0 || jsonEnd < jsonStart) continue;
  const json = candidate.slice(jsonStart, jsonEnd + 1);
  try { account = JSON.parse(json); break; }
  catch (error) {
    parseError = error;
    const repaired = json.replace(/("private_key"\s*:\s*")([\s\S]*?)("\s*[,}])/, (_, prefix, value, suffix) => prefix + value.replace(/\r?\n/g, "\\n") + suffix);
    try { account = JSON.parse(repaired); break; } catch (secondError) { parseError = secondError; }
  }
}
if (!account) throw new Error("GitHub secret is not parseable service-account JSON. JSON parse detail: " + (parseError ? parseError.message : "no JSON object found") + ". Do not share the secret in chat.");
if (!account.client_email || !account.private_key) throw new Error("Service-account JSON is missing client_email or private_key");
if (account.client_email !== "homeworld-indexing@homeworld-jobs.iam.gserviceaccount.com") throw new Error("Wrong service account: Homeworld indexing must use homeworld-indexing@homeworld-jobs.iam.gserviceaccount.com.");
const auth = new google.auth.GoogleAuth({
  credentials: account,
  scopes: [
    "https://www.googleapis.com/auth/indexing",
    "https://www.googleapis.com/auth/webmasters.readonly"
  ],
});
const indexing = google.indexing({ version: "v3", auth });
const webmasters = google.webmasters({ version: "v3", auth });

// The live sitemap is generated from the same D1 approved-listings table as the site.
const sitemapResponse = await fetch(SITE + "/sitemap.xml", { headers: { accept: "application/xml" } });
if (!sitemapResponse.ok) throw new Error(`Homeworld sitemap returned HTTP ${sitemapResponse.status}`);
const sitemap = await sitemapResponse.text();
if (!sitemap.includes("<urlset") || !sitemap.includes("</urlset>")) {
  throw new Error("Homeworld sitemap is not a complete XML urlset");
}
const countMatch = sitemap.match(/<!--\s*approved-job-count:(\d+)\s*-->/);
if (!countMatch) throw new Error("Sitemap is missing its approved-job-count safety marker");
const expectedApprovedCount = Number(countMatch[1]);
const urls = [...sitemap.matchAll(/<loc>(https:\/\/[^<]+)<\/loc>/g)]
  .map((match) => match[1].trim())
  .filter((url) => {
    if (!url.startsWith(SITE + "/stellenangebot/")) return false;
    const path = new URL(url).pathname;
    return /^\/stellenangebot\/(?:[1-9]\d*|online-angebotsbetreuung|verkaufsbetreuung-flexibel)$/.test(path);
  });
const numericCount = urls.filter((url) => /^\/stellenangebot\/[1-9]\d*$/.test(new URL(url).pathname)).length;
if (numericCount !== expectedApprovedCount) {
  throw new Error(`Sitemap safety check failed: expected ${expectedApprovedCount} approved job URLs but found ${numericCount}`);
}
if (!urls.some((url) => url.endsWith("/online-angebotsbetreuung")) ||
    !urls.some((url) => url.endsWith("/verkaufsbetreuung-flexibel"))) {
  throw new Error("Sitemap is missing one or more fixed Homeworld job pages");
}

// Read-only Search Console diagnostics: confirm the property and sitemap status.
// This does not submit repeatedly or claim that a sitemap download means indexing.
try {
  const { data: siteData } = await webmasters.sites.list();
  const property = (siteData.siteEntry || []).find((entry) =>
    String(entry.siteUrl || "").replace(/\/$/, "") === SITE.replace(/\/$/, "")
  );
  if (!property) {
    console.warn("SEARCH_CONSOLE_PROPERTY: NOT ACCESSIBLE to the Homeworld indexing service account.");
  } else {
    console.log("SEARCH_CONSOLE_PROPERTY:", JSON.stringify({
      siteUrl: property.siteUrl,
      permissionLevel: property.permissionLevel || "unknown"
    }));
    try {
      const { data: sitemapData } = await webmasters.sitemaps.list({ siteUrl: property.siteUrl });
      const sitemapEntry = (sitemapData.sitemap || []).find((entry) =>
        String(entry.path || "").replace(/\/$/, "") === (SITE + "/sitemap.xml").replace(/\/$/, "")
      );
      if (!sitemapEntry) {
        console.warn("SEARCH_CONSOLE_SITEMAP: /sitemap.xml is not listed for the Homeworld property.");
      } else {
        console.log("SEARCH_CONSOLE_SITEMAP:", JSON.stringify({
          path: sitemapEntry.path,
          lastSubmitted: sitemapEntry.lastSubmitted || null,
          lastDownloaded: sitemapEntry.lastDownloaded || null,
          isPending: sitemapEntry.isPending ?? null,
          errors: sitemapEntry.errors ?? null,
          warnings: sitemapEntry.warnings ?? null,
          contents: (sitemapEntry.contents || []).map((item) => ({
            type: item.type,
            submitted: item.submitted,
            indexed: item.indexed
          }))
        }));
      }
    } catch (error) {
      console.warn("SEARCH_CONSOLE_SITEMAP_READ_FAILED:", error.response?.status || "", error.message);
    }
  }
} catch (error) {
  console.warn("SEARCH_CONSOLE_PROPERTY_READ_FAILED:", error.response?.status || "", error.message);
}

// Fetch every listed job page before sending notifications or removing old URLs from state.
const current = {};
for (const url of [...new Set(urls)]) {
  const response = await fetch(url, { headers: { accept: "text/html" } });
  if (!response.ok) throw new Error(`Published job page returned HTTP ${response.status}: ${url}`);
  const html = await response.text();
  if (!/<html[\s>]/i.test(html)) throw new Error(`Published job page did not return HTML: ${url}`);
  // Bump this marker when server-rendered SEO metadata changes so Google is notified once.
  current[url] = createHash("sha256").update("homeworld-seo-metadata-v2\\n" + html).digest("hex");
}

const statePath = "indexing-state.json";
const previous = fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath, "utf8")) : {};
const now = Date.now();
const retryAfterMs = 24 * 60 * 60 * 1000;
let sent = 0;
const nextState = {};
for (const [url, fingerprint] of Object.entries(current)) {
  const prior = previous[url];
  const priorFingerprint = typeof prior === "string" ? prior : prior?.fingerprint;
  const lastNotifiedAt = typeof prior === "object" && prior ? Date.parse(prior.lastNotifiedAt || "") : NaN;
  const unchanged = priorFingerprint === fingerprint;
  const retryDue = !Number.isFinite(lastNotifiedAt) || now - lastNotifiedAt >= retryAfterMs;
  if (unchanged && !retryDue) {
    nextState[url] = prior;
    continue;
  }
  await indexing.urlNotifications.publish({ requestBody: { url, type: "URL_UPDATED" } });
  console.log(`Google accepted notification: URL_UPDATED ${url}${unchanged ? " (24-hour retry)" : ""}`);
  sent++;
  nextState[url] = { fingerprint, lastNotifiedAt: new Date(now).toISOString() };
}
// Do not infer job deletion from a temporarily incomplete sitemap.
// Preserve prior entries and never send URL_DELETED automatically.
for (const [url, prior] of Object.entries(previous)) {
  if (!Object.hasOwn(current, url)) {
    nextState[url] = prior;
    console.warn(`Preserving prior indexing state without URL_DELETED: ${url}`);
  }
}
fs.writeFileSync(statePath, JSON.stringify(nextState, null, 2) + "\n");
console.log(`Homeworld indexing complete: ${sent} notifications sent; ${expectedApprovedCount} approved listings and ${urls.length} job pages checked from the live sitemap.`);

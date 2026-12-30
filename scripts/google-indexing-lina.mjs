import { google } from "googleapis";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const SITE = "https://lina-online-shop-stellenportal.pages.dev";
const API = SITE + "/api/listings";
const KEY = process.env.GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON;
const RETRY_INTERVAL_MS = 24 * 60 * 60 * 1000;
if (!KEY) throw new Error("Missing GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON repository secret.");

const normalizedKey = KEY.trim().replace(/^\x60{3}(?:json)?\s*/i, "").replace(/\s*\x60{3}$/, "").trim();
let account;
try { account = JSON.parse(normalizedKey); }
catch (error) { throw new Error("Google service-account secret is not valid JSON: " + error.message); }
if (!account.client_email || !account.private_key) throw new Error("Google service-account JSON is missing client_email or private_key.");

const auth = new google.auth.GoogleAuth({
  credentials: account,
  scopes: [
    "https://www.googleapis.com/auth/indexing",
    "https://www.googleapis.com/auth/webmasters.readonly"
  ]
});
const indexing = google.indexing({ version: "v3", auth });
const webmasters = google.webmasters({ version: "v3", auth });

const response = await fetch(API, { headers: { accept: "application/json" }, cache: "no-store" });
if (!response.ok) throw new Error(`Lina Online Shop listings API returned HTTP ${response.status}`);
const rows = await response.json();
if (!Array.isArray(rows)) throw new Error("Lina listings API did not return an array.");

// Read-only Search Console diagnostics for this portal's own property.
try {
  const { data: siteData } = await webmasters.sites.list();
  const property = (siteData.siteEntry || []).find((entry) =>
    String(entry.siteUrl || "").replace(/\/$/, "") === SITE.replace(/\/$/, "")
  );
  if (!property) {
    console.warn("SEARCH_CONSOLE_PROPERTY: NOT ACCESSIBLE to the Lina portal indexing service account.");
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
        console.warn("SEARCH_CONSOLE_SITEMAP: /sitemap.xml is not listed for the Lina portal property.");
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

const statePath = "indexing-state-lina.json";
let previous = {};
try { previous = JSON.parse(await readFile(statePath, "utf8")); } catch {}
const current = {};
let sent = 0, unchanged = 0, failed = 0;
const now = Date.now();

for (const row of rows) {
  if (String(row.status || "").toLowerCase() !== "published" || row.id == null) continue;
  const url = `${SITE}/stellenangebot?id=${encodeURIComponent(row.id)}`;
  const fingerprint = createHash("sha256").update(JSON.stringify({
    seoTemplateVersion: "lina-jobposting-schema-v2",
    title: row.title ?? "",
    category: row.category ?? "",
    location: row.location ?? "",
    employment_type: row.employment_type ?? "",
    salary: row.salary ?? "",
    description: row.description ?? "",
    status: row.status ?? ""
  })).digest("hex");

  const old = previous[url];
  const unchangedContent = old?.fingerprint === fingerprint;
  const lastNotifiedAt = old?.lastNotifiedAt ? Date.parse(old.lastNotifiedAt) : 0;
  const retryDue = !Number.isFinite(lastNotifiedAt) || !lastNotifiedAt || now - lastNotifiedAt >= RETRY_INTERVAL_MS;

  if (unchangedContent && !retryDue) {
    current[url] = { ...old, fingerprint, active: true };
    unchanged++;
    continue;
  }

  try {
    await indexing.urlNotifications.publish({ requestBody: { url, type: "URL_UPDATED" } });
    current[url] = { fingerprint, active: true, lastNotifiedAt: new Date().toISOString() };
    sent++;
    console.log(`Google accepted URL_UPDATED notification: ${url}${unchangedContent ? " (24-hour retry)" : " (new or changed listing)"}`);
  } catch (error) {
    failed++;
    console.error("Google notification failed:", url, error.message);
    if (old) current[url] = old;
  }
}

// A temporarily incomplete API response must never be treated as proof that a
// published listing was removed. Preserve prior URLs; deletions are handled manually.
for (const [url, old] of Object.entries(previous)) {
  if (!current[url]) {
    current[url] = old;
    console.warn("Preserving previously known URL without URL_DELETED:", url);
  }
}

await writeFile(statePath, JSON.stringify(current, null, 2) + "\n");
console.log(`Lina Online Shop: ${rows.length} public listing records; ${sent} notifications; ${unchanged} unchanged and not yet due; ${failed} failed.`);
if (failed) process.exitCode = 1;

import { google } from "googleapis";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const SITE = "https://lina-online-shop-stellenportal.pages.dev";
const API = SITE + "/api/listings";
const KEY = process.env.GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON;
if (!KEY) throw new Error("Missing GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON repository secret.");

const normalizedKey = KEY.trim().replace(/^\x60{3}(?:json)?\\s*/i, "").replace(/\\s*\x60{3}$/, "").trim();
let account;
try { account = JSON.parse(normalizedKey); }
catch (error) { throw new Error("Google service-account secret is not valid JSON: " + error.message); }
if (!account.client_email || !account.private_key) throw new Error("Google service-account JSON is missing client_email or private_key.");

const auth = new google.auth.GoogleAuth({
  credentials: account,
  scopes: ["https://www.googleapis.com/auth/indexing"]
});
const indexing = google.indexing({ version: "v3", auth });

const response = await fetch(API, { headers: { accept: "application/json" }, cache: "no-store" });
if (!response.ok) throw new Error(`Lina Online Shop listings API returned HTTP ${response.status}`);
const rows = await response.json();
if (!Array.isArray(rows)) throw new Error("Lina listings API did not return an array.");

const statePath = "indexing-state-lina.json";
let previous = {};
try { previous = JSON.parse(await readFile(statePath, "utf8")); } catch {}
const current = {};
let sent = 0, unchanged = 0, failed = 0;

for (const row of rows) {
  if (String(row.status || "").toLowerCase() !== "published" || row.id == null) continue;
  const url = `${SITE}/stellenangebot?id=${encodeURIComponent(row.id)}`;
  const fingerprint = createHash("sha256").update(JSON.stringify({
    title: row.title ?? "",
    category: row.category ?? "",
    location: row.location ?? "",
    employment_type: row.employment_type ?? "",
    salary: row.salary ?? "",
    description: row.description ?? "",
    status: row.status ?? ""
  })).digest("hex");

  if (previous[url]?.fingerprint === fingerprint) {
    current[url] = { fingerprint, active: true };
    unchanged++;
    continue;
  }
  try {
    await indexing.urlNotifications.publish({ requestBody: { url, type: "URL_UPDATED" } });
    current[url] = { fingerprint, active: true };
    sent++;
    console.log("Google accepted URL_UPDATED notification:", url);
  } catch (error) {
    failed++;
    console.error("Google notification failed:", url, error.message);
    if (previous[url]) current[url] = previous[url];
  }
}

for (const [url, old] of Object.entries(previous)) {
  if (old.active && !current[url]) {
    try {
      await indexing.urlNotifications.publish({ requestBody: { url, type: "URL_DELETED" } });
      current[url] = { ...old, active: false };
      sent++;
      console.log("Google accepted URL_DELETED notification:", url);
    } catch (error) {
      failed++;
      console.error("Google deletion notification failed:", url, error.message);
      current[url] = old;
    }
  } else if (!current[url] && old.active === false) {
    current[url] = old;
  }
}

await writeFile(statePath, JSON.stringify(current, null, 2) + "\\n");
console.log(`Lina Online Shop: ${rows.length} public listing records; ${sent} notifications; ${unchanged} unchanged; ${failed} failed.`);
if (failed) process.exitCode = 1;

import { google } from "googleapis";
import fs from "node:fs";
import { createHash } from "node:crypto";

const SITE = "https://homeworld-jobs.pages.dev";
const API = SITE + "/api/jobs";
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
if (!account) throw new Error("GitHub secret is not parseable service-account JSON. Secret length: " + KEY.length + "; first character code: " + KEY.charCodeAt(0) + "; JSON parse detail: " + (parseError ? parseError.message : "no JSON object found") + ". Do not share the secret in chat.");
if (!account.client_email || !account.private_key) throw new Error("Service-account JSON is missing client_email or private_key");
if (account.client_email !== "homeworld-indexing@homeworld-jobs.iam.gserviceaccount.com") throw new Error("Wrong service account: Homeworld indexing must use homeworld-indexing@homeworld-jobs.iam.gserviceaccount.com, not another project key.");
const auth = new google.auth.GoogleAuth({
  credentials: account,
  scopes: ["https://www.googleapis.com/auth/indexing"],
});
const indexing = google.indexing({ version: "v3", auth });

const response = await fetch(API, { headers: { "accept": "application/json" } });
if (!response.ok) throw new Error(`Homeworld jobs API returned HTTP ${response.status}`);
const payload = await response.json();
if (!Array.isArray(payload.jobs)) throw new Error("Unexpected Homeworld jobs API response");

const current = {};
for (const job of payload.jobs) {
  if (job?.id == null) continue;
  const url = `${SITE}/stellenangebot/${encodeURIComponent(job.id)}`;
  current[url] = JSON.stringify({ title: job.title, company: job.company, location: job.location, employment_type: job.employment_type, workplace: job.workplace, description: job.description, apply_email: job.apply_email, apply_url: job.apply_url, created_at: job.created_at });
}
const statePath = "indexing-state.json";
const previous = fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath, "utf8")) : {};
let sent = 0;
for (const [url, fingerprint] of Object.entries(current)) {
  if (previous[url] === fingerprint) continue;
  await indexing.urlNotifications.publish({ requestBody: { url, type: "URL_UPDATED" } });
  console.log(`Google accepted notification: URL_UPDATED ${url}`);
  sent++;
}
// The sitemap includes two fixed slug-based pages in addition to database IDs.
// Include their source content in the fingerprint so changes trigger a fresh notice.
for (const slug of ["online-angebotsbetreuung", "verkaufsbetreuung-flexibel"]) {
  const url = `${SITE}/stellenangebot/${slug}`;
  const source = fs.readFileSync(`functions/stellenangebot/${slug}.js`, "utf8");
  current[url] = createHash("sha256").update(source).digest("hex");
}

for (const url of Object.keys(previous)) {
  if (Object.hasOwn(current, url)) continue;
  await indexing.urlNotifications.publish({ requestBody: { url, type: "URL_DELETED" } });
  console.log(`Google accepted notification: URL_DELETED ${url}`);
  sent++;
}
fs.writeFileSync(statePath, JSON.stringify(current, null, 2) + "\n");
console.log(`Homeworld indexing complete: ${sent} notifications sent; ${Object.keys(current).length} approved listings checked.`);

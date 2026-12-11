import { google } from "googleapis";
import fs from "node:fs";

const SITE = "https://homeworld-jobs.pages.dev";
const API = SITE + "/api/jobs";

const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
const refreshToken = process.env.GOOGLE_OAUTH_REFRESH_TOKEN;
if (!clientId || !clientSecret || !refreshToken) {
  throw new Error("Missing OAuth secrets: GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET, GOOGLE_OAUTH_REFRESH_TOKEN");
}

const auth = new google.auth.OAuth2(clientId, clientSecret);
auth.setCredentials({ refresh_token: refreshToken });
const indexing = google.indexing({ version: "v3", auth });

const response = await fetch(API, { headers: { accept: "application/json" } });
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
for (const url of Object.keys(previous)) {
  if (Object.hasOwn(current, url)) continue;
  await indexing.urlNotifications.publish({ requestBody: { url, type: "URL_DELETED" } });
  console.log(`Google accepted notification: URL_DELETED ${url}`);
  sent++;
}
fs.writeFileSync(statePath, JSON.stringify(current, null, 2) + "\n");
console.log(`Homeworld indexing complete: ${sent} notifications sent; ${Object.keys(current).length} approved listings checked.`);

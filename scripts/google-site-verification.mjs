import { google } from "googleapis";
import fs from "node:fs";

const SITE = "https://homeworld-jobs.pages.dev/";
const EXPECTED_EMAIL = "homeworld-indexing@homeworld-jobs.iam.gserviceaccount.com";
const KEY = process.env.GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON;
const OUTPUT = process.env.GITHUB_OUTPUT;

function setOutput(name, value) {
  if (OUTPUT) fs.appendFileSync(OUTPUT, `${name}=${value}\n`);
}

if (!KEY) throw new Error("Missing GitHub secret GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON");
let account;
try {
  const cleaned = KEY.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  account = JSON.parse(cleaned);
  if (typeof account === "string") account = JSON.parse(account);
} catch {
  throw new Error("GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON is not valid service-account JSON. Do not paste the key into chat.");
}
if (account.client_email !== EXPECTED_EMAIL) {
  throw new Error(`Wrong service account in GitHub secret. Expected ${EXPECTED_EMAIL}, received ${account.client_email || "no client_email"}. The JobKompass key must not be used for Homeworld.`);
}
if (!account.private_key) throw new Error("The Homeworld service-account JSON has no private_key.");

const auth = new google.auth.GoogleAuth({
  credentials: account,
  scopes: [
    "https://www.googleapis.com/auth/siteverification",
    "https://www.googleapis.com/auth/webmasters",
  ],
});
const siteVerification = google.siteVerification({ version: "v1", auth });
const webmasters = google.webmasters({ version: "v3", auth });
const statePath = ".google-site-verification.json";
let state = fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath, "utf8")) : {};

if (!state.fileName || !state.token) {
  const result = await siteVerification.webResource.getToken({
    requestBody: {
      site: { type: "SITE", identifier: SITE },
      verificationMethod: "FILE",
    },
  });
  const token = result.data.token;
  if (!token || !/^[A-Za-z0-9._-]+\.html$/.test(token)) {
    throw new Error("Google did not return a valid HTML verification filename.");
  }
  const fileContents = `google-site-verification: ${token}\n`;
  fs.writeFileSync(token, fileContents);
  state = { fileName: token, token, verified: false };
  fs.writeFileSync(statePath, JSON.stringify(state, null, 2) + "\n");
  console.log(`Created Google's verification file ${token}. It will be published by the connected Cloudflare Pages deployment; the next scheduled run will verify it.`);
  setOutput("verified", "false");
  process.exit(0);
}

const publicUrl = new URL(state.fileName, SITE).toString();
const response = await fetch(publicUrl, { cache: "no-store" });
if (!response.ok) {
  console.log(`Verification file is not live yet (HTTP ${response.status}): ${publicUrl}`);
  setOutput("verified", "false");
  process.exit(0);
}
const liveContents = (await response.text()).trim();
const expectedContents = `google-site-verification: ${state.token}`;
if (liveContents !== expectedContents) {
  throw new Error("The published Google verification file does not match the generated token.");
}

const existing = await siteVerification.webResource.list();
const resource = (existing.data.items || []).find(item =>
  item.site?.type === "SITE" && item.site?.identifier === SITE
);
if (!resource || !(resource.owners || []).includes(EXPECTED_EMAIL)) {
  await siteVerification.webResource.insert({
    verificationMethod: "FILE",
    requestBody: { site: { type: "SITE", identifier: SITE } },
  });
}
await webmasters.sites.add({ siteUrl: SITE });
const properties = await webmasters.sites.list();
const property = (properties.data.siteEntry || []).find(item => item.siteUrl === SITE);
if (!property || property.permissionLevel !== "siteOwner") {
  throw new Error("Google did not confirm siteOwner access for the Homeworld Search Console property.");
}

state.verified = true;
state.verifiedAt = new Date().toISOString();
state.owner = EXPECTED_EMAIL;
fs.writeFileSync(statePath, JSON.stringify(state, null, 2) + "\n");
console.log(`Verified as site owner and registered Search Console property: ${SITE}`);
setOutput("verified", "true");

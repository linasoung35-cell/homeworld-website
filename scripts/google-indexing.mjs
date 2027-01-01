// Validate the live Homeworld sitemap and published job pages without using Google APIs.
const SITE = "https://homeworld-jobs.pages.dev";

const sitemapResponse = await fetch(SITE + "/sitemap.xml", {
  headers: { accept: "application/xml" }
});
if (!sitemapResponse.ok) {
  throw new Error(\`Homeworld sitemap returned HTTP \${sitemapResponse.status}\`);
}
const sitemap = await sitemapResponse.text();
if (!sitemap.includes("<urlset") || !sitemap.includes("</urlset>")) {
  throw new Error("Homeworld sitemap is not a complete XML urlset");
}

const countMatch = sitemap.match(/<!--\s*approved-job-count:(\d+)\s*-->/);
if (!countMatch) {
  throw new Error("Sitemap is missing its approved-job-count safety marker");
}
const expectedApprovedCount = Number(countMatch[1]);

const urls = [...sitemap.matchAll(/<loc>(https:\/\/[^<]+)<\/loc>/g)]
  .map((match) => match[1].trim())
  .filter((url) => {
    if (!url.startsWith(SITE + "/stellenangebot/")) return false;
    const path = new URL(url).pathname;
    return /^\/stellenangebot\/(?:[1-9]\d*|online-angebotsbetreuung|verkaufsbetreuung-flexibel)$/.test(path);
  });

const numericCount = urls.filter((url) =>
  /^\/stellenangebot\/[1-9]\d*$/.test(new URL(url).pathname)
).length;

if (numericCount !== expectedApprovedCount) {
  throw new Error(\`Sitemap safety check failed: expected \${expectedApprovedCount} approved job URLs but found \${numericCount}\`);
}
if (!urls.some((url) => url.endsWith("/online-angebotsbetreuung")) ||
    !urls.some((url) => url.endsWith("/verkaufsbetreuung-flexibel"))) {
  throw new Error("Sitemap is missing one or more fixed Homeworld job pages");
}

const checked = [];
for (const url of [...new Set(urls)]) {
  const response = await fetch(url, { headers: { accept: "text/html" } });
  if (!response.ok) {
    throw new Error(\`Published job page returned HTTP \${response.status}: \${url}\`);
  }
  const html = await response.text();
  if (!/<html[\s>]/i.test(html)) {
    throw new Error(\`Published job page did not return HTML: \${url}\`);
  }
  checked.push(url);
}

console.log(\`Homeworld sitemap check complete: \${expectedApprovedCount} approved listings; \${checked.length} job pages returned HTTP 200. No Google API was used and no API notifications were sent.\`);

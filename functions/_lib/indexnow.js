const INDEXNOW_KEY = "a8e5e845b4f4aabb87732a2442afb50a";
const SITE = "https://homeworld-jobs.pages.dev";

export async function notifyIndexNow(urls) {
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
}

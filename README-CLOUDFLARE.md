# HOMEWORLD JOBS – Cloudflare Pages

The production branch is `main` and is connected to the Cloudflare Pages project `homeworld-jobs`.

## Cloudflare configuration required

1. Create a D1 database named `homeworld-jobs-db`.
2. In the Pages project `homeworld-jobs`, add a D1 database binding named `DB` and select that database.
3. Run the SQL in `migrations/0001_init.sql` in the D1 database console.
4. Add encrypted Production secrets/variables named `ADMIN_PASSWORD` and `SESSION_SECRET`. Use a strong private admin password and a separate long random session secret. Never commit either value to Git.
5. Redeploy after saving the binding and secrets.

## Routes

- `/` – public job search, free job submission, and aggregate page-view counter
- `/stellenangebot/{id}` – public job detail page with JobPosting structured data
- `/admin.html` – protected admin login and moderation
- `/api/jobs` – public approved jobs and pending job submissions
- `/api/admin/login` – admin login/logout
- `/api/admin/jobs` – protected moderation API
- `/api/visitor-count` – aggregate page-view counter (uses the D1 `site_stats` table)
- `/sitemap.xml` – dynamic sitemap of approved listings

## Important

- No Netlify services or paid build tools are required.
- The previous HOMEWORLD shop version is preserved on branch `homeworld-shop-backup-2026-12-02`.
- The D1 binding, migration, and encrypted secrets must be configured in Cloudflare before dynamic portal features work.
- The legal pages currently contain inherited draft operator/contact details. Verify all operator, address, register, tax, and contact information, and have the privacy notice checked against the actual configuration before public launch.
- Application contact is passed to the employer via the published email address or external application URL; this project does not collect applicant CVs or send email notifications.

## Google Indexing API

- Add the encrypted Production secret `GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON` in Cloudflare Pages. Its value must be the complete JSON key file for the `homeworld-indexing` service account; never commit the JSON key to Git.
- Add `homeworld-indexing@homeworld-jobs.iam.gserviceaccount.com` as an owner of the verified `https://homeworld-jobs.pages.dev/` Search Console property.
- Redeploy after configuring the secret. Approved job URLs are then submitted to Google and IndexNow when approved, updated, or deleted. Google submission requests recrawling and does not guarantee indexing.

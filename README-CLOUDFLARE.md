# HOMEWORLD JOBS – Cloudflare Pages

This branch is prepared for Cloudflare Pages. The existing `main` branch and current HOMEWORLD site are unchanged.

## Before deployment

1. Create a Cloudflare Pages project from GitHub repository `linasoung35-cell/homeworld-website`.
2. Select branch `homeworld-jobs-cloudflare` as the production branch.
3. Build command: leave empty. Build output directory: `.`.
4. Create a new D1 database named `homeworld-jobs-db`.
5. In Pages > Settings > Functions, add a D1 binding named `DB` and select that database.
6. Open the D1 database SQL console and run the contents of `migrations/0001_init.sql`.
7. Add encrypted Pages environment variables `ADMIN_PASSWORD` and `SESSION_SECRET` (use a long random secret for SESSION_SECRET). Add them to Production and Preview.
8. Redeploy after saving the D1 binding and secrets.

## Routes

- `/` – public job search and free job submission
- `/stellenangebot/{id}` – public job detail page with JobPosting structured data
- `/admin.html` – protected admin login and moderation
- `/api/jobs` – public approved jobs and pending job submissions
- `/api/admin/login` – admin login/logout
- `/api/admin/jobs` – protected moderation API
- `/sitemap.xml` – dynamic sitemap of approved listings

## Important

- No Netlify services or Netlify credits are required by this branch.
- The existing production branch `main` has not been changed.
- The D1 binding, database migration and encrypted secrets must be configured in Cloudflare before API features work.
- The legal pages are drafts copied/adapted from the existing HOMEWORLD details. Verify the legal operator information and privacy details before public launch.
- Application contact is passed to the employer via the published email address or external application URL; this project does not collect applicant CVs or send email notifications.

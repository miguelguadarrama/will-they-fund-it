# Will They Fund It?

This app helps small NGOs and community groups check whether a climate, food or water idea could fit an international fund. Explain each result in plain language, link to the fund’s own rules and make uncertainty clear. A match is a first check, never a promise of funding.

## Working on the checker

- **Routes and UI.** English uses `/`, `/add-fund` and `/privacy`. The routes in `app/(english)/` and `app/[lang]/` share `app/_home.tsx`, `app/_add-fund.tsx`, `app/_privacy.tsx` and `app/_layout.tsx`. Make shared changes there or in `components/`. Give a new static page a `revalidate`, as in `app/(english)/privacy/page.tsx`, or Amplify can refuse the deploy.
- **Matching.** The AI model judges the full text, not a summary of it. `lib/ai-summary.ts` reads the idea once, then `lib/ai-assessment.ts` compares the full text with each fund's published rules in a separate call. The model reports findings. Code looks up place and applicant type, checks that every quote is in the applicant's text and works out the result. Don't ask the model for an overall verdict, and never let an unquoted claim count as met.
- **Fallback.** If a fund can't be checked by the model, `lib/read-idea.ts` and `lib/check.ts` give a basic keyword check, labelled as such. Keep it working.
- **Progress.** `checkIdea` streams each part as it finishes. In the browser, wait for streamed parts with `settled` from `lib/settled.ts`. Calling `.catch()` on one returns undefined, which silently turns every result into the fallback.
- **Privacy.** Parse uploads in the browser. Only send up to `MAX_IDEA_LENGTH` characters of extracted text to the server. `idea_checks` keeps that text and its results until `expires_at`, never the file. Filter every query on it by the browser’s hashed code, and never show a row past `expires_at`. `check_stats` is kept for good, so never add anything from the idea or browser to it. If what is kept changes, update the privacy text in all six languages. Never log proposal text or model replies. Use fictional ideas in tests.
- **Backend access.** The public key can read listed funds only. Validate inputs in server actions and keep quota claims, saved ideas, run records and fund submissions in `lib/backend-writes.ts`. Reserve a slot before each Bedrock call and avoid automatic retries.

## Changing fund rules or translations

- Add a new SQL migration in `migrations/` and leave applied migrations unchanged. Cite the fund’s published source for each rule, update `last_checked` when you verify it and record unresolved questions in `review_note`. See [Add or update a fund](README.md#add-or-update-a-fund).
- Themes and criteria can carry `guidance`: a short paraphrase of what the fund says it looks for, with its source. The model judges against it, so write it only from a page you have read.
- Keep the tagged `funds` fetch in `lib/funds.ts`. If the list is empty or a fund fails validation, let the refresh fail so the last good page stays available.
- Update all six dictionaries in `lib/i18n/` when changing UI text. Preserve placeholders, emphasis markers and sample order. Fund guidance uses the exact English text as the key in `lib/i18n/funds.json`.
- `tests/fixtures/funds.json` is a historical snapshot for `tests/samples.test.ts`. Verify fund data changes against the local database with `pnpm test:amplify`.

## Local development and checks

Use Node.js 24+ and pnpm 12.30.1. Install with `pnpm install --frozen-lockfile`. With Docker and AWS CLI v2 installed, run `aws amplifygen3 local run` to start the database and app. Running `pnpm dev` alone leaves the home page without its backend. Leave `BEDROCK_REGION` unset to exercise the fallback without inference charges.

Run `pnpm lint`, `pnpm typecheck` and `pnpm test` before submitting changes. These CI checks run without Docker or AWS. See [Run it](README.md#run-it) for the additional checks and their setup.

| Change | Additional check |
| --- | --- |
| Pages, components, styles or translations | `pnpm test:a11y` with Chromium and `APP_URL` set to the running local app |
| Database or fund data | `pnpm test:amplify` with the local backend running |
| AI instructions, model or fund guidance | `RUNS=3 pnpm test:ai` with the local backend running. It calls Bedrock and is billed |
| Dependencies or build settings | `pnpm build` with the local backend URL and publishable key exported |

Merging doesn't deploy. Production deploys only when a GitHub release is published, so leave publishing one to the maintainer unless they ask. See [Release a new version](README.md#release-a-new-version).

Use a pull request for changes to `main`. Follow [CONTRIBUTING.md](CONTRIBUTING.md) for commit and PR titles, and report any checks you couldn’t run.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

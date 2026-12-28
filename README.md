# Will They Fund It?

**Try it at [willthey.fund](https://willthey.fund).** Free, no account.

A free web app where people describe a climate, food or water idea in their own words and see which major international funds could support it, which won't, and why. It's made for small NGOs and community groups that want a first check before spending months on a proposal.

## Try it in a minute

Choose **Hardier crops, Nepal** and click **Check my idea**. Watch it read the idea and compare it with all six funds. Compare the national route for GEF Small Grants with the partner route for the Adaptation Fund. Open the sources. GAFSP's last call is closed, so it stays out of the suggested alternatives.

Now choose **Start again** and try **Youth theatre, Peru**. The checker explains why none of the six fit. It won't suggest a climate claim to get around the rules.

The [four sample ideas](lib/i18n/en.json) and [expected keyword results](tests/samples.test.ts) cover these cases, school rainwater tanks in Kenya and mangrove restoration in Fiji. These are examples, not evidence of funding success.

## How it works

- **Type an idea**, or **upload a document**. Both go straight to the check.
- **Follow the progress.** The page shows when the idea has been read and ticks off each fund as its answer arrives.
- **Read the results.** Use “Edit your idea” to change the text and check again.

The overview lists direct fits first, followed by partner fits, uncertain matches, closed calls and non-matches. Select a fund to jump to its details. Direct and partner fits start expanded. Each result explains who can apply, what is met, unclear or missing, and links to the sources.

The AI model judges the full text against what each fund publishes. The check has three steps.

1. **One reading of the idea.** It notes the problem, its cause, the planned work and whether the text links them to climate. Every fund is judged on the same reading.
2. **One comparison for each fund.** The model gets the full text, that reading, and the fund's rules and guidance. For the fund's purpose and each criterion it gives a finding, a reason and, where available, a quote from the applicant's text.
3. **Checks in code.** [The app](lib/check.ts) looks up the country and applicant type in the fund's rules. It [checks each quote](lib/ai-assessment.ts) against the original text. A “met” without a genuine quote becomes “unclear”. The overall result is worked out from the findings, using the same eligibility rules as the basic check.

The AI can still misjudge an idea, and results can vary between checks. Each result shows its reasons, quotes and sources so people can judge for themselves. African Water Facility and World Food Programme have less published detail to compare against, because we couldn't open all their pages. A possible match still needs a check against the current call and local requirements. A delivery partnership with WFP means helping deliver its programme.

The fund directory is a dated snapshot. It does not track calls live. A review note flags any source we could not verify directly.

Funds can ask to be added at `/add-fund`. Nothing is listed until a person has reviewed it.

## Languages and accessibility

The app follows your device’s appearance by default. Use the half-filled circle beside the globe to choose **Light**, **[Dark](docs/dark-theme.png)** or **System**. The browser remembers your choice. Switching themes keeps your draft intact.

Use the globe in the header on any page. The original URLs `/`, `/add-fund` and `/privacy` stay in English. Arabic (`/ar`), Simplified Chinese (`/zh`), French (`/fr`), Russian (`/ru`) and Spanish (`/es`) each have matching pages, for example `/es/add-fund`. Bookmark the URL to return in that language. Switching opens a fresh page and warns before discarding entries. Drafts stay in memory.

Next.js pre-renders each language with its own document language, direction and metadata. The server loads [typed dictionaries](lib/i18n/server.ts) and passes only the current page’s messages to interactive components. No locale redirects, cookies or translation requests are needed. The browser uses `Intl` for country labels, lists, dates and numbers. The model is asked to write its reasons in the selected language. Country values, organization codes and eligibility rules stay the same across languages.

To add a language, register its code and native name in [the language list](lib/i18n/index.ts) and its import in [the server loader](lib/i18n/server.ts). Copy [the English dictionary](lib/i18n/en.json), translate the text and adapt the local reader patterns. Preserve placeholders, the asterisks around emphasized phrases and the order of the examples. Add the corresponding entries to [the fund translations](lib/i18n/funds.json). Run the tests below.

## Design choices

**The home page is static and refreshes itself.** The fund list comes from the `funds` table. The page is built once and served from the CDN, so visits don't query the database.

- Once a day at most, a visit makes Next.js rebuild the page in the background ([Incremental Static Regeneration](https://nextjs.org/docs/app/guides/incremental-static-regeneration)). That visitor still gets the ready-made page straight away.
- The query is tagged `funds`, so one command publishes a change early, without a deploy.
- If the database is down, the list comes back empty or a fund is incomplete, the refresh fails and the last good page stays up. The same problem during a deploy fails the build.
- It uses a tagged `fetch`, not the newer `use cache`. On Amplify, `use cache` would keep a second copy in each server's memory, where Amplify's `cache revalidate` command can't clear it.

**The AI has a daily limit and a stand-in.** Amazon Nova 2 Lite on Amazon Bedrock checks each idea, including ideas that aren't in English. A check of six funds makes seven calls and costs about two US cents.

- A single atomic database statement reserves a slot before inference. Each backend allows 1,400 calls per UTC day, about 200 full checks, shared by all visitors. A failed call still uses a slot. Each call is limited to 6,000 characters of the idea plus instructions and fund rules, a fixed output limit and one SDK attempt. Preview and production have separate counters.
- The server sets a 15-second abort signal for each call. If the quota check fails, the model is unavailable or an answer is incomplete, the page gives a basic keyword check in the browser and labels it. If only one fund's answer fails, only that fund gets the basic check.
- The model fills in a structured form, and the reply is checked before use. Only themes, countries, organisation types and findings the app knows get through.
- Application logs record outcomes and token counts without proposal text or model replies. Before using real proposals, check your AWS account’s model invocation logging and retention settings.

**Documents are opened in the browser.** The checker sends up to the first 6,000 characters of a PDF, Word, text or Markdown file to the AI model. That text stays in page memory so people can edit it. The original file stays on the device and is never saved. The PDF reader (about 550 KB compressed) loads only when someone checks a PDF and runs in a worker so the page stays responsive.

**Ideas are saved for a limited time.** The server keeps each idea’s text (up to 6,000 characters) and results in the private `idea_checks` table, so people can come back to them under “Your ideas”.

- There are no accounts. A random code in a host-only, Secure, HttpOnly cookie is the only key to this browser’s ideas. The table holds only its hash. The first check or history visit moves an older localStorage code into the cookie after confirming it came back. If cookies are blocked, the check works but the idea isn’t saved.
- `RETENTION_DAYS` in [lib/copy.ts](lib/copy.ts) sets the period and the number in the privacy text. Each row keeps its own `expires_at`, so a change doesn’t affect ideas already saved.
- The app hides expired ideas. [A script](scripts/delete-expired-ideas.sh) that runs on a schedule deletes them.
- At most about 500 ideas from the same UTC day are kept at once, to protect storage. Once results are ready, the browser calls a short-lived Next.js Server Action to save the check and shows whether it succeeded. Cancelling before results skips the save. Calls already in progress may finish and are still counted.

**Runs are recorded for good.** Each check adds a row to `check_stats`: duration, model, tokens, estimated cost and the outcome for each fund. It has nothing from the idea or the browser, and the server can’t change or delete rows. At most about 10,000 runs are recorded per UTC day, to protect storage. The cost comes from the model’s price in `ai_models` at the time of the run.

**Database access follows the task.** The publishable key can read only listed funds through row level security. Public server actions validate each request. A few [server-only operations](lib/backend-writes.ts) sign the quota claim, saved ideas, run records and fund submissions with AWS SigV4. They use the Amplify environment role when deployed and the SDK's local credentials with Docker. The service role bypasses row level security, so these operations use fixed table and function names and never accept arbitrary columns.

## Run it

You need Node.js 24 or later and pnpm 12.30.1.

```bash
pnpm install --frozen-lockfile
aws amplifygen3 local run   # starts the database, applies migrations and runs the app
```

This needs Docker and the latest AWS CLI v2, but no AWS account. The command prints the app's address. Plain `pnpm dev` isn't enough, because the home page reads its funds from the database.

Docker supplies the Amplify backend. **Bedrock is a separate, optional cloud service.** Leave `BEDROCK_REGION` unset to try the full checker without inference charges. To enable live inference, sign in with `aws login`, set these values in `.env.local` and restart the app. The global profile may route text to another country. Calls are billed to your AWS account.

```bash
BEDROCK_REGION=ap-southeast-2
BEDROCK_MODEL_ID=global.amazon.nova-2-lite-v1:0
```

These checks don't need the database or AWS:

```bash
pnpm test        # sample ideas, matching rules and document reading
pnpm typecheck
pnpm lint
```

For browser accessibility checks, start the local app, then run these commands in another terminal.

```bash
pnpm exec playwright-core install chromium --only-shell  # once
APP_URL=http://localhost:3000 pnpm test:a11y             # use the local app's port
```

The test runs axe in Chromium in all six languages, follows keyboard focus through the checker and dialogs,
and checks for horizontal scrolling at narrow widths and with enlarged, spaced text.
It blocks the AI request and uses an incomplete fund form to exercise validation without saving a listing.
Also try the flow with a screen reader to check how the prompts, errors and results sound.

To test saved ideas, start the local app with `BEDROCK_REGION='' aws amplifygen3 local run` (an empty
value overrides `.env.local`), then run `APP_URL=http://localhost:3000 pnpm test:history` with its port.
This suite submits fictional ideas, so enabling Bedrock would incur charges. It checks migration,
browser isolation, cancellation, failed saves, blocked cookies and deletion across tabs.

With the Docker stack running, use a second terminal for integration checks and a production build. The local tests check public reads, private access restrictions and the daily limit in a rolled-back transaction. They never call Bedrock.

```bash
pnpm test:amplify
aws amplifygen3 local db lint --level error --fail-on error

# Next.js needs the local backend settings at build time.
# The build clears the fetch cache so newly applied fund rules are included.
export AMPLIFY_BACKEND_URL="$(aws amplifygen3 local status --query data.endpoint --output text)"
export AMPLIFY_BACKEND_PUBLISHABLE_KEY="$(aws amplifygen3 local status --query data.publishable_key --output text)"
pnpm build
```

To test the AI's judgement, run the live cases with the Docker stack running and an AWS sign-in. They call Bedrock and are billed. `RUNS=3` repeats each fictional idea to show how steady the answers are. With six funds and nine cases this makes up to 189 billed calls. Each attempt uses one slot from the local daily quota. The test reports failures without printing proposals or model replies.

```bash
RUNS=3 pnpm test:ai
```

## Add or update a fund

Each fund is one row in the `funds` table. Keep the published name and links as supplied. Add translations for new guidance to [funds.json](lib/i18n/funds.json), keyed by the exact English text. Until the translations are deployed, new or changed wording appears in English so a correction can take effect immediately.

1. Run `aws amplifygen3 local migration create --description "add river fund"`.
2. Insert or update the fund in the new migration. [The funds migration](migrations/20261227031707_create_funds_table.sql) has six examples. Leave applied migrations unchanged.
3. Run `aws amplifygen3 local migration apply` and `pnpm test:amplify`. Check the example results. After the change is merged, [deploy it to preview, then release it](#release-a-new-version). Deployment applies the migrations before rebuilding the page.

To refresh a published correction early, use `aws amplifygen3 cache revalidate --tag funds --env preview` for the preview environment.

- Every rule needs a link to the published page it came from.
- Add `guidance` to a theme or criterion to tell the AI what the fund looks for. Paraphrase a page you have read and link to it.
- Set `themes.otherPurposes` to `true` if a fund also supports aims outside the three directory themes. Otherwise a fund whose only main theme is climate requires a climate link.
- Update `last_checked` whenever you check the sources again.
- Use `review_note` for anything you couldn't confirm. The app shows it with the result.
- A new fund stays hidden until `listed` is `true`.

## Review funds that ask to be added

Submissions are saved in the `fund_submissions` table. Only the server saves validated submissions. The public key has no access to the table. Treat submitted links as untrusted. To see new ones locally, run the following query.

```bash
aws amplifygen3 local db query "select id, name, created_at from fund_submissions where status = 'new' order by created_at"
```

For the deployed app, use `aws amplifygen3 db query "..." --env production`.

To list a fund, read the rules it links to, add it to the `funds` table, then set the submission's `status` to `listed` (or `declined`).

## See how the checker is used

```bash
aws amplifygen3 local db query "select created_at::date as day, count(*) as checks, round(avg(duration_ms)) as avg_ms, sum(input_tokens) as input_tokens, sum(output_tokens) as output_tokens, sum(cost_usd) as cost_usd from check_stats group by 1 order by 1"
aws amplifygen3 local db query "select r->>'fund' as fund, r->>'outcome' as outcome, count(*) from check_stats, jsonb_array_elements(results) r group by 1, 2 order by 1, 2"
```

For the deployed app, use `aws amplifygen3 db query "..." --env production`. `ai_calls` below one more than the number of funds means some calls failed, so the tokens and cost are too low. Never copy text from `idea_checks` into issues, tests or logs.

To use another model, add it to `ai_models` with its price, date and source in a new migration, then set `BEDROCK_MODEL_ID`. A model that isn’t listed is added without a price, and its runs have no cost. Check that model’s privacy terms too, and update “How AWS handles your text” on the privacy page and `AI_PRIVACY_URL` in [lib/copy.ts](lib/copy.ts) if they differ.

## Repository layout

| Path | What it holds |
| --- | --- |
| `migrations/` | The database tables, access rules and first six funds |
| `lib/funds.ts` | Reads the funds and sets how often pages refresh |
| `lib/fund-pack.ts` | Refuses a fund with a missing rule or source |
| `lib/read-document.ts` | Gets the text out of an uploaded document |
| `app/actions.ts` | Calls the AI model on the server, within the daily limit |
| `lib/ai-summary.ts` | The shared reading of the idea |
| `lib/ai-assessment.ts` | Compares the full text with each fund, checks the quotes and works out the result |
| `lib/saved-check.ts` | Puts together what is saved about a check, and reopens it |
| `lib/browser-code.ts` | The random code that connects a browser with its saved ideas |
| `lib/run-check.ts` | Runs a check from the browser and reports its progress |
| `lib/read-idea.ts` | The key-word reader used when the AI isn't available |
| `lib/check.ts` | Builds each fund's result, including the basic check without AI |
| `lib/submission.ts` | Checks the details a fund sends |
| `app/add-fund/` | The form for funds, and the action that saves it |
| `scripts/delete-expired-ideas.sh` | Deletes ideas past their promised date. Runs on a schedule |
| `components/` | The three steps (composer, progress, results) and the fund form |
| `amplify.jsonc` | AWS Amplify Gen 3 build and backend settings |

## Deploy on AWS Amplify

The app is set up for Amplify Gen 3 with the [Agent Toolkit for AWS](https://github.com/aws/agent-toolkit-for-aws). See the [build and verification record](docs/amplify.md) for the installed skill, its use and local test coverage.

For a new app, use the latest AWS CLI v2. Check that your account can use the [Nova 2 Lite profile](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-nova-2-lite.html) in your chosen Region. The following commands connect only preview. Skip the Bedrock integration for keyword-only operation.

```bash
aws login
aws amplifygen3 app list
aws amplifygen3 create
REGION=ap-southeast-2
PROFILE_ARN="$(aws bedrock get-inference-profile --region "$REGION" \
  --inference-profile-identifier global.amazon.nova-2-lite-v1:0 \
  --query inferenceProfileArn --output text)"
aws amplifygen3 integration connect bedrock --name fund_ai --env preview --arn "$PROFILE_ARN"
aws amplifygen3 integration get --name fund_ai
aws amplifygen3 deploy --env preview
```

The [Amplify integration](https://docs.aws.amazon.com/amplify/latest/userguide/integrations-amazon-bedrock.html) scopes access to the selected profile and its underlying models. It supplies `BEDROCK_REGION` and `BEDROCK_MODEL_ID` to server code. Keep credentials out of the repository and browser.

Open the URL printed by the CLI in a signed-out window. Check a sample, verify the server logs show token usage and confirm that the keyword fallback notice is absent. Try a PDF and check the source links. Once preview passes, connect the existing integration with `aws amplifygen3 integration connect --name fund_ai --env production` if using Bedrock, then run `aws amplifygen3 deploy --env production`.

**Cost and availability.** Public environments can generate inference charges. Monitor each backend's `ai_calls` counter, model usage and Amplify Basic allowances during judging. The counter limits attempts, not dollars. A single visitor can use up the shared allowance. Bedrock is billed separately from Amplify.

**Visitor statistics.** Production uses [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/), which is free and doesn’t use cookies. The script and its Content Security Policy entries are added only when `CLOUDFLARE_ANALYTICS_TOKEN` is set, so local, preview and copied apps aren’t counted. The token is visible in the page, so it isn’t a secret. If you change what is collected, update the [privacy page](app/_privacy.tsx) too. To count visits to your own copy, add your site in Cloudflare, run `aws amplifygen3 var set CLOUDFLARE_ANALYTICS_TOKEN <token> --env production` and deploy.

### Release a new version

Merging to `main` doesn't deploy. The [deploy workflow](.github/workflows/deploy.yml) runs the pull request checks, then Amplify applies any new migrations and builds the app.

1. **Deploy `main` to preview.** On GitHub, open **Actions > Deploy > Run workflow**, or run `gh workflow run deploy.yml --ref main`. Check the preview site, especially after a migration.
2. **Publish a release.** Use a new tag on `main` in the form `v1.2.3`, for example `gh release create v1.2.3 --target main --generate-notes`. Publishing it deploys that commit to production. Drafts and pre-releases don't deploy.

If a release breaks the site, run `aws amplifygen3 rollback --env production`. This brings back the previous build but doesn't undo migrations, so keep each migration compatible with the version already live. Before a risky one, save a copy outside the repository with `aws amplifygen3 db dump --env production --output-file <file>`. Release tags can't be moved or deleted. To fix a bad release, publish a new one.

Builds share the Basic plan's monthly compute allowance with the live site, so deploy when there is something to check or release.

<details>
<summary>Set up the workflow for your own copy</summary>

1. In AWS IAM, add the identity provider `token.actions.githubusercontent.com` with the audience `sts.amazonaws.com`.
2. Create one role for each Amplify environment. Trust only that GitHub environment in the `sub` condition. `gh api repos/<owner>/<repo>/actions/oidc/customization/sub` shows the prefix your repository uses, followed by `:environment:preview` or `:environment:production`.
3. Allow `amplifygen3:CreateSourceUpload` on `*`, `GetApp` on the app, `CreateDeployment`, `GetEnvironment`, `ListAliases`, `ListBranches` and `ListDeploymentsForEnvironment` on the environment, and `GetDeployment`, `GetAlias` and `GetBranch` on the resources under it.
4. In GitHub, create the environments `preview` (branch `main` only) and `production` (tags `v*` only). Give each the secret `AWS_DEPLOY_ROLE_ARN` and the variable `SITE_URL`.
5. Change `aws-region` in the workflow if your app is in another Region.

The roles have no database access, so `deploy` may warn that its security lint did not run. Run `aws amplifygen3 local db lint` before you merge a migration.

</details>

## Independence

This app is not connected to or endorsed by any fund. Results are an initial check, not an official assessment or a funding decision.

## License

The code is available under the [MIT License](LICENSE). Third-party dependencies and linked fund materials remain subject to their own terms.

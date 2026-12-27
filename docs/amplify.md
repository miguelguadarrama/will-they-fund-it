# Building Will They Fund It? with the Amplify skill

The app was built on 27 December 2026 with two coding assistants, Claude Code and Codex. Both used the Amplify skill from the [Agent Toolkit for AWS](https://github.com/aws/agent-toolkit-for-aws). This record comes from their session logs. Times are Korea Standard Time (UTC+9).

## Installation

| Assistant | How the skill was installed | SHA-256 of the Amplify `SKILL.md` file |
| --- | --- | --- |
| Claude Code | Plugin `aws-core` 1.4.0, installed for this project at 11:01. [Repository settings](../.claude/settings.json) enable it. | `38837c007b7da897c8f87b6e5fddc9a0ae2149aeace2c375c3843be6e60ed1cd` |
| Codex | `aws-amplify` in the user's skills directory, installed at 13:26 | `14ff3d0279a0b3cd783ef6f13881cd97fbfe05a9ff7fe2bf0679a6974cfff551` |

To install the same plugin in Claude Code, run `claude plugin install aws-core@claude-plugins-official --scope project`.

## How the skill was used

The skill was installed before any app code was written. The first session read its files straight from the new plugin. Later Claude Code sessions loaded it by name six times.

| Time | Assistant | Guides used | Result |
| --- | --- | --- | --- |
| 11:01 | Claude Code | Getting started, app settings, AWS integrations, deployment | [Amplify configuration](../amplify.jsonc) and the first version of the app |
| 11:35 | Claude Code | Backend setup, local stack, migrations, grants and row level security | Local Postgres backend and the [fund submissions table](../migrations/20261227023807_create_fund_submissions.sql) |
| 12:13 | Claude Code | Database clients, caching, migrations | The [funds table](../migrations/20261227031707_create_funds_table.sql) and a home page that refreshes daily from it |
| 13:22 | Claude Code | Integrations, server actions, access policies, firewall | [Bedrock calls](../app/actions.ts) on the server and a [daily limit](../migrations/20261227042536_limit_ai_calls.sql) kept in Postgres |
| 14:23 | Codex | AWS integrations, with the Amazon Bedrock skill | A review of database access, described below |
| 15:29 | Claude Code | Environments, deployment, domains | The Amplify app, its Bedrock integration, the first preview and production deployments, and the willthey.fund domain |
| 19:46 | Claude Code | Backend and app deployment | A preview deployment of the six languages |
| 20:32 | Claude Code | Git, CI/CD, rollback, environments | The [deploy workflow](../.github/workflows/deploy.yml), which signs in to AWS without stored keys. The first release followed at 20:46. |
| 21:38 | Codex | Local stack, migrations | A [correction to a fund's rules](../migrations/20261227124026_recognise_other_gef_environmental_aims.sql), applied and tested locally |

## What the review changed

- The publishable key originally allowed direct submissions and quota claims. A [new migration](../migrations/20261227052443_restrict_writes_to_server_actions.sql) removes those permissions. [Server actions](../lib/backend-writes.ts) now sign the two writes. The public directory still uses the publishable key and row level security.
- The [Bedrock action](../app/actions.ts) reads the profile ID supplied by a pinned integration. Each inference attempt must reserve a slot in Postgres first. When the database cannot grant a slot, the browser still offers a check.
- The [build configuration](../amplify.jsonc) pins the Next.js adapter used for local verification. The home page is prerendered with a one-day revalidation interval.

## Local verification

These checks used AWS CLI 2.44.8, Docker, Node.js 24.22.2, pnpm 12.30.1 and the Amplify Next.js adapter 1.1.1. The [README](../README.md#run-it) includes the commands to repeat the automated checks.

| Check | Observed result |
| --- | --- |
| Amplify local stack | Nine migrations applied. Six public funds. Anonymous reads of both private tables and anonymous quota claims returned HTTP 401. |
| Quota | The limit is 1,400 AI calls a day. A signed claim succeeded. A transaction starting at 1,399 accepted one claim, refused the next and rolled back. |
| Database lint | No errors. The two private tables intentionally have no anonymous or authenticated grants. |
| Amplify build | The adapter generated the hosting manifest, static files and Node.js compute bundle. |
| Chromium | In the first version, desktop typing, fund selection, Back and Forward, restart, mobile PDF consent and extraction, draft preservation and a synthetic fund submission passed. The test submission was removed. |

The Chromium check used a local HTTP/2 stand-in for Bedrock with synthetic data. It exercised the SDK request, a complete reply and a truncated reply. These local checks did not call the live model.

## Deployment checks

The first version was deployed to preview, then to production at [willthey.fund](https://willthey.fund). The same browser checks ran against both environments.

| Check | Observed result |
| --- | --- |
| Typed ideas | Nepal, Peru and Spanish-language Kenya examples returned live Amazon Nova 2 Lite summaries without the keyword fallback. |
| PDF upload | Text was extracted in the browser and results for all funds appeared. |
| Fund submission | A synthetic listing was saved, then removed. |
| Public access | The publishable key read six funds. Reads of both private tables and a quota claim returned HTTP 401. |
| Quota | The four AI requests in each environment were counted. |

On the same day, after the app began comparing the full text with each fund, the Nepal example was checked again in production. The results appeared in about eight seconds, without the keyword fallback notice.

These are functional checks with a few examples, not a measure of the AI's accuracy.

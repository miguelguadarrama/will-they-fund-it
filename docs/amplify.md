# Building Will They Fund It? with the Amplify skill

## Installation record

On 27 December 2026 the development machine had the [Agent Toolkit for AWS](https://github.com/aws/agent-toolkit-for-aws) plugin `aws-core` version 1.4.0 installed. Its plugin directory included `skills/aws-amplify/SKILL.md` (version 3). [Repository settings](../.claude/settings.json) enable the plugin. The code review used the local Codex installation of `aws-amplify` version 3 and the Amazon Bedrock skill.

The following fingerprints identify the two installed skill files at review time. The files came from different installations.

| Installation | SHA-256 of the Amplify SKILL.md file |
| --- | --- |
| AWS Core plugin 1.4.0 | `38837c007b7da897c8f87b6e5fddc9a0ae2149aeace2c375c3843be6e60ed1cd` |
| Codex skills directory | `c14ff3d0279a0b3cd783ef6f13881cd97fbfe05a9ff7fe2bf0679a6974cfff551` |

## How the skill changed the app

The review followed the Amplify Gen 3 guides for migrations, server credentials and the Bedrock integration.

- The publishable key originally allowed direct submissions and quota claims. A [new migration](../migrations/20261227052443_restrict_writes_to_server_actions.sql) removes those permissions. [Server actions](../lib/backend-writes.ts) now sign the two writes. The public directory still uses the publishable key and row level security.
- The [Bedrock action](../app/actions.ts) reads the profile ID supplied by a pinned integration. Each inference attempt must reserve a slot in Postgres first. When the database cannot grant a slot, the browser still offers a check.
- The [build configuration](../amplify.jsonc) pins the Next.js adapter used for local verification. The home page is prerendered with a one-day revalidation interval.

## Local verification

The review used AWS CLI 2.44.8, Docker, Node.js 24.22.2, pnpm 12.30.1 and the Amplify Next.js adapter 1.1.1. The [README](../README.md#run-it) includes the commands to repeat the automated checks.

| Check | Observed result |
| --- | --- |
| Amplify local stack | Five migrations applied. Six public funds. Anonymous reads of both private tables and anonymous quota claims returned HTTP 401. |
| Quota | A signed claim succeeded. A transaction starting at 199 accepted one claim, refused the next and rolled back. |
| Database lint | No errors. The two private tables intentionally have no anonymous or authenticated grants. |
| Amplify build | The adapter generated the hosting manifest, static files and Node.js compute bundle. |
| Chromium | Desktop typing, fund selection, Back and Forward, restart, mobile PDF consent and extraction, draft preservation and a synthetic fund submission passed. The test submission was removed. |

The browser test used a local HTTP/2 stand-in for Bedrock with synthetic data. It exercised the SDK request, a complete reply and a truncated reply. These local checks did not call the live model.

## Deployment check

On 27 December 2026 the app was deployed to preview, then to production at [willthey.fund](https://willthey.fund). The same browser checks ran against both environments.

| Check | Observed result |
| --- | --- |
| Typed ideas | Nepal, Peru and Spanish-language Kenya examples returned live Amazon Nova 2 Lite summaries without the keyword fallback. |
| PDF upload | Text was extracted in the browser and results for all funds appeared. |
| Fund submission | A synthetic listing was saved, then removed. |
| Public access | The publishable key read six funds. Reads of both private tables and a quota claim returned HTTP 401. |
| Quota | The four AI requests in each environment were counted. |

These are functional checks with a few examples, not a measure of extraction quality.

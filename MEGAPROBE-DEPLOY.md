# MegaProbe API · deployment

## What is deployed

The static GOD EYE interface is served from the repository root. MegaProbe's optional API is a separate Cloudflare Worker named \`godeye-megaprobe-api\`.

The Worker exposes:
- \`GET /health\` — readiness and AI configuration status.
- \`GET /api/megaprobe/config\` — non-secret provider configuration.
- \`POST /api/megaprobe/scan\` — multi-source public data collection.
- \`POST /api/megaprobe/analyze\` — OpenAI Responses API synthesis with web search; protected by a bearer token.

The legacy CORS proxy route is retained only for an explicit allowlist of public API hosts. It no longer accepts arbitrary destination URLs.

## One-time GitHub setup

In repository **Settings → Secrets and variables → Actions → New repository secret**, add:

Required for Worker deployment:
1. \`CLOUDFLARE_API_TOKEN\` — Cloudflare API token with permission to edit Workers Scripts for the account.
2. \`CLOUDFLARE_ACCOUNT_ID\` — Cloudflare account ID.

Required for AI analysis:
3. \`OPENAI_API_KEY\` — OpenAI API key. It is installed as a Cloudflare Worker secret and never sent to the browser.
4. \`MEGAPROBE_ACCESS_TOKEN\` — a long random private token (at least 32 characters). The operator enters this into MegaProbe; it is stored only in the current browser session.

Optional provider secrets:
- \`OTX_API_KEY\`
- \`URLSCAN_API_KEY\`
- \`VIRUSTOTAL_API_KEY\`
- \`SHODAN_API_KEY\`
- \`OPENCORPORATES_API_KEY\`

Do not put any of these values in source files, commits, screenshots or public issue comments.

## Deploy

1. Open GitHub **Actions → Deploy MegaProbe API**.
2. Select **Run workflow**.
3. Wait for the Cloudflare deployment step to finish.
4. In Cloudflare **Workers & Pages**, open \`godeye-megaprobe-api\` and copy its \`workers.dev\` URL.
5. Open GOD EYE → **MegaProbe**. Paste the URL into **URL MegaProbe API**, enter the \`MEGAPROBE_ACCESS_TOKEN\`, and click **Проверить сервер**.

The workflow also runs automatically when \`worker.js\` or \`wrangler.toml\` changes on \`main\`.

## CORS / custom domain

The default allowed origins are:
- \`https://anime-void-app.github.io\`
- \`http://localhost:4173\`
- \`http://127.0.0.1:4173\`

If GOD EYE is served from another domain, update \`ALLOWED_ORIGINS\` in \`wrangler.toml\` to a comma-separated list of exact origins (scheme + hostname + optional port), then rerun the deploy workflow.

## Local development

Install Wrangler 4 and run:

\`\`\`bash
npm install --global wrangler@4
wrangler dev --config wrangler.toml
\`\`\`

For local AI testing, create an untracked \`.dev.vars\` file beside \`wrangler.toml\`:

\`\`\`dotenv
OPENAI_API_KEY=your_openai_api_key
MEGAPROBE_ACCESS_TOKEN=your_private_random_token
OPENAI_MODEL=gpt-6.2-astra
ALLOWED_ORIGINS=http://localhost:4173,http://127.0.0.1:4173
\`\`\`

The repository ignores \`.dev.vars\` and \`.env\` files. Never commit them.

## Honest limits

- API availability, quotas and CORS policies are controlled by each upstream provider.
- Optional providers return results only when their corresponding secret is configured.
- AI web search is a metered OpenAI API feature. Usage is billed to the configured OpenAI account.
- The Worker has bounded in-memory per-isolate rate limits. For a public multi-user production service, add Cloudflare Turnstile or a persistent rate-limit binding before distributing the endpoint broadly.
- A GitHub commit does not itself configure Cloudflare credentials. The Worker deployment workflow cannot run successfully until the required GitHub secrets are supplied.

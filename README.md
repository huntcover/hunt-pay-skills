# Hunt Cover agent skills

Repository: https://github.com/huntcover/hunt-pay-skills

Use Hunt Cover with an AI assistant. Start with a question, guide a person through setup, or build a payment integration in Sandbox. Installing skills gives the assistant instructions. Account access requires a separate authorisation.

## Choose a task

| Goal | Start here | What the agent can verify |
| --- | --- | --- |
| Can I use Hunt, and how is my money protected? | [Product guidance](skills/hunt-product-guidance/SKILL.md) | Published eligibility, payout route, fees and security controls without signing in |
| Who handles my chargeback? | [Refunds and disputes](skills/hunt-refunds-and-disputes-read/SKILL.md) | Hunt's role, the bank's decision, seller exposure and authorised status reads |
| Set up Dash, Shop, Buckets, Proof, Services, subscriptions or Team Pay | [App guidance](skills/hunt-product-guidance/SKILL.md) | Steps available to the user's role. The person reviews and confirms changes. |
| Connect an agency location | [GoHighLevel](skills/hunt-gohighlevel/SKILL.md) | Approve one location, then check a one-time USD card payment in both apps where Test checkout is enabled |
| Update my ledger or CRM after payment | [Automations](skills/hunt-automations/SKILL.md) | Match verified IDs and current state. Stop for uncertain matches. |
| Integrate my server | [REST and webhook routing](skills/hunt-overview/SKILL.md) | Sandbox writes with permission. People approve Send and Cash out in Hunt. |
| Read an Organisation from an AI client | [MCP](skills/hunt-mcp-connect/SKILL.md) | Six read-only tools after OAuth, subject to client support and scopes |

Use the [OpenAPI v1 contract](https://www.huntcover.com/developers/openapi.yaml), [developer guides](https://www.huntcover.com/developers) and [skills page](https://www.huntcover.com/developers/skills). If an API example differs from the contract, stop and report the discrepancy. Follow the published contract and confirm that the actual response agrees before continuing.

## What is included

| Skill | Use it for |
| --- | --- |
| hunt-overview | Entry point. Routes to the right skill and sets the shared rules. |
| hunt-account-setup | Helping a person set up Hunt: account, Individual or Organisation, verification, Dash, keys or MCP, Sandbox before Live. |
| hunt-accept-payments | Payment Links, hosted Checkout and payment reads in Sandbox. |
| hunt-webhooks | Verifying signed events and managing webhook endpoints. |
| hunt-send-and-withdraw | Building Send and Withdraw requests. A person approves in Hunt. |
| hunt-errors-and-retries | Error codes, idempotency, retries and rate limits. |
| hunt-mcp-connect | Connecting an AI client to the six read only Hunt tools. |
| hunt-refunds-and-disputes-read | Explaining chargebacks, seller refunds and read-only reconciliation. |
| hunt-product-guidance | Eligibility, security, pricing and guided product setup. |
| hunt-automations | Verified events, ledger updates, order matching and safe retries. |
| hunt-gohighlevel | Guided GoHighLevel (GHL) location authorisation and payment checks. |

## Set up Hunt for a person

Start with the hunt-account-setup skill. Check age, country and any state exclusions, account type, payment method and the actual payout destination first. Ask only for missing information. Stop before signup if the requested route is unavailable. The person does every step inside Hunt. The assistant never types a password, code, key or document for them.

1. Check the country: https://www.huntcover.com/supported-countries
2. Create the account: https://app.huntcover.com/signup (returning people: https://app.huntcover.com/login)
3. Choose Individual or Registered organisation when Hunt asks How will you use Hunt.
4. Verify identity with a passport, ID card or driving licence and a selfie. A registered organisation also gives its registration number and business documents.
5. Optional: set up Dash at https://app.huntcover.com/dash
6. Choose how to connect. Server code uses an API key: an Individual account makes a person key at https://app.huntcover.com/integrations, an Organisation makes an Integration key in its own Integrations screen. An AI assistant that only reads an Organisation uses MCP.
7. New Organisation keys require current business verification and the owner’s signed Hunt business services and API agreement (v2.1), even in Sandbox. Seeing the Sandbox tab is insufficient. On agreement_required, ask the owner to check verification and sign in that Organisation’s Integrations screen. Stop until Hunt accepts the agreement. An Individual Test key is exempt from that agreement, but creating a payment link still requires verified residence and an eligible payment method for the currency. For REST only, create the key in Sandbox with only the scopes the job needs. Payments need payment_links:write, payment_links:read and payments:read. Add webhooks:manage only for signed events. The person copies the key once into their server environment. It never goes into the chat.
8. Test in Sandbox. Use a harmless read within your scopes such as GET /v1/payment-links with payment_links:read. Stop unless livemode is false.
9. Go to Live only when the person says so in writing. Live needs current identity verification, may ask for the Hunt business services and API agreement, and uses a separate key and a separate webhook endpoint. Pricing is on https://www.huntcover.com/pricing. Read it there, do not quote it from memory.

## Connect the Hunt MCP server

The endpoint is https://app.huntcover.com/mcp. It is read only and connects one Organisation. The client needs remote Streamable HTTP, OAuth with PKCE S256 and MCP protocol version 2025-11-25. No key is placed in any of these settings. The person signs in to Hunt and approves the Organisation, Sandbox or Live, and the scopes.

If the Claude Code plugin supplies the server, run /mcp and choose Authenticate. For manual setup without the plugin, run this command first.

```
claude mcp add --transport http hunt-cover https://app.huntcover.com/mcp
```

A file that reads mcpServers, such as .mcp.json:

```
{"mcpServers":{"hunt-cover":{"type":"http","url":"https://app.huntcover.com/mcp"}}}
```

Codex, in ~/.codex/config.toml, then run codex mcp login hunt-cover:

```
[mcp_servers.hunt-cover]
url = "https://app.huntcover.com/mcp"
```

Installing the Claude Code plugin also adds this server definition. It connects to nothing until the person runs /mcp and signs in to Hunt. Review or remove a connection at https://app.huntcover.com/me/connected-apps.

## Have your agent install Hunt

Paste this one sentence into your AI agent. It carries no key or secret.

```
Install Hunt Cover for me by adding the skills from https://github.com/huntcover/hunt-pay-skills and connecting the MCP server https://app.huntcover.com/mcp when my account is an Organisation, then follow the hunt-account-setup skill and stop at every step I must do myself, such as signing in, verifying my identity or creating a key.
```

## Client checks

| Client | Package check | Separate account check |
| --- | --- | --- |
| Codex CLI 0.159.3 | Local marketplace and plugin install | Authenticate, confirm mode and try the requested read |
| Claude Code 2.1.278 | Local marketplace and plugin install | Use /mcp to authenticate and confirm the requested read |
| Cursor and other editors | Check the client's skill folder support | Confirm remote MCP with OAuth before setup |
| ChatGPT, Claude, Perplexity, Grok, Kimi and DeepSeek | Check client, plan and workspace support | Web search access gives no permission to load skills or access an account |

Check the [current client guide](https://www.huntcover.com/developers/agents-setup). Verify the approved Organisation and mode with hunt_get_connection and connection:read. Record successful reads separately from installation. When finished, review and remove access in [Connected apps](https://app.huntcover.com/me/connected-apps). An Individual can use guided app steps or authorised REST with a person key.

## Run the examples offline

With Node.js 24, run `node skills/hunt-automations/scripts/integrations.mjs` from the repository root. No package install, API access or provider credentials are needed. [Open the runnable examples](skills/hunt-automations/scripts/integrations.mjs) to follow checkout, ledger updates, CRM and membership decisions, disputes, failed payments, renewals, HighLevel checks and human transfer approval. All outcomes are simulated. No customer receives a message or payment.

The public production host rejects Test checkout execution and Test transfer preparation. A successful Sandbox read, created object or webhook.test does not prove a completed payment. Check a provider outcome separately in an approved Test environment. Never promote Test records to Live.

## Release notes

Version 0.4.0 targets Hunt API v1. The previous public skills revision was [cf1b98c](https://github.com/huntcover/hunt-pay-skills/commit/cf1b98cdc14bea3fea04330c719c3f2589f241f1). The eleven skills are Markdown with optional offline examples. The package checks cover the eleven skills. Review the examples before running them with Node.js 24. This update adds product guidance, automations and a guided HighLevel connection. It also distinguishes key types, payment confirmation and availability, adds payout checks, and tightens retries, webhook processing and consent checks.

Run the [evaluation prompts and synthetic scenarios](EVALUATIONS.md) before enabling any workflow. These checks do not prove a real location is connected or a particular client has authenticated.

## Safety model

- Sandbox first. Live only when the user says so in writing.
- Secrets stay with the user. The skills tell the agent to ask the user to set the key in their own environment. They never ask an agent to hold, print or log a key or a signing secret.
- A person approves every money movement. A Send or Withdraw create answers with pending human action and a link into Hunt. The person signs in to Hunt and confirms there under Hunt's normal controls. An API key cannot approve. The skills tell the agent to hand over the link and stop.
- The skills say plainly what the Hunt API cannot do instead of guessing.

## Install

Install the skills from this repository only. Do not use a copy from anywhere else.

Claude Code, in your terminal:

```
claude plugin marketplace add huntcover/hunt-pay-skills &&
claude plugin install hunt-cover@hunt-cover-plugins
```

Codex, in your terminal:

```
codex plugin marketplace add huntcover/hunt-pay-skills &&
codex plugin add hunt-cover@hunt-cover-plugins
```

If your CLI lacks plugin add, restart the app after adding the marketplace and install hunt-cover from hunt-cover-plugins in the Plugins Directory.

As a fallback, copy the skills folder of this repository into .agents/skills in your project.

Cursor, from the root folder of your project:

```
git clone https://github.com/huntcover/hunt-pay-skills.git &&
mkdir -p .cursor/skills &&
cp -R hunt-pay-skills/skills/. .cursor/skills/
```

Any client that reads agent skills from a folder: clone this repository and copy the folders inside skills into the skills folder of your project. Cursor reads .cursor/skills and .agents/skills in a project. Codex reads .agents/skills in a project.

## Trust

Use only the copy in this repository. See TRADEMARKS.md. A copy from anywhere else may have been changed.

## Report a security problem

Do not open a public issue for a security problem. Use private vulnerability reporting on this repository, or write to info@huntcover.com. See SECURITY.md.

## Licence

MIT. See LICENSE. The licence does not cover the Hunt name or logo. Copyright Hunt Financials Limited.

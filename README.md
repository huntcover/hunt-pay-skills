# Hunt Cover agent skills

Repository: https://github.com/huntcover/hunt-pay-skills

Skills that teach AI agents how to set up Hunt Cover for a person and how to integrate it for a developer: create an account and verify, accept payments, receive signed webhooks, start Send and Withdraw requests that a person approves, read refunds and chargebacks, and connect to Hunt's read only MCP server.

The Hunt OpenAPI contract is the source of truth: https://www.huntcover.com/developers/openapi.yaml. Developer guides are at https://www.huntcover.com/developers. The page for these skills is https://www.huntcover.com/developers/skills. If a skill and the contract disagree, the contract wins.

Version 0.3.0 contains no scripts. Each skill is plain text.

This repository holds only what lets AI agents install and use Hunt. Nothing else is published here.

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
| hunt-refunds-and-disputes-read | Reading refunds and chargebacks and reconciling. |

## Set up Hunt for a person

Start with the hunt-account-setup skill. It tells the assistant to ask three questions (country, Individual or Registered organisation, and how the person will connect) and then take the person through these steps. The person does every step inside Hunt. The assistant never types a password, code, key or document for them.

1. Check the country: https://www.huntcover.com/supported-countries
2. Create the account: https://app.huntcover.com/signup (returning people: https://app.huntcover.com/login)
3. Choose Individual or Registered organisation when Hunt asks How will you use Hunt.
4. Verify identity with a passport, ID card or driving licence and a selfie. A registered organisation also gives its registration number and business documents.
5. Optional: set up Dash at https://app.huntcover.com/dash
6. Choose how to connect. Server code uses an API key: an Individual account makes a person key at https://app.huntcover.com/integrations, an Organisation makes an Integration key in its own Integrations screen. An AI assistant that only reads an Organisation uses MCP.
7. Create the key in Sandbox with only the scopes the job needs. Payments need payment_links:write, payment_links:read and payments:read. Add webhooks:manage only for signed events. The person copies the key once into their server environment. It never goes into the chat.
8. Test in Sandbox. Make one harmless read, GET /v1/payment-links, and check that livemode is false.
9. Go to Live only when the person says so in writing. Live needs current identity verification, may ask for the Hunt business services and API agreement, and uses a separate key and a separate webhook endpoint. Pricing is on https://www.huntcover.com/pricing. Read it there, do not quote it from memory.

## Connect the Hunt MCP server

The endpoint is https://app.huntcover.com/mcp. It is read only and connects one Organisation. The client needs remote Streamable HTTP, OAuth with PKCE S256 and MCP protocol version 2025-11-25. No key is placed in any of these settings. The person signs in to Hunt and approves the Organisation, Sandbox or Live, and the scopes.

Claude Code, then run /mcp and choose Authenticate:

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

## Connect your tool

Every tool below connects to https://app.huntcover.com/mcp and the person signs in to Hunt in their browser. MCP connects one Organisation and is read only. An Individual account uses an API key (see Set up Hunt for a person). The current steps for each tool are at https://www.huntcover.com/developers/agents-setup. Where a tool's own documentation does not confirm a format, this list says so.

| Tool | How |
| --- | --- |
| Claude Code | claude mcp add --transport http hunt-cover https://app.huntcover.com/mcp, then /mcp and Authenticate |
| Claude Desktop and claude.ai | Customize, Connectors, + Add, Add custom connector. Skills: Customize, Skills, Upload a skill (ZIP of one skill folder) |
| Codex | mcp_servers.hunt-cover in ~/.codex/config.toml, then codex mcp login hunt-cover |
| ChatGPT on the web | chatgpt.com/plugins, plus, Add custom MCP server, OAuth, Create as a plugin |
| Cursor | .cursor/mcp.json with mcpServers. Skills in .cursor/skills |
| Lovable | Connectors, Add custom, MCP server. Works in the project chat only |
| Base44 | Account settings, Builder, MCP Connections. Builder plan or higher. Transport not documented |
| GitHub Copilot in VS Code | MCP: Add Server, HTTP. Top level key in .vscode/mcp.json is servers |
| Gemini CLI | gemini mcp add --transport http hunt-cover https://app.huntcover.com/mcp, then /mcp auth hunt-cover |
| Replit Agent | Settings, Integrations, Your integrations, Add custom, Add personal MCP server |
| Bolt | Plus, Connectors, Manage connectors, Custom MCP server, HTTP, MCP OAuth |
| v0 | Plus menu, MCPs, custom server, OAuth |
| Cline | type streamableHttp in the settings file or the Remote Servers tab |
| Zed | context_servers with a url and no Authorization header |
| Goose | Remote Extension (Streamable HTTP) |
| Open WebUI 0.6.31 or later | External Tool Servers, MCP (Streamable HTTP), OAuth 2.1 |
| LM Studio 0.3.17 or later | Edit mcp.json. Sign in cannot be confirmed |
| Windsurf, Continue, Ollama | Format or sign in cannot be confirmed from the tool's own documentation. Ollama has no MCP client in its documentation. Use the API key route with only the scopes the job needs |

Tools that read .agents/skills (Codex, Cursor, GitHub Copilot, Gemini CLI) can use the skills copied there.

## Safety model

- Sandbox first. Live only when the user says so in writing.
- Secrets stay with the user. The skills tell the agent to ask the user to set the key in their own environment. They never ask an agent to hold, print or log a key or a signing secret.
- A person approves every money movement. A Send or Withdraw create answers with pending human action and a link into Hunt. The person signs in to Hunt and confirms there under Hunt's normal controls. An API key cannot approve. The skills tell the agent to hand over the link and stop.
- The skills say plainly what the Hunt API cannot do instead of guessing.

## Install

Install the skills from this repository only. Do not use a copy from anywhere else.

Claude Code, in your terminal:

```
claude plugin marketplace add huntcover/hunt-pay-skills
claude plugin install hunt-cover@hunt-cover-plugins
```

Codex, in your terminal:

```
codex plugin marketplace add huntcover/hunt-pay-skills
```

Restart the app, open the Plugins Directory, choose hunt-cover-plugins and install hunt-cover.

As a fallback, copy the skills folder of this repository into .agents/skills in your project.

Cursor, from the root folder of your project:

```
git clone https://github.com/huntcover/hunt-pay-skills.git
mkdir -p .cursor/skills
cp -R hunt-pay-skills/skills/. .cursor/skills/
```

Any client that reads agent skills from a folder: clone this repository and copy the folders inside skills into the skills folder of your project. Cursor reads .cursor/skills and .agents/skills in a project. Codex reads .agents/skills in a project.

## Trust

Use only the copy in this repository. See TRADEMARKS.md. A copy from anywhere else may have been changed.

## Report a security problem

Do not open a public issue for a security problem. Use private vulnerability reporting on this repository, or write to info@huntcover.com. See SECURITY.md.

## Licence

MIT. See LICENSE. The licence does not cover the Hunt name or logo. Copyright Hunt Financials Limited.

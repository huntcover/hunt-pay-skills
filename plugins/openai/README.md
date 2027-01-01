# Hunt Cover

Set up a Hunt Cover account and look at what is in it from your AI assistant. It does not move money.

The assistant guides you through creating an account, choosing Individual or Registered organisation, identity verification and Dash. You do every step inside Hunt. When you connect an Organisation, six read only tools show the connection, integration status, the USD balance, payment records and webhook details.

## What is included

| Skill | Use it for |
| --- | --- |
| hunt-overview | Entry point and shared rules. |
| hunt-account-setup | Creating and setting up an account. |
| hunt-mcp-connect | Connecting the read only tools. |
| hunt-webhooks | Drafting a receiver for signed events on your server. |
| hunt-refunds-and-disputes-read | Explaining how to check refunds and chargebacks. |
| hunt-errors-and-retries | Error codes, retries and rate limits. |

## Example prompts

- Help me set up a Hunt Cover account.
- Show my Hunt Cover Organisation balance.
- List my latest Hunt Cover payments.

## What it runs, sends and keeps

The plugin is plain text skills and one server address. It contains no scripts or hooks and holds no key. The only server is https://app.huntcover.com/mcp. Your client can discover and register with the server before sign-in. The MCP tools can read records only after you sign in to Hunt and approve one Organisation, its environment and the permissions. Tool results, such as balances and payment records, are returned to your AI client, which handles them under its own terms. The six MCP tools cannot create or change records.

## Developer examples

The assistant can draft receiver code, show REST requests and explain how to reconcile payments. You run the code, send every REST request, manage webhook endpoints and update your own records. This applies in Sandbox and Live. The plugin does not run commands, read your local credentials or send data to other services. Keep API keys, signing secrets and full request bodies out of chat.

## Data handling

The plugin has no local store. Hunt processes the inputs to each approved tool and returns the result to your client. Hunt does not save conversations, uploaded files or copies of tool results through this integration. Your AI client handles the results under its own terms.

Hunt stores OAuth client details such as the client name and redirect addresses, together with the permissions you grant. Some connection and security records can be kept for more than 30 days. Hunt retains access decisions for 365 days. These records identify the action and its outcome. Disconnecting stops future access. Hunt’s privacy policy covers the underlying account and payment records.

Privacy policy: https://app.huntcover.com/privacy-policy. Terms: https://app.huntcover.com/terms-of-service. Developer guides: https://www.huntcover.com/developers.

## Connect

You need a Hunt Organisation account. An Individual account has no MCP connection. Your client needs remote Streamable HTTP, OAuth with PKCE S256 and MCP protocol version 2025-11-25. Review or remove a connection at https://app.huntcover.com/me/connected-apps. Ordinary connections issue one-hour access tokens. Sample reviewer access lasts up to 30 minutes, ends with the review session and has no refresh token.

## Troubleshooting

- Sign in does not start: check that your client supports remote MCP with OAuth.
- 503 temporarily_unavailable: the server cannot take requests now. Try later.
- A tool says the connection does not include a scope: connect again and approve that scope.
- A read could not be confirmed: check your access in Hunt and try again.

Help: https://app.huntcover.com/en/support or info@huntcover.com.

## Licence

MIT. See LICENSE. The licence does not cover the Hunt name or logo. See TRADEMARKS.md.

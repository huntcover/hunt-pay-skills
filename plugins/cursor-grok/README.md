# Hunt Cover

Set up a Hunt Cover account and look at what is in it from your AI assistant. It does not move money.

The assistant guides you through creating an account, choosing Individual or Registered organisation, identity verification and Dash. You do every step inside Hunt. When you connect an Organisation, six read only tools show the connection, integration status, the USD balance, payment records and webhook details.

## What is included

| Skill | Use it for |
| --- | --- |
| hunt-overview | Entry point and shared rules. |
| hunt-account-setup | Creating and setting up an account. |
| hunt-mcp-connect | Connecting the read only tools. |
| hunt-webhooks | Receiving signed payment, refund and chargeback events on your own server. |
| hunt-refunds-and-disputes-read | Reading refunds and chargebacks. |
| hunt-errors-and-retries | Error codes, retries and rate limits. |

## Example prompts

- Help me set up a Hunt Cover account.
- Show my Hunt Cover Organisation balance.
- List my latest Hunt Cover payments.

## What it runs, sends and keeps

The plugin is plain text skills and one server address. It contains no scripts or hooks and holds no key. The only server is https://app.huntcover.com/mcp. Your client can discover and register with the server before sign-in. The MCP tools can read records only after you sign in to Hunt and approve one Organisation, its environment and the permissions. Tool results, such as balances and payment records, are returned to your AI client, which handles them under its own terms. The six MCP tools cannot create or change records.

## Separate REST access

The webhook guide can help build a receiver. If you have configured a separate Sandbox API key in your own development environment and given your assistant access to that environment, it can also help change subscriptions, pause, resume or remove endpoints, send test events or replay deliveries through the REST API. These operations are outside the MCP connection. They can change Sandbox settings and trigger your receiver. Creating endpoints, rotating secrets and running live webhook changes remain with you. Never paste an API key or signing secret into chat.

The refund and dispute guide explains REST reads and how to reconcile the results in your own records. This can update your local records if you grant the assistant that access. It cannot issue a refund or change a Hunt dispute.

Privacy policy: https://app.huntcover.com/privacy-policy. Terms: https://app.huntcover.com/terms-of-service. Developer guides: https://www.huntcover.com/developers.

## Connect

You need a Hunt Organisation account. An Individual account has no MCP connection. Your client needs remote Streamable HTTP, OAuth with PKCE S256 and MCP protocol version 2025-11-25. Review or remove a connection at https://app.huntcover.com/me/connected-apps. Access tokens last one hour.

## Troubleshooting

- Sign in does not start: check that your client supports remote MCP with OAuth.
- 503 temporarily_unavailable: the server cannot take requests now. Try later.
- A tool says the connection does not include a scope: connect again and approve that scope.
- A read could not be confirmed: check your access in Hunt and try again.

Help: https://app.huntcover.com/en/support or info@huntcover.com.

## Licence

MIT. See LICENSE. The licence does not cover the Hunt name or logo. See TRADEMARKS.md.

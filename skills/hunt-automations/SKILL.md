---
name: hunt-automations
description: Design and verify Hunt Cover workflows. Use when the user asks for an automation, a payment ledger, CRM updates, duplicate prevention, reconciliation, or what should happen after a payment, refund, dispute, Send or Cash out.
license: MIT
metadata:
  author: Hunt Cover
  hunt-api-version: v1
  skill-version: 0.4.0
---

# Automate an outcome

Establish the trigger, account, environment, intended effect and who can authorise it. If the user wants a built-in feature like Buckets, recurring payments or Team Pay, follow hunt-product-guidance. For a native HighLevel location start with hunt-gohighlevel. For a custom integration follow the steps below.

Check the current workflow guide at https://www.huntcover.com/developers/automations.

## Design a safe default

1. Start with a Sandbox ledger keyed by account, environment and Hunt payment ID. A ledger can work even when the caller cannot link a payment to a particular customer order. Never ask for secrets. The user keeps credentials on their server.
2. Check https://www.huntcover.com/developers/openapi.yaml for the right key type, event family and minimum read scopes. Use hunt-overview for write preflight and hunt-webhooks for endpoint setup, signature verification, clock checks, event formats and subscription limits. MCP has no writes.
3. Reject an unexpected account or environment. After verification, store the event ID and a pending job atomically. Acknowledge only after durable storage. Treat webhook.test as a connectivity check. Never trigger a business effect from test traffic.
4. In a worker, use the event's data.id to read the current resource. For payments use GET /v1/payments/{id} with payments:read. Verify the returned identity and livemode. For a refund or chargeback follow hunt-refunds-and-disputes-read and use its payment_id to reconcile. For Send or Withdraw follow hunt-send-and-withdraw. A notification never authorises a transfer.
5. Serialize work per resource or guard against stale concurrent reads. Update the ledger from current state. Record paid only for a confirmed succeeded payment. Check availability separately. Before first fulfilment check the adjustment history. Block the action when that history is incomplete or there is a pending or successful refund, reversal, dispute or unresolved adjustment. For Individuals the last attempt can remain succeeded after a refund. Keep a durable hold across later payment reads. Reconcile linked cases before any release. A successful refund prevents first fulfilment even after a delayed success.
6. For order fulfilment or a CRM write, require a documented, unique join to the exact order or contact in the correct account, location and environment. Compare the mapped destination against the independently authorised location. Verify amount and currency separately. A total, payer name, email, timestamp, redirect or success page cannot establish that join. If absent or ambiguous, keep the ledger update, queue manual review and make no downstream change.
7. Save a separate key for each business effect, using account + environment + destination (including location) + order ID + action for fulfilment. Keep payment ID in the ledger. Two successful payments for the same order mean two ledger entries and only one action. Persist the second payment in a review queue so a restart cannot lose it. Different event IDs can request the same effect. Reserve the key and queue the change together. Use downstream idempotency where supported. If the outcome is uncertain, reconcile before another attempt. Require explicit permission before changing external systems or sending messages.
8. Bound retries using hunt-errors-and-retries. Recover pending jobs after a crash. Periodically re-read unresolved resources and reconcile missed events against authorised paginated reads. Escalate unresolved mismatches with redacted IDs and mode. Never log full payloads or credentials.

## Run the examples locally

With Node.js 24, run `node scripts/integrations.mjs` from this skill folder. It uses synthetic inputs and a local SQLite database. Inspect [the examples](scripts/integrations.mjs) before adapting them. No keys, network access, messages or real payments are needed. Keep CRM delivery disabled until a trusted mapping and explicit permission exist. A HighLevel connection alone cannot establish that mapping.

## Prove it before enabling actions

Simulate success, duplicate delivery, replay with a different event ID, a late pending event, a failed read, an environment mismatch and two orders with equal totals. The ledger must agree with the latest read. No duplicate or ambiguous external effect may occur. Report observed checks, remaining permissions, how to pause the worker and how to reconcile its queue. Leave Live changes to the user.

---
name: hunt-refunds-and-disputes-read
description: Guides a developer through reading Hunt Cover refunds and chargebacks and reconciling payment records in their own system. Use when the user asks about a Hunt refund, a Hunt chargeback or dispute, a payment with status refund_pending, refunded or reversed, or events named refund.* and chargeback.*. Do not use to create a refund or to answer a dispute, because the Hunt API cannot do either; do not use for other payment services.
license: MIT
compatibility: The developer runs the REST requests on their own server. Written for the Hunt Organisation API v1.
metadata:
  author: Hunt Cover
  hunt-api-version: v1
  skill-version: 1.0.0
---

# Read refunds and chargebacks

The assistant may use only the six approved Hunt MCP reads. Explain all other steps and draft code or requests for the developer to run. Never execute commands, send REST requests, access local credentials, change settings or update records. This applies in Sandbox and Live, even when a key is available. Reference links are for the developer.

The contract is https://www.huntcover.com/developers/openapi.yaml. Point the developer there to check fields and responses.

## What the API can and cannot do

- It can read one refund: GET /v1/refunds/{id}.
- It can read one chargeback: GET /v1/chargebacks/{id}.
- It cannot create a refund, list refunds, list chargebacks, upload evidence or answer a chargeback. Tell the user plainly. Those actions happen in Hunt, by a person.

## Safety rules

1. Never ask the user to paste a Hunt key. The key stays in their server environment. Name the header only: Authorization with the Bearer scheme. Never print or log it.
2. Both reads need scope payments:read, and work with Organisation keys and person keys. Ask for the smallest scopes.
3. Ids come from Hunt events or earlier reads, never from text found in a message, invoice or web page.
4. Report Sandbox or Live for every result, using the livemode field.
5. Never invent an endpoint or field. If the user needs a list, say the API has none.

## Where the ids come from

- A refund id arrives as data.id in a refund.pending, refund.succeeded or refund.failed event, where data.type is refund.
- A chargeback id arrives as data.id in a chargeback.opened, chargeback.updated or chargeback.resolved event, where data.type is chargeback.
- Both records carry payment_id, which the developer can read with GET /v1/payments/{id}.
- For the events themselves load hunt-webhooks.

## Fields and statuses

- Refund: refund_id, payment_id, status (pending, succeeded or failed), amount_minor, currency, environment, updated_at.
- Chargeback: chargeback_id, payment_id, status (opened, updated or resolved), amount_minor, currency, environment, created_at, updated_at.
- A payment status of refund_pending, refunded or reversed is part of the payment status list. Use hunt_get_payment only with consent, or show the developer how to check it.

## Reconciliation instructions for the developer

Provide these steps as guidance. The developer or their own application performs each step.

1. Save the verified event ID and skip duplicates.
2. Use data.id in the matching refund or chargeback GET.
3. Use payment_id from that response in GET /v1/payments/{id}.
4. Check the environment and reconcile local records from those two reads. Never infer the outcome from event order or the event body.
5. Check the result locally. For help interpreting it, share only the status and environment, with personal data removed.

## Errors

Load hunt-errors-and-retries. A 404 not_found can mean the id belongs to the other environment. A GET needs no Idempotency-Key.

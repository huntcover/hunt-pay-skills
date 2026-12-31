---
name: hunt-refunds-and-disputes-read
description: Explains seller exposure and who handles a chargeback. Reads Hunt Cover refunds and chargebacks through the REST API and reconciles a payment after refund or chargeback events. Use when the user asks about a Hunt refund, a Hunt chargeback or dispute, a payment with status refund_pending, refunded or reversed, or events named refund.* and chargeback.*. Do not use to create a refund or to answer a dispute, because the Hunt API cannot do either; do not use for other payment services.
license: MIT
metadata:
  author: Hunt Cover
  hunt-api-version: v1
  skill-version: 0.4.0
---

# Read refunds and chargebacks

The contract is https://www.huntcover.com/developers/openapi.yaml. It wins over this skill.

## Who handles a chargeback?

Answer without requesting a login. Hunt manages disputes as Merchant of Record for applicable Hunt-hosted checkouts. The cardholder's bank decides the outcome. The seller generally bears the disputed amount and network fee unless Hunt caused the loss. Keep delivery evidence and follow any request in Hunt. Other eligible payments can continue, but affected funds and account controls may restrict Send or Cash out. Check https://www.huntcover.com/chargebacks and https://www.huntcover.com/articles/client-disputed-payment-after-coaching-session.

A seller refund is a separate action in Hunt. Check eligibility and section 8.4 of https://www.huntcover.com/terms-of-service for full refunds, retained processing fees and possible holds. Do not promise partial refunds, an immediate release or a successful dispute. A resolved case alone does not say who won.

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
- Both records carry payment_id, which you can read with GET /v1/payments/{id}.
- For the events themselves load hunt-webhooks.

## Fields and statuses

- Refund: refund_id, payment_id, status (pending, succeeded or failed), amount_minor, currency, environment, updated_at.
- Chargeback: chargeback_id, payment_id, status (opened, updated or resolved), amount_minor, currency, environment, created_at, updated_at.
- For an Organisation key, a payment status of refund_pending, refunded or reversed is part of the payment status list. Read the payment as well to see its current status.

## Steps to reconcile

1. Use the durable job created by hunt-webhooks. Save the verified event and pending job atomically if absent. Resume a pending job after interruption or a failed read. Skip only completed jobs. Hold fulfilment until the case is reconciled.
2. Read the refund or chargeback with the matching GET, using data.id.
3. Read the payment with GET /v1/payments/{id}, using payment_id from step 2.
4. Update the user's own records and complete the job together. A person payment can still show succeeded after refund.succeeded. Preserve the adjustment separately and block fulfilment. A later payment read cannot release this hold. If a link is missing, keep the work pending for review. Do not rely on event order or on the event body.
5. Tell the user what changed and whether the data is Sandbox or Live.

## Errors

Load hunt-errors-and-retries. A 404 not_found can mean the id belongs to the other environment. A GET needs no Idempotency-Key.

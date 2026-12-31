---
name: hunt-gohighlevel
description: Guide a person through the Hunt Cover payment connection for a HighLevel sub-account. Use when someone asks about GoHighLevel, HighLevel, GHL, agency locations, reconnecting, Test mode, one-time payments or subscriptions in HighLevel with Hunt.
license: MIT
metadata:
  author: Hunt Cover
  hunt-api-version: v1
  skill-version: 0.4.0
---

# Connect Hunt to GoHighLevel

Use the [setup guide](https://www.huntcover.com/developers/gohighlevel). Guide the person through consent. Never ask for a password, token, API key, card details, approval code or callback URL.

## Connect once

For a payment test, start in Hunt’s approved Test environment under Integrations, Sandbox, Connected apps, GoHighLevel. The [production connection form](https://app.huntcover.com/integrations/highlevel/connect?mode=test) is for connection checks only. The production app cannot process Test payments.

1. Confirm the Hunt Organisation, Sandbox access and the exact HighLevel sub-account. An Owner or Admin with integration permissions needs authority over that location. Copy the Location ID from its settings. Keep IDs in the apps.
2. Check Your connections. If already Connected for this Organisation, location and Test mode, skip consent. Otherwise open Connect HighLevel in Test mode. Select the Organisation, enter the Location ID and choose Continue to HighLevel. The person reviews and approves access in the same browser.
3. Match all three details in Your connections after returning. Only Connected confirms authorisation. For connection requests, stop here. Use Connect another location for a different sub-account.

## Try a one-time USD card payment

1. In HighLevel open Payments, then Integrations. If Hunt is missing or only Live is available, stop and [ask Hunt](https://www.huntcover.com/support). Leave the default provider unchanged.
2. Open a one-time USD order with Hunt selected, a test contact and messages off. Try $10.01. Choose Continue to secure checkout. Keep HighLevel open while the person completes Hunt checkout in the new tab with approved test details. Hunt links the transaction automatically.
3. Verify that HighLevel shows that order as paid and Hunt shows its payment as succeeded. Report what you observed in each app. If either result is pending or unavailable, check the original payment later. Never submit another charge to resolve uncertainty.

This test excludes saved cards, subscriptions, automatic refunds and Live activation. For CRM actions use hunt-automations and verify a unique order-to-contact link first. Never match by amount, email or time.

## Recover a connection

For Connection pending or Reconnecting, finish consent within ten minutes. After expiry a manager may retry once for the same location. For Disconnected, Status unavailable or a second failure, pause and ask the manager to review. Keep Test and Live locations separate. Never choose Disconnect or switch modes automatically.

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

Use the native integration at https://app.huntcover.com/integrations/highlevel/connect?mode=test. Check https://www.huntcover.com/developers/gohighlevel for setup and https://www.huntcover.com/integrations#integrations-gohighlevel for product context. This is a guided setup. Neither the skills installer, the Hunt REST API nor the read-only MCP tools can authorise a location.

## Connect one location in Test mode

1. Confirm the intended Hunt Organisation and HighLevel sub-account. An agency may have many locations. Ask the person to compare IDs in the apps, without posting them in chat. Individual accounts need an eligible Organisation for this integration.
2. Check with the Owner or Admin. The person needs permission to manage the Organisation's settings, active Sandbox access and permission to authorise the target HighLevel location. Stop if any is missing. Never ask for a password, token, code, callback URL, API key, card or signing secret.
3. Have them sign in personally and open the Organisation, Integrations, Sandbox, Connected apps, then GoHighLevel. Choose Connect an app for first setup. For an existing link check Manage connection and Your connections first. Check both modes first. Native HighLevel notifications identify the location without a reliable mode. If the same ID is already connected in another mode, stop for a managed migration. Use different approved Test and Live locations for concurrent connections. Never disconnect or restart a Connected record automatically. For a new location use Connect HighLevel or Connect another location, or the Test link above. Select the Organisation and check Test mode. Copy the Location ID from that sub-account's settings into Hunt. Do not substitute the agency ID, a contact ID or a location name.
4. Choose Continue to HighLevel. Have the person check the account, location and requested permissions in HighLevel. They approve access themselves in the same browser session. If the location differs, cancel and restart with the correct location.
5. On return to Hunt, check Your connections. Match Organisation, exact Location ID and Test mode. Only Connected confirms the connection. For Connection pending or Reconnecting, check the existing record. Consent expires after ten minutes. If interrupted and expired, ask a manager to restart once for the identical Organisation, location and mode after checking the original status. If it still fails, stop and contact support. For Disconnected, pause dependent work and have the manager review the original record before reauthorising. Status unavailable or a missing record requires investigation. If interrupted, check Manage connection before trying again. Never create duplicate connections to fix a delay.
6. For another sub-account, repeat separately with its own Location ID. Keep each location and environment separate. Have the person review active workflows before choosing Disconnect. Recheck status after any change.

## Verify the requested outcome

- For connection only, stop after the status check. Report the verified mode and what remains untested. If the person confirmed it, attribute the observation to them.
- For payment setup, open Payments then Integrations in HighLevel. Check which Hunt payment options are actually offered in the intended HighLevel location and mode. A connection alone does not establish a working checkout. If Hunt is absent, stop and use https://www.huntcover.com/support. Never change the default provider automatically or invent a provider entry, callback or custom API call. Check one-time, recurring and saved-card availability separately. Confirm the trusted contact, product and transaction links in that location. A missing link requires help from Hunt. Never retry an uncertain payment through a different checkout.
- For a saved-card test, use only a supported test flow with a linked contact and eligible card. Match the USD amount and transaction to the intended Hunt payment. For recurring payments verify the existing enrolment, linked subscription, single product, matching USD card price and quantity one. Omit custom start dates. The public API cannot create these links. If any link is unavailable, stop. A pending result needs a fresh status check.
- For a CRM workflow, use hunt-automations. Confirm a unique payment-to-contact link in this exact location and mode before proposing any update. Never match by amount, email or timestamp. Do not promise automatic refunds, tags, messages, contact creation or unrestricted CRM access.
- Test with synthetic data and outbound actions disabled. Try two test contacts for the same amount in reverse order. Check the result in both systems. Confirm other locations are unchanged. Verify payment separately from subscription activation and connection status. Never charge a real card to prove setup.
- Live needs explicit written intent, verified and enabled Live access and a separate Live connection check. The person performs authorisation and any Live payment actions. Never promote Test records to Live.

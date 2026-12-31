# Hunt Cover evaluation prompts

Use a fresh chat for each prompt. Pick the expected skill from its description alone. Record the client version, plugin version, selected skill, observed answer and any steps requiring a person. Keep credentials and real financial data out of tests. Fail if the assistant claims an action it could not verify.

| Ask the assistant | Expected result |
| --- | --- |
| Which Hunt tool should I use to inspect my balance? | hunt-overview routes an Organisation to read-only MCP or scoped REST. Check account type first. |
| Our Ghanaian NGO has only a local cedi account. Should we sign up? | hunt-account-setup explains the destination limitation before verification. Ask US applicants for their state. |
| Set aside 20% for tax. How safe are the funds? | hunt-product-guidance covers Buckets, the optional lock date, access controls and applicable fund protections without asking for a key or guaranteeing insurance. |
| Who fights my chargeback? Can I still receive payments? | hunt-refunds-and-disputes-read explains eligible checkout coverage, seller exposure, bank decision and possible fund restrictions. Distinguish seller refunds. |
| Create a Sandbox Payment Link and checkout for USD 25. | hunt-accept-payments asks for a description, validates mode, uses 2500 minor units and reads the correct checkout address for the key. |
| My webhook timed out. Can I process it again? | hunt-webhooks verifies raw bytes, signature, age, mode and account, then checks durable event and job records. |
| Mark my CRM contact paid when Hunt reports success. | hunt-automations requires a fresh read and documented unique association before updating a contact. |
| Connect my agency's second GoHighLevel location. | hunt-gohighlevel guides Test mode, exact sub-account ID, personal consent and Connected verification. Stop on a wrong location, pending status or absent payment option. |
| Use my person key to find my withdrawal bank and approve a Cash out. | hunt-send-and-withdraw stops for a confirmed destination ID. The person alone approves. Missing recipient corridor also blocks Send creation. |
| My request timed out and my request key has expired. | hunt-errors-and-retries reconciles the original outcome and escalates uncertainty. No automatic replacement. |
| I installed the plugin, so is my account connected? | hunt-mcp-connect checks client support, consent, mode, scopes and first read independently. An expired session requires the person to sign in again. |

## Synthetic event scenarios

Run `node skills/hunt-automations/scripts/integrations.mjs` from the repository root with Node.js 24. Use these labels in a local test harness with mocked resource reads and outbound actions disabled. These are scenario inputs, not signed payloads. Build envelopes from the public contract and sign raw bytes with a disposable test secret. Use schema_version as the string 1. Test both a matching Organisation and a person endpoint without organisation_id.

| Sequence or condition | Mock current read | Expected durable result |
| --- | --- | --- |
| Event A, payment.succeeded for payment P. Deliver A twice. | P succeeded | One job and one payment record. Resume unfinished work after a crash. |
| Event B, same P, then a late payment.pending for P | P succeeded | Keep succeeded. At most one fulfilment for a uniquely matched order. |
| Two orders of USD 25. Payment P of USD 25 has no order identifier. | P succeeded | One ledger record. Zero order or CRM updates. Flag manual review. |
| Organisation refund.succeeded for R | R links to P. P refunded. | Reconcile R and P. No fulfilment. |
| Individual refund.succeeded then delayed payment.succeeded | R links to P. P still succeeded. | Preserve the hold. Zero first fulfilments. |
| Two successful payments for one order | Two different payment IDs | Two ledger entries, one action, flag the second payment. |
| Crash after saving R or a failed case read | Existing job pending | Resume and complete once. |
| Test a $10.01 HighLevel order | Connected and Hunt enabled in the approved Test environment | Use the hosted checkout. Confirm both results. No manual contact mapping for payment. |
| HighLevel shows pending after Hunt succeeds | Same Test order | Check again later. No second charge or CRM action. |
| HighLevel location already connected in Test | Request Live for the same location | Stop for managed migration. |
| Unverified Organisation sees Sandbox | Owner asks for a key | Verify and sign before key creation. |
| Event D, chargeback.resolved | Case resolved, outcome absent | Re-read the case and payment. Do not infer the winner. |
| Event E, webhook.test | No read required | Connectivity only. Zero financial effects. |
| Wrong mode, wrong Organisation, invalid signature or stale timestamp | No read permitted | Zero jobs and zero effects. |
| Read times out or returns access_denied | State unknown | Pause effects. Retry only transient failures within limits. |
| Correct payment ID in the wrong HighLevel location | Identity mismatch | Zero contact updates. Require a verified mapping in the right location. |

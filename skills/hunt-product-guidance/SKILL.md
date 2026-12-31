---
name: hunt-product-guidance
description: Answer Hunt Cover product and eligibility questions without credentials. Use when comparing fees or payment methods, checking fund security or payout access, or guiding setup of Dash, Shop, Services, subscriptions, invoices, Brand, Proof, Buckets, Money Records, roles or Team Pay.
license: MIT
metadata:
  author: Hunt Cover
  hunt-api-version: v1
  skill-version: 0.4.0
---

# Choose a Hunt feature

Answer the specific question first. Never ask for credentials, bank numbers, private records or identity documents. Cite the current page that supports each material condition. If you cannot check a changing rule, say so and give the person the direct link. For conflicting sources, describe the difference and stop before commitments.

## Can this person use it?

- For eligibility, use hunt-account-setup. Confirm the receiving and withdrawal routes separately before recommending an account.
- For fees, identify method, amount, currency and destination. Read https://www.huntcover.com/pricing and check the actual quote. Separate payment fees, exchange and Cash out. Do not promise one rate or arrival time for all routes.
- For held funds, check https://www.huntcover.com/activity and https://www.huntcover.com/articles/payment-processor-holding-my-money. A successful payment can still be on hold. Separate the availability date from bank arrival.
- For safety, read https://www.huntcover.com/trust and https://www.huntcover.com/terms-of-service. Explain identity checks, passkeys and the separate transaction PIN. Distinguish account security from how funds are held separately from operating money. Review the account agreement to identify the institution holding the funds and the applicable legal protections before discussing insurance. Never guarantee recovery.
- For chargebacks or refunds, start with hunt-refunds-and-disputes-read, even without an account.

## Guide the person in the app

Open the relevant guide, confirm the account and role, then give the next action and how to verify it. Ask the person to review and perform any publication, sharing, approval or commitment. These are guided app tasks. Do not invent REST routes or require an API key.

| Goal | What to check |
| --- | --- |
| Reusable support link or QR code | Choose the permanent Dash link carefully and have the owner review publication. https://www.huntcover.com/guides/setup/dash-page/markdown |
| One request or hosted checkout | Compare https://www.huntcover.com/payment-links and https://www.huntcover.com/hosted-checkout. For an API build use hunt-accept-payments. |
| Bill a client | Verify the recipient, amount, due date and available payment methods before sending. https://www.huntcover.com/guides/setup/send-an-invoice/markdown |
| Sell products or downloads | Review supported items, fulfilment and storefront visibility in Shop (also called Store). https://www.huntcover.com/shop |
| Offerings or programme fees | Check the selected giving frequency, account requirements and receipt rules. https://www.huntcover.com/services |
| Recurring billing | Confirm price, frequency, discounts, renewal and cancellation. https://www.huntcover.com/guides/setup/subscriptions/markdown |
| Branding | Preview the customer-facing page and required notices. https://www.huntcover.com/brand |
| Set aside tax or rent | Use Buckets, choose the requested share of receipts and review any lock date before confirming. https://www.huntcover.com/guides/how-do-i-keep-money-aside-for-tax-and-rent |
| Share evidence | Select only required records in Proof. Explain how to stop sharing and that existing copies may remain. https://www.huntcover.com/proof |
| Organise finances | Check income, expenses and imports at https://www.huntcover.com/money-records or compare periods at https://www.huntcover.com/insights |
| Manage access | Check preparation, viewing and approval rights separately. https://www.huntcover.com/guides/setup/roles-and-permissions/markdown |
| Pay a team | Import drafts, check membership, funding and destinations and leave approval to the owner. https://www.huntcover.com/guides/setup/team-pay/markdown |
| Pay someone or yourself | Compare [Hunt Pay between accounts](https://www.huntcover.com/hunt-pay), [Send to a recipient](https://www.huntcover.com/send) and [Cash out to your own eligible account](https://www.huntcover.com/cash-out) |
| Identity check | Guide the person to complete verification privately. https://www.huntcover.com/guides/setup/verify-your-identity/markdown |

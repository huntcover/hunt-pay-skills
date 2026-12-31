// Run with Node.js 24. Synthetic adapters only. This file never opens a browser or sends network requests.
import assert from "node:assert/strict";
import { createHmac, randomBytes, randomUUID as id } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createPaymentLinkCommand, createCheckoutSessionCommand, readPayment } from "./public-quickstart.ts";
import { acceptExampleWebhook, openExampleInbox, processNextExampleWebhook } from "./webhook-receiver.ts";

const origin = "https://app.huntcover.com";
const now = new Date().toISOString();
const envelope = data => ({ ok: true, livemode: false, api_version: "v1", meta: {request_id:"req_" + id(),server_time:now}, data });
const order = { amount_minor: 2500, currency: "USD", description: "Annual membership" };
const fixtureKey = n => "019c0000-0000-7000-8000-" + String(n).padStart(12, "0");

// Use the same server helpers as the quickstart. The only transport is this in-memory fixture.
async function checkout(account, payment, database) {
  const personal = account.keyKind === "person";
  const linkId = id(), checkoutId = id();
  const common = { ...order, environment: "test", payment_link_id: linkId, created_at: now,
    card_enabled: true, hunt_account_enabled: false };
  const fetchImpl = async (url, init) => {
    assert.equal(url.origin, origin);
    const route = init.method + " " + url.pathname;
    if (route === "GET /v1/payment-links") return Response.json(envelope({ data: [], has_more: false, next_cursor: null }));
    if (route === "GET /v1/payments/" + payment.payment_id) return Response.json(envelope(payment));
    const key = init.headers["Idempotency-Key"];
    assert.equal(database.prepare("SELECT body FROM commands WHERE request_key=?").get(key)?.body, init.body);
    if (route === "POST /v1/payment-links") {
      assert.deepEqual(JSON.parse(init.body), order);
      return Response.json(envelope({ ...common, status: "active",
        url: personal ? origin + "/checkout/" + id() : origin + "/pay/" + linkId }), { status: 201 });
    }
    assert.equal(route, "POST /v1/checkout-sessions");
    assert.deepEqual(JSON.parse(init.body), { payment_link_id: linkId });
    return Response.json(envelope({ ...common, status: "awaiting_payment", checkout_id: checkoutId,
      [personal ? "url" : "checkout_url"]: origin + "/checkout/" + checkoutId }), { status: 201 });
  };
  const client = { origin, keyKind: account.keyKind, accountRef: account.accountId, apiKey: "fixture", fetchImpl };
  const run = command => {
    const { idempotencyKey, body } = command.stored;
    database.prepare("INSERT INTO commands VALUES (?,?,?)").run(idempotencyKey, body, JSON.stringify(command.stored));
    return command.execute();
  };
  const link = await run(createPaymentLinkCommand({ ...client, idempotencyKey: fixtureKey(1), body: order }));
  const session = await run(createCheckoutSessionCommand({ ...client, idempotencyKey: fixtureKey(2),
    paymentLinkId: link.payment_link_id }));
  assert.equal(session[personal ? "url" : "checkout_url"], origin + "/checkout/" + checkoutId);
  // A payment ID must come independently from a verified event. Never infer it from the checkout.
  return paymentId => readPayment({ ...client, paymentId });
}

// The merchant supplies a verified mapping and a separate adjustment review.
// No v1 checkout/order join exists. This simulation never contacts the CRM.
function reserve(db, scope, destination, paymentId, match, action) {
  function flag(reason) {
    db.prepare("INSERT OR IGNORE INTO review_queue VALUES (?,?,?,?)").run(scope,paymentId,action,reason);
    return "manual review";
  }
  const p = db.prepare("SELECT * FROM payment_ledger WHERE scope=? AND payment_id=?").get(scope, paymentId);
  if (!p || p.review_required || p.payment_status !== "succeeded") return "hold";
  if (db.prepare("SELECT 1 FROM webhook_receipts WHERE scope=? AND processed=0").get(scope)) return "pending";
  if (!match || match.scope !== scope || match.paymentId !== paymentId || !match.orderId || !destination || match.destination !== destination ||
      match.amount !== p.amount_minor || match.currency !== p.currency || !match.contact ||
      match.historyChecked !== true || !match.permissions?.includes(action)) return flag("verify order and permissions");
  const args = [scope, match.destination, match.orderId, action];
  const inserted = db.prepare("INSERT INTO outbox VALUES (?,?,?,?,?,?,?, 'queued') ON CONFLICT DO NOTHING")
    .run(...args, paymentId, match.contact, id());
  if (inserted.changes) return "queued";
  const prior = db.prepare("SELECT * FROM outbox WHERE scope=? AND destination=? AND order_id=? AND action=?").get(...args);
  return prior?.payment_id === paymentId && prior.contact === match.contact ? prior.state : flag("conflicting payment or order");
}

// This stub represents a downstream app with its own idempotency key and status lookup.
function simulateDelivery(db, scope, downstream, responseLost) {
  const rows = db.prepare("SELECT * FROM outbox WHERE scope=? AND state IN ('queued','uncertain')").all(scope);
  const mark = db.prepare("UPDATE outbox SET state=? WHERE effect_id=?");
  for (const row of rows) {
    if (row.state === "uncertain") {
      if (downstream.has(row.effect_id)) mark.run("confirmed", row.effect_id);
      continue; // An unresolved outcome needs reconciliation. Never send it again blindly.
    }
    const current = db.prepare("SELECT * FROM payment_ledger WHERE scope=? AND payment_id=?").get(scope, row.payment_id);
    if (!current || current.review_required || current.payment_status !== "succeeded" ||
        db.prepare("SELECT 1 FROM webhook_receipts WHERE scope=? AND processed=0").get(scope)) continue;
    // Before a real action, repeat a scoped Hunt read and recheck the mapping, permission and holds.
    mark.run("uncertain", row.effect_id);
    downstream.set(row.effect_id, [row.contact, row.action]);
    if (!responseLost) mark.run("confirmed", row.effect_id);
  }
}

async function demonstrate(keyKind, filename) {
  let db = openExampleInbox(filename);
  db.exec(`CREATE TABLE commands(request_key TEXT PRIMARY KEY,body TEXT,identity TEXT);
    CREATE TABLE review_queue(scope TEXT,payment_id TEXT,action TEXT,reason TEXT,
      PRIMARY KEY(scope,payment_id,action,reason));
    CREATE TABLE outbox(scope TEXT,destination TEXT,order_id TEXT,action TEXT,payment_id TEXT,contact TEXT,
      effect_id TEXT UNIQUE,state TEXT, PRIMARY KEY(scope,destination,order_id,action),
      UNIQUE(scope,destination,payment_id,action));`);
  const account = { keyKind, accountId: id(), livemode: false };
  const scope = JSON.stringify([keyKind, account.accountId, false]);
  const secret = randomBytes(32);
  const endpoint = { ...account, endpointId: id(), allowedSecrets: [secret] };
  const records = new Map();
  const read = async (binding, path) => {
    assert.deepEqual(binding, account);
    assert.ok(records.has(path));
    return envelope(records.get(path));
  };
  function payment(status = "succeeded") {
    const payment_id = id();
    records.set("/v1/payments/" + payment_id, { payment_id, currency: "USD", created_at: now, status,
      ...(keyKind === "person" ? { amount_minor: "2500" } : { amount_minor: 2500, environment: "test" }) });
    return payment_id;
  }
  function notify(type, resource, eventId = id(), overrides = {}) {
    const rawBody = Buffer.from(JSON.stringify({ id: eventId, type, created: now, schema_version: "1",
      api_version: "v1", livemode: false, ...(keyKind === "organisation" ? { organisation_id: account.accountId } : {}),
      data: { type: type.split(".")[0], id: resource }, ...overrides }));
    const time = Math.floor(Date.now()/1000);
    const hmac = createHmac("sha256", secret).update(time + ".").update(rawBody).digest("hex");
    return acceptExampleWebhook({ database: db, endpoint, nowSeconds: time, rawBody, header: "t=" + time + ",v1=" + hmac }).status;
  }
  const drain = async () => { while (await processNextExampleWebhook(db, account, read)) { /* serial per account */ } };
  const [a,b,c,refundPayment,disputePayment] = Array.from({length:5}, () => payment());
  const getPayment = await checkout(account, records.get("/v1/payments/" + a), db);
  const ref = id();
  assert.equal(notify("payment.succeeded", a, id(), {livemode:true}),401);
  assert.equal(notify("payment.succeeded", a, id(), {organisation_id:id()}),401);
  assert.equal(notify("payment.succeeded", b, ref),204);
  assert.equal(notify("payment.succeeded", b, ref),204);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM webhook_receipts").get().n,1);
  for (const p of [a,c,b]) assert.equal(notify("payment.succeeded", p),204);
  assert.equal(notify("payment.pending", a),204);
  await drain();
  const trusted = db.prepare("SELECT resource_id FROM webhook_receipts WHERE event_type='payment.succeeded' AND resource_id=?").get(a);
  assert.equal((await getPayment(trusted.resource_id)).status,"succeeded");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM payment_ledger").get().n,3);
  // For a native HighLevel location, check the selected Organisation independently of the order mapping.
  // An Individual may only use a separately authorised external CRM in this example.
  const destination = keyKind === "organisation" ? target.location : "demo-external-crm";
  if (keyKind === "organisation") {
    const expected = { ...target, organisation: account.accountId };
    const seen = { ...connected, organisation: account.accountId, providerEnabled:true, verifiedMapping:true };
    assert.equal(highLevel(expected, seen),"ready for an approved test");
  }
  const match = (paymentId, orderId) => ({ scope, destination, paymentId, orderId,
    contact:"member-" + orderId, historyChecked:true, amount:"2500", currency:"USD", permissions:["crm.paid","membership.grant"] });
  const plan = (p,m,action="crm.paid") => reserve(db,scope,destination,p,m,action);
  const unlinked = payment();
  assert.equal(notify("payment.succeeded",unlinked),204);
  await drain();
  assert.equal(plan(unlinked,null),"manual review");
  assert.equal(plan(unlinked,{...match(unlinked,"C"),destination:"wrong-location"},"membership.grant"),"manual review");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM outbox").get().n,0);
  assert.equal(plan(unlinked,match(b,"B")),"manual review");
  assert.equal(plan(unlinked,{...match(unlinked,"C"),historyChecked:false}),"manual review");
  assert.equal(plan(b,match(b,"B")),"queued");
  assert.equal(plan(a,match(a,"A")),"queued");
  assert.equal(plan(a,match(a,"A"),"membership.grant"),"queued");
  assert.equal(plan(c,match(c,"A")),"manual review");
  db.close();
  db = openExampleInbox(filename);
  const reviewFor = db.prepare("SELECT reason FROM review_queue WHERE scope=? AND payment_id=? AND action=?");
  assert.equal(reviewFor.get(scope,c,"crm.paid").reason,"conflicting payment or order");
  assert.equal(reviewFor.get(scope,unlinked,"membership.grant").reason,"verify order and permissions");
  const downstream = new Map();
  simulateDelivery(db,scope,downstream,true);
  assert.equal(plan(a,match(a,"A")),"uncertain");
  simulateDelivery(db,scope,downstream,false);
  assert.equal(plan(a,match(a,"A")),"confirmed");
  assert.equal(downstream.size,3);

  // The Individual's latest attempt can remain succeeded even after a full refund.
  if (keyKind === "organisation") records.get("/v1/payments/" + refundPayment).status = "refunded";
  for (const [kind,p,status] of [["refund",refundPayment,"succeeded"],["chargeback",disputePayment,"opened"]]) {
    const caseId = id();
    records.set("/v1/" + kind + "s/" + caseId, { [kind + "_id"]:caseId, payment_id:p,
      environment:"test", amount_minor:2500, currency:"USD", status, updated_at:now, ...(kind === "chargeback" ? {created_at:now} : {}) });
    assert.equal(notify(kind + "." + status,caseId),204);
    await assert.rejects(processNextExampleWebhook(db,account,async () => { throw Error("offline"); }),/offline/);
    db.close();
    db = openExampleInbox(filename); // restart with the same durable inbox
    await drain();
    assert.equal(notify("payment.succeeded",p),204);
    await drain();
    assert.equal(plan(p,match(p,p)),"hold");
  }
  const failed = payment(keyKind === "person" ? "failed_terminal" : "failed");
  assert.equal(notify("payment.failed",failed),204);
  await drain();
  assert.equal(plan(failed,match(failed,"D")),"hold");
  const review = db.prepare("SELECT payment_id FROM payment_ledger WHERE review_required=1 OR payment_status IN ('failed','failed_terminal')").all();
  assert.equal(review.length,3); // finance and recovery queue only. No email, retry or new charge.
  db.close();
  console.log(keyKind, "OK · checkout, signed receipts, ledger, CRM, membership, recovery, refund and dispute holds");
}

// Use observations from the two apps. These labels are local decisions, not REST endpoints.
function highLevel(expected, seen) {
  if (expected.mode !== "test" || !expected.location || !expected.organisation || seen.organisation !== expected.organisation || seen.location !== expected.location ||
      seen.mode !== expected.mode || seen.otherModeConnected !== false) return "stop";
  if (seen.connection !== "Connected") return "check personal consent";
  if (seen.providerEnabled !== true || !seen.enabledTypes?.includes(expected.paymentType)) return "verify activation";
  if (seen.verifiedMapping !== true) return "request mapping review";
  return "ready for an approved test";
}
function renewal(subscription, expectedId) {
  if (subscription.id !== expectedId) return "review";
  if (subscription.state === "past_due") return "check renewal settings";
  if (subscription.state === "active") return "monitor";
  return "check access in Hunt";
}
function transfer(stage, kind, operation, expectedId, result) {
  const personal = kind === "person";
  const field = personal ? "intent_id" : operation === "send" ? "send_id" : "withdrawal_id";
  if (result[field] !== expectedId) return "review";
  if (result.status === "pending_human_action" && result.next_action?.type === "human_action_required") {
    return "wait for the person in Hunt";
  }
  if (stage !== "GET") return "read status";
  const complete = personal ? result.state === "settled" && result.customer_status === "completed"
    : result.status === "succeeded" && result.next_action === null;
  return complete ? "confirmed" : "review";
}

const target = { organisation:id(), location:id(), mode:"test", paymentType:"one-time" };
const connected = { ...target, connection:"Connected", otherModeConnected:false, providerEnabled:false,
  enabledTypes:["one-time"], verifiedMapping:false };
assert.equal(highLevel(target, connected),"verify activation");
assert.equal(highLevel(target,{...connected, otherModeConnected:true}),"stop");
assert.equal(highLevel(target,{...connected, location:id()}),"stop");
assert.equal(highLevel(target,{...connected, providerEnabled:true}),"request mapping review");
assert.equal(highLevel(target,{...connected, providerEnabled:true, verifiedMapping:true}),"ready for an approved test");
assert.equal(renewal({id:"sub-1",state:"past_due"},"sub-1"),"check renewal settings");
assert.equal(renewal({id:"sub-1",state:"active"},"sub-2"),"review");
assert.equal(renewal({id:"sub-1",state:"active"},"sub-1"),"monitor");
console.log("OK · HighLevel consent and provider checks, subscription monitoring");

const directory = mkdtempSync(join(tmpdir(),"hunt-example-"));
try {
  for (const kind of ["person","organisation"]) {
    await demonstrate(kind, join(directory, kind + ".sqlite"));
    for (const operation of ["send","withdraw"]) {
      // Only the fields used for decisions are shown. Never follow an approval link automatically.
      const resource = id();
      const reference = { [kind === "person" ? "intent_id" : operation === "send" ? "send_id" : "withdrawal_id"]: resource };
      const decide = (stage,result) => transfer(stage,kind,operation,resource,{...reference,...result});
      assert.equal(decide("POST",{status:"pending_human_action",next_action:{type:"human_action_required"}}),
        "wait for the person in Hunt");
      assert.equal(decide("POST",{status:"settled"}),"read status");
      assert.equal(decide("GET",{status:"expired"}),"review");
      assert.equal(decide("GET",kind === "person" ? {state:"settled",customer_status:"completed"}
        : {status:"succeeded",next_action:null}),"confirmed");
    }
  }
  console.log("OK · Send and Withdraw approval and status decisions. All results simulated offline.");
} finally {
  rmSync(directory,{recursive:true,force:true});
}

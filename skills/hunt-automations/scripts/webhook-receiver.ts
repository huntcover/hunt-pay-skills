/** Node.js 24. Subscribe this endpoint to payments, refunds and chargebacks only.
 * An advisory ledger with sticky review flags. No order, CRM or money actions.
 * Use a new database file. Older example receipts have no trusted account context. */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

const SIGNATURE_TOLERANCE_SECONDS = 300;
const MAX_BODY_BYTES = 65_536;
// Keep this list synchronized with the canonical PUBLIC_EVENT_TYPES registry.
const PUBLIC_EVENT_TYPES = [
  "payment.created", "payment.pending", "payment.succeeded", "payment.failed", "payment.refunded",
  "refund.pending", "refund.succeeded", "refund.failed", "chargeback.opened", "chargeback.updated", "chargeback.resolved",
  "send.created", "send.pending", "send.processing", "send.succeeded", "send.failed", "send.cancelled",
  "withdraw.created", "withdraw.pending", "withdraw.processing", "withdraw.succeeded", "withdraw.failed", "withdraw.cancelled",
] as const;

function exactKeys(value: Record<string, unknown>, keys: readonly string[]) {
  return Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}

function isUuid(value: unknown): value is string {
  return typeof value === "string" && /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/.test(value);
}

type HuntEvent = {
  id: string; type: string; organisation_id?: string; livemode: boolean;
  data: { id: string; type: string };
};

export function validateHuntEvent(value: unknown): value is HuntEvent {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const event = value as Record<string, unknown>;
  // An event for a person key endpoint has no organisation_id.
  const forOrganisation = Object.hasOwn(event, "organisation_id");
  if (!exactKeys(event, forOrganisation ? ["id", "type", "schema_version", "api_version", "created", "organisation_id", "livemode", "data"]
      : ["id", "type", "schema_version", "api_version", "created", "livemode", "data"]) ||
      !isUuid(event.id) || typeof event.type !== "string" || event.schema_version !== "1" || event.api_version !== "v1" ||
      typeof event.created !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(event.created) ||
      Number.isNaN(Date.parse(event.created)) || (forOrganisation && !isUuid(event.organisation_id)) || typeof event.livemode !== "boolean" ||
      !event.data || typeof event.data !== "object" || Array.isArray(event.data)) return false;
  const data = event.data as Record<string, unknown>;
  if (event.type === "webhook.test") {
    return exactKeys(data, ["id", "type", "message"]) && isUuid(data.id) && data.type === "webhook_endpoint" &&
      data.message === "This is a test webhook delivery.";
  }
  // A person key payment.succeeded event can also carry amount_minor and currency. Never act on them: read the payment.
  const personPaymentExtras = !forOrganisation && event.type === "payment.succeeded" &&
    exactKeys(data, ["id", "type", "amount_minor", "currency"]) && typeof data.amount_minor === "string" && typeof data.currency === "string";
  return PUBLIC_EVENT_TYPES.includes(event.type as typeof PUBLIC_EVENT_TYPES[number]) &&
    (exactKeys(data, ["id", "type"]) || personPaymentExtras) && isUuid(data.id) && data.type === event.type.split(".", 1)[0];
}

// Configure each endpoint on the server. An Individual event has no account identifier,
// so give each account and mode its own URL and secrets. Never resolve credentials from JSON.
type Account = Readonly<{
  keyKind: "organisation" | "person";
  accountId: string; // Organisation UUID or stable local Individual UUID
  livemode: boolean;
}>;

function accountScope(account: Account): string {
  const { keyKind, accountId, livemode } = account;
  if (!["organisation", "person"].includes(keyKind) || !isUuid(accountId) || typeof livemode !== "boolean") {
    throw new Error("Invalid endpoint binding");
  }
  return JSON.stringify([keyKind, accountId, livemode]);
}

export function openExampleInbox(filename: string): DatabaseSync {
  const database = new DatabaseSync(filename);
  database.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = FULL;
    CREATE TABLE IF NOT EXISTS webhook_receipts (
      scope TEXT NOT NULL, event_id TEXT NOT NULL, event_type TEXT NOT NULL,
      body_sha256 TEXT NOT NULL, resource_id TEXT NOT NULL, resource_type TEXT NOT NULL,
      processed INTEGER NOT NULL DEFAULT 0 CHECK (processed IN (0, 1)),
      PRIMARY KEY (scope, event_id)
    );
    CREATE INDEX IF NOT EXISTS webhook_pending_by_scope
      ON webhook_receipts(scope) WHERE processed = 0;
    CREATE TABLE IF NOT EXISTS payment_ledger (
      scope TEXT NOT NULL, payment_id TEXT NOT NULL, amount_minor TEXT NOT NULL,
      currency TEXT NOT NULL, payment_status TEXT NOT NULL, review_required INTEGER NOT NULL,
      PRIMARY KEY (scope, payment_id)
    );
  `);
  return database;
}

/** The signing_secret in the create or rotate reply is base64url text. Hunt signs with the decoded bytes. */
export function decodeHuntSigningSecret(signingSecret: string): Uint8Array {
  return Buffer.from(signingSecret, "base64url");
}

/** Verify the original bytes before decoding or parsing JSON. */
export function verifyHuntSignature(input: {
  header: string | null;
  rawBody: Uint8Array;
  /** Each entry is decodeHuntSigningSecret(signing_secret), not the reply text. */
  allowedSecrets: readonly Uint8Array[];
  nowSeconds: number;
}): boolean {
  if (!Number.isSafeInteger(input.nowSeconds) || input.nowSeconds < 0 || !input.header || input.header.length > 160 ||
      input.rawBody.byteLength > MAX_BODY_BYTES || input.allowedSecrets.length < 1 || input.allowedSecrets.length > 2 ||
      input.allowedSecrets.some(secret => secret.byteLength < 32)) return false;
  const parts = input.header.split(",");
  if (parts.length < 2 || parts.length > 3 || !/^t=(0|[1-9]\d{0,15})$/.test(parts[0]!)) return false;
  const timestamp = Number(parts[0]!.slice(2));
  if (!Number.isSafeInteger(timestamp) || Math.abs(input.nowSeconds - timestamp) > SIGNATURE_TOLERANCE_SECONDS) return false;
  const signatures = parts.slice(1);
  if (signatures.some(part => !/^v1=[0-9a-f]{64}$/.test(part)) || new Set(signatures).size !== signatures.length) return false;
  let matched = false;
  for (const secret of input.allowedSecrets) {
    const expected = createHmac("sha256", secret).update(`${timestamp}.`).update(input.rawBody).digest();
    for (const signature of signatures) {
      const equal = timingSafeEqual(expected, Buffer.from(signature.slice(3), "hex"));
      matched = equal || matched;
    }
  }
  return matched;
}

/** Bound the body size before reading it. Select the endpoint by URL from trusted configuration. */
export function acceptExampleWebhook(input: {
  database: DatabaseSync;
  endpoint: Account & { endpointId: string; allowedSecrets: readonly Uint8Array[] };
  header: string | null;
  rawBody: Uint8Array;
  nowSeconds: number;
}): { status: 204 | 400 | 401 | 409 | 503 } {
  const { database, endpoint, rawBody } = input;
  if (!verifyHuntSignature({ ...input, allowedSecrets: endpoint.allowedSecrets })) return { status: 401 };
  let event: HuntEvent;
  try {
    const parsed = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(rawBody));
    if (!validateHuntEvent(parsed)) return { status: 400 };
    event = parsed;
  } catch {
    return { status: 400 };
  }
  const scope = accountScope(endpoint);
  if (!isUuid(endpoint.endpointId) || event.livemode !== endpoint.livemode ||
      event.organisation_id !== (endpoint.keyKind === "organisation" ? endpoint.accountId : undefined) ||
      (event.type === "webhook.test" && event.data.id !== endpoint.endpointId)) return { status: 401 };
  if (!["payment", "refund", "chargeback", "webhook_endpoint"].includes(event.data.type)) return { status: 400 };
  const digest = createHash("sha256").update(rawBody).digest("hex");
  let inTransaction = false;
  try {
    database.exec("BEGIN IMMEDIATE");
    inTransaction = true;
    // The receipt IS the pending job. A duplicate never resets an unfinished or completed job.
    database.prepare(`INSERT INTO webhook_receipts(scope,event_id,event_type,body_sha256,resource_id,resource_type)
      VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(scope,event_id) DO NOTHING`)
      .run(scope, event.id, event.type, digest, event.data.id, event.data.type);
    const receipt = database.prepare("SELECT body_sha256 FROM webhook_receipts WHERE scope=? AND event_id=?").get(scope, event.id);
    if (receipt?.body_sha256 !== digest) return { status: 409 };
    database.exec("COMMIT");
    inTransaction = false;
    return { status: 204 };
  } catch {
    return { status: 503 };
  } finally {
    if (inTransaction) database.exec("ROLLBACK");
  }
}

// Supply a server-side GET adapter. Select the scoped payments:read key by account,
// require HTTP 200 without redirects or caching, and return the entire v1 JSON envelope.
type Read = (account: Account, path: string) => Promise<unknown>;
function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

async function current(account: Account, read: Read, kind: string, id: string) {
  if (!isUuid(id) || !["payment", "refund", "chargeback"].includes(kind)) throw new Error("Unexpected resource");
  const result = await read(account, "/v1/" + kind + "s/" + id);
  if (!object(result) || result.ok !== true || result.api_version !== "v1" ||
      result.livemode !== account.livemode || !object(result.data)) throw new Error("Unexpected Hunt read");
  const row = result.data;
  const personPayment = account.keyKind === "person" && kind === "payment";
  const statuses = kind === "refund" ? ["pending", "succeeded", "failed"]
    : kind === "chargeback" ? ["opened", "updated", "resolved"]
    : personPayment ? ["created", "requires_action", "processing", "unknown", "failed_retryable", "failed_terminal", "succeeded"]
    : ["created", "submitted", "provider_acknowledged", "processing", "evidence_pending", "delayed", "failed", "refund_pending", "refunded", "succeeded", "reversed"];
  const { payment_id, amount_minor, currency, status } = row;
  if (row[kind + "_id"] !== id || !isUuid(payment_id) || typeof status !== "string" || !statuses.includes(status) ||
      typeof currency !== "string" || !/^[A-Z]{3}$/.test(currency) ||
      (personPayment ? Object.hasOwn(row, "environment") || typeof amount_minor !== "string" || !/^[1-9]\d*$/.test(amount_minor)
        : row.environment !== (account.livemode ? "live" : "test") || typeof amount_minor !== "number" ||
          !Number.isSafeInteger(amount_minor) || amount_minor <= 0)) throw new Error("Unconfirmed Hunt resource");
  return { payment_id, amount: String(amount_minor), currency, status };
}

/** Run one serial worker per account and mode. On error leave the job pending, pause
 * processing, bound transient retries and escalate unresolved reads for review. */
export async function processNextExampleWebhook(database: DatabaseSync, binding: Account, read: Read): Promise<boolean> {
  const account = Object.freeze({ keyKind: binding.keyKind, accountId: binding.accountId, livemode: binding.livemode });
  const scope = accountScope(account);
  const receipt = database.prepare(`SELECT event_id,event_type,resource_id,resource_type FROM webhook_receipts
    WHERE scope=? AND processed=0 ORDER BY rowid LIMIT 1`).get(scope);
  if (!receipt) return false;
  // Do not hold a SQLite write lock across a network read.
  const kind = String(receipt.resource_type);
  const resource = receipt.event_type === "webhook.test" ? null : await current(account, read, kind, String(receipt.resource_id));
  const payment = resource && kind !== "payment" ? await current(account, read, "payment", resource.payment_id) : resource;
  database.exec("BEGIN IMMEDIATE");
  try {
    const marked = database.prepare("UPDATE webhook_receipts SET processed=1 WHERE scope=? AND event_id=? AND processed=0")
      .run(scope, String(receipt.event_id));
    if (marked.changes === 1 && payment) {
      // Individual reads can still show succeeded after a refund. Keep a hold until manual reconciliation.
      const review = kind !== "payment" || receipt.event_type === "payment.refunded" ||
        ["refund_pending", "refunded", "reversed"].includes(payment.status);
      const updated = database.prepare(`INSERT INTO payment_ledger VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(scope,payment_id) DO UPDATE SET payment_status=excluded.payment_status,
          review_required=max(payment_ledger.review_required, excluded.review_required)
        WHERE payment_ledger.currency=excluded.currency AND payment_ledger.amount_minor=excluded.amount_minor`)
        .run(scope, payment.payment_id, payment.amount, payment.currency, payment.status, Number(review));
      if (updated.changes !== 1) throw new Error("Reconcile inconsistent payment amount or currency");
    }
    database.exec("COMMIT");
    return true;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}

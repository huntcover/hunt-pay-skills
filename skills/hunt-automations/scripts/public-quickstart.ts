/** Server-only Sandbox example. For offline use supply a local fetchImpl with v1 fixture responses. */
type Client = {
  origin: string;
  // Resolve the key and its account together from trusted server configuration.
  accountRef: string; // stable local identifier, never the API key
  keyKind: "organisation" | "person";
  apiKey: string;
  fetchImpl?: typeof fetch;
};
type Order = { amount_minor: number; currency: string; description: string };
type Write = Client & { idempotencyKey: string };
type StoredCommand = Pick<Write, "accountRef" | "keyKind" | "idempotencyKey"> & {
  path: string; body: string; environment: "test";
};

function requireClient({ origin, accountRef, keyKind, apiKey }: Client) {
  if (origin !== "https://app.huntcover.com") throw new Error("Unexpected Hunt origin");
  if (!accountRef?.trim() || !apiKey?.trim() || accountRef === apiKey || !["organisation", "person"].includes(keyKind)) {
    throw new Error("Check server account configuration");
  }
}

function uuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
function positive(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}
function currencyCode(value: unknown): value is string {
  return typeof value === "string" && /^[A-Z]{3}$/.test(value);
}
function timestamp(value: unknown) {
  return typeof value === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(value) && Number.isFinite(Date.parse(value));
}
function exact(row: Record<string, unknown>, fields: string[]) {
  return Object.keys(row).length === fields.length && fields.every(field => Object.hasOwn(row, field));
}

async function sandboxData(response: Response, status: number): Promise<Record<string, unknown>> {
  if (response.status !== status) throw new Error("Hunt API returned HTTP " + response.status);
  const result = await response.json();
  if (result?.ok !== true || result.api_version !== "v1" || result.livemode !== false ||
      !result.data || typeof result.data !== "object" || Array.isArray(result.data)) throw new Error("Unexpected Hunt API response");
  return result.data;
}

// Snapshot everything before awaiting a preflight or a retry. Persist only the public command.
function command<T>(input: Write, path: string, body: string, parse: (data: Record<string, unknown>) => T) {
  requireClient(input);
  const { origin, accountRef, keyKind, apiKey, idempotencyKey, fetchImpl = fetch } = input;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(idempotencyKey)) {
    throw new Error("Use a saved lowercase UUIDv7");
  }
  const stored: StoredCommand = Object.freeze({ accountRef, keyKind, environment: "test", path, idempotencyKey, body });
  const Authorization = "Bearer " + apiKey;
  async function execute() {
    const preflight = await fetchImpl(new URL("/v1/payment-links?limit=1", origin), {
      method: "GET", redirect: "error", cache: "no-store", headers: { Authorization },
    });
    if (preflight.status !== 200) throw new Error("Check payment_links:read and key access");
    const result = await preflight.json();
    if (result?.ok !== true || result.api_version !== "v1" || result.livemode !== false || !Array.isArray(result.data?.data)) {
      throw new Error("Sandbox check failed");
    }
    const response = await fetchImpl(new URL(path, origin), {
      method: "POST", redirect: "error",
      headers: { Authorization, "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
      body,
    });
    return parse(await sandboxData(response, 201));
  }
  return Object.freeze({ stored, execute });
}

const collectionFields = ["payment_link_id", "environment", "amount_minor", "currency", "description",
  "status", "created_at", "hunt_account_enabled", "card_enabled"];
function checkCollection(data: Record<string, unknown>, extra: string[]) {
  if (!exact(data, [...collectionFields, ...extra]) || !uuid(data.payment_link_id) || data.environment !== "test" ||
      !positive(data.amount_minor) || !currencyCode(data.currency) || typeof data.description !== "string" ||
      !timestamp(data.created_at) || typeof data.hunt_account_enabled !== "boolean" || typeof data.card_enabled !== "boolean") {
    throw new Error("Unexpected Hunt collection");
  }
  return data.payment_link_id;
}

export function createPaymentLinkCommand(input: Write & { body: Order }) {
  const { origin, keyKind } = input;
  const { amount_minor, currency } = input.body;
  const description = input.body.description?.trim();
  if (!description) throw new Error("A description is required");
  if (!positive(amount_minor) || !currencyCode(currency)) throw new Error("Invalid order");
  return command(input, "/v1/payment-links", JSON.stringify({ amount_minor, currency, description }), data => {
    const payment_link_id = checkCollection(data, ["url"]);
    const { url } = data;
    if (data.status !== "active" || data.amount_minor !== amount_minor || data.currency !== currency ||
        data.description !== description || typeof url !== "string" || (keyKind === "organisation"
          ? url !== origin + "/pay/" + payment_link_id
          : !url.startsWith(origin + "/checkout/") || !uuid(url.slice((origin + "/checkout/").length)))) {
      throw new Error("Unexpected Hunt Payment Link");
    }
    return { payment_link_id, url };
  });
}

/* @developer-docs-example same-key-retry:start */
// Use the full example above. Only retry a genuinely uncertain transport outcome.
export async function executePersistedPaymentLinkCommand(input: {
  command: ReturnType<typeof createPaymentLinkCommand>;
  persist: (command: StoredCommand) => Promise<void>;
  isUncertainTransportOutcome: (error: unknown) => boolean;
}) {
  const { command, persist, isUncertainTransportOutcome } = input;
  await persist(command.stored);
  try {
    return await command.execute();
  } catch (error) {
    if (!isUncertainTransportOutcome(error)) throw error;
    return command.execute();
  }
}
/* @developer-docs-example same-key-retry:end */

/* @developer-docs-example checkout-create:start */
// Use the same helpers as the link example. Persist command.stored before calling execute().
export function createCheckoutSessionCommand(input: Write & { paymentLinkId: string }) {
  const { origin, keyKind, paymentLinkId } = input;
  if (!uuid(paymentLinkId)) throw new Error("Invalid Payment Link ID");
  const field = keyKind === "organisation" ? "checkout_url" : "url";
  return command(input, "/v1/checkout-sessions", JSON.stringify({ payment_link_id: paymentLinkId }), data => {
    const payment_link_id = checkCollection(data, ["checkout_id", field]);
    const { checkout_id } = data;
    const url = data[field];
    if (payment_link_id !== paymentLinkId || !uuid(checkout_id) || data.status !== "awaiting_payment" ||
        typeof url !== "string" || url !== origin + "/checkout/" + checkout_id) {
      throw new Error("Unexpected Hunt Checkout");
    }
    return keyKind === "organisation" ? { checkout_id, payment_link_id, checkout_url: url } : { checkout_id, payment_link_id, url };
  });
}
/* @developer-docs-example checkout-create:end */

// Use a verified payment event ID from data.id. A checkout ID cannot identify a payment.
export async function readPayment(input: Client & { paymentId: string }) {
  requireClient(input);
  const { origin, apiKey, paymentId, keyKind, fetchImpl = fetch } = input;
  if (!uuid(paymentId)) throw new Error("Invalid payment ID");
  const response = await fetchImpl(new URL("/v1/payments/" + paymentId, origin), {
    method: "GET", redirect: "error", cache: "no-store", headers: { Authorization: "Bearer " + apiKey },
  });
  const data = await sandboxData(response, 200);
  const { payment_id, status, amount_minor, currency } = data;
  const person = keyKind === "person";
  const fields = ["payment_id", "status", "amount_minor", "currency", "created_at"];
  const statuses = person ? ["created", "requires_action", "processing", "unknown", "failed_retryable", "failed_terminal", "succeeded"]
    : ["created", "submitted", "provider_acknowledged", "processing", "evidence_pending", "delayed", "failed", "refund_pending", "refunded", "succeeded", "reversed"];
  if (!exact(data, person ? fields : [...fields, "environment"]) || payment_id !== paymentId ||
      !timestamp(data.created_at) || !currencyCode(currency) || typeof status !== "string" || !statuses.includes(status)) {
    throw new Error("Unexpected Hunt payment");
  }
  if (person) {
    if (typeof amount_minor !== "string" || !/^[1-9]\d*$/.test(amount_minor)) throw new Error("Invalid Individual amount");
  } else if (data.environment !== "test" || !positive(amount_minor)) throw new Error("Invalid Organisation payment");
  return { payment_id, status, amount_minor, currency };
}

---
name: hunt-errors-and-retries
description: Explains how to read Hunt Cover API errors, retry safely, respect rate limits and recover from unknown outcomes with idempotency keys. Use when a Hunt API call returns an error, times out, returns 409, 429 or 503, when the user asks how to retry a Hunt request, or when writing retry code for the Hunt API. Do not use for errors from other services.
license: MIT
compatibility: Written for the Hunt Organisation API v1 at https://app.huntcover.com.
metadata:
  author: Hunt Cover
  hunt-api-version: v1
  skill-version: 1.0.0
---

# Hunt errors, retries and idempotency

The assistant may use only the six approved Hunt MCP reads. Explain all other steps and draft code or requests for the developer to run. Never execute commands, send REST requests, access local credentials, change settings or update records. This applies in Sandbox and Live, even when a key is available. Reference links are for the developer.

The contract is https://www.huntcover.com/developers/openapi.yaml. The developer can check response codes in its error registry.

## Developer reference

The following instructions describe retry logic for the developer’s application. Offer examples using placeholders. Only the developer can send or retry a request, compare local bodies or rotate a secret.

### Response shape

- Success: ok true, data, meta (request_id and server_time), api_version v1 and livemode.
- Error: ok false, error (code, message, retryable and request_id), api_version v1 and livemode. Before authentication, and in every error reply to a person key, livemode is null.
- A person key that hits the request limit does not get this shape. The 429 body has error rate_limited and message at the top level, with a Retry-After header. A 503 from the request limiter is flat in the same way. Neither has request_id or X-Request-Id. Check for HTTP status 429 first, before reading error.code.
- Responses have Cache-Control no-store and, apart from the flat replies above, X-Request-Id. The request id is safe to share with Hunt support. Keys and full request bodies are not.
- Branch on HTTP status and error.code. Never branch on error.message.

### Idempotency for developer code

- Every POST and PATCH needs an Idempotency-Key header: a lowercase UUIDv7. The one exception is DELETE of a webhook endpoint, which takes none.
- The developer’s application generates the key and saves it with the exact request body before sending.
- A key lives 72 hours from the time inside it and may be at most five minutes ahead of Hunt's clock. A valid request returns Idempotency-Key-Expires-At.
- If a retry is appropriate after a timeout, the developer reuses the same key and body. Never make a new request because a reply is missing.
- Recommend no more than three retries with the same key. This cap is this skill's rule, not an API limit. After that, the developer should check the resource and retain the X-Request-Id for support.

### Error codes for developer code

- invalid_request, 400 or 422: fix the fields, or for 422 show the user that Hunt could not do the request as sent. Use a new key only if the meaning of the command changed.
- invalid_idempotency_key, 400: use the original current lowercase UUIDv7 key. Check the system clock.
- unauthorized, 401: the key is wrong, revoked or not for this environment. Stop. Do not try other keys.
- access_denied, 403: the key lacks the scope, the operation is not allowed for this key kind, or access is restricted. Tell the user which scope the call needs. Do not widen scopes yourself. A person key on an Organisation only operation gets this code.
- access_denied, 503, retryable: restrictions could not be confirmed. the developer checks the original outcome before retrying with the same key.
- not_found, 404: check the id and that you are in the right environment.
- request_timeout, 408: the developer can resend the unchanged command with the same key once the body is complete.
- idempotency_key_expired, 409: read the original resource or give the user the request id. Do not make a replacement automatically.
- idempotency_conflict, 409: the key was used with a different body. Ask the developer to compare the bodies locally and share only the names of differing fields. Never share request bodies or sensitive values. Do not send a third variant.
- idempotency_in_progress, 409: read the original resource before doing anything else.
- conflict, 409: read the current resource, then decide.
- attempt_pending, 409: a webhook attempt already exists. Wait.
- secret_already_revealed, 409: the developer must rotate the webhook signing secret.
- event_unavailable, 410: read the resource the event pointed at.
- request_too_large, 413: body is over 65,536 bytes.
- unsupported_media_type, 415: the application must use uncompressed UTF-8 application/json for a non empty POST or PATCH.
- rate_limited, 429, retryable: the application must wait the full Retry-After interval before retrying with the same key and body.
- dependency_unavailable, 503, retryable: the developer checks the original operation before considering a retry with the same key.
- A reply can carry an error.code that is not in this list. Treat it as a refusal: stop, show the user, do not retry.

### Rate limits

- Every request uses all applicable counters in a sliding one second window per Organisation and environment, per key and per operation family. The strictest exceeded limit wins.
- Read X-RateLimit-Limit, X-RateLimit-Remaining and X-RateLimit-Reset (Unix time) on responses.
- Restarting the process, changing IP or rotating the key does not reset the budget.
- The numbers are in the contract under x-rate-limits in the OpenAPI file at https://www.huntcover.com/developers/openapi.yaml. Do not copy them from here.
- Pause between status reads. Do not poll faster than the headers allow.

### Request limits

At most 65,536 bytes, five seconds to read the body, 16 levels of JSON nesting. Unknown fields, duplicate query parameters and an invalid currency are rejected.

## Scope of this skill

This plugin reads Hunt records through MCP and explains how developers manage their endpoints. It gives no steps that move money. A failure is never a reason to try a different request: read the resource first.

## Helping with a failed call

1. Ask for the HTTP status, error code and a redacted request ID if needed. Never ask for credentials or full bodies.
2. Explain the applicable rule above. If the outcome is unknown, tell the developer to check the original resource before retrying.
3. After three retries, advise the developer to stop and contact Hunt support with the request ID.

# Roblox Setup

## Roblox Studio

1. Enable HTTP requests in Game Settings -> Security.
2. Add `src/MakePayServer.lua` as a ModuleScript.
3. Require it from a Script running on the server.
4. Configure the backend relay URL and optional relay shared secret.

`HttpService:RequestAsync` only runs from server scripts and can fail when the
remote service times out or rejects the request, so the module wraps requests in
`pcall` and returns `(false, message)` on failure.

## Backend Relay

Deploy `examples/node-relay/server.js` or implement the same endpoints in your
own backend:

```text
POST /api/makepay/payment-links
POST /api/makepay/webhooks
```

Required environment:

```bash
MAKEPAY_KEY_ID=
MAKEPAY_KEY_SECRET=
MAKEPAY_WEBHOOK_SECRET=
MAKEPAY_BASE_URL=https://www.makecrypto.io
RELAY_SHARED_SECRET=
```

## Entitlements

Use the MakePay webhook to grant durable entitlements on your backend. Roblox
servers should then fetch entitlement state from that backend. Do not grant
items only because a player saw or opened a hosted checkout URL.

## Platform Policy

Review Roblox monetization and external payment policies before using hosted
payment links for any in-experience goods.


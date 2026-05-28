# Security Policy

## Reporting a Vulnerability

Please report suspected vulnerabilities privately through GitHub security
advisories for this repository.

Do not open public issues for credential exposure, webhook verification bypass,
relay authentication bypass, or entitlement-grant bugs.

## Security Notes

- Do not place MakePay merchant credentials in Roblox Studio assets.
- Use signed MakePay webhooks before granting durable entitlements.
- Use an optional relay shared secret to limit who can ask the backend to create
  links.
- Keep idempotency keys for webhook event processing in production.


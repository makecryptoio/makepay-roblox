const { createHmac, timingSafeEqual } = require('node:crypto');

const DEFAULT_BASE_URL = 'https://www.makecrypto.io';

function required(value, name) {
  if (!value || String(value).trim() === '') {
    throw new Error(`${name} is required.`);
  }
  return String(value).trim();
}

function verifyRelaySecret(headers, env = process.env) {
  const expected = env.RELAY_SHARED_SECRET || '';
  if (!expected) {
    return true;
  }
  return headers['x-makepay-relay-secret'] === expected;
}

async function createPaymentLink(input, options = {}) {
  const env = options.env || process.env;
  const fetchImpl = options.fetchImpl || fetch;
  const baseUrl = String(env.MAKEPAY_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, '');

  const response = await fetchImpl(`${baseUrl}/api/partner/v1/makepay/payment-links`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-MakeCrypto-Key-Id': required(env.MAKEPAY_KEY_ID, 'MAKEPAY_KEY_ID'),
      'X-MakeCrypto-Key-Secret': required(env.MAKEPAY_KEY_SECRET, 'MAKEPAY_KEY_SECRET'),
    },
    body: JSON.stringify({
      status: 'active',
      sendPaymentRequestEmail: false,
      payload: {
        title: input.title,
        description: input.description,
        amount: input.amount,
        currency: input.currency,
        orderId: input.sku,
        returnUrl: input.returnUrl,
        successUrl: input.successUrl || input.returnUrl,
        failureUrl: input.failureUrl,
        metadata: {
          platform: 'roblox',
          playerUserId: input.playerUserId,
          playerName: input.playerName,
          sku: input.sku,
        },
      },
    }),
  });

  const text = await response.text();
  const json = text ? JSON.parse(text) : {};

  if (!response.ok) {
    const message = json && (json.message || json.error) ? json.message || json.error : 'MakePay request failed.';
    throw new Error(message);
  }

  const link = json.paymentLink && typeof json.paymentLink === 'object' ? json.paymentLink : json;
  return {
    uid: link.uid || link.id || '',
    checkoutUrl: link.checkoutUrl || link.publicUrl || '',
    publicUrl: link.publicUrl || link.checkoutUrl || '',
    status: link.status || '',
  };
}

function verifyWebhook(rawBody, signatureHeader, secret, toleranceSeconds = 300) {
  if (!rawBody || !signatureHeader || !secret) {
    return false;
  }

  const parts = Object.fromEntries(
    String(signatureHeader).split(',').map((part) => {
      const [key, value] = part.trim().split('=');
      return [key, value];
    }),
  );

  if (!parts.t || !parts.v1 || !/^[a-f0-9]+$/i.test(parts.v1)) {
    return false;
  }

  const timestamp = Number(parts.t);
  if (!Number.isFinite(timestamp) || timestamp <= 0) {
    return false;
  }

  if (toleranceSeconds > 0 && Math.abs(Math.floor(Date.now() / 1000) - timestamp) > toleranceSeconds) {
    return false;
  }

  const expected = createHmac('sha256', secret).update(`${parts.t}.${rawBody}`).digest('hex');
  const expectedBuffer = Buffer.from(expected, 'hex');
  const actualBuffer = Buffer.from(parts.v1, 'hex');
  return expectedBuffer.length === actualBuffer.length && timingSafeEqual(expectedBuffer, actualBuffer);
}

module.exports = {
  createPaymentLink,
  verifyRelaySecret,
  verifyWebhook,
};


const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');
const test = require('node:test');

const { createPaymentLink, verifyRelaySecret, verifyWebhook } = require('../examples/node-relay/makepay');

test('createPaymentLink includes Roblox player metadata', async () => {
  const result = await createPaymentLink({
    title: 'VIP Rank',
    amount: '4.99',
    currency: 'USD',
    sku: 'vip_rank',
    playerUserId: 12345,
    playerName: 'Builder',
  }, {
    env: {
      MAKEPAY_KEY_ID: 'mk_test',
      MAKEPAY_KEY_SECRET: 'mksec_test',
      MAKEPAY_BASE_URL: 'https://www.makecrypto.io',
    },
    fetchImpl: async (url, options) => {
      assert.equal(url, 'https://www.makecrypto.io/api/partner/v1/makepay/payment-links');
      assert.equal(options.headers['X-MakeCrypto-Key-Id'], 'mk_test');
      const body = JSON.parse(options.body);
      assert.equal(body.payload.metadata.platform, 'roblox');
      assert.equal(body.payload.metadata.playerUserId, 12345);

      return {
        ok: true,
        text: async () => JSON.stringify({
          paymentLink: {
            uid: 'pay_123',
            checkoutUrl: 'https://makepay.io/payment/pay_123',
          },
        }),
      };
    },
  });

  assert.equal(result.uid, 'pay_123');
});

test('verifyRelaySecret supports optional shared secret', () => {
  assert.equal(verifyRelaySecret({}, {}), true);
  assert.equal(
    verifyRelaySecret({ 'x-makepay-relay-secret': 'relay_test' }, { RELAY_SHARED_SECRET: 'relay_test' }),
    true,
  );
  assert.equal(
    verifyRelaySecret({ 'x-makepay-relay-secret': 'wrong' }, { RELAY_SHARED_SECRET: 'relay_test' }),
    false,
  );
});

test('verifyWebhook accepts signed MakePay body', () => {
  const rawBody = '{"type":"payment.paid"}';
  const timestamp = Math.floor(Date.now() / 1000);
  const digest = createHmac('sha256', 'whsec_test').update(`${timestamp}.${rawBody}`).digest('hex');

  assert.equal(verifyWebhook(rawBody, `t=${timestamp},v1=${digest}`, 'whsec_test'), true);
});


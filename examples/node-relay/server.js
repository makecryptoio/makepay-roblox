const { createServer } = require('node:http');
const { createPaymentLink, verifyRelaySecret, verifyWebhook } = require('./makepay');

const port = Number(process.env.PORT || 8791);

async function readBody(request) {
  const chunks = [];
  for await (const chunk of request) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function sendJson(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(body));
}

async function handleRequest(request, response) {
  const url = new URL(request.url, 'http://localhost');

  if (request.method === 'POST' && url.pathname === '/api/makepay/payment-links') {
    if (!verifyRelaySecret(request.headers)) {
      sendJson(response, 401, { error: 'Invalid relay secret.' });
      return;
    }

    try {
      const input = JSON.parse(await readBody(request));
      sendJson(response, 200, await createPaymentLink(input));
    } catch (error) {
      sendJson(response, 400, { error: error.message });
    }
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/makepay/webhooks') {
    const rawBody = await readBody(request);
    const valid = verifyWebhook(
      rawBody,
      request.headers['x-makepay-signature'],
      process.env.MAKEPAY_WEBHOOK_SECRET || '',
    );

    if (!valid) {
      sendJson(response, 401, { error: 'Invalid MakePay signature.' });
      return;
    }

    sendJson(response, 200, { ok: true });
    return;
  }

  sendJson(response, 404, { error: 'Not found' });
}

if (require.main === module) {
  createServer((request, response) => {
    handleRequest(request, response).catch((error) => {
      sendJson(response, 500, { error: error.message });
    });
  }).listen(port, () => {
    console.log(`MakePay Roblox relay listening on http://localhost:${port}`);
  });
}

module.exports = {
  handleRequest,
};


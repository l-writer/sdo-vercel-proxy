export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const targetPath = req.url.replace(/^\/api\/proxy/, '');
  const targetUrl = 'https://generativelanguage.googleapis.com' + targetPath;

  const body = req.method === 'POST'
    ? (typeof req.body === 'string' ? req.body : JSON.stringify(req.body))
    : undefined;

  const response = await fetch(targetUrl, {
    method: req.method,
    headers: { 'Content-Type': 'application/json' },
    body,
  });

  const data = await response.text();
  res.setHeader('Content-Type', response.headers.get('content-type') || 'application/json');
  res.status(response.status).send(data);
}

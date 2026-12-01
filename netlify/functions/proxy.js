export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const GROQ_KEY = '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';
  const BASE_URL = 'https://api.groq.com/openai/v1';

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const prompt = body.prompt;
    if (!prompt) {
      return res.status(400).json({ error: 'No prompt provided' });
    }

    const mRes = await fetch(`${BASE_URL}/models`, {
      headers: { 'Authorization': `Bearer ${GROQ_KEY}` }
    });
    if (!mRes.ok) {
      const errText = await mRes.text();
      return res.status(mRes.status).json({ error: `models: ${errText.slice(0, 120)}` });
    }

    const mData = await mRes.json();
    const exclude = /whisper|tts|playai|guard|embed|moderation|orpheus|safeguard|audio|vision-preview/i;
    const models = (mData?.data || [])
      .map(m => m.id)
      .filter(id => id && !exclude.test(id))
      .sort((a, b) => {
        const score = id => /llama-4-maverick|gpt-oss-120b|kimi-k2|qwen.*32b|deepseek/i.test(id) ? 1 : (/llama-4|llama-3\.3|qwen|gpt-oss/i.test(id) ? 2 : 3);
        return score(a) - score(b);
      });

    let lastStatus = 502;
    let lastErr = 'No available models';

    for (const model of models) {
      const gRes = await fetch(`${BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${GROQ_KEY}`
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0
        })
      });

      if (!gRes.ok) {
        lastStatus = gRes.status;
        lastErr = `${model}: ${(await gRes.text()).slice(0, 100)}`;
        continue;
      }

      const data = await gRes.json();
      const raw = (data?.choices?.[0]?.message?.content || '').trim();
      const reply = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
      if (reply) {
        return res.status(200).json({ reply, model });
      }
    }

    return res.status(lastStatus).json({ error: lastErr });
  } catch (e) {
    return res.status(500).json({ error: e.message || String(e) });
  }
}

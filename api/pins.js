// Vercel serverless API - pin CRUD using Vercel Blob storage
// Each write creates a new blob (addRandomSuffix) to bypass CDN caching
// Reads use list() to find the latest blob
const { put, list, del } = require('@vercel/blob');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const { method, query: qs, body } = req;
  const roomId = qs.room_id || 'default';
  const prefix = `pins-${roomId}`;

  // Find and read the latest pins blob
  async function readJson() {
    try {
      const { blobs } = await list({ prefix, token: process.env.BLOB_READ_WRITE_TOKEN, limit: 10 });
      if (blobs && blobs.length > 0) {
        // Sort by uploadedAt descending to get the latest
        blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
        const r = await fetch(blobs[0].url, { cache: 'no-store' });
        if (r.ok) return { data: await r.json(), url: blobs[0].url };
      }
    } catch(e) {}
    return { data: [], url: null };
  }

  // Write new blob with random suffix + delete old ones
  async function writeJson(data) {
    // Delete old blobs with same prefix
    try {
      const { blobs } = await list({ prefix, token: process.env.BLOB_READ_WRITE_TOKEN, limit: 50 });
      if (blobs && blobs.length > 0) {
        const oldUrls = blobs.map(b => b.url);
        await del(oldUrls, { token: process.env.BLOB_READ_WRITE_TOKEN });
      }
    } catch(e) {}

    // Write new blob with random suffix for cache busting
    await put(`${prefix}.json`, JSON.stringify(data), {
      access: 'public',
      contentType: 'application/json',
      addRandomSuffix: true,
      token: process.env.BLOB_READ_WRITE_TOKEN
    });
  }

  try {
    if (method === 'GET') {
      const { data } = await readJson();
      return res.status(200).json(data);
    }

    if (method === 'POST') {
      const pin = typeof body === 'string' ? JSON.parse(body) : body;
      const { data: pins } = await readJson();
      const idx = pins.findIndex(p => p.id === pin.id);
      if (idx >= 0) pins[idx] = pin;
      else pins.push(pin);
      await writeJson(pins);
      return res.status(201).json(pin);
    }

    if (method === 'DELETE') {
      const id = qs.id;
      if (!id) return res.status(400).json({ error: 'Missing id' });
      const { data: pins } = await readJson();
      const filtered = pins.filter(p => p.id !== id);
      await writeJson(filtered);
      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
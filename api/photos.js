// Vercel serverless API - photo gallery CRUD using Vercel Blob storage
// Each write creates a new blob (addRandomSuffix) to bypass CDN caching
const { put, list, del } = require('@vercel/blob');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const { method, query: qs, body } = req;
  const roomId = qs.room_id || 'default';
  const prefix = `photos-${roomId}`;

  async function readJson() {
    try {
      const { blobs } = await list({ prefix, token: process.env.BLOB_READ_WRITE_TOKEN, limit: 10 });
      if (blobs && blobs.length > 0) {
        blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
        const r = await fetch(blobs[0].url, { cache: 'no-store' });
        if (r.ok) return await r.json();
      }
    } catch(e) {}
    return [];
  }

  async function writeJson(data) {
    try {
      const { blobs } = await list({ prefix, token: process.env.BLOB_READ_WRITE_TOKEN, limit: 50 });
      if (blobs && blobs.length > 0) {
        await del(blobs.map(b => b.url), { token: process.env.BLOB_READ_WRITE_TOKEN });
      }
    } catch(e) {}
    await put(`${prefix}.json`, JSON.stringify(data), {
      access: 'public',
      contentType: 'application/json',
      addRandomSuffix: true,
      token: process.env.BLOB_READ_WRITE_TOKEN
    });
  }

  try {
    if (method === 'GET') {
      const galleries = await readJson();
      const result = galleries.map(g => ({
        id: g.id, url: g.photo_url, name: g.photo_name, pins: g.pins || [],
        gps: g.gps || null, heading: g.heading || null
      }));
      return res.status(200).json(result);
    }

    if (method === 'POST') {
      const data = typeof body === 'string' ? JSON.parse(body) : body;
      let galleries = await readJson();
      const entry = {
        id: data.id, room_id: roomId, photo_url: data.url,
        photo_name: data.name || 'Photo', pins: data.pins || [],
        created_at: data.created_at || Date.now(),
        gps: data.gps || null, heading: data.heading || null
      };
      const idx = galleries.findIndex(g => g.id === entry.id);
      if (idx >= 0) galleries[idx] = entry;
      else galleries.push(entry);
      await writeJson(galleries);
      return res.status(201).json(entry);
    }

    if (method === 'PUT') {
      const id = qs.id;
      if (!id) return res.status(400).json({ error: 'Missing id' });
      const data = typeof body === 'string' ? JSON.parse(body) : body;
      let galleries = await readJson();
      const idx = galleries.findIndex(g => g.id === id);
      if (idx < 0) return res.status(404).json({ error: 'Photo not found' });
      if (data.pins !== undefined) galleries[idx].pins = data.pins;
      if (data.name !== undefined) galleries[idx].photo_name = data.name;
      if (data.url !== undefined) galleries[idx].photo_url = data.url;
      await writeJson(galleries);
      return res.status(200).json(galleries[idx]);
    }

    if (method === 'DELETE') {
      const id = qs.id;
      if (!id) return res.status(400).json({ error: 'Missing id' });
      let galleries = await readJson();
      galleries = galleries.filter(g => g.id !== id);
      await writeJson(galleries);
      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
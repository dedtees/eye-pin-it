// Vercel serverless API - handles pin CRUD for Eye Pin It
// Uses Supabase service role key from environment variables

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://ckoyvtwnvugfcdrytwnc.supabase.co';
const SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || '';

const HEADERS = {
  'apikey': SERVICE_KEY,
  'Authorization': `Bearer ${SERVICE_KEY}`,
  'Content-Type': 'application/json'
};

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const { method, query: qs, body } = req;

  try {
    if (method === 'GET') {
      const roomId = qs.room_id || 'default';
      const response = await fetch(
        `${SUPABASE_URL}/rest/v1/location_pins?room_id=eq.${roomId}&order=created_at.desc`,
        { headers: HEADERS }
      );
      if (!response.ok) {
        const err = await response.text();
        return res.status(response.status).json({ error: err });
      }
      const pins = await response.json();
      return res.status(200).json(pins);
    }

    if (method === 'POST') {
      const pin = typeof body === 'string' ? JSON.parse(body) : body;
      const response = await fetch(`${SUPABASE_URL}/rest/v1/location_pins`, {
        method: 'POST',
        headers: { ...HEADERS, 'Prefer': 'return=representation', 'On-Conflict': 'id' },
        body: JSON.stringify(pin)
      });
      if (!response.ok) {
        const err = await response.text();
        return res.status(response.status).json({ error: err });
      }
      const created = await response.json();
      return res.status(201).json(created[0] || created);
    }

    if (method === 'DELETE') {
      const id = qs.id;
      if (!id) return res.status(400).json({ error: 'Missing id' });
      const response = await fetch(
        `${SUPABASE_URL}/rest/v1/location_pins?id=eq.${id}`,
        { method: 'DELETE', headers: HEADERS }
      );
      if (!response.ok) {
        const err = await response.text();
        return res.status(response.status).json({ error: err });
      }
      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
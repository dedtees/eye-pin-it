// Vercel serverless API - handles photo uploads to Supabase Storage
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://ckoyvtwnvugfcdrytwnc.supabase.co';
const SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || '';

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const { fileName, fileBase64, contentType } = body;

    if (!fileName || !fileBase64) {
      return res.status(400).json({ error: 'Missing fileName or fileBase64' });
    }

    const buffer = Buffer.from(fileBase64.split(',')[1] || fileBase64, 'base64');
    const path = `uploads/${Date.now()}-${fileName}`;

    const uploadRes = await fetch(
      `${SUPABASE_URL}/storage/v1/object/pin-photos/${path}`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${SERVICE_KEY}`,
          'Content-Type': contentType || 'image/jpeg',
          'x-upsert': 'true'
        },
        body: buffer
      }
    );

    if (!uploadRes.ok) {
      const err = await uploadRes.text();
      return res.status(uploadRes.status).json({ error: err });
    }

    const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/pin-photos/${path}`;
    return res.status(201).json({ url: publicUrl });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
// Vercel serverless API - photo uploads to Vercel Blob
const { put } = require('@vercel/blob');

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

    const blob = await put(path, buffer, {
      access: 'public',
      contentType: contentType || 'image/jpeg',
      addRandomSuffix: false,
      token: process.env.BLOB_READ_WRITE_TOKEN,
      storeId: process.env.BLOB_STORE_ID
    });

    return res.status(201).json({ url: blob.url });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
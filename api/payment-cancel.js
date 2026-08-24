const MIDTRANS_URL = process.env.MIDTRANS_IS_PRODUCTION === 'true' ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com';
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const key = process.env.MIDTRANS_SERVER_KEY;
    if (!key) throw new Error('MIDTRANS_SERVER_KEY belum diatur di environment Vercel.');
    const { orderId } = req.body || {};
    if (!orderId) return res.status(400).json({ error: 'orderId wajib diisi.' });
    const r = await fetch(`${MIDTRANS_URL}/v2/${encodeURIComponent(orderId)}/cancel`, { method:'POST', headers:{ Authorization:`Basic ${Buffer.from(`${key}:`).toString('base64')}` } });
    const d = await r.json();
    if (!r.ok) return res.status(r.status).json({ error:d.status_message || 'Cancel payment gagal.', raw:d });
    return res.status(200).json({ status:'CANCELLED', raw:d });
  } catch(e) { return res.status(500).json({ error:e.message || 'Payment cancel failed.' }); }
}

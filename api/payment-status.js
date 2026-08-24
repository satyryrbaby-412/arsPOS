const MIDTRANS_URL = process.env.MIDTRANS_IS_PRODUCTION === 'true' ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com';
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const orderId = req.query?.order_id;
    const key = process.env.MIDTRANS_SERVER_KEY;
    if (!key) throw new Error('MIDTRANS_SERVER_KEY belum diatur di environment Vercel.');
    if (!orderId) return res.status(400).json({ error: 'order_id wajib diisi.' });
    const r = await fetch(`${MIDTRANS_URL}/v2/${encodeURIComponent(orderId)}/status`, { headers: { Authorization: `Basic ${Buffer.from(`${key}:`).toString('base64')}` } });
    const d = await r.json();
    if (!r.ok) return res.status(r.status).json({ error: d.status_message || 'Status payment gagal.', raw: d });
    let status = 'PENDING';
    if (d.transaction_status === 'settlement' || d.transaction_status === 'capture') status = 'PAID';
    else if (['deny','cancel','failure'].includes(d.transaction_status)) status = 'FAILED';
    else if (d.transaction_status === 'expire') status = 'EXPIRED';
    return res.status(200).json({ status, transactionId: d.transaction_id || null, rawStatus: d.transaction_status });
  } catch (e) { return res.status(500).json({ error: e.message || 'Payment status failed.' }); }
}

// Midtrans webhook endpoint. Keep business mutations server-side after verifying signature.
import crypto from 'node:crypto';
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const body = req.body || {};
  const key = process.env.MIDTRANS_SERVER_KEY;
  if (!key) return res.status(500).json({ error: 'MIDTRANS_SERVER_KEY belum diatur.' });
  const expected = crypto.createHash('sha512').update(`${body.order_id || ''}${body.status_code || ''}${body.gross_amount || ''}${key}`).digest('hex');
  if (!body.signature_key || body.signature_key !== expected) return res.status(401).json({ error: 'Invalid signature' });
  return res.status(200).json({ ok: true, order_id: body.order_id, transaction_status: body.transaction_status });
}

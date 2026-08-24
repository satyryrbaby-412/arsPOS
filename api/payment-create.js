const MIDTRANS_URL = process.env.MIDTRANS_IS_PRODUCTION === 'true'
  ? 'https://api.midtrans.com'
  : 'https://api.sandbox.midtrans.com';

function authHeader() {
  const key = process.env.MIDTRANS_SERVER_KEY;
  if (!key) throw new Error('MIDTRANS_SERVER_KEY belum diatur di environment Vercel.');
  return `Basic ${Buffer.from(`${key}:`).toString('base64')}`;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const { orderId, total, method, bank, items = [] } = req.body || {};
    if (!orderId || !Number.isFinite(Number(total)) || Number(total) <= 0) return res.status(400).json({ error: 'orderId dan total wajib valid.' });
    const amount = Math.round(Number(total));
    const item_details = items.map((item) => ({
      id: String(item.id), price: Math.round(Number(item.price)), quantity: Math.max(1, Number(item.qty || 1)), name: String(item.name).slice(0, 50)
    }));
    const base = { transaction_details: { order_id: orderId, gross_amount: amount }, item_details };
    let body;
    if (method === 'QRIS') {
      body = { ...base, payment_type: 'gopay', gopay: { enable_callback: false } };
    } else if (method === 'Transfer') {
      const allowed = new Set(['bca','bni','bri','permata','cimb']);
      const chosen = allowed.has(String(bank).toLowerCase()) ? String(bank).toLowerCase() : 'bca';
      body = { ...base, payment_type: 'bank_transfer', bank_transfer: { bank: chosen } };
    } else return res.status(400).json({ error: 'Payment method tidak didukung.' });

    const response = await fetch(`${MIDTRANS_URL}/v2/charge`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: authHeader() }, body: JSON.stringify(body)
    });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.status_message || 'Midtrans menolak pembayaran.', raw: data });
    const actions = Array.isArray(data.actions) ? data.actions : [];
    const qrAction = actions.find(a => a.name === 'generate-qr-code' || String(a.name || '').includes('qr-code'));
    const va = Array.isArray(data.va_numbers) ? data.va_numbers[0] : null;
    return res.status(200).json({
      provider: 'midtrans', status: data.transaction_status === 'settlement' ? 'PAID' : 'PENDING',
      transactionId: data.transaction_id || null, reference: data.reference_id || data.order_id || orderId,
      qrString: data.qr_string || null, qrUrl: qrAction?.url || null,
      vaNumber: va?.va_number || null, bank: va?.bank || bank || null, expiresAt: data.expiry_time || null
    });
  } catch (error) { return res.status(500).json({ error: error.message || 'Payment create failed.' }); }
}

const express = require('express');
const path = require('path');
const crypto = require('crypto');

const KEY = process.env.FEDAPAY_SECRET_KEY;
const API = process.env.FEDAPAY_ENV === 'live' ? 'https://api.fedapay.com/v1' : 'https://sandbox-api.fedapay.com/v1';
const BASE = process.env.BASE_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:3000';
const PRICE = { single: +process.env.PRICE_SINGLE || 300, sheet: +process.env.PRICE_SHEET || 500 };
const orders = new Map(); // en mémoire : perdu si le serveur redémarre (base de données à prévoir)
const TTL = 60 * 60 * 1000;

// Le serveur lit les dimensions du JPEG : le navigateur ne choisit pas le tarif
function size(b) {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  for (let i = 2; i + 9 < b.length && b[i] === 0xff; i += 2 + b.readUInt16BE(i + 2))
    if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
  return null;
}
async function feda(route, method = 'GET', body) {
  const r = await fetch(API + route, { method, signal: AbortSignal.timeout(20000),
    headers: { Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body) });
  if (!r.ok) throw new Error('FedaPay ' + r.status);
  return r.json();
}
const tx = r => r['v1/transaction'] || r;

const app = express();
app.disable('x-powered-by');
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/orders', express.raw({ type: 'image/jpeg', limit: '8mb' }), async (req, res) => {
  const dim = Buffer.isBuffer(req.body) && size(req.body);
  if (!dim) return res.status(400).json({ error: 'Fichier invalide' });
  if (!KEY) return res.status(503).json({ error: 'Paiement non configuré' });
  for (const [k, o] of orders) if (o.expires < Date.now()) orders.delete(k);
  if (orders.size >= 40) return res.status(503).json({ error: 'Serveur occupé, réessayez' });
  const sheet = String(dim.slice().sort((a, b) => a - b)) === '1181,1772';
  const amount = sheet ? PRICE.sheet : PRICE.single;
  const id = crypto.randomUUID();
  try {
    const t = tx(await feda('/transactions', 'POST', { description: 'ID PHOTO LEFRANC ' + (sheet ? 'planche' : 'photo'),
      amount, currency: { iso: 'XOF' }, callback_url: BASE + '/?order=' + id }));
    const { url } = await feda('/transactions/' + t.id + '/token', 'POST');
    orders.set(id, { file: req.body, txId: t.id, amount, expires: Date.now() + TTL });
    res.json({ id, url, amount });
  } catch (e) { console.error(e.message); res.status(502).json({ error: 'Paiement indisponible' }); }
});

app.get('/api/orders/:id/file', async (req, res) => {
  const o = orders.get(req.params.id);
  if (!o || o.expires < Date.now()) return res.status(404).json({ error: 'Commande expirée' });
  try {
    const t = tx(await feda('/transactions/' + o.txId)); // vérification réelle auprès de FedaPay
    if (t.status !== 'approved' || Number(t.amount) !== o.amount) return res.status(402).json({ error: 'Paiement non confirmé' });
    res.set({ 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store',
      'Content-Disposition': 'attachment; filename="id-photo-lefranc.jpg"' }).send(o.file);
  } catch (e) { console.error(e.message); res.status(502).json({ error: 'Vérification impossible' }); }
});

app.listen(process.env.PORT || 3000, () => console.log('ID PHOTO LEFRANC démarré'));

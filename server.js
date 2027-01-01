const express = require('express');
const path = require('path');
const crypto = require('crypto');

const KEY = process.env.FEDAPAY_SECRET_KEY;
const API = process.env.FEDAPAY_ENV === 'live' ? 'https://api.fedapay.com/v1' : 'https://sandbox-api.fedapay.com/v1';
const BASE = process.env.BASE_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:3000';
const PRICE = { single: +process.env.PRICE_SINGLE || 300, sheet: +process.env.PRICE_SHEET || 500 };
// Aucune commande gardée en mémoire : un redémarrage ne fait rien perdre
const sign = v => crypto.createHmac('sha256', KEY).update(v).digest('hex');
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
  const sheet = String(dim.slice().sort((a, b) => a - b)) === '1181,1772';
  const amount = sheet ? PRICE.sheet : PRICE.single;
  try {
    const t = tx(await feda('/transactions', 'POST', { description: 'ID PHOTO LEFRANC ' + (sheet ? 'planche' : 'photo'),
      amount, currency: { iso: 'XOF' }, callback_url: BASE + '/' }));
    const { url } = await feda('/transactions/' + t.id + '/token', 'POST');
    const data = t.id + '.' + amount;
    res.json({ token: data + '.' + sign(data), url, amount });
  } catch (e) { console.error(e.message); res.status(502).json({ error: 'Paiement indisponible' }); }
});

app.get('/api/check', async (req, res) => {
  const [txId, amount, mac] = String(req.query.token).split('.');
  if (!KEY || !mac || mac !== sign(txId + '.' + amount)) return res.status(400).json({ error: 'Commande invalide' });
  try {
    const t = tx(await feda('/transactions/' + encodeURIComponent(txId))); // vérification auprès de FedaPay
    if (t.status !== 'approved' || Number(t.amount) !== Number(amount))
      return res.status(402).json({ error: 'Paiement non confirmé (' + t.status + ')' });
    res.set('Cache-Control', 'no-store').json({ paid: true });
  } catch (e) { console.error(e.message); res.status(502).json({ error: 'Vérification impossible' }); }
});

app.listen(process.env.PORT || 3000, () => console.log('ID PHOTO LEFRANC démarré'));

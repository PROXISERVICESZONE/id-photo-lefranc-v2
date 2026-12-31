// Paiement : le fichier n'est rendu par le serveur qu'après confirmation FedaPay
window.pay = async blob => {
  say('Préparation du paiement…');
  try {
    const r = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: blob });
    const o = await r.json();
    if (!r.ok) throw new Error(o.error);
    location.href = o.url;
  } catch (e) { say('Paiement impossible : ' + e.message) }
};
const order = new URLSearchParams(location.search).get('order');
if (order) {
  const b = document.createElement('button');
  b.className = 'p'; b.textContent = 'RÉCUPÉRER MON FICHIER PAYÉ';
  b.onclick = async () => {
    say('Vérification du paiement…');
    const r = await fetch('/api/orders/' + encodeURIComponent(order) + '/file').catch(() => null);
    if (!r?.ok) { say(r ? (await r.json()).error : 'Connexion impossible'); return }
    const a = document.createElement('a'); a.href = URL.createObjectURL(await r.blob()); a.download = 'id-photo-lefranc.jpg'; a.click(); say('Paiement confirmé.');
  };
  document.getElementById('s1').prepend(b);
}

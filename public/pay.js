// Paiement : le fichier n'est rendu par le serveur qu'après confirmation FedaPay
const memo = v => { try { if (v === undefined) return localStorage.getItem('commande'); localStorage.setItem('commande', v) } catch (e) {} return null };

window.pay = async blob => {
  say('Préparation du paiement…');
  try {
    const r = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: blob });
    const o = await r.json();
    if (!r.ok) throw new Error(o.error);
    memo(o.id);
    location.href = o.url;
  } catch (e) { say('Paiement impossible : ' + e.message) }
};

const order = new URLSearchParams(location.search).get('order') || memo();
if (order) {
  const b = document.createElement('button');
  b.className = 'p'; b.textContent = 'RÉCUPÉRER MON FICHIER PAYÉ';
  b.onclick = async () => {
    say('Vérification du paiement…');
    try {
      const r = await fetch('/api/orders/' + encodeURIComponent(order) + '/file');
      if (!r.ok) { say((await r.json()).error + ' (commande ' + order.slice(0, 8) + ')'); return }
      const url = URL.createObjectURL(await r.blob());
      // Lien visible : à toucher si le téléchargement automatique est bloqué
      const a = document.createElement('a');
      a.href = url; a.download = 'id-photo-lefranc.jpg'; a.className = 'f p'; a.textContent = 'ENREGISTRER MA PHOTO';
      b.after(a); a.click(); say('Paiement confirmé.');
    } catch (e) { say('Connexion impossible, réessayez.') }
  };
  document.getElementById('s1').prepend(b);
}

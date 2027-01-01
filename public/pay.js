// La photo reste dans le téléphone ; le serveur confirme seulement le paiement
const store = (mode, run) => new Promise((ok, ko) => {
  const o = indexedDB.open('idphoto', 1);
  o.onupgradeneeded = () => o.result.createObjectStore('c');
  o.onerror = () => ko(o.error);
  o.onsuccess = () => { const t = o.result.transaction('c', mode), q = run(t.objectStore('c'));
    t.oncomplete = () => ok(q.result); t.onerror = () => ko(t.error) };
});
const recover = document.createElement('button');
recover.className = 'p'; recover.textContent = 'RÉCUPÉRER MON FICHIER PAYÉ';

window.pay = async blob => {
  say('Préparation du paiement…');
  try {
    const r = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: blob });
    const o = await r.json();
    if (!r.ok) throw new Error(o.error);
    await store('readwrite', s => s.put({ token: o.token, blob }, 'last'));
    location.href = o.url;
  } catch (e) { say('Paiement impossible : ' + e.message) }
};

recover.onclick = async () => {
  say('Vérification du paiement…');
  try {
    const c = await store('readonly', s => s.get('last'));
    const r = await fetch('/api/check?token=' + encodeURIComponent(c.token));
    if (!r.ok) { say((await r.json()).error); return }
    const reader = new FileReader();
    reader.onload = () => {
      document.getElementById('paid')?.remove();
      const box = document.createElement('div'); box.id = 'paid';
      box.innerHTML = '<a class="f p" download="id-photo-lefranc.jpg">ENREGISTRER MA PHOTO</a><p>Si rien ne se passe, appuyez longuement sur l’image puis « Télécharger l’image ».</p><img alt="Votre photo payée" style="max-width:100%">';
      box.querySelector('a').href = URL.createObjectURL(c.blob);
      box.querySelector('img').src = reader.result;
      recover.after(box); say('Paiement confirmé.');
    };
    reader.readAsDataURL(c.blob);
  } catch (e) { say('Vérification impossible, réessayez.') }
};
store('readonly', s => s.get('last')).then(c => { if (c) document.getElementById('s1').prepend(recover) }).catch(() => {});

// Déjà bu : stockage local (IndexedDB). Rien ne quitte le téléphone.
const NOM_BD = 'deja-bu';
const VERSION_BD = 1;
let promesseBd = null;

function ouvrir() {
  if (promesseBd) return promesseBd;
  promesseBd = new Promise((ok, ko) => {
    const req = indexedDB.open(NOM_BD, VERSION_BD);
    req.onupgradeneeded = () => {
      const bd = req.result;
      if (!bd.objectStoreNames.contains('produits')) {
        const s = bd.createObjectStore('produits', { keyPath: 'id' });
        s.createIndex('codes', 'codes', { multiEntry: true });
      }
      if (!bd.objectStoreNames.contains('photos')) bd.createObjectStore('photos', { keyPath: 'id' });
    };
    req.onsuccess = () => {
      const bd = req.result;
      bd.onversionchange = () => bd.close();
      bd.onclose = () => { promesseBd = null; };
      ok(bd);
    };
    req.onerror = () => { promesseBd = null; ko(req.error); };
  });
  return promesseBd;
}

function fin(t) {
  return new Promise((ok, ko) => {
    t.oncomplete = () => ok();
    t.onerror = () => ko(t.error);
    t.onabort = () => ko(t.error || new Error('Transaction annulée'));
  });
}

function lireTout(magasin) {
  return ouvrir().then(bd => new Promise((ok, ko) => {
    const r = bd.transaction(magasin).objectStore(magasin).getAll();
    r.onsuccess = () => ok(r.result || []);
    r.onerror = () => ko(r.error);
  }));
}

export const toutLesProduits = () => lireTout('produits');
export const toutesLesPhotos = () => lireTout('photos');

export async function lirePhoto(id) {
  if (!id) return null;
  const bd = await ouvrir();
  return new Promise((ok, ko) => {
    const r = bd.transaction('photos').objectStore('photos').get(id);
    r.onsuccess = () => ok(r.result || null);
    r.onerror = () => ko(r.error);
  });
}

/** Enregistre un ou plusieurs produits, avec leurs photos s'il y en a, en une seule transaction. */
export async function enregistrer(produits, photos = []) {
  const bd = await ouvrir();
  const t = bd.transaction(['produits', 'photos'], 'readwrite');
  const sp = t.objectStore('produits');
  const sf = t.objectStore('photos');
  for (const p of [].concat(produits)) sp.put(p);
  for (const f of photos) if (f) sf.put(f);
  await fin(t);
}

export async function supprimer(produit) {
  const bd = await ouvrir();
  const t = bd.transaction(['produits', 'photos'], 'readwrite');
  t.objectStore('produits').delete(produit.id);
  if (produit.photoId) t.objectStore('photos').delete(produit.photoId);
  await fin(t);
}

export async function supprimerPhoto(id) {
  if (!id) return;
  const bd = await ouvrir();
  const t = bd.transaction('photos', 'readwrite');
  t.objectStore('photos').delete(id);
  await fin(t);
}

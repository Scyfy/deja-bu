// Déjà bu : description proposée par l'IA (Claude), à la demande seulement.
// La clé reste dans ce téléphone. On envoie le nom, le producteur, le millésime,
// la catégorie et la photo de l'étiquette : rien d'autre (ni verdict, ni note, ni carnet).
const URL_API = 'https://api.anthropic.com/v1/messages';

export const MODELES = {
  'claude-sonnet-5-5': 'Sonnet 5.5 : plus calé en vin (environ 1 ¢ la description)',
  'claude-haiku-5-5': 'Haiku 5.5 : économique, un peu moins précis',
};
export const MODELE_DEFAUT = 'claude-sonnet-5-5';

const SYSTEME = `Tu aides un amateur de vin québécois à tenir son carnet de dégustation personnel.
À partir du nom, du producteur, du millésime et de la photo de l'étiquette (s'il y en a une), rédige une courte description probable du produit, en français du Québec, sur un ton naturel et chaleureux.
Format : trois ou quatre phrases sur ce que c'est (région, appellation, cépage ou style, si tu le sais) et le profil probable au nez et en bouche. Ne parle pas des accords mets-vins : ils ont leur propre section.
Écris « probablement » quand tu n'es pas certain. Si tu ne reconnais pas le produit, décris ce que l'étiquette ou l'appellation laisse attendre, et dis-le franchement.
N'invente jamais de prix, de note, de médaille, de degré d'alcool ni de chiffre précis.
Pas de titre, pas de liste, pas de markdown. N'utilise jamais le tiret long ni le demi-tiret : des virgules, des deux-points ou des phrases séparées à la place.`;

function versBase64(buffer) {
  const octets = new Uint8Array(buffer);
  let binaire = '';
  for (let i = 0; i < octets.length; i += 0x8000) binaire += String.fromCharCode.apply(null, octets.subarray(i, i + 0x8000));
  return btoa(binaire);
}

/** Réduit la photo (moins de jetons, réponse plus rapide). Renvoie du base64 JPEG ou null. */
async function photoPourIa(photo) {
  if (!photo || !photo.donnees) return null;
  try {
    const bitmap = await createImageBitmap(new Blob([photo.donnees], { type: photo.type || 'image/jpeg' }));
    const e = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bitmap.width * e);
    c.height = Math.round(bitmap.height * e);
    c.getContext('2d').drawImage(bitmap, 0, 0, c.width, c.height);
    if (bitmap.close) bitmap.close();
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.8));
    return versBase64(await blob.arrayBuffer());
  } catch {
    return versBase64(photo.donnees);
  }
}

function sansTirets(t) {
  return t.replace(/\s*[\u2014\u2013]\s*/g, ', ').replace(/\*\*/g, '').trim();
}

function messageErreur(statut, corps) {
  const m = (corps && corps.error && corps.error.message) || '';
  if (statut === 401 || statut === 403) return 'Clé refusée : vérifie-la dans Réglages.';
  if (/credit|balance|billing/i.test(m)) return 'Plus de crédit dans ton compte Claude : ajoutes-en dans la Console.';
  if (statut === 429) return 'Trop de demandes d\'un coup : réessaie dans une minute.';
  if (statut === 404 || /model/i.test(m)) return 'Modèle introuvable : choisis-en un autre dans Réglages.';
  if (statut >= 500) return 'Le service de Claude est occupé : réessaie dans un moment.';
  return `Erreur ${statut}${m ? ` : ${m}` : ''}`;
}

// Les modèles 5.5 réfléchissent par défaut, et cette réflexion compte dans max_tokens.
// Pour un petit texte, on coupe la réflexion préalable : réponse plus rapide, moins chère, jamais vide.
const SANS_REFLEXION = {
  'claude-sonnet-5-5': { type: 'between_tools' },
  'claude-haiku-5-5': { type: 'disabled' },
};

async function envoyer(cle, corps) {
  try {
    return await fetch(URL_API, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': cle,
        'anthropic-version': '2023-06-01',
        // La clé est celle de l'utilisateur, gardée dans son propre téléphone.
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify(corps),
    });
  } catch {
    throw new Error('Pas de réponse : vérifie ta connexion Internet.');
  }
}

async function appeler(cle, corps) {
  if (!navigator.onLine) throw new Error('Il faut Internet pour ça.');
  const reflexion = SANS_REFLEXION[corps.model];
  let demande = reflexion ? { ...corps, thinking: reflexion } : corps;
  let rep = await envoyer(cle, demande);
  let donnees = null;
  try { donnees = await rep.json(); } catch { /* corps vide */ }
  // Si le modèle refuse ce réglage de réflexion, on réessaie une fois sans lui.
  if (!rep.ok && rep.status === 400 && demande.thinking && /thinking/i.test((donnees && donnees.error && donnees.error.message) || '')) {
    demande = { ...corps, max_tokens: Math.max(corps.max_tokens, 3000) };
    rep = await envoyer(cle, demande);
    donnees = null;
    try { donnees = await rep.json(); } catch { /* corps vide */ }
  }
  if (!rep.ok) throw new Error(messageErreur(rep.status, donnees));
  const texte = ((donnees && donnees.content) || []).filter(b => b.type === 'text').map(b => b.text).join('').trim();
  if (!texte) {
    const raison = donnees && donnees.stop_reason;
    throw new Error(raison === 'max_tokens' ? 'Claude a manqué de place pour répondre : réessaie.' : `Réponse vide${raison ? ` (${raison})` : ''} : réessaie.`);
  }
  return texte;
}

/** Propose une description du produit. */
export async function decrire({ cle, modele, produit, photo }) {
  const contenu = [];
  const image = await photoPourIa(photo);
  if (image) contenu.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: image } });
  const lignes = [
    `Nom : ${produit.nom || '(inconnu, lis-le sur l\'étiquette)'}`,
    produit.producteur ? `Producteur : ${produit.producteur}` : '',
    produit.millesime ? `Millésime : ${produit.millesime}` : '',
    `Catégorie : ${produit.categorie || 'vin'}`,
    image ? 'La photo est celle de l\'étiquette.' : 'Pas de photo de l\'étiquette.',
  ].filter(Boolean);
  contenu.push({ type: 'text', text: lignes.join('\n') });
  const texte = await appeler(cle, {
    model: modele || MODELE_DEFAUT,
    max_tokens: 1500,
    system: SYSTEME,
    messages: [{ role: 'user', content: contenu }],
  });
  return sansTirets(texte);
}

const SYSTEME_ACCORDS = `Tu aides un amateur de vin québécois à choisir quoi manger avec une bouteille de son carnet.
À partir du nom, du producteur, du millésime, de la photo de l'étiquette (s'il y en a une) et de la description du produit (s'il y en a une), propose exactement cinq accords mets-vins.
Dans cet ordre : un plat du quotidien au Québec, trois plats pour recevoir (des plats qui font de l'effet à table, variés entre eux), puis un fromage, québécois si possible.
Pour le plat du quotidien, choisis celui qui va le mieux avec CE vin précis, parmi une grande variété : tourtière, ragoût de boulettes, pâté au saumon, sauce à spaghetti maison, hot chicken, fèves au lard, soupe aux pois, bouilli, cipaille, croque-monsieur, poulet rôti du dimanche, pizza maison, pâté chinois, et bien d'autres. Ne prends pas le pâté chinois par défaut : propose-le seulement s'il est vraiment le meilleur choix pour ce vin. Un blanc, un rosé ou des bulles appellent d'autres plats qu'un rouge corsé.
Format strict : cinq lignes, une par accord, sous la forme « Plat : raison courte » (la raison en moins de douze mots). Rien avant, rien après, pas de puces, pas de numéros, pas de markdown.
Écris en français du Québec. N'utilise jamais le tiret long ni le demi-tiret.`;

function lignesAccords(texte) {
  return texte.split(/\n+/)
    .map(l => l.replace(/^\s*([-*•·]|\d+[.)])\s*/, '').replace(/\*\*/g, '').trim())
    .filter(l => l.length > 2)
    .slice(0, 6)
    .join('\n');
}

/** Propose cinq accords mets-vins pour le produit. */
export async function accords({ cle, modele, produit, photo }) {
  const contenu = [];
  const image = await photoPourIa(photo);
  if (image) contenu.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: image } });
  const lignes = [
    `Nom : ${produit.nom || '(inconnu, lis-le sur l\'étiquette)'}`,
    produit.producteur ? `Producteur : ${produit.producteur}` : '',
    produit.millesime ? `Millésime : ${produit.millesime}` : '',
    `Catégorie : ${produit.categorie || 'vin'}`,
    produit.description ? `Description du produit : ${produit.description}` : '',
  ].filter(Boolean);
  contenu.push({ type: 'text', text: lignes.join('\n') });
  const texte = await appeler(cle, {
    model: modele || MODELE_DEFAUT,
    max_tokens: 1500,
    system: SYSTEME_ACCORDS,
    messages: [{ role: 'user', content: contenu }],
  });
  return lignesAccords(sansTirets(texte));
}

/** Vérifie que la clé fonctionne, avec une toute petite demande. */
export async function tester(cle, modele) {
  await appeler(cle, {
    model: modele || MODELE_DEFAUT,
    max_tokens: 200,
    messages: [{ role: 'user', content: 'Réponds seulement : OK' }],
  });
  return true;
}

// Déjà bu : description, accords et service proposés par l'IA (Claude), à la demande seulement.
// La clé reste dans ce téléphone. On envoie le nom, le producteur, le millésime,
// la catégorie et la photo de l'étiquette : rien d'autre (ni verdict, ni note, ni carnet).
const URL_API = 'https://api.anthropic.com/v1/messages';

export const MODELES = {
  'claude-sonnet-5-5': 'Sonnet 5.5 : plus calé en vin (recommandé)',
  'claude-haiku-5-5': 'Haiku 5.5 : économique, un peu moins précis',
};
export const MODELE_DEFAUT = 'claude-sonnet-5-5';
const COULEUR_MOT = { rouge: 'rouge', blanc: 'blanc', rose: 'rosé', bulles: 'mousseux (bulles)' };
const ligneCouleur = p => (COULEUR_MOT[p.couleur] ? `Couleur : ${COULEUR_MOT[p.couleur]}` : '');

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

async function appelerBrut(cle, corps) {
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
  return donnees;
}

async function appeler(cle, corps) {
  const donnees = await appelerBrut(cle, corps);
  const texte = ((donnees && donnees.content) || []).filter(b => b.type === 'text').map(b => b.text).join('').trim();
  if (!texte) {
    const raison = donnees && donnees.stop_reason;
    throw new Error(raison === 'max_tokens' ? 'Claude a manqué de place pour répondre : réessaie.' : `Réponse vide${raison ? ` (${raison})` : ''} : réessaie.`);
  }
  return texte;
}

// ---------- Recherche web avec sources (description, accords, service) ----------
const SITES_EXCLUS = ['pinterest.com', 'facebook.com', 'instagram.com', 'tiktok.com', 'reddit.com', 'quora.com', 'youtube.com'];

/** Appel avec recherche web. Renvoie { segments: [{t, c:[indices]}], sources: [{url, titre}] }. */
async function rechercher(cle, corps) {
  const messages = [...corps.messages];
  let contenu = [];
  for (let tour = 0; tour < 3; tour++) {
    const donnees = await appelerBrut(cle, { ...corps, messages });
    contenu = contenu.concat((donnees && donnees.content) || []);
    if (!donnees || donnees.stop_reason !== 'pause_turn') break;
    // Recherche longue : on laisse Claude continuer là où il était rendu.
    messages.push({ role: 'assistant', content: donnees.content });
  }
  // Le texte utile vient après la dernière recherche.
  let debut = 0;
  contenu.forEach((b, i) => { if (b.type === 'web_search_tool_result') debut = i + 1; });
  const sources = [];
  const indexDe = (url, titre) => {
    let i = sources.findIndex(s => s.url === url);
    if (i < 0) { sources.push({ url, titre: titre || url }); i = sources.length - 1; }
    return i;
  };
  const segments = contenu.slice(debut)
    .filter(b => b.type === 'text' && b.text)
    .map(b => ({
      t: b.text.replace(/\s*[\u2014\u2013]\s*/g, ', ').replace(/\*\*/g, ''),
      c: [...new Set((b.citations || []).filter(c => c.url).map(c => indexDe(c.url, c.title)))],
    }));
  if (!segments.map(s => s.t).join('').trim()) {
    const erreur = contenu.find(b => b.type === 'web_search_tool_result' && b.content && b.content.type === 'web_search_tool_result_error');
    throw new Error(erreur ? `La recherche web n'a pas fonctionné (${erreur.content.error_code}) : réessaie plus tard.` : 'Rien trouvé de fiable pour ce vin : réessaie, ou vérifie le nom et le millésime.');
  }
  return { segments, sources };
}

// ---------- Description : cherchée chez le producteur, la SAQ et les critiques, avec sources ----------
const SYSTEME_DESCRIPTION = `Tu aides un amateur de vin québécois à tenir son carnet de dégustation personnel.
Cherche sur le web ce qu'on dit de CE vin précis (producteur, cuvée, millésime) : ce que c'est, et comment il goûte.
Sources à privilégier, dans cet ordre : la fiche technique du producteur sur son site officiel; la fiche du produit à la SAQ (notes de dégustation, pastille de goût); les critiques et guides spécialisés (James Suckling, Wine Spectator, Decanter, Jancis Robinson, Vinous, Wine Enthusiast, Wine Advocate, le Guide Hachette des vins, La Revue du vin de France, Bettane+Desseauve, Chacun son vin). Vivino seulement pour l'impression générale des buveurs, en le disant. Évite les sites de vente sans contenu d'expert, les forums et les réseaux sociaux.
Fais tes recherches d'abord, sans rien écrire avant. Ensuite, écris trois ou quatre phrases en français du Québec, sur un ton naturel : ce que c'est (région, appellation, cépages), le nez, la bouche, la structure (corps, acidité, tanins, finale).
Résume dans tes propres mots et dis d'où ça vient (« selon le producteur… », « James Suckling y trouve… »). Ne recopie jamais une note de dégustation mot pour mot, pas de longue citation. Une note de critique sur 100 seulement si elle est dans une source que tu cites. Si les sources parlent d'un autre millésime, dis-le.
Si tu ne trouves rien de fiable pour ce vin, commence par « Estimation : » et décris ce que l'appellation, le style et l'étiquette laissent attendre. N'invente jamais une source, un prix ni un chiffre.
Ne parle ni des accords mets-vins ni du service : ils ont leur propre section. Pas de titre, pas de liste, pas de markdown. N'utilise jamais le tiret long ni le demi-tiret.`;

/** Cherche une description du produit, avec les sources citées. Renvoie { texte, segments, sources }. */
export async function decrire({ cle, modele, produit, photo }) {
  const contenu = [];
  const image = await photoPourIa(photo);
  if (image) contenu.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: image } });
  const code = (produit.codes || [])[0];
  const lignes = [
    `Nom : ${produit.nom || '(inconnu, lis-le sur l\'étiquette)'}`,
    produit.producteur ? `Producteur : ${produit.producteur}` : '',
    produit.millesime ? `Millésime : ${produit.millesime}` : 'Millésime : inconnu',
    `Catégorie : ${produit.categorie || 'vin'}`,
    ligneCouleur(produit),
    code ? `Code-barres (GTIN) : ${code.padStart(14, '0')}` : '',
    image ? 'La photo est celle de l\'étiquette : sers-t\'en pour bien identifier le vin.' : '',
  ].filter(Boolean);
  contenu.push({ type: 'text', text: lignes.join('\n') });
  const r = await rechercher(cle, {
    model: modele || MODELE_DEFAUT,
    max_tokens: 3000,
    system: SYSTEME_DESCRIPTION,
    tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 3, blocked_domains: SITES_EXCLUS }],
    messages: [{ role: 'user', content: contenu }],
  });
  return { texte: r.segments.map(x => x.t).join('').replace(/\s+/g, ' ').trim(), ...r };
}

// ---------- Accords : ce que suggèrent le producteur et la SAQ, adapté à nos plats ----------
const SYSTEME_ACCORDS = `Tu aides un amateur de vin québécois à choisir quoi manger avec une bouteille précise de son carnet.
D'abord, cherche sur le web ce que suggèrent pour CE vin précis (producteur, cuvée, millésime) : la fiche technique du producteur sur son site officiel, puis la fiche du produit à la SAQ, puis au besoin un critique ou un guide spécialisé. Deux recherches suffisent. Les accords de Vivino et des sites de vente sont souvent génériques pour tout un style : ne t'en sers pas comme source.
Ensuite, propose exactement cinq accords mets-vins, dans cet ordre : un plat du quotidien au Québec, trois plats pour recevoir (des plats qui font de l'effet à table, variés entre eux), puis un fromage, québécois si possible.
Pars de ce que suggèrent tes sources quand tu en trouves, et adapte-le à la cuisine d'ici : si le producteur suggère l'agneau, un gigot d'agneau du Québec peut devenir un des plats pour recevoir. Dans la raison, dis d'où ça vient (« suggéré par le producteur », « la SAQ propose… »). Pour les autres lignes, ton jugement de sommelier : corps, acidité, tanins, région. N'invente jamais une source.
Pour le plat du quotidien, choisis celui qui va le mieux avec CE vin précis, parmi une grande variété : tourtière, ragoût de boulettes, pâté au saumon, sauce à spaghetti maison, hot chicken, fèves au lard, soupe aux pois, bouilli, cipaille, croque-monsieur, poulet rôti du dimanche, pizza maison, pâté chinois, et bien d'autres. Ne prends pas le pâté chinois par défaut : propose-le seulement s'il est vraiment le meilleur choix pour ce vin. Un blanc, un rosé ou des bulles appellent d'autres plats qu'un rouge corsé.
Fais tes recherches d'abord, sans rien écrire avant. Ensuite, format strict : cinq lignes, une par accord, sous la forme « Plat : raison courte » (la raison en moins de quinze mots). Rien avant, rien après, pas de puces, pas de numéros, pas de markdown.
Écris en français du Québec. N'utilise jamais le tiret long ni le demi-tiret.`;

function lignesAccords(texte) {
  return texte.split(/\n+/)
    .map(l => l.replace(/^\s*([-*•·]|\d+[.)])\s*/, '').replace(/\*\*/g, '').trim())
    .filter(l => l.length > 2)
    .slice(0, 6)
    .join('\n');
}

/** Cinq accords mets-vins : ce que suggèrent le producteur et la SAQ, adapté à nos plats. Renvoie { texte, segments, sources }. */
export async function accords({ cle, modele, produit, photo }) {
  const contenu = [];
  const image = await photoPourIa(photo);
  if (image) contenu.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: image } });
  const code = (produit.codes || [])[0];
  const lignes = [
    `Nom : ${produit.nom || '(inconnu, lis-le sur l\'étiquette)'}`,
    produit.producteur ? `Producteur : ${produit.producteur}` : '',
    produit.millesime ? `Millésime : ${produit.millesime}` : 'Millésime : inconnu',
    `Catégorie : ${produit.categorie || 'vin'}`,
    ligneCouleur(produit),
    code ? `Code-barres (GTIN) : ${code.padStart(14, '0')}` : '',
    produit.description ? `Description du produit : ${produit.description}` : '',
  ].filter(Boolean);
  contenu.push({ type: 'text', text: lignes.join('\n') });
  const r = await rechercher(cle, {
    model: modele || MODELE_DEFAUT,
    max_tokens: 3000,
    system: SYSTEME_ACCORDS,
    tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 2, blocked_domains: SITES_EXCLUS }],
    messages: [{ role: 'user', content: contenu }],
  });
  return { texte: lignesAccords(sansTirets(r.segments.map(x => x.t).join(''))), ...r };
}

// ---------- Service et garde : recherche sur des sites spécialisés, avec sources ----------
const SYSTEME_SERVICE = `Tu aides un amateur de vin québécois à bien servir une bouteille précise de son carnet.
Cherche sur le web, pour CE vin précis (producteur, cuvée, millésime), quatre renseignements : la température de service, s'il faut le passer en carafe (et combien de temps), son potentiel de garde, et le meilleur moment pour l'ouvrir.
Sources à privilégier, dans cet ordre : la fiche technique du producteur sur son site officiel; les critiques et guides spécialisés (Decanter, Jancis Robinson, Wine Spectator, Vinous, Wine Enthusiast, James Suckling, Wine Advocate, le Guide Hachette des vins, La Revue du vin de France, Bettane+Desseauve, Chacun son vin); les fenêtres de dégustation de CellarTracker. La SAQ seulement en dernier recours. Évite les sites de vente sans contenu d'expert, les forums et les réseaux sociaux.
Fais tes recherches d'abord, sans rien écrire avant. Ensuite, réponds en exactement quatre lignes, en français du Québec, sans rien avant ni après :
Température : ...
Carafe : ...
Garde : ...
Meilleur moment : ...
Chaque ligne s'appuie sur une source trouvée pour ce vin ou ce millésime. Si tu ne trouves pas de source fiable pour une ligne, commence-la par « Estimation : » et dis sur quoi elle repose (style, appellation, millésime). N'invente jamais une source ni un chiffre. Pas de markdown. N'utilise jamais le tiret long ni le demi-tiret.`;


/** Cherche comment servir ce vin, avec les sources citées. Renvoie { segments: [{t, c:[indices]}], sources: [{url, titre}] }. */
export async function service({ cle, modele, produit }) {
  const code = (produit.codes || [])[0];
  const lignes = [
    `Vin : ${produit.nom || '(nom inconnu)'}`,
    produit.producteur ? `Producteur : ${produit.producteur}` : '',
    produit.millesime ? `Millésime : ${produit.millesime}` : 'Millésime : inconnu',
    `Catégorie : ${produit.categorie || 'vin'}`,
    ligneCouleur(produit),
    code ? `Code-barres (GTIN) : ${code.padStart(14, '0')}` : '',
    produit.description ? `Ce qu'on sait déjà : ${produit.description}` : '',
  ].filter(Boolean);
  return rechercher(cle, {
    model: modele || MODELE_DEFAUT,
    max_tokens: 3000,
    system: SYSTEME_SERVICE,
    tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 4, blocked_domains: SITES_EXCLUS }],
    messages: [{ role: 'user', content: lignes.join('\n') }],
  });
}

// ---------- Mode chasse : cette bouteille va-t-elle avec ce plat? ----------
const SYSTEME_CHASSE = `Tu aides quelqu'un, debout dans une succursale de la SAQ, à trouver une bouteille pour un plat précis.
On te montre la photo d'une bouteille, souvent la contre-étiquette, prise au moment où le code-barres a été lu.
Identifie le vin si tu peux (producteur, cuvée, appellation, couleur, style), puis juge l'accord avec le plat.
Réponds uniquement par un objet JSON sur une seule ligne, sans rien avant ni après :
{"nom": "...", "note": "bon", "raison": "..."}
« note » vaut "bon" (excellent choix pour ce plat), "possible" (ça peut aller), "eviter" (mauvais accord) ou "inconnu" (la photo ne permet de savoir ni quel vin c'est, ni sa couleur, ni son style).
« nom » : le nom du vin tel qu'on le dirait (producteur et cuvée), ou "" si tu ne le sais pas.
« raison » : une phrase de moins de 15 mots, en français du Québec, sur l'accord avec le plat (ou, pour "inconnu", ce qu'il faudrait montrer).
N'invente pas un nom que tu ne lis pas. N'utilise jamais le tiret long ni le demi-tiret.`;

/** Image d'un canevas, réduite, en base64 JPEG. */
export async function canevasEnBase64(canevas, max = 1000) {
  const e = Math.min(1, max / Math.max(canevas.width, canevas.height));
  const c = document.createElement('canvas');
  c.width = Math.round(canevas.width * e);
  c.height = Math.round(canevas.height * e);
  c.getContext('2d').drawImage(canevas, 0, 0, c.width, c.height);
  const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.8));
  return versBase64(await blob.arrayBuffer());
}

/** Juge l'accord entre la bouteille photographiée et le plat. Renvoie { nom, note, raison }. */
export async function chasse({ cle, modele, plat, image }) {
  const texte = await appeler(cle, {
    model: modele || MODELE_DEFAUT,
    max_tokens: 600,
    system: SYSTEME_CHASSE,
    messages: [{ role: 'user', content: [
      { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: image } },
      { type: 'text', text: `Plat : ${plat}` },
    ] }],
  });
  const m = texte.match(/\{[\s\S]*\}/);
  let r = null;
  try { r = m ? JSON.parse(m[0]) : null; } catch { r = null; }
  if (!r) return { nom: '', note: 'inconnu', raison: sansTirets(texte).slice(0, 140) };
  const notes = ['bon', 'possible', 'eviter', 'inconnu'];
  return {
    nom: sansTirets(String(r.nom || '')).slice(0, 80),
    note: notes.includes(r.note) ? r.note : 'inconnu',
    raison: sansTirets(String(r.raison || '')).slice(0, 160),
  };
}

// ---------- Lecture de l'étiquette : nom, producteur, millésime, couleur ----------
const SYSTEME_ETIQUETTE = `Tu lis l'étiquette d'une bouteille photographiée pour remplir un carnet de dégustation.
Réponds uniquement par un objet JSON sur une seule ligne, sans rien avant ni après :
{"nom": "...", "producteur": "...", "millesime": "...", "couleur": "rouge", "categorie": "vin"}
« nom » : le nom sous lequel on retrouverait cette bouteille à la SAQ, en casse normale (pas tout en majuscules) : le château ou le domaine, puis la cuvée s'il y en a une, sans le millésime ni la couleur. « producteur » : la maison, le domaine ou le négociant, s'il est écrit et différent du nom; sinon "". « millesime » : l'année sur l'étiquette, ou "". « couleur » : "rouge", "blanc", "rose" ou "bulles" (mousseux, champagne, crémant), selon l'étiquette, l'appellation et la couleur du vin ou de la bouteille; "" si tu ne peux pas savoir. « categorie » : "vin", "biere", "cidre" ou "autre".
Ne devine jamais ce que tu ne lis pas : mets "". N'utilise jamais le tiret long ni le demi-tiret.`;

/** Lit l'étiquette sur la photo. photo : { donnees: ArrayBuffer, type }. Renvoie { nom, producteur, millesime, couleur, categorie }. */
export async function lireEtiquette({ cle, modele, photo }) {
  const image = await photoPourIa(photo);
  if (!image) throw new Error('Photo illisible.');
  const texte = await appeler(cle, {
    model: modele || MODELE_DEFAUT,
    max_tokens: 400,
    system: SYSTEME_ETIQUETTE,
    messages: [{ role: 'user', content: [
      { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: image } },
      { type: 'text', text: 'Lis cette étiquette.' },
    ] }],
  });
  const m = texte.match(/\{[\s\S]*\}/);
  let o = null;
  try { o = m ? JSON.parse(m[0]) : null; } catch { o = null; }
  if (!o) throw new Error("Claude n'a pas pu lire l'étiquette.");
  const propre = (v, n) => sansTirets(String(v || '')).slice(0, n);
  return {
    nom: propre(o.nom, 80),
    producteur: propre(o.producteur, 80),
    millesime: (String(o.millesime || '').match(/\b(19|20)\d{2}\b/) || [''])[0],
    couleur: COULEUR_MOT[o.couleur] ? o.couleur : '',
    categorie: ['vin', 'biere', 'cidre', 'autre'].includes(o.categorie) ? o.categorie : '',
  };
}

// ---------- J'ouvre quoi ce soir? ----------
const SYSTEME_OUVRIR = `Tu aides un amateur de vin québécois à choisir quelle bouteille ouvrir ce soir parmi celles qu'il a déjà à la maison.
On te donne son menu et la liste numérotée de ses bouteilles, avec ce qu'on sait de chacune.
Choisis la meilleure bouteille pour ce menu, plus une de rechange seulement si une deuxième convient vraiment.
Tiens compte de la garde : préfère une bouteille à son meilleur moment ou à boire bientôt, et évite d'ouvrir trop jeune une bouteille de longue garde, sauf si c'est de loin le meilleur accord. Tiens compte aussi de son verdict : une bouteille qu'il n'a pas aimée passe en dernier.
Si aucune bouteille ne convient vraiment, dis-le franchement et suggère en une phrase quel style de vin acheter.
Réponds uniquement par un objet JSON sur une seule ligne, sans rien avant ni après :
{"choix":[{"n":3,"raison":"...","conseil":"..."}],"aucun":false,"suggestion":""}
« n » : le numéro de la bouteille dans la liste. « raison » : une phrase de moins de 20 mots sur l'accord avec le menu. « conseil » : une courte indication de service (carafe, température, à boire bientôt), ou "" si rien d'utile. Au plus deux choix, le meilleur en premier.
Si aucune ne convient : "choix": [], "aucun": true, et « suggestion » rempli.
Français du Québec. N'utilise jamais le tiret long ni le demi-tiret.`;

const coupe = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n)}…` : t; };

/** Choisit quoi ouvrir parmi les bouteilles de la maison. bouteilles : [{ nom, producteur, millesime, categorie, verdict, quantite, description, accords, service }]. */
export async function quoiOuvrir({ cle, modele, menu, bouteilles }) {
  const liste = bouteilles.map((b, i) => {
    const morceaux = [
      `${i + 1}. ${b.nom || 'Sans nom'}${b.producteur ? ` (${b.producteur})` : ''}${b.millesime ? `, ${b.millesime}` : ''}, ${b.categorie || 'vin'}`,
      `ton verdict : ${b.verdict}`,
      `quantité : ${b.quantite}`,
      b.description ? `description : ${coupe(b.description, 220)}` : '',
      b.accords ? `accords : ${coupe(b.accords, 200)}` : '',
      b.service ? `service et garde : ${coupe(b.service, 200)}` : '',
    ].filter(Boolean);
    return morceaux.join('. ');
  }).join('\n');
  const texte = await appeler(cle, {
    model: modele || MODELE_DEFAUT,
    max_tokens: 900,
    system: SYSTEME_OUVRIR,
    messages: [{ role: 'user', content: `Menu : ${menu}\n\nBouteilles à la maison :\n${liste}` }],
  });
  const m = texte.match(/\{[\s\S]*\}/);
  let r = null;
  try { r = m ? JSON.parse(m[0]) : null; } catch { r = null; }
  if (!r) throw new Error('Réponse illisible : réessaie.');
  const choix = (Array.isArray(r.choix) ? r.choix : [])
    .map(c => ({ index: Number(c.n) - 1, raison: sansTirets(String(c.raison || '')), conseil: sansTirets(String(c.conseil || '')) }))
    .filter(c => Number.isInteger(c.index) && c.index >= 0 && c.index < bouteilles.length)
    .slice(0, 2);
  return { choix, aucun: !choix.length || !!r.aucun && !choix.length, suggestion: sansTirets(String(r.suggestion || '')) };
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

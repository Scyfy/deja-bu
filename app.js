// Déjà bu : l'appli. Scanne, et sache tout de suite si tu l'as aimé.
import * as bd from './db.js';
import * as scan from './scanner.js';
import * as ocr from './ocr.js';
import * as ia from './ia.js';
import * as dictee from './dictee.js';

const VERSION = '0.15.0';
const OCR_VERSION = 'fra-7';

const VERDICTS = {
  aime:      { mot: 'Aimé',      liste: 'Aimés',     phrase: "Tu l'as aimé. Vas-y." },
  correct:   { mot: 'Correct',   liste: 'Correct',   phrase: 'Correct, sans plus.' },
  pas_aime:  { mot: 'Pas aimé',  liste: 'Pas aimés', phrase: "Tu ne l'as pas aimé. Remets-le sur la tablette." },
  a_essayer: { mot: 'À essayer', liste: 'À essayer', phrase: "Tu voulais l'essayer. C'est le moment?" },
};
const ORDRE = ['aime', 'correct', 'pas_aime'];
const ONGLETS = { carnet: 'Mes vins', cellier: 'Mon cellier' };
const CATEGORIES = { vin: 'Vin', biere: 'Bière', cidre: 'Cidre', autre: 'Autre' };
const COULEURS = { rouge: 'Rouge', blanc: 'Blanc', rose: 'Rosé', bulles: 'Bulles' };
const boutonsCouleur = (courante, action) => Object.entries(COULEURS).map(([k, l]) => `<button class="couleur c-${k}${k === courante ? ' choisie' : ''}" data-action="${action}" data-c="${k}"><span class="pastille-couleur"></span>${l}</button>`).join('');

const S = (d, plein) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="${plein ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONES = {
  carnet: S('<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/><path d="M9 7.5h6"/>'),
  rafale: S('<path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12z"/>'),
  memoire: S('<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="m14.5 7.5 2 2"/>'),
  camera: S('<path d="M3.5 8.5A1.5 1.5 0 0 1 5 7h2.5L9 4.5h6L16.5 7H19a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z"/><circle cx="12" cy="12.5" r="3.5"/>'),
  reglages: S('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  torche: S('<path d="M7 3h10v4l-2.5 3.5V21h-5V10.5L7 7z"/><path d="M12 13.5v2.5"/>'),
  recherche: S('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>'),
  code: S('<path d="M4 6v12M7.5 6v12M10 6v12M13.5 6v12M16 6v12M20 6v12"/>'),
  retour: S('<path d="m15 5-7 7 7 7"/>'),
  suite: S('<path d="m9 5 7 7-7 7"/>'),
  partager: S('<path d="M12 15V3.5M8 7.5l4-4 4 4"/><path d="M6 11H5v9.5h14V11h-1"/>'),
  importer: S('<path d="M12 3.5V15M8 11l4 4 4-4"/><path d="M6 11H5v9.5h14V11h-1"/>'),
  poubelle: S('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13.5h10L18 7M9 7V4h6v3"/>'),
  aime: S('<path d="M12 20.5s-7.5-4.6-7.5-10.4A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.7c0 5.8-7.5 10.4-7.5 10.4z"/>', true),
  correct: S('<circle cx="12" cy="12" r="8.5"/><path d="M8 12h8"/>'),
  pas_aime: S('<circle cx="12" cy="12" r="8.5"/><path d="m9 9 6 6M15 9l-6 6"/>'),
  a_essayer: S('<path d="M7 3.5h10v17l-5-3.8-5 3.8z"/>'),
  verre: S('<path d="M7 3h10l-.4 5.2a4.6 4.6 0 0 1-9.2 0z"/><path d="M12 13v7.5M8.5 21h7"/>'),
  micro: S('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>'),
  partager: S('<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>'),
  coeur: S('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
  cible: S('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/>'),
  etincelle: S('<path d="M11 3.5l1.7 4.8 4.8 1.7-4.8 1.7L11 16.5l-1.7-4.8L4.5 10l4.8-1.7z"/><path d="M18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>'),
};
const ico = n => ICONES[n] || '';

// ---------- Outils ----------
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const maintenant = () => new Date().toISOString();
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const nomDe = p => (p && p.nom) || 'Sans nom';
function dateCourte(iso) {
  try { return new Date(iso).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short', year: 'numeric' }); } catch { return ''; }
}
const PREF = {
  get(k, d) { try { const v = localStorage.getItem('dejabu.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('dejabu.' + k, JSON.stringify(v)); } catch { /* plein ou privé */ } },
};
const estInstallee = () => window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
const estIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// ---------- Où vit une bouteille ----------
// Carnet : goûtée (un verdict). Cellier : il en reste à la maison. À trouver : une envie, jamais une bouteille qu'on a.
// Le verdict dit seulement ce que tu en as pensé; il ne range rien.
const goutee = p => !!(p && ORDRE.includes(p.verdict));
const aMaison = p => (p.maison || 0) > 0;
const aTrouver = p => !!p.envie && !aMaison(p);
const dansCarnet = p => goutee(p) || (!aMaison(p) && !p.envie);
function etiquette(p) {
  if (goutee(p)) return { cls: p.verdict, mot: VERDICTS[p.verdict].mot };
  if (aMaison(p)) return { cls: 'jamais', mot: 'Pas goûtée' };
  if (p.envie) return { cls: 'a_essayer', mot: 'À trouver' };
  return { cls: 'jamais', mot: 'Sans verdict' };
}
const pastille = p => { const e = etiquette(p); return `<span class="pastille ${e.cls}">${esc(e.mot)}</span>`; };
const bouteilles = n => `${n} bouteille${n > 1 ? 's' : ''}`;
const lectureIAPossible = () => !!PREF.get('cleIA', '') && PREF.get('lectureIA', true) && navigator.onLine;

// Les « À essayer » d'avant la v0.7 : au cellier s'il y en a à la maison, sinon dans À trouver.
function migrer(liste) {
  const changes = [];
  for (const p of liste) {
    let ch = false;
    if (p.verdict === 'a_essayer') { p.verdict = null; if (!aMaison(p)) p.envie = true; ch = true; }
    else if (p.verdict && !ORDRE.includes(p.verdict)) { p.verdict = null; ch = true; }
    if (p.envie && aMaison(p)) { p.envie = false; ch = true; }
    if (ch) changes.push(p);
  }
  return changes;
}

// ---------- État ----------
const etat = {
  ecran: 'scan',
  produits: [],
  parId: new Map(),
  parCode: new Map(),
  rafale: false,
  rafaleCompte: 0,
  filtre: 'tout',
  recherche: '',
  courant: null,
  retourFiche: 'carnet',
  verdictChanger: false,
  form: null,
  attacheA: null,
  ignorer: { code: null, jusqua: 0 },
  dernierCode: null,
  cameraOk: null,
  arretCamera: null,
  reg: null,
  majEnAttente: false,
  urlPhoto: null,
  iaEnCours: null,
  iaAccordsEnCours: null,
  iaErreur: null,
  iaServiceEnCours: null,
  chasse: null,
  rafaleCellier: false,
  editionImpressions: null,
  onglet: 'carnet',
};

function indexer() {
  etat.parId = new Map(etat.produits.map(p => [p.id, p]));
  etat.parCode = new Map();
  for (const p of etat.produits) for (const c of p.codes || []) etat.parCode.set(c, p);
}

async function persister(p, photos = []) {
  await bd.enregistrer(p, photos);
  if (!etat.parId.has(p.id)) etat.produits.push(p);
  indexer();
}

async function photoPourBd(id, blob) {
  return { id, type: blob.type || 'image/jpeg', donnees: await blob.arrayBuffer() };
}

function changerVerdict(p, v) {
  if (!ORDRE.includes(v) || p.verdict === v) return false;
  const t = maintenant();
  p.verdict = v;
  p.verdictLe = t;
  p.majLe = t;
  p.historique = [...(p.historique || []), { d: t, v }].slice(-20);
  return true;
}

function retirerVerdict(p) {
  if (!p.verdict) return false;
  p.verdict = null;
  p.verdictLe = null;
  p.majLe = maintenant();
  return true;
}

function ajouterMaison(p, n = 1) {
  p.maison = Math.max(0, (p.maison || 0) + n);
  if (p.maison > 0) p.envie = false;
  p.majLe = maintenant();
}

// ---------- Retrouver une bouteille entrée sans code-barres (reçu, mémoire) ----------
// Le reçu donne un nom abrégé et un code SAQ, jamais le code-barres : au premier scan, on fait le lien une fois pour toutes.
const sansCode = () => etat.produits.filter(p => p.nom && !(p.codes || []).length);
const estDuRecu = p => !!p.codeSAQ && !(p.codes || []).length;
const ABREGES = { ch: 'chateau', cht: 'chateau', dom: 'domaine', bdx: 'bordeaux', bord: 'bordeaux', st: 'saint', ste: 'sainte', cab: 'cabernet', sauv: 'sauvignon', chard: 'chardonnay' };
const MOTS_VIDES = new Set(['de', 'des', 'du', 'la', 'le', 'les', 'et', 'en', 'di', 'del', 'vin', 'rouge', 'blanc', 'rose', 'chateau', 'domaine', 'ml', '750ml', '750']);
const motsCles = t => norm(t).split(' ').map(m => ABREGES[m] || m).filter(m => m.length > 1 && !MOTS_VIDES.has(m) && !/^(19|20)\d{2}$/.test(m));
/** De 0 à 1 : la part des mots du nom le plus court qu'on retrouve dans l'autre, abréviations comprises. */
function ressemblance(a, b) {
  const x = motsCles(a), y = motsCles(b);
  if (!x.length || !y.length) return 0;
  const [court, long] = x.length <= y.length ? [x, y] : [y, x];
  const pareil = (m, n) => m === n || (Math.min(m.length, n.length) >= 3 && (m.startsWith(n) || n.startsWith(m)));
  return court.filter(m => long.some(n => pareil(m, n))).length / court.length;
}
const nomComplet = p => `${p.nom || ''} ${p.producteur || ''}`;
/** Classe une liste de bouteilles selon leur ressemblance avec quoi ({ nom, producteur, couleur, nomRecu }). */
function parRessemblance(liste, quoi) {
  const noms = x => [x.nom, nomComplet(x), x.nomRecu].filter(Boolean);
  const note = p => {
    const s = Math.max(0, ...noms(p).flatMap(a => noms(quoi).map(b => ressemblance(a, b))));
    return p.couleur && quoi.couleur && p.couleur !== quoi.couleur ? s / 2 : s;
  };
  return liste.map(p => ({ p, s: note(p) })).sort((a, b) => b.s - a.s || nomDe(a.p).localeCompare(nomDe(b.p), 'fr'));
}
const detailCourt = p => [p.millesime, aMaison(p) ? `${p.maison} au cellier` : etiquette(p).mot].filter(Boolean).join(' · ');
const ligneChoix = (p, nom = 'choix') => `<button class="lien-produit" data-feuille="${nom}" data-id="${esc(p.id)}">${vignette(p)}<span class="t"><span class="n deux">${esc(nomDe(p))}</span><span class="a">${esc(detailCourt(p))}</span></span></button>`;

function rafraichir() { if (RENDUS[etat.ecran]) RENDUS[etat.ecran](); }

// « J'en ouvre une » : une de moins au cellier; si elle n'a jamais été goûtée, on demande le verdict.
async function ouvrirUne(p) {
  if (!p || !aMaison(p)) return;
  ajouterMaison(p, -1);
  await persister(p);
  const reste = p.maison ? `Il t'en reste ${p.maison}.` : "C'était la dernière.";
  rafraichir();
  if (goutee(p)) { toast(`Santé! ${reste}`, 3000); return; }
  feuille(`<h2>Santé!</h2><p>${esc(nomDe(p))} : ${reste}</p>
    <p>Une fois goûtée, ton avis?</p>
    <div class="verdicts trois">${ORDRE.map(v => `<button class="btn-verdict ${v}" data-feuille="v" data-verdict="${v}">${ico(v)}<span>${VERDICTS[v].mot}</span></button>`).join('')}</div>
    <button class="btn btn-contour" data-feuille="non">Plus tard</button>
    <p class="petit">Plus tard : rescanne la bouteille, ou ouvre sa fiche.</p>`, {
    v: async (val, b) => {
      if (changerVerdict(p, b.dataset.verdict)) await persister(p);
      toast(`${pastille(p)}<span>Noté au carnet : ${esc(nomDe(p))}</span>`, 2600);
      rafraichir();
    },
  });
}

async function rangerCourant(ou) {
  const p = etat.parId.get(etat.courant);
  if (!p) return;
  if (ou === 'cellier') {
    ajouterMaison(p, 1);
    toast(`${esc(nomDe(p))} : ${bouteilles(p.maison)} au cellier.`);
  } else {
    if (aMaison(p)) { toast("Tu l'as déjà au cellier."); return; }
    p.envie = !p.envie;
    p.majLe = maintenant();
    toast(p.envie ? 'Ajoutée à À trouver.' : 'Retirée de À trouver.');
  }
  await persister(p);
  rafraichir();
}

// ---------- Navigation et caméra ----------
const besoinCamera = () => etat.ecran === 'scan' || (etat.ecran === 'form' && etat.form && etat.form.etape === 'photo');

function aller(ecran) {
  etat.ecran = ecran;
  document.body.dataset.ecran = ecran;
  document.body.dataset.onglet = etat.onglet;
  const r = RENDUS[ecran];
  if (r) r();
  majCamera();
  rechargerSiCalme();
}

let promesseCamera = null;
async function allumerCamera() {
  if (scan.cameraActive()) { etat.cameraOk = true; return; }
  if (promesseCamera) return promesseCamera;
  promesseCamera = (async () => {
    try {
      await scan.demarrerCamera(PREF.get('camera', '') || undefined);
      etat.cameraOk = true;
      afficherErreurCamera(null);
      $('#btn-torche').hidden = !scan.torcheOfferte();
      $('#btn-torche').classList.remove('actif');
    } catch (e) {
      console.warn('Caméra', e);
      etat.cameraOk = false;
      afficherErreurCamera(e);
    } finally {
      promesseCamera = null;
    }
  })();
  return promesseCamera;
}

async function majCamera() {
  const visible = document.visibilityState === 'visible';
  if (besoinCamera() && visible) {
    clearTimeout(etat.arretCamera);
    etat.arretCamera = null;
    await allumerCamera();
    document.body.dataset.camera = besoinCamera() && etat.cameraOk ? 'on' : 'off';
    if (etat.ecran === 'scan' && etat.cameraOk) scan.lancerLecture(); else scan.arreterLecture();
    if (etat.ecran === 'form') majPhotoEtape();
  } else {
    document.body.dataset.camera = 'off';
    scan.arreterLecture();
    if (scan.cameraActive() && !etat.arretCamera) {
      etat.arretCamera = setTimeout(() => {
        etat.arretCamera = null;
        if (!besoinCamera()) scan.arreterCamera();
      }, 45000);
    }
  }
}

function messageErreurCamera(e) {
  switch (e && e.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return "L'accès à l'appareil photo a été refusé. Sur iPhone : Réglages > Apps > Safari > Appareil photo (ou Réglages > Safari, selon ta version d'iOS), choisis « Demander » ou « Autoriser », puis rouvre Déjà bu.";
    case 'InsecureError':
      return "Cette page doit être ouverte par une adresse https pour avoir accès à l'appareil photo.";
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'Aucun appareil photo trouvé sur cet appareil.';
    case 'NotReadableError':
    case 'AbortError':
      return "L'appareil photo est occupé par une autre appli. Ferme-la, puis réessaie.";
    default:
      return `L'appareil photo ne répond pas (${esc((e && e.name) || 'erreur')}). Tu peux photographier ou taper le code.`;
  }
}

function afficherErreurCamera(e) {
  $('#scan-erreur').hidden = !e;
  if (e) $('#scan-erreur-texte').textContent = messageErreurCamera(e);
}

// ---------- Lecture d'un code ----------
function ignorer(code, ms) { if (code) etat.ignorer = { code, jusqua: Date.now() + ms }; }

function signalLu() {
  document.body.classList.add('code-lu');
  setTimeout(() => document.body.classList.remove('code-lu'), 450);
  if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(30);
}

function surCode(code, { force = false } = {}) {
  if (!force) {
    if (etat.ecran !== 'scan') return;
    if (etat.ignorer.code === code && Date.now() < etat.ignorer.jusqua) return;
  }
  scan.arreterLecture();
  signalLu();
  etat.dernierCode = code;
  if (etat.attacheA) { attacherCode(code); return; }
  if (etat.chasse) { chasserCode(code); return; }
  const p = etat.parCode.get(code);
  if (etat.rafale) {
    if (p) {
      if (etat.rafaleCellier) {
        ajouterMaison(p, 1);
        persister(p).catch(() => toast('Enregistrement impossible.'));
        etat.rafaleCompte += 1;
        majRafale();
        toast(`${pastille(p)}<span>${esc(nomDe(p))} : ${p.maison} au cellier</span>`, 2600);
        ignorer(code, 5000);
      } else {
        toastVerdict(p, 'Déjà noté');
        ignorer(code, 4000);
      }
      if (etat.ecran === 'scan' && etat.cameraOk) scan.lancerLecture();
    } else ouvrirForm({ source: 'scan', code, cadre: lectureIAPossible() ? scan.capturerImage() : null });
    return;
  }
  if (p) { ignorer(code, 2500); montrerVerdict(p.id); }
  else ouvrirForm({ source: 'scan', code, cadre: lectureIAPossible() ? scan.capturerImage() : null });
}

// ---------- J'ouvre quoi ce soir? ----------
async function chercherQuoiOuvrir(menu) {
  menu = String(menu || '').trim();
  if (!menu) { toast('Écris ton menu.'); return; }
  const maison = etat.produits.filter(p => p.maison > 0);
  feuille(`<h2>J'ouvre quoi ce soir?</h2><p class="petit">Pour : ${esc(menu)}</p>
    <p class="fiche-description attente">${ico('verre')}Claude regarde tes ${maison.length} bouteille${maison.length > 1 ? 's' : ''}…</p>`, {});
  let r;
  try {
    r = await ia.quoiOuvrir({
      cle: PREF.get('cleIA', ''),
      modele: PREF.get('modeleIA', ia.MODELE_DEFAUT),
      menu,
      bouteilles: maison.map(p => ({
        nom: p.nom, producteur: p.producteur, millesime: p.millesime, categorie: [CATEGORIES[p.categorie] || 'Vin', COULEURS[p.couleur] ? COULEURS[p.couleur].toLowerCase() : ''].filter(Boolean).join(' '),
        verdict: goutee(p) ? VERDICTS[p.verdict].mot : 'pas encore goûtée', quantite: p.maison,
        description: p.description, accords: p.accords, service: texteService(p.service),
      })),
    });
  } catch (e) {
    feuille(`<h2>J'ouvre quoi ce soir?</h2><p class="erreur-ia">${esc(e.message || e)}</p>
      <button class="btn btn-plein" data-feuille="encore">Réessayer</button>
      <button class="btn btn-contour" data-feuille="non">Fermer</button>`, { encore: () => chercherQuoiOuvrir(menu) });
    return;
  }
  const cartes = r.choix.map((c, i) => {
    const p = maison[c.index];
    return `<div class="choix${i === 0 ? ' premier' : ''}">
      <div class="choix-tete">${vignette(p)}<div><div class="rang">${i === 0 ? 'Mon choix' : 'Sinon'}</div><div class="n">${esc(nomDe(p))}</div>
        <div class="petit">${[p.millesime, `${p.maison} au cellier`, etiquette(p).mot].filter(Boolean).map(esc).join(' · ')}</div></div></div>
      <p>${esc(c.raison)}</p>
      ${c.conseil ? `<p class="petit">${esc(c.conseil)}</p>` : ''}
      <div class="rangee"><button class="btn btn-plein" data-feuille="ouvrir" data-id="${esc(p.id)}">J'ouvre celle-là</button><button class="btn btn-contour" data-feuille="fiche" data-id="${esc(p.id)}">Fiche</button></div>
    </div>`;
  }).join('');
  const rien = r.aucun ? `<p><b>Rien de vraiment bon à la maison pour ce menu.</b> ${esc(r.suggestion)}</p>
    <button class="btn btn-plein" data-feuille="chasse">${ico('cible')}Partir à la chasse à la SAQ</button>` : '';
  feuille(`<h2>J'ouvre quoi ce soir?</h2><p class="petit">Pour : ${esc(menu)}</p>
    <div class="liste-choix">${cartes}${rien}</div>
    <button class="btn btn-contour" data-feuille="non">Fermer</button>`, {
    ouvrir: (v, b) => ouvrirUne(etat.parId.get(b.dataset.id)),
    fiche: (v, b) => ouvrirFiche(b.dataset.id, etat.ecran === 'verdict' ? 'verdict' : 'carnet'),
    chasse: () => { if (!PREF.get('cleIA', '')) return; demarrerChasse(menu); },
  });
}

// ---------- Mode chasse ----------
const ORDRE_CHASSE = { bon: 0, possible: 1, attente: 2, eviter: 3, inconnu: 4 };
const LIBELLE_CHASSE = { bon: 'Bon choix', possible: 'Ça peut aller', eviter: 'À éviter', inconnu: 'Pas reconnu', attente: '' };

function relancerScan() { if (etat.ecran === 'scan' && etat.cameraOk) scan.lancerLecture(); }

function demarrerChasse(plat, { gout = null, mien = false } = {}) {
  plat = String(plat || '').trim();
  if (!plat) { toast('Dis-moi le plat.'); return; }
  etat.chasse = { plat: plat.slice(0, 60), gout, mien, resultats: [] };
  etat.rafale = false;
  majRafale();
  majChasse();
  if (etat.ecran !== 'scan') aller('scan');
  toast(`Chasse « ${esc(etat.chasse.plat)} » : scanne les bouteilles une à une.`, 3000);
}

async function chasserCode(code) {
  const ch = etat.chasse;
  ignorer(code, 6000);
  const deja = ch.resultats.find(r => r.code === code);
  if (deja) {
    ch.resultats = [deja, ...ch.resultats.filter(r => r !== deja)];
    majChasse();
    relancerScan();
    return;
  }
  const connu = etat.parCode.get(code);
  if (ch.mien && connu && goutee(connu)) {
    // Ta propre chasse : un vin déjà goûté se juge par ton avis, sans appeler Claude.
    ch.resultats.unshift({ code, nom: connu.nom, note: { aime: 'bon', correct: 'possible', pas_aime: 'eviter' }[connu.verdict], raison: `Déjà goûté : ${VERDICTS[connu.verdict].mot.toLowerCase()}.`, b64: null });
    majChasse();
    relancerScan();
    return;
  }
  const canevas = scan.capturerImage();
  const r = { code, note: 'attente', nom: '', raison: 'Claude regarde la bouteille…', b64: null };
  ch.resultats.unshift(r);
  majChasse();
  relancerScan();
  await evaluerChasse(r, canevas);
}

async function evaluerChasse(r, canevas) {
  const ch = etat.chasse;
  if (!ch) return;
  r.note = 'attente';
  r.raison = 'Claude regarde la bouteille…';
  majChasse();
  try {
    if (canevas) r.b64 = await ia.canevasEnBase64(canevas);
    if (!r.b64) throw new Error("L'image n'était pas prête : réessaie.");
    const cle = PREF.get('cleIA', '');
    let res = await ia.chasse({ cle, modele: ia.MODELE_RAPIDE, plat: ch.plat, gout: ch.gout, image: r.b64 });
    const choisi = PREF.get('modeleIA', ia.MODELE_DEFAUT);
    if (res.note === 'inconnu' && choisi !== ia.MODELE_RAPIDE && etat.chasse === ch) res = await ia.chasse({ cle, modele: choisi, plat: ch.plat, gout: ch.gout, image: r.b64 });
    Object.assign(r, res);
    if (r.note === 'inconnu' && !r.raison) r.raison = "Montre l'étiquette avant, puis touche Réessayer.";
  } catch (e) {
    r.note = 'inconnu';
    r.raison = e.message || String(e);
  }
  if (etat.chasse === ch) {
    majChasse();
    if (!$('#feuille').hidden && $('#feuille-boite .liste-chasse')) montrerResultatsChasse();
  }
}

function carteChasse(r, dansFeuille) {
  const p = etat.parCode.get(r.code);
  const nom = r.nom || (p && p.nom) || (r.note === 'attente' ? `Bouteille …${r.code.slice(-4)}` : 'Vin non reconnu');
  const verdict = p ? ` ${pastille(p)}` : '';
  let bouton = '';
  if (r.note === 'inconnu' && !dansFeuille) bouton = `<button class="btn-mini" data-action="chasse-reessayer" data-code="${esc(r.code)}">Réessayer</button>`;
  else if (!p && r.note !== 'attente' && r.note !== 'inconnu') bouton = `<button class="btn-mini" data-action="chasse-ajouter" data-code="${esc(r.code)}">+ À trouver</button>`;
  const libelle = LIBELLE_CHASSE[r.note];
  return `<div class="carte-chasse ${r.note}"><span class="feu"></span><span class="t"><span class="n">${esc(nom)}</span>${verdict}<br><span class="r">${libelle ? `<b>${libelle}</b> : ` : ''}${esc(r.raison)}</span></span>${bouton}</div>`;
}

function majChasse() {
  const ch = etat.chasse;
  $('#pastille-chasse').hidden = !ch;
  const bc = $('#btn-chasse'); if (bc) bc.classList.toggle('actif-chasse', !!ch);
  const plateau = $('#chasse-plateau');
  plateau.hidden = !ch || !ch.resultats.length;
  if (ch) {
    $('#chasse-plat').textContent = ch.plat;
    const n = ch.resultats.length;
    plateau.innerHTML = ch.resultats.slice(0, 3).map(r => carteChasse(r, false)).join('')
      + (n > 3 ? `<button class="lien-discret" data-action="chasse-liste">Voir les ${n} bouteilles</button>` : '');
  } else plateau.innerHTML = '';
  majRafale();
}

function montrerResultatsChasse() {
  const ch = etat.chasse;
  if (!ch) return;
  const tries = [...ch.resultats].sort((a, b) => ORDRE_CHASSE[a.note] - ORDRE_CHASSE[b.note]);
  const bons = ch.resultats.filter(r => r.note === 'bon').length;
  feuille(`<h2>Chasse « ${esc(ch.plat)} »</h2>
    <p>${ch.resultats.length} bouteille${ch.resultats.length > 1 ? 's' : ''} scannée${ch.resultats.length > 1 ? 's' : ''}, ${bons} bon${bons > 1 ? 's' : ''} choix.</p>
    <ul class="liste-chasse">${tries.map(r => `<li>${carteChasse(r, true)}</li>`).join('') || '<li class="petit">Aucune bouteille encore.</li>'}</ul>
    <button class="btn btn-plein" data-feuille="continuer">${ico('cible')}Continuer la chasse</button>
    <button class="btn btn-contour" data-feuille="terminer">Terminer la chasse</button>`, {
    continuer: () => {},
    terminer: () => { etat.chasse = null; majChasse(); toast('Chasse terminée.'); },
  });
}

async function attacherCode(code) {
  const p = etat.parId.get(etat.attacheA);
  etat.attacheA = null;
  majAttache();
  if (!p) { aller('scan'); return; }
  const autre = etat.parCode.get(code);
  if (autre && autre.id === p.id) { toast('Ce code est déjà sur cette fiche.'); ouvrirFiche(p.id); return; }
  if (autre) {
    if (!confirm(`Ce code est déjà associé à « ${nomDe(autre)} ». Le déplacer vers « ${nomDe(p)} »?`)) { ouvrirFiche(p.id); return; }
    autre.codes = (autre.codes || []).filter(c => c !== code);
    autre.majLe = maintenant();
    await persister(autre);
  }
  p.codes = [...(p.codes || []), code];
  p.majLe = maintenant();
  await persister(p);
  toast('Code ajouté à la fiche.');
  ouvrirFiche(p.id);
}

function majAttache() {
  const p = etat.attacheA && etat.parId.get(etat.attacheA);
  $('#scan-attache').hidden = !p;
  $('#scan-message').hidden = !!p;
  if (p) $('#scan-attache-texte').textContent = `Scanne le code à ajouter à « ${nomDe(p)} »`;
}

function majRafale() {
  $('#pastille-rafale').hidden = !etat.rafale;
  $('#rafale-libelle').textContent = etat.rafaleCellier ? 'Inventaire' : 'Plusieurs';
  $('#rafale-compte').textContent = etat.rafaleCompte;
  const br = $('#btn-rafale'); if (br) br.classList.toggle('actif', etat.rafale);
  $('#scan-message').textContent = etat.chasse
    ? `Chasse « ${etat.chasse.plat} » : scanne les bouteilles une à une`
    : etat.rafale
      ? (etat.rafaleCellier ? 'Inventaire : scanne chaque bouteille, une à la fois. Touche « Inventaire » en haut pour finir.' : 'Plusieurs bouteilles : scanne, donne ton avis, et on enchaîne')
      : 'Vise le code-barres de la bouteille';
}

// ---------- Rendu : verdict ----------
function vignette(p) {
  return p && p.vignette ? `<img src="${esc(p.vignette)}" alt="">` : `<div class="vignette-vide">${ico('camera')}</div>`;
}

function boutonsVerdict(courant, action, liste = ORDRE) {
  return liste.map(v => `<button class="btn-verdict ${v}${v === courant ? ' choisi' : ''}" data-action="${action}" data-verdict="${v}">${ico(v)}<span>${VERDICTS[v].mot}</span></button>`).join('');
}

function montrerVerdict(id) {
  etat.courant = id;
  etat.verdictChanger = false;
  aller('verdict');
}

function blocRangement(p) {
  const cellier = aMaison(p) ? `${ico('verre')}J'en ai une de plus (${p.maison})` : `${ico('verre')}Au cellier`;
  const trouver = aMaison(p) ? '' : `<button class="btn-ranger trouver${p.envie ? ' choisi' : ''}" data-action="ranger" data-ou="trouver">${ico('cible')}${p.envie ? 'Dans À trouver' : 'À trouver'}</button>`;
  return `<div class="rangement"${trouver ? '' : ' style="grid-template-columns:1fr"'}><button class="btn-ranger cellier" data-action="ranger" data-ou="cellier">${cellier}</button>${trouver}</div>`;
}

function rendreVerdict() {
  const p = etat.parId.get(etat.courant);
  const el = $('#verdict-contenu');
  if (!p) { el.innerHTML = ''; return; }
  const g = goutee(p);
  const v = g ? VERDICTS[p.verdict] : {
    mot: aTrouver(p) ? 'À trouver' : 'Pas encore goûtée',
    phrase: aMaison(p) ? `Tu en as ${bouteilles(p.maison)} au cellier.` : aTrouver(p) ? "Elle est sur ta liste. C'est le moment?" : 'Pas encore de verdict.',
  };
  const icone = g ? p.verdict : aTrouver(p) ? 'cible' : 'verre';
  const sous = [p.producteur, p.millesime, g && aMaison(p) ? `${p.maison} au cellier` : '', g ? `noté le ${dateCourte(p.verdictLe || p.majLe)}` : ''].filter(Boolean).map(esc).join(' · ');
  let choix = '';
  if (!g) choix = `<p class="verdict-phrase" style="margin:0">Tu l'as goûtée?</p><div class="verdicts compact trois">${boutonsVerdict(null, 'verdict-choisir')}</div>`;
  else if (etat.verdictChanger) choix = `<div class="verdicts compact selecteur trois">${boutonsVerdict(p.verdict, 'verdict-choisir')}</div>`;
  el.className = 'verdict-contenu v-fond-' + (g ? p.verdict : 'jamais');
  el.innerHTML = `
    <div class="verdict-haut">
      <div class="verdict-ico">${ico(icone)}</div>
      <div class="verdict-mot">${v.mot}</div>
      <p class="verdict-phrase">${v.phrase}</p>
      <div class="verdict-produit">${vignette(p)}
        <div><div class="verdict-nom">${esc(nomDe(p))}</div><div class="verdict-sous">${sous}</div>${p.note ? `<div class="verdict-note">${esc(p.note)}</div>` : ''}</div>
      </div>
    </div>
    <div class="verdict-bas">
      ${choix}
      <button class="btn btn-micro" data-action="dicter-avis" data-id="${esc(p.id)}">${ico('micro')}Dis ce que t'en penses</button>
      ${blocRangement(p)}
      <div class="rangee">
        ${g ? `<button class="btn btn-contour" data-action="verdict-changer">${etat.verdictChanger ? 'Garder' : 'Changer'}</button>` : ''}
        <button class="btn btn-contour" data-action="ouvrir-fiche" data-id="${esc(p.id)}"${g ? '' : ' style="grid-column:1/-1"'}>Fiche</button>
      </div>
      <button class="btn btn-scanner" data-action="aller-scan">${ico('camera')}Scanner un autre</button>
      <button class="btn-texte verdict-accueil" data-action="accueil">Retour à l'accueil</button>
    </div>`;
}

// ---------- Formulaire : ajout et modification ----------
function ouvrirForm({ source, code = null, produit = null, cadre = null }) {
  const modif = !!produit;
  etat.form = {
    mode: modif ? 'modifier' : 'creer',
    source,
    code,
    id: modif ? produit.id : null,
    nom: modif ? produit.nom || '' : '',
    producteur: modif ? produit.producteur || '' : '',
    millesime: modif ? produit.millesime || '' : '',
    note: modif ? produit.note || '' : '',
    description: modif ? produit.description || '' : '',
    accords: modif ? produit.accords || '' : '',
    categorie: modif ? produit.categorie || 'vin' : PREF.get('categorie', 'vin'),
    couleur: modif ? produit.couleur || '' : '',
    sansAnnee: modif ? !!produit.sansAnnee : false,
    candidats: [],
    anneeDemandee: false,
    verdict: modif ? produit.verdict : null,
    photo: null,
    vignette: modif ? produit.vignette || null : null,
    suggestions: [],
    ocrEtat: 'aucun',
    jeton: 0,
    cible: 'nom',
    occupe: false,
    etape: source === 'scan' && !modif && !cadre ? 'photo' : 'saisie',
    auto: !!(cadre && source === 'scan' && !modif),
    autoRate: false,
  };
  remplirForm();
  aller('form');
  // Le code vient d'être lu : Claude essaie de reconnaître la bouteille sur cette image, sans photo de plus.
  if (etat.form.auto) recevoirPhoto(cadre, { auto: true });
  else if (etat.form.etape === 'saisie' && !modif) $('#f-nom').focus();
}

function remplirForm() {
  const f = etat.form;
  const titre = f.mode === 'modifier' ? 'Modifier' : etat.rafale ? `Bouteille ${etat.rafaleCompte + 1}` : 'Nouvelle bouteille';
  $('#form-titre').textContent = titre;
  $('#form-photo .barre-titre').textContent = titre;
  $('#f-nom').value = f.nom;
  $('#f-producteur').value = f.producteur;
  $('#f-millesime').value = f.millesime;
  $('#f-note').value = f.note;
  $('#f-description').value = f.description;
  $('#f-accords').value = f.accords;
  $('#f-categorie').value = f.categorie;
  majCouleursForm();
  majAnneeForm();
  $('#f-nom').closest('.champ').classList.remove('erreur');
  $('#form-plus').open = f.mode === 'modifier';
  $('#btn-form-enregistrer').hidden = f.mode !== 'modifier';
  $('#form-indice').textContent = f.mode === 'modifier' ? 'Touche ton avis (encore une fois pour l\'enlever), puis Enregistrer.' : "Tu l'as goûtée? Donne ton avis. Sinon, garde-la au cellier ou mets-la sur ta liste.";
  $('#form-code').textContent = f.code ? '' : f.mode === 'creer' ? 'Sans code-barres' : '';
  $('#form-photo-code').textContent = f.code ? `Code ${f.code}` : '';
  majBoutonsForm();
  majVignetteForm();
  majSuggestions();
  majLiens();
  setEtape(f.etape);
}

function setEtape(e) {
  const f = etat.form;
  if (!f) return;
  f.etape = e;
  $('#ecran-form').dataset.etape = e;
  majPhotoEtape();
  if (etat.ecran === 'form') majCamera();
}

function majPhotoEtape() {
  const f = etat.form;
  if (!f) return;
  const sansCamera = etat.cameraOk === false;
  $('#form-photo .declencheur').hidden = sansCamera;
  $('#declencheur-alt').hidden = !sansCamera;
  $('#btn-sans-photo').textContent = f.mode === 'modifier' || f.vignette ? 'Retour' : 'Sans photo';
  $('#form-photo .photo-consigne').innerHTML = f.autoRate
    ? "Claude ne reconnaît pas la bouteille de ce côté.<br><b>Photographie l'étiquette avant.</b>"
    : "Pas encore dans ton carnet.<br><b>Photographie l'étiquette.</b>";
}

function majBoutonsForm() {
  const f = etat.form;
  const el = $('#form-verdicts');
  el.className = '';
  if (f.mode === 'modifier') {
    el.innerHTML = `<div class="verdicts trois selecteur">${boutonsVerdict(f.verdict, 'form-verdict')}</div>`;
    return;
  }
  const cellier = etat.rafale && etat.rafaleCellier;
  el.innerHTML = `<button class="btn btn-micro" data-action="dicter-form">${ico('micro')}Dis ce que t'en penses</button>
    <div class="verdicts trois">${boutonsVerdict(null, 'form-verdict')}</div>
    <div class="rangement"><button class="btn-ranger cellier${cellier ? ' choisi' : ''}" data-action="form-ranger" data-ou="cellier">${ico('verre')}Au cellier</button>${cellier ? '' : `<button class="btn-ranger trouver" data-action="form-ranger" data-ou="trouver">${ico('cible')}À trouver</button>`}</div>`;
  if (cellier) el.querySelector('.rangement').style.gridTemplateColumns = '1fr';
  if (f.avisPropose) { const b = el.querySelector(`.btn-verdict[data-verdict="${f.avisPropose}"]`); if (b) b.classList.add('propose'); }
}

function majCouleursForm() {
  const f = etat.form;
  const el = $('#form-couleurs');
  if (!f || f.categorie !== 'vin') { el.innerHTML = ''; el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = boutonsCouleur(f.couleur, 'form-couleur');
}

// L'année est sur le formulaire, à portée de doigt : la garde et la carafe en dépendent.
const estVin = x => !x.categorie || x.categorie === 'vin';
const anneeManque = x => estVin(x) && !x.millesime && !x.sansAnnee;
const anneesProbables = n => Array.from({ length: n }, (_, i) => String(new Date().getFullYear() - 1 - i));

function majAnneeForm() {
  const f = etat.form;
  const choix = $('#form-annee-choix');
  const indice = $('#form-annee-indice');
  if (!f) { choix.innerHTML = ''; indice.hidden = true; return; }
  const vide = !$('#f-millesime').value.trim();
  choix.innerHTML = vide && estVin(f)
    ? (f.sansAnnee ? '' : anneesProbables(6).map(a => `<button class="puce" data-action="form-annee" data-a="${a}">${a}</button>`).join('')) + `<button class="puce${f.sansAnnee ? ' utilisee' : ''}" data-action="form-annee" data-a="sans">Sans année</button>`
    : '';
  const lue = f.ocrEtat === 'ia-ok' || f.ocrEtat === 'ia-auto';
  indice.hidden = !(lue && vide && anneeManque({ categorie: f.categorie, sansAnnee: f.sansAnnee }));
  $('#form-annee').classList.toggle('manque', !indice.hidden);
}

/** « C'est quelle année? » : une seule question, avant la recherche. suite({ annee, sans }). */
function demanderAnnee(p, suite, { recherche = true } = {}) {
  feuille(`<h2>C'est quelle année?</h2>
    <p class="petit">${p.nom ? `<b>${esc(p.nom)}</b><br>` : ''}La garde et la carafe changent d'un millésime à l'autre. L'année est sur l'étiquette avant, parfois sur le col.</p>
    <div class="annees">${anneesProbables(8).map(a => `<button class="btn-annee" data-feuille="an" data-a="${a}">${a}</button>`).join('')}</div>
    <div class="annee-autre"><input id="annee-autre" name="annee" type="text" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="Autre année"><button class="btn btn-plein" data-feuille="autre">OK</button></div>
    <button class="btn btn-contour" data-feuille="sans">Pas d'année sur la bouteille</button>
    <button class="btn-texte" style="justify-content:center" data-feuille="inconnue">${recherche ? 'Je ne sais pas : cherche quand même' : 'Plus tard'}</button>`, {
    an: (v, b) => suite({ annee: b.dataset.a, sans: false }),
    autre: v => {
      const annee = ia.anneeValide(v.annee);
      if (!annee) { toast("Écris l'année en quatre chiffres, par exemple 2015."); demanderAnnee(p, suite, { recherche }); return; }
      suite({ annee, sans: false });
    },
    sans: () => suite({ annee: '', sans: true }),
    inconnue: () => suite({ annee: '', sans: false }),
  }, { haut: true });
  $('#annee-autre').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#feuille-boite [data-feuille="autre"]').click(); } });
}

/** L'année a changé après coup : ce qui a été cherché sans elle, ou pour une autre, est à refaire. */
function proposerRefaire(p) {
  const servi = !!(p.service && p.service.segments && p.service.segments.length);
  if (!PREF.get('cleIA', '') || !(servi || (p.description && p.descriptionIA))) return;
  const quoi = p.millesime ? `le millésime ${esc(p.millesime)}` : p.sansAnnee ? 'une bouteille sans année' : `« ${esc(nomDe(p))} »`;
  feuille(`<h2>Refaire la recherche?</h2>
    <p>La dégustation, la carafe et la garde ont été cherchées avant ce changement. Claude peut les refaire pour ${quoi}.</p>
    <button class="btn btn-plein" data-feuille="oui">${ico('recherche')}Refaire la recherche</button>
    <p class="petit">Même coût qu'une nouvelle fiche${coutMoyen() ? ` : ${coutMoyen()}` : ''}. Ce que tu as corrigé toi-même reste.</p>
    <button class="btn btn-contour" data-feuille="non">Garder comme c'est</button>`, {
    oui: () => { enfilerFiche(p.id, true); if (etat.ecran === 'fiche' && etat.courant === p.id) rendreFiche(); },
  });
}

function majVignetteForm() {
  const f = etat.form;
  $('#form-vignette').innerHTML = f.vignette ? `<img src="${esc(f.vignette)}" alt="">` : `<span>${ico('camera')}Photo</span>`;
}

function majSuggestions() {
  const f = etat.form;
  const el = $('#form-ocr');
  majAnneeForm();
  if (!f) { el.innerHTML = ''; return; }
  if (f.ocrEtat === 'ia') el.innerHTML = `<span class="etat lecture-ia">${ico('etincelle')}Claude lit l'étiquette…</span>`;
  else if (f.ocrEtat === 'ia-auto') el.innerHTML = `<span class="etat lecture-ia">${ico('etincelle')}Reconnue par Claude : vérifie, puis ton avis. Touche la photo pour prendre l'étiquette avant.</span>`;
  else if (f.ocrEtat === 'ia-ok') el.innerHTML = `<span class="etat lecture-ia">${ico('etincelle')}Lu par Claude : vérifie, puis ton avis.</span>`;
  else if (f.ocrEtat === 'lecture') el.innerHTML = '<span class="etat">Lecture de l\'étiquette…</span>';
  else if (f.ocrEtat === 'rien') el.innerHTML = '<span class="etat">Rien de lisible sur la photo : tape le nom.</span>';
  else if (f.ocrEtat === 'erreur') el.innerHTML = '<span class="etat">Lecture indisponible : tape le nom.</span>';
  else if (f.ocrEtat === 'ok') {
    el.innerHTML = '<span class="etat">Touche les mots à garder :</span>' + f.suggestions.map((s, i) => `<button class="puce" data-action="puce" data-i="${i}">${esc(s)}</button>`).join('');
  } else el.innerHTML = '';
}

function majLiens() {
  const f = etat.form;
  const el = $('#form-liens');
  if (!f || f.mode === 'modifier') { el.innerHTML = ''; return; }
  const q = norm(f.nom);
  const trouves = f.candidats.map(id => etat.parId.get(id)).filter(Boolean);
  if (q.length >= 3) {
    const mots = q.split(' ');
    trouves.push(...etat.produits.filter(p => mots.every(m => norm(nomComplet(p)).includes(m))));
    if (f.code) trouves.push(...parRessemblance(sansCode(), f).filter(x => x.s > 0.5).map(x => x.p));
  }
  const uniques = [...new Set(trouves)].slice(0, 3);
  const reste = f.code ? sansCode().length : 0;
  const action = p => (f.code ? `Touche si c'est elle · ${detailCourt(p)}` : 'Déjà là : toucher pour ouvrir la fiche');
  el.innerHTML = (uniques.length ? `<div class="liens-titre">Déjà dans tes vins?</div>` + uniques.map(p => `
    <button class="lien-produit" data-action="form-lien" data-id="${esc(p.id)}">${vignette(p)}
      <span class="t"><span class="n${f.code ? ' deux' : ''}">${esc(nomDe(p))}</span><span class="a">${esc(action(p))}</span></span>
      ${f.code ? '' : pastille(p)}
    </button>`).join('') : '')
    + (reste ? `<button class="btn-texte lien-sans-code" data-action="form-choisir">${ico('verre')}${uniques.length ? 'Une autre de mes bouteilles' : 'Déjà entrée par un reçu? La choisir'}</button>` : '');
}

/** Claude reconnaît une bouteille déjà là : on confirme d'un toucher, puis le code-barres y reste attaché. */
function proposerMeme(p) {
  const f = etat.form;
  const autreNom = estDuRecu(p) && f.nom && norm(f.nom) !== norm(p.nom);
  feuille(`<h2>C'est celle-ci?</h2>
    <div class="meme"><small>Devant toi</small><b>${esc(f.nomEmprunte || !f.nom ? 'Étiquette avant pas vue' : f.nom)}</b><span>${esc([f.producteur, f.millesime].filter(Boolean).join(' · '))}</span></div>
    <div class="meme"><small>${aMaison(p) ? 'Dans ton cellier' : 'Dans tes vins'}</small><b>${esc(nomDe(p))}</b><span>${esc(detailCourt(p))}</span></div>
    ${autreNom ? '<label class="bascule"><span>Garder le nom de l\'étiquette, plus clair que celui du reçu</span><input type="checkbox" name="nom" checked></label>' : ''}
    <button class="btn btn-plein" data-feuille="oui">Oui, c'est elle</button>
    <button class="btn btn-contour" data-feuille="autre">Non, c'est une autre bouteille</button>`, {
    oui: v => { if (etat.form === f) lierAuProduit(p.id, { prendreNom: !!v.nom }); },
    autre: () => { if (etat.form !== f) return; f.candidats = f.candidats.filter(id => id !== p.id);
      if (f.nomEmprunte) {
        // Le nom venait de la bouteille refusée : on l'enlève et on demande l'étiquette avant.
        f.nomEmprunte = false;
        f.nom = '';
        $('#f-nom').value = '';
        f.autoRate = true;
        f.ocrEtat = 'aucun';
        majSuggestions();
        setEtape('photo');
      }
      majLiens(); },
  });
}

function choisirSansCode() {
  const f = etat.form;
  if (!f) return;
  lireChamps();
  feuille(`<h2>Laquelle est-ce?</h2>
    <p class="petit">Tes bouteilles sans code-barres. Le code s'y attache, et le prochain scan l'ouvrira directement.</p>
    <div class="liste-choix">${parRessemblance(sansCode(), f).map(x => ligneChoix(x.p)).join('')}</div>
    <button class="btn btn-contour" data-feuille="non">Annuler</button>`, {
    choix: (v, b) => { if (etat.form === f) lierAuProduit(b.dataset.id); },
  });
}

function lireChamps() {
  const f = etat.form;
  f.nom = $('#f-nom').value.trim();
  f.producteur = $('#f-producteur').value.trim();
  f.millesime = $('#f-millesime').value.trim();
  if (f.millesime) f.sansAnnee = false;
  f.note = $('#f-note').value.trim();
  f.description = $('#f-description').value.trim();
  f.accords = $('#f-accords').value.trim();
  f.categorie = $('#f-categorie').value;
}

async function fichierVersImage(fichier) {
  try { return await createImageBitmap(fichier, { imageOrientation: 'from-image' }); } catch { /* repli ci-dessous */ }
  return new Promise((ok, ko) => {
    const url = URL.createObjectURL(fichier);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      c.getContext('2d').drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      ok(c);
    };
    img.onerror = () => { URL.revokeObjectURL(url); ko(new Error('Image illisible')); };
    img.src = url;
  });
}

async function compresser(source, max = 1280) {
  const l = source.width, h = source.height;
  const e = Math.min(1, max / Math.max(l, h));
  const c = document.createElement('canvas');
  c.width = Math.round(l * e);
  c.height = Math.round(h * e);
  c.getContext('2d').drawImage(source, 0, 0, c.width, c.height);
  const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.82));
  const t = 240;
  const v = document.createElement('canvas');
  v.width = v.height = t;
  const cote = Math.min(l, h);
  v.getContext('2d').drawImage(source, (l - cote) / 2, (h - cote) / 2, cote, cote, 0, 0, t, t);
  return { blob, vignette: v.toDataURL('image/jpeg', 0.72) };
}

async function recevoirPhoto(source, { auto = false } = {}) {
  const f = etat.form;
  if (!f) return;
  if (!auto) { f.auto = false; f.autoRate = false; }
  const jeton = ++f.jeton;
  const { blob, vignette: vig } = await compresser(source);
  if (etat.form !== f || f.jeton !== jeton) return;
  f.photo = { blob };
  f.vignette = vig;
  majVignetteForm();
  majPhotoEtape();
  const cle = PREF.get('cleIA', '');
  if (cle && PREF.get('lectureIA', true) && navigator.onLine) {
    f.ocrEtat = 'ia';
    majSuggestions();
    try {
      // Une image plus nette que celle qu'on garde : l'année est souvent écrite en tout petit.
      const nette = Math.max(source.width, source.height) > 1280 ? (await compresser(source, 1568)).blob : blob;
      const photoIa = { donnees: await nette.arrayBuffer(), type: nette.type };
      const connues = f.mode === 'creer' && f.code ? sansCode().slice(0, 80) : [];
      let lu = await ia.lireEtiquette({ cle, modele: ia.MODELE_RAPIDE, photo: photoIa, connues });
      // Haiku d'abord (près de 20 fois moins cher); le modèle choisi seulement s'il ne reconnaît pas la bouteille.
      const modeleChoisi = PREF.get('modeleIA', ia.MODELE_DEFAUT);
      if (!lu.nom && !lu.liste && modeleChoisi !== ia.MODELE_RAPIDE && etat.form === f && f.jeton === jeton) lu = await ia.lireEtiquette({ cle, modele: modeleChoisi, photo: photoIa, connues });
      if (etat.form !== f || f.jeton !== jeton) return;
      // Deux années connues et différentes : ce n'est pas la même bouteille.
      const memeAnnee = p => p && !(lu.millesime && p.millesime && lu.millesime !== p.millesime);
      const reconnue = lu.liste && memeAnnee(connues[lu.liste - 1]) ? connues[lu.liste - 1] : null;
      f.candidats = [reconnue, ...lu.peutEtre.map(k => connues[k - 1]).filter(memeAnnee)].filter(Boolean).map(p => p.id);
      f.nomEmprunte = !lu.nom && !!reconnue;
      if (f.nomEmprunte) lu.nom = reconnue.nom;
      if (lu.nom) {
        // On ne touche jamais à ce que tu as déjà tapé.
        const remplir = (champ, cleF, v) => { if (v && !$(champ).value.trim()) { $(champ).value = v; f[cleF] = v; } };
        remplir('#f-nom', 'nom', lu.nom);
        remplir('#f-producteur', 'producteur', lu.producteur);
        if (!f.sansAnnee) remplir('#f-millesime', 'millesime', lu.millesime);
        if (lu.categorie && f.mode === 'creer') { f.categorie = lu.categorie; $('#f-categorie').value = lu.categorie; }
        if (lu.couleur && !f.couleur) f.couleur = lu.couleur;
        $('#f-nom').closest('.champ').classList.remove('erreur');
        f.ocrEtat = auto ? 'ia-auto' : 'ia-ok';
        majSuggestions();
        majCouleursForm();
        majLiens();
        if (document.activeElement === $('#f-nom')) $('#f-nom').blur();
        lireChamps();
        if (reconnue && etat.ecran === 'form' && $('#feuille').hidden) proposerMeme(reconnue);
        return;
      }
    } catch (e) {
      console.warn('Lecture par Claude', e);
    }
    if (etat.form !== f || f.jeton !== jeton) return;
    if (auto) {
      // Pas reconnue par ce côté de la bouteille : on demande une photo de l'étiquette avant.
      f.photo = null;
      f.vignette = null;
      f.autoRate = true;
      f.ocrEtat = 'aucun';
      majVignetteForm();
      majSuggestions();
      setEtape('photo');
      return;
    }
  }
  if (!PREF.get('ocr', true)) { f.ocrEtat = 'aucun'; majSuggestions(); return; }
  f.ocrEtat = 'lecture';
  f.suggestions = [];
  majSuggestions();
  try {
    const s = await ocr.lireEtiquette(source);
    if (etat.form !== f || f.jeton !== jeton) return;
    f.suggestions = s;
    f.ocrEtat = s.length ? 'ok' : 'rien';
    PREF.set('ocrPret', OCR_VERSION);
  } catch (e) {
    console.warn('Lecture étiquette', e);
    if (etat.form === f && f.jeton === jeton) f.ocrEtat = 'erreur';
  }
  if (etat.form === f && f.jeton === jeton) majSuggestions();
}

function erreurNom() {
  const champ = $('#f-nom').closest('.champ');
  champ.classList.remove('erreur');
  void champ.offsetWidth;
  champ.classList.add('erreur');
  $('#f-nom').focus();
  toast('Donne-lui un nom (ou une photo) avant le verdict.');
}

async function enregistrerForm(verdict, ou = null) {
  const f = etat.form;
  if (!f || f.occupe) return;
  lireChamps();
  if (!f.nom && !f.vignette) { erreurNom(); return; }
  if (!ORDRE.includes(verdict)) verdict = null;
  if (f.mode === 'creer' && !verdict && !ou) { toast('Choisis un verdict, ou range-la.'); return; }
  if (f.mode === 'creer' && f.nom && !f.anneeDemandee && anneeManque(f) && ficheAutoActive()) {
    // La recherche part dès l'ajout : l'année se demande donc avant, une seule fois.
    demanderAnnee(f, ({ annee, sans }) => {
      if (etat.form !== f) return;
      f.anneeDemandee = true;
      f.sansAnnee = sans;
      $('#f-millesime').value = annee;
      enregistrerForm(verdict, ou);
    });
    return;
  }
  f.occupe = true;
  try {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    const t = maintenant();
    if (f.mode === 'creer') {
      const p = {
        id: uid(), nom: f.nom, producteur: f.producteur, millesime: f.millesime, note: f.note, categorie: f.categorie,
        description: f.description, descriptionIA: false, accords: f.accords, couleur: f.couleur || '',
        ...(f.sansAnnee ? { sansAnnee: true } : {}),
        verdict, codes: f.code ? [f.code] : [], photoId: null, vignette: null,
        creeLe: t, majLe: t, verdictLe: verdict ? t : null, historique: verdict ? [{ d: t, v: verdict }] : [],
      };
      if (ou === 'cellier' || (etat.rafale && etat.rafaleCellier)) p.maison = 1;
      else if (ou === 'trouver') p.envie = true;
      const photos = [];
      if (f.photo) { p.photoId = p.id; p.vignette = f.vignette; photos.push(await photoPourBd(p.photoId, f.photo.blob)); }
      await persister(p, photos);
      PREF.set('categorie', f.categorie);
      if (etat.rafale) etat.rafaleCompte += 1;
      if (p.nom) enfilerFiche(p.id);
      terminerForm(f, p, 'Ajouté');
    } else {
      const p = etat.parId.get(f.id);
      if (!p) { etat.form = null; aller('carnet'); return; }
      if ((p.description || '') !== f.description) { p.descriptionIA = false; delete p.descriptionSourcee; }
      if ((p.accords || '') !== f.accords) { delete p.accordsSources; if (f.accords) p.accordsCorriges = true; else delete p.accordsCorriges; }
      const autreAnnee = (p.millesime || '') !== f.millesime || !!p.sansAnnee !== f.sansAnnee;
      if (f.sansAnnee) p.sansAnnee = true; else delete p.sansAnnee;
      Object.assign(p, { nom: f.nom, producteur: f.producteur, millesime: f.millesime, note: f.note, description: f.description, accords: f.accords, categorie: f.categorie, couleur: f.couleur || '', majLe: t });
      if (verdict) changerVerdict(p, verdict); else retirerVerdict(p);
      const photos = [];
      if (f.photo) { p.photoId = p.photoId || p.id; p.vignette = f.vignette; photos.push(await photoPourBd(p.photoId, f.photo.blob)); }
      await persister(p, photos);
      etat.form = null;
      toast('Fiche enregistrée.');
      ouvrirFiche(p.id);
      if (autreAnnee && (f.millesime || f.sansAnnee)) proposerRefaire(p);
    }
  } finally {
    f.occupe = false;
  }
}

function terminerForm(f, p, quoi) {
  etat.form = null;
  majRafale();
  if (etat.rafale) {
    toastVerdict(p, quoi);
    if (f.code) { ignorer(f.code, 4000); aller('scan'); }
    else ouvrirForm({ source: f.source });
    return;
  }
  if (f.code) ignorer(f.code, 3000);
  montrerVerdict(p.id);
}

async function lierAuProduit(id, { prendreNom = null } = {}) {
  const f = etat.form;
  const p = etat.parId.get(id);
  if (!f || !p) return;
  if (!f.code) { etat.form = null; ouvrirFiche(id, 'carnet'); return; }
  lireChamps();
  const duRecu = estDuRecu(p);
  const dejaComptee = duRecu && aMaison(p);
  if (!(p.codes || []).includes(f.code)) p.codes = [...(p.codes || []), f.code];
  // La fiche se complète avec ce que l'étiquette dit de plus que le reçu, sans toucher à ce que tu as corrigé.
  const intact = !p.nomRecu || p.nomRecu === p.nom;
  if (f.nom && norm(f.nom) !== norm(p.nom) && !f.nomEmprunte && (prendreNom === null ? duRecu && intact && /^ia-/.test(f.ocrEtat) : prendreNom)) { p.nomRecu = p.nomRecu || p.nom; p.nom = f.nom; }
  if (f.producteur && !p.producteur) p.producteur = f.producteur;
  if (f.couleur && !p.couleur) p.couleur = f.couleur;
  const anneeNeuve = !p.millesime && !p.sansAnnee && !!(f.millesime || f.sansAnnee);
  if (anneeNeuve) { if (f.millesime) p.millesime = f.millesime; else p.sansAnnee = true; }
  if (f.note) p.note = [p.note, f.note].filter(Boolean).join('\n');
  const photos = [];
  if (f.photo && !p.photoId) { p.photoId = p.id; p.vignette = f.vignette; photos.push(await photoPourBd(p.photoId, f.photo.blob)); }
  if (etat.rafale && etat.rafaleCellier) {
    // Entrée par le reçu, elle est déjà comptée : ce premier scan ne fait qu'attacher le code.
    if (!dejaComptee) ajouterMaison(p, 1);
    etat.rafaleCompte += 1;
  }
  p.majLe = maintenant();
  await persister(p, photos);
  const enRafale = etat.rafale;
  if (!enRafale) toast('Code-barres attaché : le prochain scan ouvrira cette fiche.', 3200);
  terminerForm(f, p, dejaComptee ? 'Déjà comptée' : 'Associé');
  if (!enRafale && (anneeNeuve || /^\s*Estimation\s*:/i.test(p.description || ''))) proposerRefaire(p);
}

// ---------- Rendu : carnet ----------
function texteRecherche(p) {
  return norm([p.nom, p.producteur, p.note, p.description, p.accords, p.millesime, CATEGORIES[p.categorie], COULEURS[p.couleur], p.codeSAQ, p.nomRecu, (p.codes || []).join(' ')].join(' '));
}

function filtrerTexte() {
  const q = norm(etat.recherche);
  const mots = q ? q.split(' ') : [];
  return mots.length ? etat.produits.filter(p => { const t = texteRecherche(p); return mots.every(m => t.includes(m)); }) : etat.produits;
}

const DANS_ONGLET = { carnet: () => true, cellier: aMaison };
const PLACEHOLDERS = { carnet: 'Chercher un vin', cellier: 'Chercher une bouteille' };
const FILTRES = {
  aime: p => p.verdict === 'aime', correct: p => p.verdict === 'correct', pas_aime: p => p.verdict === 'pas_aime',
  pasgoute: p => !goutee(p) && !aTrouver(p), trouver: aTrouver,
};

function rendreCarnet() {
  const o = etat.onglet;
  document.body.dataset.onglet = o;
  $('#liste-titre').textContent = ONGLETS[o];
  const nbMaison = etat.produits.reduce((s, p) => s + (p.maison > 0 ? p.maison : 0), 0);
  $('#btn-bascule-vue').innerHTML = o === 'cellier' ? `${ico('carnet')}Voir tous mes vins` : `${ico('verre')}Voir mon cellier${nbMaison ? ` (${nbMaison})` : ''}`;
  $('#btn-ouvrir-quoi').hidden = o !== 'cellier';
  $('#recherche').placeholder = PLACEHOLDERS[o];
  $('#recherche').value = etat.recherche;
  const tous = etat.produits.filter(DANS_ONGLET[o]);
  const resume = $('#liste-resume');
  if (o === 'cellier') resume.textContent = tous.length ? `${bouteilles(tous.reduce((s, p) => s + p.maison, 0))}, ${tous.length} vin${tous.length > 1 ? 's' : ''} différent${tous.length > 1 ? 's' : ''}.` : '';
  else resume.textContent = '';
  resume.hidden = !resume.textContent;
  $('#liste-bas').innerHTML = o === 'cellier'
    ? `<button class="btn btn-contour btn-large" data-action="inventaire">${ico('rafale')}Faire l'inventaire de ma cave</button>`
    : `<button class="btn btn-contour btn-large" data-action="memoire">${ico('memoire')}Ajouter un vin sans code-barres</button>`;
  majFiltres();
  majListe();
  majRappel();
}

function majFiltres() {
  const el = $('#filtres');
  if (etat.onglet !== 'carnet') { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  const base = filtrerTexte();
  const n = { tout: base.length };
  for (const k of Object.keys(FILTRES)) n[k] = base.filter(FILTRES[k]).length;
  const choix = [['tout', 'Tout'], ...ORDRE.map(v => [v, VERDICTS[v].liste])];
  if (n.pasgoute) choix.push(['pasgoute', 'Pas encore goûtés']);
  if (n.trouver) choix.push(['trouver', 'À trouver']);
  if (!choix.some(([k]) => k === etat.filtre)) etat.filtre = 'tout';
  el.innerHTML = choix.map(([k, l]) => `<button class="filtre f-${k}${etat.filtre === k ? ' actif' : ''}" data-action="filtre" data-f="${k}">${l}<span class="n">${n[k]}</span></button>`).join('');
}

function ligneListe(p, sous, avecPastille = true) {
  sous = [COULEURS[p.couleur] || '', ...sous];
  return `<li><button class="ligne" data-action="ouvrir-fiche" data-id="${esc(p.id)}">${vignette(p)}
      <span class="ligne-texte"><span class="ligne-nom${p.nom ? '' : ' sans'}">${esc(nomDe(p))}</span><span class="ligne-sous">${sous.filter(Boolean).map(esc).join(' · ')}</span></span>
      ${avecPastille ? pastille(p) : ''}</button></li>`;
}

const VIDES = {
  carnet: ['Aucun vin encore', 'Scanne une bouteille : elle apparaîtra ici, avec ton avis.'],
  cellier: ['Ton cellier est vide', "Fais l'inventaire en Rafale : chaque bouteille scannée compte pour une à la maison."],
};

function majListe() {
  const el = $('#liste');
  const o = etat.onglet;
  const tous = etat.produits.filter(DANS_ONGLET[o]);
  if (!tous.length) { el.innerHTML = `<li class="vide"><h3>${VIDES[o][0]}</h3>${VIDES[o][1]}</li>`; return; }
  let liste = filtrerTexte().filter(DANS_ONGLET[o]);
  if (o === 'carnet' && etat.filtre !== 'tout' && FILTRES[etat.filtre]) liste = liste.filter(FILTRES[etat.filtre]);
  if (!liste.length) {
    el.innerHTML = `<li class="vide">${etat.recherche ? `Rien trouvé pour « ${esc(etat.recherche)} ».` : 'Rien dans cette liste pour le moment.'}</li>`;
    return;
  }
  const recents = (a, b) => (b.majLe || '').localeCompare(a.majLe || '');
  const note = p => (p.note || '').replace(/\s+/g, ' ');
  if (o === 'cellier') {
    const parNom = (a, b) => norm(nomDe(a)).localeCompare(norm(nomDe(b)));
    const groupe = (titre, ps) => ps.length
      ? `<li class="groupe">${titre}<span class="n">${ps.reduce((s, p) => s + p.maison, 0)}</span></li>` + ps.sort(parNom).map(p => ligneListe(p, [bouteilles(p.maison), p.producteur, p.millesime], goutee(p))).join('')
      : '';
    el.innerHTML = groupe('Jamais goûtées', liste.filter(p => !goutee(p))) + groupe('Déjà goûtées', liste.filter(goutee));
    return;
  }
  el.innerHTML = liste.sort(recents).map(p => {
    const sous = [aMaison(p) ? `${p.maison} à la maison` : '', p.producteur, p.millesime, note(p)];
    return ligneListe(p, sous.some(Boolean) || p.couleur ? sous : [p.codes && p.codes.length ? '' : 'Sans code-barres']);
  }).join('');
}

function majRappel() {
  const el = $('#rappel-sauvegarde');
  const n = etat.produits.length;
  const d = PREF.get('dernierExport', null);
  const jours = d ? Math.floor((Date.now() - Date.parse(d)) / 864e5) : null;
  if (n >= 5 && (jours === null || jours >= 14)) {
    el.innerHTML = `<div class="rappel"><p>${jours === null ? 'Aucune sauvegarde encore.' : `Dernière sauvegarde : il y a ${jours} jours.`} Un carnet perdu, c'est pire que pas de carnet.</p><button class="btn-texte" data-action="exporter">Sauvegarder</button></div>`;
  } else el.innerHTML = '';
}

// ---------- Fiche automatique : dégustation, accords, service et garde après l'ajout ----------
// Deux recherches en parallèle avec le modèle choisi dans Réglages (Sonnet) : la dégustation et les accords,
// puis la carafe et la garde. Haiku reste pour la lecture de l'étiquette.
const fileFiches = [];
const aRefaire = new Set();
let ficheEnCours = null;
let ficheRefaire = false;
let ficheParts = { degustation: false, service: false };
const ficheAutoActive = () => !!PREF.get('cleIA', '') && PREF.get('ficheAuto', true);
const modeleRecherche = () => PREF.get('modeleIA', ia.MODELE_DEFAUT);
const serviceVide = p => !(p.service && p.service.segments && p.service.segments.length);

function enPreparation(p, champ) {
  const vide = champ === 'service' ? serviceVide(p) : !p[champ];
  const corrige = (champ === 'accords' && p.accordsCorriges) || (champ === 'description' && p.description && !p.descriptionIA);
  if (ficheEnCours === p.id) return ficheParts[champ === 'service' ? 'service' : 'degustation'] && (vide || (ficheRefaire && !corrige));
  return fileFiches.includes(p.id) && (vide || (aRefaire.has(p.id) && !corrige));
}

function enfilerFiche(id, refaire = false) {
  if (refaire ? !PREF.get('cleIA', '') : (!ficheAutoActive() || ficheEnCours === id)) return;
  if (refaire) aRefaire.add(id);
  if (!fileFiches.includes(id)) fileFiches.push(id);
  traiterFiches();
}

/** Service occupé ou trop de demandes : on attend un peu et on réessaie une fois. */
async function avecReprise(fn) {
  try { return await fn(); } catch (e) {
    if (e.statut !== 429 && !(e.statut >= 500)) throw e;
    await new Promise(ok => setTimeout(ok, 15000));
    return fn();
  }
}

/** Garde le vrai coût des fiches, par modèle, d'après l'usage déclaré par l'API. */
function noterCout(modele, cout, recherches) {
  if (!(cout > 0)) return;
  const c = PREF.get('coutFiches', {});
  const m = c[modele] || { n: 0, total: 0 };
  c[modele] = { n: m.n + 1, total: m.total + cout, dernier: cout, recherches };
  PREF.set('coutFiches', c);
}
const enSous = usd => `${(usd * 100).toLocaleString('fr-CA', { maximumFractionDigits: 1 })} ¢ US`;
function coutMoyen(modele = modeleRecherche()) {
  const c = PREF.get('coutFiches', {})[modele];
  return c && c.n ? `environ ${enSous(c.total / c.n)}` : '';
}

async function traiterFiches() {
  if (ficheEnCours || !fileFiches.length) return;
  const id = fileFiches.shift();
  const refaire = aRefaire.delete(id);
  const p = etat.parId.get(id);
  if (!p || !p.nom || (!refaire && p.description && p.accords && !serviceVide(p))) { traiterFiches(); return; }
  if (!navigator.onLine) {
    fileFiches.unshift(id);
    if (refaire) aRefaire.add(id);
    window.addEventListener('online', () => traiterFiches(), { once: true });
    return;
  }
  ficheEnCours = id;
  ficheRefaire = refaire;
  ficheParts = {
    degustation: refaire ? !p.description || !!p.descriptionIA : !p.description || !p.accords,
    service: refaire || serviceVide(p),
  };
  const surFiche = () => etat.ecran === 'fiche' && etat.courant === id;
  if (surFiche()) rendreFiche();
  const cle = PREF.get('cleIA', '');
  const modele = modeleRecherche();
  let cout = 0, recherches = 0;
  const complete = ficheParts.degustation && ficheParts.service;
  let echecs = 0;
  const faire = async (part, quoi, chercher, garder) => {
    if (!ficheParts[part]) return;
    try {
      const x = await avecReprise(chercher);
      cout += x.cout || 0;
      recherches += x.recherches || 0;
      // Supprimée pendant la recherche : on ne la fait pas revenir.
      if (etat.parId.get(id) !== p) return;
      const le = maintenant();
      garder(x, le);
      p.majLe = le;
      await persister(p);
    } catch (e) {
      console.warn('Fiche automatique', part, e);
      echecs += 1;
      etat.iaErreur = { id, quoi, message: `Recherche automatique : ${e.message || e}` };
      if (refaire) toast(esc(e.message || e), 5000);
    } finally {
      ficheParts[part] = false;
      if (surFiche()) rendreFiche();
    }
  };
  try {
    const photo = p.photoId ? await bd.lirePhoto(p.photoId) : null;
    await Promise.all([
      faire('degustation', 'description', () => ia.degustation({ cle, modele, produit: p, photo }), (x, le) => {
        if (x.description.texte && (!p.description || (refaire && p.descriptionIA))) {
          p.description = x.description.texte;
          p.descriptionIA = true;
          p.descriptionSourcee = { segments: x.description.segments, sources: x.description.sources, le };
        }
        if (x.accords.texte && (!p.accords || (refaire && !p.accordsCorriges))) {
          p.accords = x.accords.texte;
          p.accordsSources = { segments: x.accords.segments, sources: x.accords.sources, le };
        }
      }),
      faire('service', 'service', () => ia.service({ cle, modele, produit: { ...p, description: '' } }), (x, le) => {
        if (x.segments.length && (refaire || serviceVide(p))) p.service = { segments: x.segments, sources: x.sources, le };
      }),
    ]);
  } catch (e) {
    console.warn('Fiche automatique', e);
  } finally {
    // Une fiche à moitié faite fausserait la moyenne.
    if (complete && !echecs) noterCout(modele, cout, recherches);
    ficheEnCours = null;
    ficheRefaire = false;
    ficheParts = { degustation: false, service: false };
    if (surFiche()) rendreFiche();
    traiterFiches();
  }
}

const attenteFiche = (p, titre, quoi) => `<div class="section">${titre}<p class="fiche-description attente">${ico('recherche')}${ficheEnCours === p.id ? `${quoi} (jusqu'à une minute)` : 'En attente : Claude prépare d\'abord une autre fiche.'}</p></div>`;

// ---------- Avis dicté : tu parles, Claude met au propre et propose l'avis ----------
function dicterAvis({ id = null, form = false } = {}) {
  const auto = dictee.dicteeDispo();
  let ecoute = null;
  feuille(`<h2>Dis ce que t'en penses</h2>
    <p class="petit" id="dictee-etat">${auto ? "Je t'écoute… Parle naturellement, puis touche « J'ai fini »." : 'Touche le micro du clavier, parle, puis « J\'ai fini ».'}</p>
    <textarea id="dictee-texte" class="zone-impressions" rows="5" placeholder="Ex. : Je l'aime pas, je le trouve trop acide."></textarea>
    <button class="btn btn-plein" data-feuille="fini">${ico('verre')}J'ai fini</button>
    <button class="btn btn-contour" data-feuille="non">Annuler</button>`, {
    fini: v => { if (ecoute) ecoute.arreter(); traiterAvisDicte(v['dictee-texte'], { id, form }); },
    non: () => { if (ecoute) ecoute.arreter(); },
  }, { haut: true });
  const z = $('#dictee-texte');
  if (!auto) { z.focus(); return; }
  ecoute = dictee.ecouter({
    onTexte: t => { const zz = $('#dictee-texte'); if (zz) zz.value = t; },
    onFin: (t, err) => {
      const e = $('#dictee-etat');
      if (!e) return;
      if (err && err !== 'no-speech' && err !== 'aborted') { e.textContent = "Le micro de l'appli ne répond pas ici : touche celui du clavier."; z.focus(); }
      else e.textContent = t ? "C'est noté. Corrige au besoin, puis « J'ai fini »." : "Je n'ai rien entendu : réessaie, ou touche le micro du clavier.";
    },
  });
}

async function traiterAvisDicte(texte, { id, form }) {
  texte = String(texte || '').trim();
  if (!texte) { toast("Je n'ai rien reçu."); return; }
  const p = id ? etat.parId.get(id) : null;
  let r = { texte, avis: '' };
  const cle = PREF.get('cleIA', '');
  if (cle && navigator.onLine) {
    toast(`${ico('etincelle')}<span>Claude met ton avis au propre…</span>`, 8000);
    try { r = await ia.analyserAvis({ cle, produit: p || (etat.form ? { nom: $('#f-nom').value } : null), texte }); } catch (e) { console.warn('Avis dicté', e); }
  }
  if (form) {
    const f = etat.form;
    if (!f) return;
    const z = $('#f-note');
    z.value = [z.value.trim(), r.texte].filter(Boolean).join('\n');
    f.note = z.value;
    f.avisPropose = r.avis || null;
    majBoutonsForm();
    toast(r.avis ? `Avis proposé : ${VERDICTS[r.avis].mot}. Touche-le pour enregistrer.` : 'Impressions notées. Donne ton avis, ou range la bouteille.', 4000);
    return;
  }
  if (!p) return;
  feuille(`<h2>Ce que tu en penses</h2>
    <textarea id="avis-texte" class="zone-impressions" rows="4">${esc(r.texte)}</textarea>
    <p class="petit">${r.avis ? `Avis proposé : <b>${VERDICTS[r.avis].mot}</b>. Touche-le pour confirmer, ou choisis-en un autre.` : 'Ton avis?'}</p>
    <div class="verdicts trois">${ORDRE.map(v => `<button class="btn-verdict ${v}${v === r.avis ? ' propose' : ''}" data-feuille="v" data-verdict="${v}">${ico(v)}<span>${VERDICTS[v].mot}</span></button>`).join('')}</div>
    <button class="btn btn-contour" data-feuille="sans">Garder mes impressions, sans avis</button>`, {
    v: (val, b) => enregistrerAvisDicte(p, val['avis-texte'], b.dataset.verdict),
    sans: val => enregistrerAvisDicte(p, val['avis-texte'], null),
  }, { haut: true });
}

async function enregistrerAvisDicte(p, texte, verdict) {
  texte = String(texte || '').trim();
  if (texte) p.note = [p.note, texte].filter(Boolean).join('\n');
  if (verdict) changerVerdict(p, verdict);
  p.majLe = maintenant();
  await persister(p);
  toast(verdict ? `${pastille(p)}<span>Noté : ${esc(nomDe(p))}</span>` : 'Impressions notées.', 2600);
  rafraichir();
}

// ---------- Mon goût : portrait, chasse à mes préférences, partage ----------
const SEUIL_GOUT = 10;
function etatGout() {
  const g = etat.produits.filter(goutee);
  const moins = g.filter(p => p.verdict !== 'aime').length;
  return { n: g.length, moins, pret: g.length >= SEUIL_GOUT && moins >= 2 };
}
const nomsPar = v => etat.produits.filter(p => p.verdict === v && p.nom)
  .sort((x, y) => (y.verdictLe || y.majLe || '').localeCompare(x.verdictLe || x.majLe || ''))
  .slice(0, 15).map(p => [p.nom, p.millesime].filter(Boolean).join(' '));
function texteGout(g, vinsAimes = [], vinsEvites = []) {
  return [
    g.portrait,
    g.aime && g.aime.length ? `Aime : ${g.aime.join(', ')}.` : '',
    g.evite && g.evite.length ? `Aime moins : ${g.evite.join(', ')}.` : '',
    vinsAimes.length ? `Vins aimés : ${vinsAimes.join('; ')}.` : '',
    vinsEvites.length ? `Vins pas aimés : ${vinsEvites.join('; ')}.` : '',
  ].filter(Boolean).join('\n');
}
const puces = l => (l || []).map(x => `<span class="trait">${esc(x)}</span>`).join('');
const champLien = `<div class="plat-soir"><input id="lien-recu" type="url" autocomplete="off" placeholder="Coller un lien de goûts reçu"><button class="btn btn-contour" data-feuille="coller">Ouvrir</button></div>`;
const actionColler = v => { const m = String(v['lien-recu'] || '').match(/#gout=([A-Za-z0-9_-]+)/); if (!m) { toast('Ce lien ne contient pas de goûts.'); return; } ouvrirGoutCode(m[1]); };

function monGout() {
  const cle = PREF.get('cleIA', '');
  const port = PREF.get('portrait', null);
  const eg = etatGout();
  if (!port) {
    if (!cle) {
      feuille(`<h2>Mon goût</h2><p>Avec une clé Claude, l'appli brosse le portrait de ton goût à partir de tes avis, puis t'aide à chasser en succursale les bouteilles qui te ressemblent.</p>${champLien}<button class="btn btn-contour" data-feuille="non">Fermer</button>`, { coller: actionColler });
      return;
    }
    if (!eg.pret) {
      feuille(`<h2>Mon goût</h2>
        <p>Pour brosser ton portrait, Claude a besoin d'au moins ${SEUIL_GOUT} vins avec ton avis, dont 2 « Correct » ou « Pas aimé » : on apprend autant de ce qu'on aime moins.</p>
        <p><b>Où tu en es :</b> ${eg.n} vin${eg.n > 1 ? 's' : ''} avec ton avis, dont ${eg.moins} pas « Aimé ».</p>
        ${champLien}<button class="btn btn-contour" data-feuille="non">OK</button>`, { coller: actionColler });
      return;
    }
    feuille(`<h2>Mon portrait de goût</h2>
      <p>Claude va lire tes ${eg.n} avis et tes impressions pour décrire ce que tu aimes et ce que tu aimes moins. Rien ne part ailleurs que chez Claude, et tu pourras corriger ou effacer ton portrait. Une fraction de cent.</p>
      <button class="btn btn-plein" data-feuille="go">${ico('etincelle')}Brosse mon portrait</button>
      ${champLien}<button class="btn btn-contour" data-feuille="non">Pas maintenant</button>`, { go: () => brosserPortrait(), coller: actionColler }, { haut: true });
    return;
  }
  const sauver = v => { const t = String(v['portrait-texte'] || '').trim(); if (t && t !== port.portrait) { port.portrait = t.slice(0, 900); port.corrige = true; PREF.set('portrait', port); } };
  feuille(`<h2>Mon goût</h2>
    <textarea id="portrait-texte" class="zone-impressions" rows="5">${esc(port.portrait)}</textarea>
    ${port.aime.length ? `<div class="traits"><b>Tu aimes</b>${puces(port.aime)}</div>` : ''}
    ${port.evite.length ? `<div class="traits moins"><b>Tu aimes moins</b>${puces(port.evite)}</div>` : ''}
    <p class="petit">Brossé le ${dateCourte(port.le)} à partir de ${port.n} vins${eg.n > port.n ? `; tu en as noté ${eg.n - port.n} de plus depuis` : ''}. Tu peux corriger le texte.</p>
    <button class="btn btn-plein" data-feuille="chasse">${ico('cible')}Chasse à mes préférences</button>
    <button class="btn btn-contour" data-feuille="partager">${ico('partager')}Partager mon goût</button>
    <div class="rangee-petite"><button class="btn-texte" data-feuille="maj">${ico('etincelle')}Mettre à jour</button><button class="btn-texte" data-feuille="garder">Enregistrer ma correction</button><button class="btn-texte" data-feuille="effacer">Effacer</button></div>
    ${champLien}`, {
    chasse: v => { sauver(v); const g = PREF.get('portrait', port); demarrerChasse('Mes goûts', { gout: texteGout(g, nomsPar('aime'), nomsPar('pas_aime')), mien: true }); },
    partager: v => { sauver(v); partagerGout(); },
    maj: () => brosserPortrait(),
    garder: v => { sauver(v); toast('Portrait corrigé.'); },
    effacer: () => { if (confirm('Effacer ton portrait de goût?')) { PREF.set('portrait', null); toast('Portrait effacé.'); rendreAccueil(); } },
    coller: actionColler,
  }, { haut: true });
}

async function brosserPortrait() {
  const cle = PREF.get('cleIA', '');
  const vins = etat.produits.filter(goutee)
    .sort((x, y) => (y.verdictLe || y.majLe || '').localeCompare(x.verdictLe || x.majLe || ''))
    .slice(0, 60)
    .map(p => ({
      nom: p.nom || 'Vin sans nom',
      details: [p.producteur, p.millesime, COULEURS[p.couleur]].filter(Boolean).join(', '),
      avis: VERDICTS[p.verdict].mot,
      impressions: (p.note || '').replace(/\s+/g, ' ').slice(0, 300),
      description: (p.description || '').replace(/\s+/g, ' ').slice(0, 220),
    }));
  feuille(`<h2>Mon goût</h2><p class="fiche-description attente">${ico('etincelle')}Claude lit tes ${vins.length} avis et brosse ton portrait…</p>`, {});
  try {
    const r = await ia.portraitGout({ cle, modele: PREF.get('modeleIA', ia.MODELE_DEFAUT), vins });
    PREF.set('portrait', { ...r, le: maintenant(), n: vins.length });
    rendreAccueil();
    monGout();
  } catch (e) {
    feuille(`<h2>Mon goût</h2><p class="erreur-ia">${esc(e.message || e)}</p><button class="btn btn-contour" data-feuille="non">Fermer</button>`, {});
  }
}

// Le lien de partage : seulement le portrait et les noms des vins aimés et pas aimés, encodés dans l'adresse.
function encoderGout(g) {
  const octets = new TextEncoder().encode(JSON.stringify(g));
  let bin = '';
  octets.forEach(o => { bin += String.fromCharCode(o); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decoderGout(code) {
  const b = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
  const g = JSON.parse(new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0))));
  const liste = x => (Array.isArray(x) ? x : []).map(y => String(y).slice(0, 80)).slice(0, 20);
  if (!g || typeof g.portrait !== 'string') throw new Error('illisible');
  return { v: 1, de: String(g.de || '').slice(0, 30), portrait: g.portrait.slice(0, 900), aime: liste(g.aime), evite: liste(g.evite), vinsAimes: liste(g.vinsAimes), vinsEvites: liste(g.vinsEvites) };
}

function partagerGout() {
  const port = PREF.get('portrait', null);
  if (!port) return;
  const vinsAimes = nomsPar('aime');
  const vinsEvites = nomsPar('pas_aime');
  feuille(`<h2>Partager mon goût</h2>
    <p>Ton invité recevra seulement ton portrait, tes ${vinsAimes.length} derniers vins aimés et tes ${vinsEvites.length} pas aimés. Ni ton cellier, ni tes impressions.</p>
    <label class="champ"><span>Ton prénom, pour qu'il sache de qui ça vient</span><input id="prenom" type="text" maxlength="30" autocomplete="given-name" value="${esc(PREF.get('prenom', ''))}" placeholder="Ex. Olivier"></label>
    <details class="plus"><summary>Voir ce qui sera partagé</summary><p class="petit">${esc(port.portrait)}</p>
      <p class="petit"><b>Aimés :</b> ${esc(vinsAimes.join(', ') || 'aucun')}</p><p class="petit"><b>Pas aimés :</b> ${esc(vinsEvites.join(', ') || 'aucun')}</p></details>
    <button class="btn btn-plein" data-feuille="envoyer">${ico('partager')}Envoyer le lien</button>
    <button class="btn btn-contour" data-feuille="non">Annuler</button>`, {
    envoyer: v => {
      const de = String(v.prenom || '').trim().slice(0, 30);
      PREF.set('prenom', de);
      const url = `${location.origin}${location.pathname}#gout=${encoderGout({ v: 1, de, portrait: port.portrait, aime: port.aime, evite: port.evite, vinsAimes, vinsEvites })}`;
      const texte = `${de || 'Un ami'} te partage ses goûts en vin. Ouvre le lien sur ton téléphone pour voir ce qu'il aime avant d'acheter une bouteille.`;
      if (navigator.share) navigator.share({ title: 'Mes goûts en vin', text: texte, url }).catch(() => {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast('Lien copié : colle-le dans un message.', 3000), () => toast('Copie impossible.'));
    },
  });
}

function ouvrirGoutCode(code) {
  let g;
  try { g = decoderGout(code); } catch { toast('Ce lien de goûts est illisible.', 3000); return; }
  const liste = PREF.get('goutsRecus', []).filter(x => x.de !== g.de || !g.de);
  liste.unshift({ ...g, recuLe: maintenant() });
  PREF.set('goutsRecus', liste.slice(0, 10));
  rendreAccueil();
  voirGout(0);
}

function lireGoutDansAdresse() {
  const m = location.hash.match(/^#gout=([A-Za-z0-9_-]+)/);
  if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  ouvrirGoutCode(m[1]);
}

function voirGout(i) {
  const g = PREF.get('goutsRecus', [])[i];
  if (!g) return;
  const qui = g.de || 'ton hôte';
  const lien = n => `https://www.saq.com/fr/catalogsearch/result/?q=${encodeURIComponent(n)}`;
  const cle = PREF.get('cleIA', '');
  feuille(`<h2>Les goûts de ${esc(qui)}</h2>
    <p>${esc(g.portrait)}</p>
    ${g.aime.length ? `<div class="traits"><b>Aime</b>${puces(g.aime)}</div>` : ''}
    ${g.evite.length ? `<div class="traits moins"><b>Aime moins</b>${puces(g.evite)}</div>` : ''}
    ${g.vinsAimes.length ? `<h3 class="titre-gout">${ico('coeur')}Vins aimés</h3><ul class="liste-gout">${g.vinsAimes.map(n => `<li><a href="${esc(lien(n))}" target="_blank" rel="noopener">${esc(n)}</a></li>`).join('')}</ul>` : ''}
    ${g.vinsEvites.length ? `<h3 class="titre-gout">Pas aimés</h3><ul class="liste-gout moins">${g.vinsEvites.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    ${cle ? `<button class="btn btn-plein" data-feuille="chasse">${ico('cible')}Chasse aux goûts de ${esc(qui)}</button>
      <p class="petit">En succursale, scanne les bouteilles une à une : chacune s'allume selon le goût de ${esc(qui)}.</p>`
      : `<p class="petit">Touche un vin aimé pour le chercher sur SAQ.com. Avec une clé Claude dans Réglages, tu pourrais aussi scanner les bouteilles en succursale.</p>`}
    <div class="rangee-petite"><button class="btn-texte" data-feuille="retirer">Retirer ces goûts</button><button class="btn-texte" data-feuille="non">Fermer</button></div>`, {
    chasse: () => demarrerChasse(`Goûts de ${qui}`, { gout: texteGout(g, g.vinsAimes, g.vinsEvites) }),
    retirer: () => { PREF.set('goutsRecus', PREF.get('goutsRecus', []).filter((_, j) => j !== i)); rendreAccueil(); toast('Retirés.'); },
  }, { haut: true });
}

// ---------- Rendu : accueil ----------
function rendreAccueil() {
  const avecClaude = !!PREF.get('cleIA', '');
  document.querySelectorAll('.outil-claude').forEach(el => { el.hidden = !avecClaude; });
  const n = etat.produits.length;
  const b = etat.produits.reduce((s, p) => s + (p.maison > 0 ? p.maison : 0), 0);
  $('#accueil-resume').textContent = n ? [`${n} vin${n > 1 ? 's' : ''} noté${n > 1 ? 's' : ''}`, b ? `${bouteilles(b)} à la maison` : ''].filter(Boolean).join(' · ') : 'Rien encore : scanne ta première bouteille';
  const recus = PREF.get('goutsRecus', []);
  $('#accueil-gouts').innerHTML = recus.map((g, i) => `<button class="outil outil-gout" data-action="voir-gout" data-i="${i}">${ico('coeur')}<span><b>Les goûts de ${esc(g.de || 'ton hôte')}</b><small>${g.vinsAimes.length} vin${g.vinsAimes.length > 1 ? 's' : ''} aimé${g.vinsAimes.length > 1 ? 's' : ''} : de quoi choisir une bouteille</small></span></button>`).join('');
  const port = PREF.get('portrait', null);
  const eg = etatGout();
  $('#accueil-mon-gout small').textContent = port ? 'Ton portrait, et la chasse à tes préférences' : eg.pret ? 'Prêt : Claude peut brosser ton portrait' : `Ton portrait, dès ${SEUIL_GOUT} vins notés (tu en as ${eg.n})`;
  const ch = etat.chasse;
  $('#accueil-chasse').innerHTML = ch
    ? `<button class="outil outil-en-cours" data-action="aller-scan">${ico('cible')}<span><b>Chasse « ${esc(ch.plat)} » en cours</b><small>${ch.resultats.length} bouteille${ch.resultats.length > 1 ? 's' : ''} scannée${ch.resultats.length > 1 ? 's' : ''} : touche pour continuer</small></span></button>`
    : '';
}

// ---------- Rendu : fiche ----------
function ouvrirFiche(id, retour) {
  etat.courant = id;
  etat.iaErreur = null;
  etat.editionImpressions = null;
  if (retour) etat.retourFiche = retour;
  else if (etat.ecran === 'verdict') etat.retourFiche = 'verdict';
  else if (etat.ecran === 'carnet') etat.retourFiche = 'carnet';
  aller('fiche');
  // Chaque vin s'ouvre en haut de sa fiche, pas là où était rendu le précédent.
  $('#fiche-contenu').scrollTop = 0;
}

function rendreFiche() {
  const p = etat.parId.get(etat.courant);
  const el = $('#fiche-contenu');
  const zone = $('#fiche-impressions');
  const brouillon = zone ? zone.value : null;
  $('#fiche-retour-texte').textContent = 'Retour';
  if (!p) { el.innerHTML = ''; return; }
  const sous = [p.categorie === 'vin' ? '' : CATEGORIES[p.categorie], p.producteur, p.millesime].filter(Boolean).map(esc).join(' · ');
  const hist = [...(p.historique || [])].reverse().map(h => `<li>${VERDICTS[h.v] ? VERDICTS[h.v].mot : esc(h.v)} · ${dateCourte(h.d)}</li>`).join('');
  el.innerHTML = `
    <div class="fiche-photo">${p.photoId ? '<img id="fiche-img" alt="Photo de l\'étiquette">' : `<label for="input-photo-fiche" class="ajouter">${ico('camera')}Ajouter une photo</label>`}</div>
    ${p.photoId ? '<div class="photo-actions-fiche"><label for="input-photo-fiche" class="btn-texte">Changer la photo</label></div>' : ''}
    <h1 class="fiche-nom">${esc(nomDe(p))}</h1>
    <p class="fiche-sous">${sous || '&nbsp;'}${p.sansAnnee && !p.millesime ? `${sous ? ' · ' : ''}sans année` : ''}</p>
    ${anneeManque(p) ? `<button class="btn-ajout-annee" data-action="fiche-annee">${ico('memoire')}Ajouter l'année</button>` : ''}
    ${p.categorie === 'vin' || !p.categorie ? `<div class="couleurs fiche-couleurs">${boutonsCouleur(p.couleur, 'fiche-couleur')}</div>` : ''}
    ${goutee(p) ? '' : '<p class="etiquette-statut">Pas encore goûtée. Ton avis, une fois goûtée :</p>'}
    <div class="verdicts trois${goutee(p) ? ' selecteur' : ''}">${boutonsVerdict(p.verdict, 'fiche-verdict')}</div>
    ${goutee(p) ? '<div class="rangee-petite" style="margin:8px 0 4px"><button class="btn-texte" data-action="fiche-sans-verdict">Pas encore goûtée? Retirer mon avis</button></div>' : ''}
    <div class="maison"><span class="libelle">Au cellier<small>${aMaison(p) ? 'Le « − » et le « + » pour corriger le compte' : 'Combien tu en as à la maison'}</small></span>
      <span class="pas"><button data-action="maison-moins" aria-label="Une de moins">−</button><b>${p.maison || 0}</b><button data-action="maison-plus" aria-label="Une de plus">+</button></span></div>
    ${aMaison(p) ? `<button class="btn btn-plein btn-large" data-action="fiche-ouvrir-une">${ico('verre')}J'en ouvre une</button>`
      : `<button class="btn btn-contour btn-large envie${p.envie ? ' actif' : ''}" data-action="ranger" data-ou="trouver">${ico('cible')}${p.envie ? 'Sur ma liste À trouver (retirer)' : 'Ajouter à À trouver'}</button>`}
    ${blocImpressions(p, brouillon)}
    ${p.categorie === 'vin' && lienSaq(p) ? `<a class="btn btn-contour btn-large lien-saq" href="${esc(lienSaq(p))}" target="_blank" rel="noopener">${ico('recherche')}Voir sur SAQ.com</a>` : ''}
    ${PREF.get('cleIA', '') || p.description || p.accords || (p.service && p.service.segments) ? `${blocDescription(p)}
    ${blocAccords(p)}
    ${blocService(p)}` : `<div class="section"><h3>Aide de Claude</h3><p class="petit" style="margin:0">Description, accords et garde du vin, avec sources : possible avec une clé Claude, à mettre dans Réglages. Facultatif.</p></div>`}
    <details class="plus details-tech"><summary>Codes-barres et historique</summary>
    <div class="section"><h3>Codes-barres</h3>
      <div class="codes">${(p.codes || []).map(c => `<button class="code" data-action="fiche-retirer-code" data-code="${esc(c)}">${esc(c)}</button>`).join('') || '<span class="petit">Aucun code : ajouté de mémoire.</span>'}</div>
      ${p.codeSAQ ? `<p class="petit" style="margin:6px 0 0">Code SAQ : ${esc(p.codeSAQ)}</p>` : ''}
      <button class="btn btn-contour btn-large" style="margin-top:10px" data-action="fiche-ajouter-code">${ico('code')}Ajouter un code-barres</button>
      <p class="petit" style="margin:6px 0 0">Un même vin peut changer de code d'un millésime à l'autre. Touche un code pour le retirer.</p>
      ${etat.produits.length > 1 ? `<button class="btn btn-contour btn-large" style="margin-top:12px" data-action="fiche-fusionner">Fusionner avec une fiche en double</button>` : ''}
    </div>
    <div class="section"><h3>Historique</h3><ul class="historique">${hist}</ul><p class="petit">Ajouté le ${dateCourte(p.creeLe)}</p></div>
    </details>
    <div class="section"><button class="btn btn-contour btn-large btn-danger" data-action="fiche-supprimer">${ico('poubelle')}Supprimer de Déjà bu</button></div>`;
  if (etat.urlPhoto) { URL.revokeObjectURL(etat.urlPhoto); etat.urlPhoto = null; }
  if (p.photoId) {
    bd.lirePhoto(p.photoId).then(ph => {
      const img = $('#fiche-img');
      if (!ph || !img || etat.courant !== p.id) return;
      etat.urlPhoto = URL.createObjectURL(new Blob([ph.donnees], { type: ph.type || 'image/jpeg' }));
      img.src = etat.urlPhoto;
    }).catch(() => {});
  }
}

function blocImpressions(p, brouillon) {
  if (etat.editionImpressions === p.id) {
    const texte = brouillon !== null && brouillon !== undefined ? brouillon : p.note || '';
    return `<div class="section"><h3>Mes impressions</h3>
      <textarea id="fiche-impressions" class="zone-impressions" rows="6" maxlength="2000" placeholder="Ce que t'en as pensé : nez, bouche, avec quoi, chez qui. Le micro du clavier marche aussi.">${esc(texte)}</textarea>
      <div class="rangee-petite"><button class="btn-texte fort" data-action="impressions-enregistrer">Enregistrer</button><button class="btn-texte" data-action="impressions-annuler">Annuler</button>${PREF.get('cleIA', '') ? `<button class="btn-texte" data-action="impressions-propre">${ico('etincelle')}Mettre au propre</button>` : ''}</div>
      <p class="petit" style="margin:4px 0 0">Astuce : touche le micro du clavier et parle. « Mettre au propre » corrige la dictée sans changer tes mots.</p></div>`;
  }
  if (p.note) {
    return `<div class="section"><h3>Mes impressions</h3><p class="fiche-note">${esc(p.note).replace(/\n/g, '<br>')}</p>
      <div class="rangee-petite"><button class="btn-texte" data-action="dicter-avis">${ico('micro')}Dicter</button><button class="btn-texte" data-action="impressions-editer">${ico('memoire')}Modifier</button></div></div>`;
  }
  return `<div class="section"><h3>Mes impressions</h3><button class="btn btn-micro" data-action="dicter-avis">${ico('micro')}Dis ce que t'en penses</button><button class="btn-texte" style="justify-content:center;width:100%" data-action="impressions-editer">${ico('memoire')}ou l'écrire</button></div>`;
}

function erreurIa(p, quoi) {
  const e = etat.iaErreur;
  return e && e.id === p.id && e.quoi === quoi ? `<p class="erreur-ia">${esc(e.message)}</p>` : '';
}

function texteService(sv) {
  return sv && sv.segments ? sv.segments.map(s => s.t).join('').trim() : '';
}

function texteAvecRenvois(segments, sources) {
  let html = '';
  for (const seg of segments) {
    html += esc(seg.t);
    if (seg.c && seg.c.length) html += '<sup class="renvoi">' + seg.c.map(i => sources[i] ? `<a href="${esc(sources[i].url)}" target="_blank" rel="noopener">${i + 1}</a>` : '').join('') + '</sup>';
  }
  return html;
}

function listeSources(sources) {
  return (sources || []).map((s, i) => {
    let domaine = s.url;
    try { domaine = new URL(s.url).hostname.replace(/^www\./, ''); } catch { /* adresse brute */ }
    return `<li><a href="${esc(s.url)}" target="_blank" rel="noopener"><span class="num">${i + 1}</span>${esc(domaine)}<small>${esc(s.titre || '')}</small></a></li>`;
  }).join('');
}

function blocService(p) {
  const titre = '<h3>Service et garde <span class="marque-ia">avec sources</span></h3>';
  if (enPreparation(p, 'service')) return attenteFiche(p, titre, 'Claude cherche la carafe et la garde sur les sites spécialisés…');
  if (etat.iaServiceEnCours === p.id) {
    return `<div class="section">${titre}<p class="fiche-description attente">${ico('recherche')}Claude fouille les sites spécialisés… (jusqu'à 30 secondes)</p></div>`;
  }
  const sv = p.service;
  if (sv && sv.segments && sv.segments.length) {
    const html = texteAvecRenvois(sv.segments, sv.sources || []);
    const lignes = html.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
      const m = l.match(/^([^:<]{2,30}?) :\s*(.*)$/);
      const estime = /Estimation\s*:/i.test(l);
      const detail = m ? (estime ? m[2].replace(/^Estimation\s*:\s*/i, '') : m[2]) : '';
      return `<li class="${estime ? 'estime' : ''}">${m ? `<b>${m[1]}</b><span>${detail}</span>` : `<span>${l}</span>`}</li>`;
    }).join('');
    const sources = listeSources(sv.sources);
    return `<div class="section">${titre}<ul class="accords service">${lignes}</ul>
      ${sources ? `<ol class="sources">${sources}</ol>` : '<p class="petit">Aucune source citée : traite ces lignes comme des estimations.</p>'}
      <p class="petit">Cherché le ${dateCourte(sv.le)}. Touche un numéro pour ouvrir sa source.</p>
      <div class="rangee-petite"><button class="btn-texte" data-action="ia-service">${ico('recherche')}Refaire</button><button class="btn-texte" data-action="ia-service-effacer">Effacer</button></div></div>`;
  }
  return `<div class="section">${titre}${erreurIa(p, 'service')}
    <button class="btn btn-contour btn-large" data-action="ia-service">${ico('recherche')}Chercher sur des sites spécialisés</button>
    <p class="petit" style="margin:6px 0 0">Température, carafe, potentiel de garde, moment idéal : Claude cherche chez le producteur, les critiques et les guides, et cite ses sources. Quelques sous par recherche.</p></div>`;
}

function blocPlat(p) {
  if (!PREF.get('cleIA', '')) return '';
  const r = etat.accordPlat && etat.accordPlat.id === p.id ? etat.accordPlat : null;
  const reponse = !r ? '' : r.attente
    ? `<p class="fiche-description attente">${ico('verre')}Claude réfléchit à « ${esc(r.plat)} »…</p>`
    : `<div class="reponse-plat ${esc(r.note)}"><b>${{ bon: 'Très bon accord', possible: 'Ça peut aller', eviter: 'À éviter' }[r.note] || ''}</b> avec ${esc(r.plat)}. ${esc(r.texte)}</div>`;
  return `<div class="plat-soir"><input id="plat-soir" type="text" autocomplete="off" enterkeyhint="go" maxlength="80" placeholder="Ce soir, je mange…" value="${r ? esc(r.plat) : ''}"><button class="btn btn-plein" data-action="accord-plat">Ça va avec?</button></div>${reponse}`;
}

function blocAccords(p) {
  const as = p.accordsSources;
  const marque = !p.accords ? 'avec sources' : p.accordsCorriges ? 'corrigés par toi' : as ? 'avec sources' : 'sans sources';
  const titre = `<h3>Accords (IA) <span class="marque-ia">${marque}</span></h3>`;
  if (enPreparation(p, 'accords')) return attenteFiche(p, titre, 'Les accords arrivent avec la dégustation…');
  if (etat.iaAccordsEnCours === p.id) {
    return `<div class="section">${titre}<p class="fiche-description attente">${ico('recherche')}Claude regarde ce que suggèrent le producteur et la SAQ… (jusqu'à 30 secondes)</p></div>`;
  }
  if (p.accords) {
    const lignes = as
      ? texteAvecRenvois(as.segments, as.sources || []).split('\n').map(l => l.replace(/^\s*([-*•·]|\d+[.)])\s*/, '').trim()).filter(l => l.length > 2).slice(0, 6)
      : p.accords.split('\n').filter(Boolean).map(esc);
    const items = lignes.map(l => {
      const m = l.match(/^([^:<]{2,60}?)\s*:\s*(.*)$/);
      return m ? `<li><b>${m[1]}</b><span>${m[2]}</span></li>` : `<li><span>${l}</span></li>`;
    }).join('');
    const sources = as ? listeSources(as.sources) : '';
    const pied = as
      ? (sources ? `<ol class="sources">${sources}</ol><p class="petit">Cherché le ${dateCourte(as.le)}. Les lignes sans numéro viennent du jugement de Claude.</p>`
        : '<p class="petit">Ni le producteur ni la SAQ ne suggèrent d\'accords trouvables pour ce vin : ces cinq viennent du jugement de Claude.</p>')
      : p.accordsCorriges ? '' : '<p class="petit">Proposés de mémoire par Claude, sans recherche. « Refaire avec sources » pour partir des suggestions du producteur et de la SAQ.</p>';
    return `<div class="section">${titre}${blocPlat(p)}<ul class="accords">${items}</ul>${pied}
      <div class="rangee-petite"><button class="btn-texte" data-action="ia-accords">${ico('recherche')}${as ? 'Refaire' : 'Refaire avec sources'}</button><button class="btn-texte" data-action="fiche-modifier">Corriger</button><button class="btn-texte" data-action="ia-accords-effacer">Effacer</button></div></div>`;
  }
  return `<div class="section">${titre}${erreurIa(p, 'accords')}${blocPlat(p)}
    <button class="btn btn-contour btn-large" data-action="ia-accords">${ico('recherche')}Chercher des accords</button>
    <p class="petit" style="margin:6px 0 0">Un plat du quotidien, trois pour recevoir, un fromage. Claude part de ce que suggèrent le producteur et la SAQ pour ce vin, l'adapte à nos plats et complète. Quelques sous.</p></div>`;
}

function lienSaq(p) {
  if (p.codeSAQ) return `https://www.saq.com/fr/${encodeURIComponent(p.codeSAQ)}`;
  const c = (p.codes || [])[0];
  if (c) return `https://www.saq.com/fr/catalogsearch/result/?q=${c.length === 13 && c.startsWith('0') ? c.slice(1) : c}`;
  return p.nom ? `https://www.saq.com/fr/catalogsearch/result/?q=${encodeURIComponent(p.nom)}` : '';
}

function blocDescription(p) {
  const ds = p.descriptionIA && p.descriptionSourcee;
  const marque = !p.description ? '<span class="marque-ia">avec sources</span>'
    : !p.descriptionIA ? '<span class="marque-ia">corrigée par toi</span>'
    : ds ? '<span class="marque-ia">avec sources</span>' : '<span class="marque-ia">sans sources</span>';
  const titre = `<h3>Description (IA) ${marque}</h3>`;
  if (enPreparation(p, 'description')) return attenteFiche(p, titre, 'Claude cherche la dégustation chez le producteur, à la SAQ et chez les critiques…');
  if (etat.iaEnCours === p.id) {
    return `<div class="section">${titre}<p class="fiche-description attente">${ico('recherche')}Claude fouille la fiche du producteur, la SAQ et les critiques… (jusqu'à 30 secondes)</p></div>`;
  }
  if (p.description) {
    const estime = /^\s*Estimation\s*:/i.test(p.description);
    const corps = ds ? texteAvecRenvois(ds.segments, ds.sources || []) : esc(p.description).replace(/\n/g, '<br>');
    const sources = ds ? listeSources(ds.sources) : '';
    const pied = ds
      ? (sources ? `<ol class="sources">${sources}</ol><p class="petit">Cherché le ${dateCourte(ds.le)}. Touche un numéro pour ouvrir sa source.</p>`
        : '<p class="petit">Aucune source trouvée pour ce vin : traite ce texte comme une estimation.</p>')
      : p.descriptionIA ? '<p class="petit">Écrite de mémoire par Claude, sans recherche. « Refaire avec sources » pour la vérifier.</p>' : '';
    return `<div class="section">${titre}
      <p class="fiche-description${estime ? ' estime' : ''}">${corps}</p>${pied}
      <div class="rangee-petite"><button class="btn-texte" data-action="ia-decrire">${ico('recherche')}${ds ? 'Refaire' : 'Refaire avec sources'}</button><button class="btn-texte" data-action="fiche-modifier">Corriger</button><button class="btn-texte" data-action="ia-effacer">Effacer</button></div></div>`;
  }
  const cle = PREF.get('cleIA', '');
  return `<div class="section">${titre}${erreurIa(p, 'description')}
    <button class="btn btn-contour btn-large" data-action="ia-decrire">${ico('recherche')}Chercher une description</button>
    <p class="petit" style="margin:6px 0 0">${cle ? "Claude cherche chez le producteur, à la SAQ et chez les critiques, résume dans ses mots et cite ses sources. Quelques sous par recherche. Rien de ton carnet n'est envoyé, sauf le nom, le millésime et la photo de l'étiquette." : 'À brancher une seule fois : ta clé Claude dans Réglages.'}</p></div>`;
}

// ---------- Rendu : réglages ----------
function rendreReglages() {
  const n = etat.produits.length;
  const nPhotos = etat.produits.filter(p => p.photoId).length;
  const d = PREF.get('dernierExport', null);
  const ocrActif = PREF.get('ocr', true);
  const ocrPret = PREF.get('ocrPret', '') === OCR_VERSION;
  const cleIA = PREF.get('cleIA', '');
  const modeleIA = PREF.get('modeleIA', ia.MODELE_DEFAUT);
  $('#reglages-contenu').innerHTML = `
    <div class="bloc">
      <h2>Sauvegarde</h2>
      <p>Ton carnet vit seulement dans ce téléphone. Exporte-le de temps en temps : sur iPhone, choisis « Enregistrer dans Fichiers », puis iCloud Drive.</p>
      <div class="ligne-reglage"><span>Dernière sauvegarde</span><span>${d ? dateCourte(d) : 'jamais'}</span></div>
      <button class="btn btn-plein" data-action="exporter">${ico('partager')}Exporter mon carnet</button>
      <button class="btn btn-contour" data-action="exporter-csv">Exporter en tableau (CSV, sans photos)</button>
      <button class="btn btn-contour" data-action="importer">${ico('importer')}Importer une sauvegarde</button>
    </div>
    <div class="bloc">
      <h2>Stockage</h2>
      <div class="ligne-reglage"><span>Produits</span><span>${n}</span></div>
      <div class="ligne-reglage"><span>Photos</span><span>${nPhotos}</span></div>
      <div class="ligne-reglage"><span>Espace utilisé</span><span id="r-espace">…</span></div>
      <div class="ligne-reglage"><span>Stockage protégé</span><span id="r-persist">…</span></div>
      <div class="ligne-reglage"><span>Installée sur l'écran d'accueil</span><span>${estInstallee() ? 'oui' : 'non'}</span></div>
    </div>
    <div class="bloc">
      <h2>Appareil photo</h2>
      <p>Tiens la bouteille à une vingtaine de centimètres : de trop près, l'iPhone ne fait pas le foyer. Si le code passe mal, essaie une autre caméra.</p>
      <select id="r-camera"><option value="">Automatique (arrière)</option></select>
    </div>
    <div class="bloc">
      <h2>Lecture de l'étiquette</h2>
      <label class="bascule"><span>Proposer des mots lus sur la photo</span><input type="checkbox" id="r-ocr"${ocrActif ? ' checked' : ''}></label>
      <p>${ocrPret ? 'Prête, même hors ligne. La lecture se fait sur le téléphone.' : 'Pas encore téléchargée (environ 5 Mo). Elle se télécharge seule à la prochaine ouverture avec Internet.'}</p>
      ${ocrPret || !ocrActif ? '' : '<button class="btn btn-contour" data-action="ocr-telecharger">Télécharger maintenant</button>'}
    </div>
    <div class="bloc" id="r-ia">
      <h2>Claude (IA)</h2>
      <p>Facultatif. Claude peut lire l'étiquette à ta place quand tu photographies une nouvelle bouteille. Sur une fiche, il peut chercher une description du vin, cinq accords mets-vins, et comment le servir et le garder, sources à l'appui. Il faut une clé de l'API Claude (Console de Claude, payée à l'usage). La clé reste dans ce téléphone et Déjà bu l'envoie seulement à Claude.</p>
      ${cleIA ? `<div class="ligne-reglage"><span>Clé enregistrée</span><span>se termine par ${esc(cleIA.slice(-4))}</span></div>
        <button class="btn btn-contour" data-action="ia-tester">Tester la clé</button>
        <button class="btn-texte btn-danger" style="justify-content:center" data-action="ia-cle-effacer">Retirer la clé de ce téléphone</button>`
      : `<input id="r-cle" class="champ-cle" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="Colle ta clé ici (sk-ant-…)">
        <button class="btn btn-plein" data-action="ia-cle-enregistrer">Enregistrer la clé</button>`}
      <label class="bascule"><span>Claude lit l'étiquette et remplit le nom (une fraction de cent par photo)</span><input type="checkbox" id="r-lecture-ia"${PREF.get('lectureIA', true) ? ' checked' : ''}></label>
      <label class="bascule"><span>Fiche automatique après l'ajout : dégustation, accords, carafe et garde, cherchés avec sources par le modèle ci-dessous</span><input type="checkbox" id="r-fiche-auto"${PREF.get('ficheAuto', true) ? ' checked' : ''}></label>
      ${Object.entries(PREF.get('coutFiches', {})).map(([m, c]) => `<div class="ligne-reglage"><span>Coût d'une fiche, ${esc((ia.MODELES[m] || m).split(' :')[0])}</span><span>${enSous(c.total / c.n)} en moyenne (${c.n})</span></div>`).join('')}
      <p>Modèle pour les recherches (l'étiquette se lit toujours avec Haiku d'abord) :</p>
      <select id="r-modele">${Object.entries(ia.MODELES).map(([id, l]) => `<option value="${id}"${id === modeleIA ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>
    </div>
    <div class="bloc">
      <h2>À propos</h2>
      <p>Déjà bu ${VERSION}. Aucun compte, aucun serveur : tes verdicts, tes notes et tes photos restent dans ce téléphone. Seule exception, si tu as mis ta clé Claude : la photo de l'étiquette, le nom et le millésime partent à Claude pour lire l'étiquette, la description et les accords. Pour les 18 ans et plus.</p>
      <button class="btn btn-contour" data-action="maj-verifier">Chercher une mise à jour</button>
    </div>`;
  (async () => {
    try {
      const est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null;
      $('#r-espace').textContent = est && est.usage != null ? `${(est.usage / 1048576).toFixed(1)} Mo` : 'inconnu';
    } catch { $('#r-espace').textContent = 'inconnu'; }
    try {
      const pers = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : null;
      $('#r-persist').textContent = pers === null ? 'inconnu' : pers ? 'oui' : 'non';
    } catch { $('#r-persist').textContent = 'inconnu'; }
    try {
      const cams = await scan.listerCameras();
      const choisie = PREF.get('camera', '');
      const sel = $('#r-camera');
      if (!sel) return;
      sel.innerHTML = '<option value="">Automatique (arrière)</option>' + cams.map(c => `<option value="${esc(c.id)}"${c.id === choisie ? ' selected' : ''}>${esc(c.nom)}</option>`).join('');
    } catch { /* rien */ }
  })();
}

const RENDUS = { accueil: rendreAccueil, verdict: rendreVerdict, carnet: rendreCarnet, fiche: rendreFiche, reglages: rendreReglages, scan: () => { majChasse(); majAttache(); } };

// ---------- Sauvegarde : export et import ----------
function blobVersDataUrl(blob) {
  return new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ko(r.error); r.readAsDataURL(blob); });
}

function dateFichier() {
  const d = new Date();
  const z = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}

function telecharger(fichier) {
  const url = URL.createObjectURL(fichier);
  const a = document.createElement('a');
  a.href = url;
  a.download = fichier.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}

async function livrer(fichier, quoi) {
  if (navigator.canShare && navigator.canShare({ files: [fichier] })) {
    try { await navigator.share({ files: [fichier] }); return true; }
    catch (e) {
      if (e.name === 'AbortError') return false;
      if (e.name === 'NotAllowedError') {
        // Le délai de préparation a fait expirer le geste : on redemande un tap.
        return new Promise(ok => feuille(`<h2>${esc(quoi)} prête</h2><p>${esc(fichier.name)}</p>
          <button class="btn btn-plein" data-feuille="oui">${ico('partager')}Enregistrer ou partager</button>
          <button class="btn btn-contour" data-feuille="non">Annuler</button>`, {
          oui: async () => { try { await navigator.share({ files: [fichier] }); ok(true); } catch { ok(false); } },
          non: () => ok(false),
        }));
      }
    }
  }
  telecharger(fichier);
  return true;
}

async function exporter() {
  const photos = await bd.toutesLesPhotos();
  const enc = {};
  for (const ph of photos) enc[ph.id] = { type: ph.type, data: await blobVersDataUrl(new Blob([ph.donnees], { type: ph.type || 'image/jpeg' })) };
  const contenu = { app: 'deja-bu', format: 1, version: VERSION, exporteLe: maintenant(), produits: etat.produits, photos: enc };
  const fichier = new File([JSON.stringify(contenu)], `deja-bu-${dateFichier()}.json`, { type: 'application/json' });
  if (await livrer(fichier, 'Sauvegarde')) {
    PREF.set('dernierExport', maintenant());
    toast('Sauvegarde faite.');
    if (etat.ecran === 'reglages') rendreReglages();
    if (etat.ecran === 'carnet') majRappel();
  }
}

async function exporterCsv() {
  const cell = s => `"${String(s ?? '').replace(/"/g, '""')}"`;
  const lignes = [['nom', 'producteur', 'verdict', 'millesime', 'categorie', 'couleur', 'mes_impressions', 'description_ia', 'sources_description', 'accords_ia', 'sources_accords', 'service_et_garde', 'a_la_maison', 'a_trouver', 'code_saq', 'codes', 'ajoute_le', 'modifie_le']];
  for (const p of etat.produits) {
    lignes.push([p.nom, p.producteur, goutee(p) ? VERDICTS[p.verdict].mot : '', p.millesime || (p.sansAnnee ? 'sans année' : ''), CATEGORIES[p.categorie] || p.categorie, COULEURS[p.couleur] || '', p.note, p.description, ((p.descriptionIA && p.descriptionSourcee && p.descriptionSourcee.sources) || []).map(s => s.url).join(' '), p.accords, ((p.accordsSources && p.accordsSources.sources) || []).map(s => s.url).join(' '), texteService(p.service), p.maison || 0, aTrouver(p) ? 'oui' : '', p.codeSAQ || '', (p.codes || []).join(' '), (p.creeLe || '').slice(0, 10), (p.majLe || '').slice(0, 10)]);
  }
  const csv = '\ufeff' + lignes.map(l => l.map(cell).join(';')).join('\r\n');
  await livrer(new File([csv], `deja-bu-${dateFichier()}.csv`, { type: 'text/csv' }), 'Tableau');
}

async function importer(fichier) {
  let data;
  try { data = JSON.parse(await fichier.text()); } catch { toast('Ce fichier ne se lit pas.'); return; }
  if (!data || data.app !== 'deja-bu' || !Array.isArray(data.produits)) { toast("Ce n'est pas une sauvegarde de Déjà bu."); return; }
  let ajoutes = 0, majs = 0;
  const aEcrire = [], photos = [];
  for (const p of data.produits) {
    if (!p || !p.id) continue;
    migrer([p]);
    const ex = etat.parId.get(p.id);
    if (ex && (ex.majLe || '') >= (p.majLe || '')) continue;
    if (ex) majs += 1; else ajoutes += 1;
    aEcrire.push(p);
    const ph = p.photoId && data.photos && data.photos[p.photoId];
    if (ph && ph.data) {
      const donnees = await (await fetch(ph.data)).arrayBuffer();
      photos.push({ id: p.photoId, type: ph.type || 'image/jpeg', donnees });
    }
  }
  if (!aEcrire.length) { toast('Rien de nouveau dans ce fichier.'); return; }
  if (!confirm(`Importer ${ajoutes} nouveau${ajoutes > 1 ? 'x' : ''} produit${ajoutes > 1 ? 's' : ''} et en mettre à jour ${majs}?`)) return;
  await bd.enregistrer(aEcrire, photos);
  etat.produits = await bd.toutLesProduits();
  const changes = migrer(etat.produits);
  if (changes.length) await bd.enregistrer(changes, []);
  indexer();
  toast(`Import terminé : ${ajoutes} ajouté${ajoutes > 1 ? 's' : ''}, ${majs} mis à jour.`, 3500);
  if (RENDUS[etat.ecran]) RENDUS[etat.ecran]();
}

// ---------- Feuille et toast ----------
function feuille(html, actions, { haut = false } = {}) {
  const f = $('#feuille');
  f.classList.toggle('haut', haut);
  $('#feuille-boite').innerHTML = html;
  f.hidden = false;
  const fermer = () => { f.hidden = true; $('#feuille-boite').innerHTML = ''; f.onclick = null; };
  f.onclick = e => {
    const b = e.target.closest('[data-feuille]');
    if (!b && e.target !== f) return;
    const nom = b ? b.dataset.feuille : 'non';
    const valeurs = {};
    $('#feuille-boite').querySelectorAll('input, textarea').forEach(i => { valeurs[i.name || i.id] = i.type === 'checkbox' ? i.checked : i.value; });
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    fermer();
    if (actions[nom]) actions[nom](valeurs, b);
  };
}

let minuterieToast = null;
function toast(html, ms = 2400) {
  const t = $('#toast');
  t.innerHTML = html;
  t.classList.add('visible');
  clearTimeout(minuterieToast);
  minuterieToast = setTimeout(() => t.classList.remove('visible'), ms);
}

// ---------- Fusionner deux fiches du même vin ----------
function choisirDoublon(p) {
  if (!p) return;
  const autres = parRessemblance(etat.produits.filter(x => x.id !== p.id), p).slice(0, 40).map(x => x.p);
  if (!autres.length) { toast('Aucune autre bouteille à fusionner.'); return; }
  feuille(`<h2>Quelle est l'autre fiche?</h2>
    <p class="petit">Choisis la fiche en double de « ${esc(nomDe(p))} ». Les plus ressemblantes sont en haut.</p>
    <div class="liste-choix">${autres.map(x => ligneChoix(x)).join('')}</div>
    <button class="btn btn-contour" data-feuille="non">Annuler</button>`, {
    choix: (v, b) => confirmerFusion(p, etat.parId.get(b.dataset.id)),
  });
}

function confirmerFusion(p, q) {
  if (!p || !q) return;
  const compte = Math.max(p.maison || 0, q.maison || 0);
  feuille(`<h2>Une seule fiche?</h2>
    <div class="meme"><b>${esc(nomDe(p))}</b><span>${esc(detailCourt(p))}</span></div>
    <div class="meme"><b>${esc(nomDe(q))}</b><span>${esc(detailCourt(q))}</span></div>
    <label class="champ"><span>Combien en as-tu à la maison, en tout?</span><input name="compte" type="text" inputmode="numeric" maxlength="3" value="${compte}"></label>
    <p class="petit">Le code-barres, le code SAQ, la photo, tes avis et tes impressions sont réunis. La deuxième fiche disparaît : ça ne se défait pas.</p>
    <button class="btn btn-plein" data-feuille="oui">Fusionner</button>
    <button class="btn btn-contour" data-feuille="non">Annuler</button>`, {
    oui: async v => { await fusionner(p, q, Math.max(0, parseInt(v.compte, 10) || 0)); },
  }, { haut: true });
}

/** Tout va dans p; q disparaît. Rien de ce que p contient déjà n'est écrasé, sauf un nom de reçu par celui de l'étiquette. */
async function fusionner(p, q, compte) {
  const photos = [];
  if (!p.photoId && q.photoId) {
    const ph = await bd.lirePhoto(q.photoId);
    if (ph) { p.photoId = p.id; p.vignette = q.vignette; photos.push({ ...ph, id: p.id }); }
  }
  if (estDuRecu(p) && (q.codes || []).length && q.nom) { p.nomRecu = p.nomRecu || p.nom; p.nom = q.nom; }
  else if (!p.nom) p.nom = q.nom;
  else if (estDuRecu(q)) p.nomRecu = p.nomRecu || q.nom;
  p.codes = [...new Set([...(p.codes || []), ...(q.codes || [])])];
  for (const k of ['producteur', 'couleur', 'codeSAQ', 'nomRecu']) if (!p[k] && q[k]) p[k] = q[k];
  if (!p.millesime && q.millesime) { p.millesime = q.millesime; delete p.sansAnnee; }
  p.note = [...new Set([p.note, q.note].filter(Boolean))].join('\n');
  if (!p.description && q.description) { p.description = q.description; p.descriptionIA = q.descriptionIA; if (q.descriptionSourcee) p.descriptionSourcee = q.descriptionSourcee; }
  if (!p.accords && q.accords) { p.accords = q.accords; if (q.accordsSources) p.accordsSources = q.accordsSources; if (q.accordsCorriges) p.accordsCorriges = true; }
  if (serviceVide(p) && !serviceVide(q)) p.service = q.service;
  if (goutee(q) && (!goutee(p) || (q.verdictLe || '') > (p.verdictLe || ''))) { p.verdict = q.verdict; p.verdictLe = q.verdictLe; }
  p.historique = [...(p.historique || []), ...(q.historique || [])].sort((a, b) => String(a.d).localeCompare(String(b.d))).slice(-20);
  if (q.creeLe && (!p.creeLe || q.creeLe < p.creeLe)) p.creeLe = q.creeLe;
  p.maison = compte;
  p.envie = !compte && !!(p.envie || q.envie);
  p.majLe = maintenant();
  // On écrit la fiche réunie avant d'enlever l'autre : une panne au milieu ne perd rien.
  await persister(p, photos);
  await bd.supprimer(q);
  etat.produits = etat.produits.filter(x => x.id !== q.id);
  indexer();
  toast('Fusionnées en une seule fiche.', 3000);
  ouvrirFiche(p.id);
}

function toastVerdict(p, prefixe) {
  toast(`${pastille(p)}<span>${esc(prefixe)} : ${esc(nomDe(p))}</span>`, 2600);
}

async function lireRecu(fichier) {
  const cle = PREF.get('cleIA', '');
  if (!cle) { toast("Le reçu se lit avec Claude : ajoute d'abord ta clé dans Réglages.", 3500); return; }
  feuille(`<h2>Reçu de la SAQ</h2><p class="fiche-description attente">${ico('etincelle')}Claude lit le reçu…</p>`, {});
  let articles;
  try {
    const { blob } = await compresser(await fichierVersImage(fichier), 1800);
    // Les vins déjà notés sans code SAQ : Claude dit lesquels sont sur le reçu, malgré le nom abrégé.
    const connues = etat.produits.filter(p => p.nom && !p.codeSAQ).slice(0, 120);
    articles = await ia.lireRecu({ cle, connues, photo: { donnees: await blob.arrayBuffer(), type: blob.type } });
    for (const x of articles) {
      const connu = etat.produits.some(p => (x.codeSAQ && p.codeSAQ === x.codeSAQ) || norm(p.nom) === norm(x.nom));
      x.meme = !connu && x.liste ? connues[x.liste - 1] : null;
    }
  } catch (e) {
    feuille(`<h2>Reçu de la SAQ</h2><p class="erreur-ia">${esc(e.message || e)}</p><button class="btn btn-contour" data-feuille="non">Fermer</button>`, {});
    return;
  }
  if (!articles.length) {
    feuille(`<h2>Reçu de la SAQ</h2><p>Aucune bouteille lisible sur cette photo. Reprends-la à plat, bien éclairée, le reçu en entier.</p><button class="btn btn-contour" data-feuille="non">Fermer</button>`, {});
    return;
  }
  const n = articles.reduce((s, x) => s + x.quantite, 0);
  feuille(`<h2>Reçu de la SAQ</h2><p>${bouteilles(n)} trouvée${n > 1 ? 's' : ''}. Décoche ce qui n'est pas pour ton cellier.</p>
    ${articles.some(x => x.categorie === 'vin') ? '<p class="petit">Le reçu ne dit presque jamais l\'année : écris-la si tu as la bouteille devant toi, la garde sera plus juste.</p>' : ''}
    <ul class="liste-recu">${articles.map((x, i) => `<li><label><input type="checkbox" name="r${i}"${x.categorie === 'autre' ? '' : ' checked'}><span><b>${esc(x.nom)}</b><small>${[x.quantite > 1 ? `${x.quantite} bouteilles` : '1 bouteille', COULEURS[x.couleur] || '', x.prix ? (/\$/.test(x.prix) ? x.prix : `${x.prix} $`) : '', x.codeSAQ ? `code ${x.codeSAQ}` : ''].filter(Boolean).map(esc).join(' · ')}</small></span></label>${x.categorie === 'vin' ? `<input class="recu-annee" name="a${i}" type="text" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="Année" value="${esc(x.millesime)}" aria-label="Année de ${esc(x.nom)}">` : ''}${x.meme ? `<label class="meme-recu"><input type="checkbox" name="m${i}" checked><span>Même vin que « ${esc(nomDe(x.meme))} », déjà noté</span></label>` : ''}</li>`).join('')}</ul>
    <button class="btn btn-plein" data-feuille="ajouter">${ico('verre')}Ajouter au cellier</button>
    ${ficheAutoActive() ? `<p class="petit">Claude préparera ensuite la fiche de chaque nouvelle bouteille, une à la fois${coutMoyen() ? ` (${coutMoyen()} chacune)` : ''}.</p>` : ''}
    <button class="btn btn-contour" data-feuille="non">Annuler</button>`, {
    ajouter: async v => {
      let ajoutees = 0;
      const nouvelles = [];
      for (const [i, x] of articles.entries()) {
        if (!v[`r${i}`]) continue;
        const annee = ia.anneeValide(v[`a${i}`]);
        // Même vin, autre année : c'est une autre bouteille, avec sa propre garde.
        const pareils = etat.produits.filter(p => (x.codeSAQ && p.codeSAQ === x.codeSAQ) || norm(p.nom) === norm(x.nom) || (x.meme && v[`m${i}`] && p.id === x.meme.id));
        const existant = annee ? pareils.find(p => p.millesime === annee) || pareils.find(p => !p.millesime && !p.sansAnnee) : pareils[0];
        if (existant) {
          ajouterMaison(existant, x.quantite);
          if (x.codeSAQ && !existant.codeSAQ) existant.codeSAQ = x.codeSAQ;
          if (annee && !existant.millesime) existant.millesime = annee;
          if (!existant.nomRecu && norm(existant.nom) !== norm(x.nom)) existant.nomRecu = x.nom;
          await persister(existant);
        } else {
          const t = maintenant();
          const p = {
            id: uid(), nom: x.nom, producteur: '', millesime: annee, note: '', categorie: x.categorie, couleur: x.couleur,
            description: '', descriptionIA: false, accords: '', verdict: null, codes: [], codeSAQ: x.codeSAQ, nomRecu: x.nom, photoId: null, vignette: null,
            maison: x.quantite, creeLe: t, majLe: t, verdictLe: null, historique: [],
          };
          await persister(p);
          nouvelles.push(p.id);
        }
        ajoutees += x.quantite;
      }
      toast(`${bouteilles(ajoutees)} ajoutée${ajoutees > 1 ? 's' : ''} au cellier.`, 3000);
      nouvelles.forEach(enfilerFiche);
      etat.onglet = 'cellier';
      aller('carnet');
    },
  });
}

function lancerInventaire() {
  etat.rafale = true;
  etat.rafaleCellier = true;
  etat.rafaleCompte = 0;
  if (etat.chasse) { etat.chasse = null; majChasse(); }
  majRafale();
  aller('scan');
  toast('Inventaire : chaque scan ajoute une bouteille au cellier.', 3000);
}

// ---------- Actions ----------
const ACTIONS = {
  'aller-scan': () => { if (etat.dernierCode) ignorer(etat.dernierCode, 2500); aller('scan'); },
  'aller-carnet': () => aller('carnet'),
  'accueil': () => aller('accueil'),
  'mon-gout': () => monGout(),
  'voir-gout': el => voirGout(Number(el.dataset.i)),
  'dicter-avis': el => dicterAvis({ id: el.dataset.id || etat.courant }),
  'dicter-form': () => dicterAvis({ form: true }),
  'voir-vins': () => { etat.onglet = 'carnet'; etat.filtre = 'tout'; etat.recherche = ''; aller('carnet'); const d = $('.carnet-defile'); if (d) d.scrollTop = 0; },
  'voir-cellier': () => { etat.onglet = 'cellier'; etat.recherche = ''; aller('carnet'); const d = $('.carnet-defile'); if (d) d.scrollTop = 0; },
  'basculer-vue': () => ACTIONS[etat.onglet === 'cellier' ? 'voir-vins' : 'voir-cellier'](),
  'scan-fermer': () => {
    if (etat.attacheA) { ACTIONS['annuler-attache'](); return; }
    if (etat.rafale) ACTIONS.rafale();
    aller('accueil');
  },
  'onglet': el => {
    const o = el.dataset.o;
    if (o === 'scan') { if (etat.dernierCode) ignorer(etat.dernierCode, 2500); aller('scan'); return; }
    if (etat.onglet !== o) { etat.onglet = o; etat.filtre = 'tout'; etat.recherche = ''; }
    aller('carnet');
    const d = $('.carnet-defile');
    if (d) d.scrollTop = 0;
  },
  'ranger': el => rangerCourant(el.dataset.ou),
  'inventaire': () => lancerInventaire(),
  'aller-reglages': () => aller('reglages'),
  'fermer-banniere': () => { $('#banniere-installer').hidden = true; sessionStorage.setItem('banniere', '1'); },
  'cam-reessayer': async () => { afficherErreurCamera(null); scan.arreterCamera(); etat.cameraOk = null; await majCamera(); },
  'torche': async () => { const on = await scan.basculerTorche(); $('#btn-torche').classList.toggle('actif', on); },
  'rafale': () => {
    if (etat.rafale) {
      const n = etat.rafaleCompte;
      toast(etat.rafaleCellier ? `Inventaire terminé : ${n} bouteille${n > 1 ? 's' : ''} comptée${n > 1 ? 's' : ''}.` : `Terminé : ${n} vin${n > 1 ? 's' : ''} ajouté${n > 1 ? 's' : ''}.`);
      etat.rafale = false;
      etat.rafaleCellier = false;
      majRafale();
      return;
    }
    const lancer = cellier => {
      etat.attacheA = null;
      etat.rafale = true;
      etat.rafaleCellier = cellier;
      etat.rafaleCompte = 0;
      if (etat.chasse) { etat.chasse = null; majChasse(); }
      majRafale();
      if (etat.ecran !== 'scan') aller('scan');
      toast(cellier ? 'Inventaire : chaque scan ajoute une bouteille au cellier.' : 'On enchaîne les ajouts.', 3000);
    };
    feuille(`<h2>Plusieurs bouteilles</h2>
      ${PREF.get('cleIA', '') ? `<button class="btn btn-plein" data-feuille="recu">${ico('camera')}Photo de mon reçu de la SAQ</button>
      <button class="btn-texte" style="justify-content:center" data-feuille="album">Choisir une photo déjà prise</button>
      <p class="petit">Toutes les bouteilles du reçu entrent au cellier d'un coup.</p>` : ''}
      <button class="btn btn-plein" data-feuille="cellier">${ico('verre')}Compter les bouteilles de ma cave</button>
      <p class="petit">Chaque bouteille scannée compte pour une au cellier. Deux bouteilles pareilles : scanne-la deux fois, à quelques secondes d'intervalle.</p>
      <button class="btn btn-contour" data-feuille="carnet">${ico('rafale')}Noter plusieurs vins goûtés</button>
      <p class="petit">Scanne, donne ton avis, et on enchaîne.</p>
      <button class="btn-texte" style="justify-content:center" data-feuille="non">Annuler</button>`, {
      carnet: () => lancer(false),
      cellier: () => lancer(true),
      recu: () => $('#input-recu').click(),
      album: () => $('#input-recu-album').click(),
    });
  },
  'memoire': () => ouvrirForm({ source: etat.ecran === 'carnet' ? 'carnet' : etat.ecran === 'accueil' ? 'accueil' : 'memoire' }),
  'taper-code': () => {
    const s = prompt('Tape les chiffres sous le code-barres :');
    if (s === null) return;
    const code = scan.normaliserCode(s);
    if (code.length < 8 || code.length > 14) { toast('Il faut de 8 à 14 chiffres.'); return; }
    if (etat.ecran !== 'scan') aller('scan');
    surCode(code, { force: true });
  },
  'annuler-attache': () => { const id = etat.attacheA; etat.attacheA = null; majAttache(); if (id) ouvrirFiche(id); },

  'verdict-changer': () => { etat.verdictChanger = !etat.verdictChanger; rendreVerdict(); },
  'verdict-choisir': async el => {
    const p = etat.parId.get(etat.courant);
    if (!p) return;
    if (changerVerdict(p, el.dataset.verdict)) await persister(p);
    etat.verdictChanger = false;
    rendreVerdict();
  },
  'ouvrir-fiche': el => ouvrirFiche(el.dataset.id),

  'form-annuler': () => {
    const f = etat.form;
    etat.form = null;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    if (!f) { aller('scan'); return; }
    if (f.mode === 'modifier') { ouvrirFiche(f.id); return; }
    if (f.source === 'carnet') { aller('carnet'); return; }
    if (f.source === 'accueil') { aller('accueil'); return; }
    if (f.code) ignorer(f.code, 3000);
    aller('scan');
  },
  'form-declencher': () => {
    const image = scan.capturerImage();
    if (!image) { toast("L'image n'est pas prête : réessaie."); return; }
    setEtape('saisie');
    if (!(PREF.get('cleIA', '') && PREF.get('lectureIA', true) && navigator.onLine)) $('#f-nom').focus();
    recevoirPhoto(image);
  },
  'form-sans-photo': () => { setEtape('saisie'); $('#f-nom').focus(); },
  'form-reprendre-photo': () => {
    if (etat.cameraOk === false) { $('#input-photo-capture').click(); return; }
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    setEtape('photo');
  },
  'form-verdict': async el => {
    const f = etat.form;
    if (!f) return;
    if (f.mode === 'modifier') { f.verdict = f.verdict === el.dataset.verdict ? null : el.dataset.verdict; majBoutonsForm(); return; }
    await enregistrerForm(el.dataset.verdict);
  },
  'form-couleur': el => { const f = etat.form; if (!f) return; f.couleur = f.couleur === el.dataset.c ? '' : el.dataset.c; majCouleursForm(); },
  'form-annee': el => {
    const f = etat.form;
    if (!f) return;
    if (el.dataset.a === 'sans') f.sansAnnee = !f.sansAnnee;
    else { f.sansAnnee = false; f.millesime = el.dataset.a; $('#f-millesime').value = el.dataset.a; }
    majAnneeForm();
  },
  'fiche-annee': () => {
    const p = etat.parId.get(etat.courant);
    if (!p) return;
    demanderAnnee(p, async ({ annee, sans }) => {
      if (!annee && !sans) return;
      p.millesime = annee;
      if (sans) p.sansAnnee = true; else delete p.sansAnnee;
      p.majLe = maintenant();
      await persister(p);
      if (etat.ecran === 'fiche') rendreFiche();
      proposerRefaire(p);
    }, { recherche: false });
  },
  'fiche-couleur': async el => {
    const p = etat.parId.get(etat.courant);
    if (!p) return;
    p.couleur = p.couleur === el.dataset.c ? '' : el.dataset.c;
    p.majLe = maintenant();
    await persister(p);
    rendreFiche();
  },
  'form-enregistrer': async () => { if (etat.form) await enregistrerForm(etat.form.verdict); },
  'form-ranger': async el => { if (etat.form && etat.form.mode === 'creer') await enregistrerForm(null, el.dataset.ou); },
  'form-lien': async el => lierAuProduit(el.dataset.id),
  'form-choisir': () => choisirSansCode(),
  'fiche-fusionner': () => choisirDoublon(etat.parId.get(etat.courant)),
  'puce': el => {
    const f = etat.form;
    if (!f) return;
    const mot = f.suggestions[Number(el.dataset.i)];
    if (!mot) return;
    const champ = f.cible === 'producteur' ? $('#f-producteur') : $('#f-nom');
    champ.value = champ.value.trim() ? `${champ.value.trim()} ${mot}` : mot;
    champ.dispatchEvent(new Event('input', { bubbles: true }));
    el.classList.add('utilisee');
  },

  'filtre': el => { etat.filtre = el.dataset.f; majFiltres(); majListe(); },

  'fiche-retour': () => { if (etat.retourFiche === 'verdict' && etat.parId.has(etat.courant)) montrerVerdict(etat.courant); else aller('carnet'); },
  'fiche-modifier': () => { const p = etat.parId.get(etat.courant); if (p) ouvrirForm({ source: 'fiche', produit: p }); },
  'fiche-verdict': async el => {
    const p = etat.parId.get(etat.courant);
    if (p && changerVerdict(p, el.dataset.verdict)) { await persister(p); rendreFiche(); }
  },
  'fiche-sans-verdict': async () => {
    const p = etat.parId.get(etat.courant);
    if (p && retirerVerdict(p)) { await persister(p); rendreFiche(); }
  },
  'fiche-ouvrir-une': () => ouvrirUne(etat.parId.get(etat.courant)),
  'fiche-ajouter-code': () => { etat.attacheA = etat.courant; aller('scan'); },
  'fiche-retirer-code': async el => {
    const p = etat.parId.get(etat.courant);
    const c = el.dataset.code;
    if (!p || !confirm(`Retirer le code ${c} de cette fiche?`)) return;
    p.codes = (p.codes || []).filter(x => x !== c);
    p.majLe = maintenant();
    await persister(p);
    rendreFiche();
  },
  'fiche-supprimer': async () => {
    const p = etat.parId.get(etat.courant);
    if (!p || !confirm(`Supprimer « ${nomDe(p)} » de Déjà bu (carnet, cellier et liste)? C'est définitif.`)) return;
    await bd.supprimer(p);
    etat.produits = etat.produits.filter(x => x.id !== p.id);
    indexer();
    toast('Supprimé.');
    aller('carnet');
  },

  'ia-decrire': async () => {
    const p = etat.parId.get(etat.courant);
    if (!p || etat.iaEnCours) return;
    const cle = PREF.get('cleIA', '');
    if (!cle) {
      toast("Ajoute d'abord ta clé Claude dans Réglages.", 3500);
      aller('reglages');
      setTimeout(() => { const b = $('#r-ia'); if (b) b.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
      return;
    }
    etat.iaEnCours = p.id;
    etat.iaErreur = null;
    rendreFiche();
    try {
      const photo = p.photoId ? await bd.lirePhoto(p.photoId) : null;
      const r = await ia.decrire({ cle, modele: PREF.get('modeleIA', ia.MODELE_DEFAUT), produit: p, photo });
      p.description = r.texte;
      p.descriptionIA = true;
      p.descriptionSourcee = { segments: r.segments, sources: r.sources, le: maintenant() };
      p.majLe = maintenant();
      await persister(p);
    } catch (e) {
      etat.iaErreur = { id: p.id, quoi: 'description', message: e.message || String(e) };
      toast(esc(e.message || e), 5000);
    } finally {
      etat.iaEnCours = null;
      if (etat.ecran === 'fiche') rendreFiche();
    }
  },
  'impressions-editer': () => {
    etat.editionImpressions = etat.courant;
    rendreFiche();
    const z = $('#fiche-impressions');
    if (z) { z.focus(); z.setSelectionRange(z.value.length, z.value.length); z.scrollIntoView({ block: 'center' }); }
  },
  'impressions-annuler': () => {
    const z = $('#fiche-impressions');
    if (z) z.value = (etat.parId.get(etat.courant) || {}).note || '';
    etat.editionImpressions = null;
    rendreFiche();
  },
  'impressions-propre': async el => {
    const z = $('#fiche-impressions');
    const texte = z ? z.value.trim() : '';
    if (!texte) { toast("Dicte ou écris d'abord tes impressions."); return; }
    el.disabled = true;
    el.textContent = 'Claude corrige…';
    try { z.value = await ia.mettreAuPropre({ cle: PREF.get('cleIA', ''), texte }); toast('Remis au propre : relis, puis Enregistrer.', 3000); }
    catch (e) { toast(esc(e.message || e), 4000); }
    finally { el.disabled = false; el.innerHTML = `${ico('etincelle')}Mettre au propre`; }
  },
  'accord-plat': async () => {
    const p = etat.parId.get(etat.courant);
    const champ = $('#plat-soir');
    const plat = champ ? champ.value.trim() : '';
    if (!p || !plat) { toast('Écris ce que tu manges ce soir.'); return; }
    champ.blur();
    etat.accordPlat = { id: p.id, plat, attente: true };
    rendreFiche();
    try {
      const r = await ia.accordPlat({ cle: PREF.get('cleIA', ''), produit: p, plat });
      etat.accordPlat = { id: p.id, plat, ...r };
    } catch (e) {
      etat.accordPlat = null;
      toast(esc(e.message || e), 4000);
    }
    if (etat.ecran === 'fiche' && etat.courant === p.id) rendreFiche();
  },
  'impressions-enregistrer': async () => {
    const p = etat.parId.get(etat.courant);
    const z = $('#fiche-impressions');
    if (!p || !z) return;
    p.note = z.value.trim();
    p.majLe = maintenant();
    z.blur();
    await persister(p);
    etat.editionImpressions = null;
    z.value = p.note;
    rendreFiche();
    toast('Impressions enregistrées.');
  },
  'ia-accords': async () => {
    const p = etat.parId.get(etat.courant);
    if (!p || etat.iaAccordsEnCours) return;
    const cle = PREF.get('cleIA', '');
    if (!cle) {
      toast("Ajoute d'abord ta clé Claude dans Réglages.", 3500);
      aller('reglages');
      setTimeout(() => { const b = $('#r-ia'); if (b) b.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
      return;
    }
    etat.iaAccordsEnCours = p.id;
    etat.iaErreur = null;
    rendreFiche();
    try {
      const photo = p.photoId ? await bd.lirePhoto(p.photoId) : null;
      const r = await ia.accords({ cle, modele: PREF.get('modeleIA', ia.MODELE_DEFAUT), produit: p, photo });
      if (!r.texte) throw new Error('Claude a répondu, mais sans accords lisibles : réessaie.');
      p.accords = r.texte;
      p.accordsSources = { segments: r.segments, sources: r.sources, le: maintenant() };
      delete p.accordsCorriges;
      p.majLe = maintenant();
      await persister(p);
    } catch (e) {
      etat.iaErreur = { id: p.id, quoi: 'accords', message: e.message || String(e) };
      toast(esc(e.message || e), 5000);
    } finally {
      etat.iaAccordsEnCours = null;
      if (etat.ecran === 'fiche') rendreFiche();
    }
  },
  'ia-service': async () => {
    const p = etat.parId.get(etat.courant);
    if (!p || etat.iaServiceEnCours) return;
    const cle = PREF.get('cleIA', '');
    if (!cle) {
      toast("Ajoute d'abord ta clé Claude dans Réglages.", 3500);
      aller('reglages');
      setTimeout(() => { const b = $('#r-ia'); if (b) b.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
      return;
    }
    etat.iaServiceEnCours = p.id;
    etat.iaErreur = null;
    rendreFiche();
    try {
      const sv = await ia.service({ cle, modele: PREF.get('modeleIA', ia.MODELE_DEFAUT), produit: p });
      p.service = { ...sv, le: maintenant() };
      p.majLe = maintenant();
      await persister(p);
    } catch (e) {
      etat.iaErreur = { id: p.id, quoi: 'service', message: e.message || String(e) };
      toast(esc(e.message || e), 5000);
    } finally {
      etat.iaServiceEnCours = null;
      if (etat.ecran === 'fiche') rendreFiche();
    }
  },
  'ia-service-effacer': async () => {
    const p = etat.parId.get(etat.courant);
    if (!p || !confirm('Effacer le service et garde de cette fiche?')) return;
    delete p.service;
    p.majLe = maintenant();
    await persister(p);
    rendreFiche();
  },
  'ia-accords-effacer': async () => {
    const p = etat.parId.get(etat.courant);
    if (!p || !confirm('Effacer les accords de cette fiche?')) return;
    p.accords = '';
    delete p.accordsSources;
    delete p.accordsCorriges;
    p.majLe = maintenant();
    await persister(p);
    rendreFiche();
  },
  'ia-effacer': async () => {
    const p = etat.parId.get(etat.courant);
    if (!p || !confirm('Effacer la description de cette fiche?')) return;
    p.description = '';
    p.descriptionIA = false;
    delete p.descriptionSourcee;
    p.majLe = maintenant();
    await persister(p);
    rendreFiche();
  },
  'ia-cle-enregistrer': async () => {
    const champ = $('#r-cle');
    const v = (champ ? champ.value : '').trim();
    if (!/^sk-ant-/.test(v)) { toast('Ça ne ressemble pas à une clé Claude : elle commence par sk-ant-.', 4000); return; }
    PREF.set('cleIA', v);
    rendreReglages();
    toast('Clé enregistrée. Je la teste…', 8000);
    try { await ia.tester(v, PREF.get('modeleIA', ia.MODELE_DEFAUT)); toast('Clé valide : essaie « Proposer une description » sur une fiche.', 4000); }
    catch (e) { toast(esc(e.message || e), 5000); }
  },
  'ia-tester': async () => {
    toast('Test en cours…', 8000);
    try { await ia.tester(PREF.get('cleIA', ''), PREF.get('modeleIA', ia.MODELE_DEFAUT)); toast('Clé valide.'); }
    catch (e) { toast(esc(e.message || e), 5000); }
  },
  'ia-cle-effacer': () => {
    if (!confirm('Retirer la clé de ce téléphone? Tes descriptions restent dans tes fiches.')) return;
    PREF.set('cleIA', '');
    rendreReglages();
    toast('Clé retirée.');
  },

  'chasse': () => {
    if (etat.chasse) { montrerResultatsChasse(); return; }
    if (!PREF.get('cleIA', '')) {
      toast("La chasse utilise Claude : ajoute d'abord ta clé dans Réglages.", 3500);
      aller('reglages');
      setTimeout(() => { const b = $('#r-ia'); if (b) b.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
      return;
    }
    const plats = ['Lasagne', 'Pizza', 'Saumon', 'Steak sur le BBQ', 'Poulet rôti', 'Plateau de fromages', 'Sushis', 'Pâtes à la crème', 'Tourtière', 'Dinde des fêtes', 'Ragoût de boulettes', 'Fondue chinoise'];
    feuille(`<h2>Chasse : avec quoi?</h2>
      <p>Dis-moi le plat, puis scanne les bouteilles une à une. Chacune s'allume en vert, en jaune ou en rouge.</p>
      <input id="plat" class="champ-plat" type="text" autocomplete="off" autocorrect="off" enterkeyhint="go" maxlength="60" placeholder="Ex. lasagne">
      <div class="suggestions-plats">${plats.map(x => `<button class="puce" data-feuille="plat" data-valeur="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      <button class="btn btn-plein" data-feuille="go">${ico('cible')}Commencer la chasse</button>
      <p class="petit">Une fraction de cent par bouteille, avec ta clé. Seule la photo de la bouteille part chez Claude.</p>
      <button class="btn btn-contour" data-feuille="non">Annuler</button>`, {
      go: v => demarrerChasse(v.plat),
      plat: (v, b) => demarrerChasse(b.dataset.valeur),
    }, { haut: true });
    const champ = $('#plat');
    champ.focus();
    champ.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#feuille-boite [data-feuille="go"]').click(); } });
  },
  'chasse-fin': () => montrerResultatsChasse(),
  'chasse-liste': () => montrerResultatsChasse(),
  'chasse-reessayer': el => {
    const ch = etat.chasse;
    const r = ch && ch.resultats.find(x => x.code === el.dataset.code);
    if (!r) return;
    const canevas = scan.capturerImage();
    if (!canevas) { toast("L'image n'est pas prête : réessaie."); return; }
    evaluerChasse(r, canevas);
  },
  'chasse-ajouter': async el => {
    const ch = etat.chasse;
    const r = ch && ch.resultats.find(x => x.code === el.dataset.code);
    if (!r || etat.parCode.has(r.code)) return;
    const t = maintenant();
    const p = {
      id: uid(), nom: r.nom || '', producteur: '', millesime: '', note: `Repéré pour : ${ch.plat}`, categorie: 'vin',
      description: '', descriptionIA: false, accords: '', verdict: null, envie: true, codes: [r.code], photoId: null, vignette: null,
      creeLe: t, majLe: t, verdictLe: null, historique: [],
    };
    const photos = [];
    if (r.b64) {
      try {
        const blob = await (await fetch(`data:image/jpeg;base64,${r.b64}`)).blob();
        const { blob: grande, vignette: vig } = await compresser(await fichierVersImage(blob));
        p.photoId = p.id;
        p.vignette = vig;
        photos.push(await photoPourBd(p.photoId, grande));
      } catch { /* sans photo */ }
    }
    await persister(p, photos);
    toast(`Ajouté à À trouver : ${esc(nomDe(p))}`);
    majChasse();
    if (!$('#feuille').hidden && $('#feuille-boite .liste-chasse')) montrerResultatsChasse();
  },

  'maison-plus': async () => {
    const p = etat.parId.get(etat.courant);
    if (!p) return;
    ajouterMaison(p, 1);
    await persister(p);
    rendreFiche();
  },
  'maison-moins': async () => {
    const p = etat.parId.get(etat.courant);
    if (!p || !(p.maison > 0)) return;
    ajouterMaison(p, -1);
    await persister(p);
    rendreFiche();
  },
  'ouvrir-quoi': () => {
    const cle = PREF.get('cleIA', '');
    if (!cle) {
      toast("Ajoute d'abord ta clé Claude dans Réglages.", 3500);
      aller('reglages');
      setTimeout(() => { const b = $('#r-ia'); if (b) b.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
      return;
    }
    const maison = etat.produits.filter(p => p.maison > 0);
    if (!maison.length) {
      feuille(`<h2>J'ouvre quoi ce soir?</h2>
        <p>Ton cellier est vide. Fais l'inventaire en Rafale, ou touche « Au cellier » quand tu scannes une bouteille.</p>
        <button class="btn btn-plein" data-feuille="inventaire">${ico('verre')}Faire l'inventaire de mon cellier</button>
        <button class="btn btn-contour" data-feuille="non">Plus tard</button>`, {
        inventaire: () => lancerInventaire(),
      });
      return;
    }
    const menus = ['Lasagne à la viande', 'Pizza maison', 'Saumon grillé', 'Steak sur le BBQ', 'Poulet rôti', 'Raclette', 'Plateau de fromages', 'Sushis'];
    const nb = maison.reduce((s, p) => s + p.maison, 0);
    feuille(`<h2>J'ouvre quoi ce soir?</h2>
      <p>Écris ton menu : Claude choisit parmi tes ${bouteilles(nb)} au cellier.</p>
      <input id="menu" class="champ-plat" type="text" autocomplete="off" enterkeyhint="go" maxlength="120" placeholder="Ex. lasagne à la viande classique, pas piquante">
      <div class="suggestions-plats">${menus.map(x => `<button class="puce" data-feuille="menu" data-valeur="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      <button class="btn btn-plein" data-feuille="go">${ico('verre')}Trouver ma bouteille</button>
      <p class="petit">Environ un ou deux sous, avec ta clé. Claude reçoit la liste de ton cellier avec tes verdicts, sans tes impressions.</p>
      <button class="btn btn-contour" data-feuille="non">Annuler</button>`, {
      go: v => chercherQuoiOuvrir(v.menu),
      menu: (v, b) => chercherQuoiOuvrir(b.dataset.valeur),
    }, { haut: true });
    const champ = $('#menu');
    champ.focus();
    champ.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#feuille-boite [data-feuille="go"]').click(); } });
  },

  'exporter': () => exporter(),
  'exporter-csv': () => exporterCsv(),
  'importer': () => $('#input-import').click(),
  'ocr-telecharger': async () => {
    toast('Téléchargement de la lecture d\'étiquette…', 8000);
    try { await ocr.prechauffer(); PREF.set('ocrPret', OCR_VERSION); toast('Lecture d\'étiquette prête.'); }
    catch (e) { toast('Téléchargement impossible pour le moment.'); }
    if (etat.ecran === 'reglages') rendreReglages();
  },
  'maj-verifier': async () => {
    try { if (etat.reg) await etat.reg.update(); toast(etat.majEnAttente ? 'Nouvelle version : rechargement…' : 'Tu as la dernière version.'); }
    catch { toast('Pas de réseau pour vérifier.'); }
  },
};

// ---------- Événements ----------
function brancher() {
  document.addEventListener('click', async e => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const action = ACTIONS[el.dataset.action];
    if (!action) return;
    e.preventDefault();
    try { await action(el, e); }
    catch (err) { console.error(err); toast(`Oups : ${esc(err.message || err)}`, 4000); }
  });

  // Les puces ne doivent pas fermer le clavier.
  $('#form-ocr').addEventListener('mousedown', e => e.preventDefault());

  $('#f-nom').addEventListener('input', e => {
    if (!etat.form) return;
    etat.form.nom = e.target.value;
    e.target.closest('.champ').classList.remove('erreur');
    majLiens();
  });
  for (const k of ['producteur', 'millesime', 'note', 'description', 'accords', 'categorie']) {
    $('#f-' + k).addEventListener('input', e => {
      if (!etat.form) return;
      etat.form[k] = e.target.value;
      if (k === 'millesime') { if (e.target.value.trim()) etat.form.sansAnnee = false; majAnneeForm(); }
    });
  }
  $('#f-categorie').addEventListener('change', e => { if (etat.form) { etat.form.categorie = e.target.value; majCouleursForm(); majAnneeForm(); } });
  $('#f-nom').addEventListener('focus', () => { if (etat.form) etat.form.cible = 'nom'; });
  $('#f-producteur').addEventListener('focus', () => { if (etat.form) etat.form.cible = 'producteur'; });
  for (const id of ['#f-nom', '#f-producteur', '#f-millesime']) {
    $(id).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
  }

  $('#recherche').addEventListener('input', e => { etat.recherche = e.target.value; majFiltres(); majListe(); });
  $('#recherche').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });

  const surFichier = (sel, fn) => $(sel).addEventListener('change', async e => {
    const fichier = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!fichier) return;
    try { await fn(fichier); } catch (err) { console.error(err); toast(`Oups : ${esc(err.message || err)}`, 4000); }
  });
  surFichier('#input-photo-code', async fichier => {
    toast('Lecture du code…');
    const code = await scan.lireCodeSurImage(fichier);
    if (code) surCode(code, { force: true });
    else toast('Aucun code trouvé sur la photo. Rapproche-toi, ou tape le code.', 3500);
  });
  const photoForm = async fichier => {
    if (!etat.form) return;
    const image = await fichierVersImage(fichier);
    setEtape('saisie');
    await recevoirPhoto(image);
  };
  surFichier('#input-photo-capture', photoForm);
  surFichier('#input-photo-album', photoForm);
  surFichier('#input-photo-fiche', async fichier => {
    const p = etat.parId.get(etat.courant);
    if (!p) return;
    const { blob, vignette: vig } = await compresser(await fichierVersImage(fichier));
    p.photoId = p.photoId || p.id;
    p.vignette = vig;
    p.majLe = maintenant();
    await persister(p, [await photoPourBd(p.photoId, blob)]);
    rendreFiche();
  });
  surFichier('#input-import', importer);
  surFichier('#input-recu', lireRecu);
  surFichier('#input-recu-album', lireRecu);

  $('#reglages-contenu').addEventListener('change', async e => {
    if (e.target.id === 'r-camera') {
      PREF.set('camera', e.target.value);
      scan.arreterCamera();
      toast('Caméra choisie : elle servira au prochain scan.');
    } else if (e.target.id === 'r-modele') {
      PREF.set('modeleIA', e.target.value);
      toast('Modèle choisi.');
    } else if (e.target.id === 'r-fiche-auto') {
      PREF.set('ficheAuto', e.target.checked);
      toast(e.target.checked ? 'Claude remplira la fiche de chaque nouvelle bouteille.' : 'Fiche automatique coupée.');
    } else if (e.target.id === 'r-lecture-ia') {
      PREF.set('lectureIA', e.target.checked);
      toast(e.target.checked ? 'Claude lira les étiquettes.' : 'Lecture par Claude coupée.');
    } else if (e.target.id === 'r-ocr') {
      PREF.set('ocr', e.target.checked);
      rendreReglages();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { scan.arreterCamera(); return; }
    majCamera();
    if (etat.reg) etat.reg.update().catch(() => {});
  });
  window.addEventListener('pageshow', e => { if (e.persisted) majCamera(); });
}

// ---------- Mises à jour de l'appli et hors-ligne ----------
function rechargerSiCalme() {
  // Jamais par-dessus une question ouverte, ni pendant une recherche déjà payée.
  if (!$('#feuille').hidden || ficheEnCours || fileFiches.length) return;
  if (etat.majEnAttente && !etat.form && ['accueil', 'scan', 'carnet'].includes(etat.ecran)) location.reload();
}

function enregistrerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const avaitUnControleur = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('./sw.js').then(reg => { etat.reg = reg; }).catch(e => console.warn('Service worker', e));
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!avaitUnControleur) return;
    etat.majEnAttente = true;
    rechargerSiCalme();
  });
}

async function protegerStockage() {
  try {
    if (navigator.storage && navigator.storage.persist && !(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch { /* pas offert */ }
}

async function prechaufferOcr() {
  if (!PREF.get('ocr', true) || PREF.get('ocrPret', '') === OCR_VERSION || !navigator.onLine) return;
  if (!navigator.serviceWorker || !navigator.serviceWorker.controller) return;
  try { await ocr.prechauffer(); PREF.set('ocrPret', OCR_VERSION); } catch (e) { console.warn('Préchauffage OCR', e); }
}

// ---------- Démarrage ----------
async function demarrer() {
  document.querySelectorAll('[data-icone]').forEach(el => el.insertAdjacentHTML('afterbegin', ico(el.dataset.icone)));
  scan.initialiser($('#video'), surCode);
  brancher();
  try {
    etat.produits = await bd.toutLesProduits();
    const changes = migrer(etat.produits);
    if (changes.length) await bd.enregistrer(changes, []);
  } catch (e) { console.error(e); toast(`Le carnet ne s'ouvre pas : ${esc(e.message || e)}`, 6000); }
  indexer();
  if (!estInstallee() && estIOS() && !sessionStorage.getItem('banniere')) $('#banniere-installer').hidden = false;
  aller('accueil');
  lireGoutDansAdresse();
  enregistrerServiceWorker();
  protegerStockage();
  setTimeout(prechaufferOcr, 6000);
  window.dejaBu = { etat, VERSION };
}

demarrer();

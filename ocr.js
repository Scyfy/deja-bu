// Déjà bu : lecture de l'étiquette (Tesseract, sur le téléphone, aucune image envoyée).
const BASE = new URL('./vendor/tesseract/', import.meta.url).href;
let promesse = null;
let travailleur = null;
let minuterieRepos = null;

function chargerScript(src) {
  return new Promise((ok, ko) => {
    if (window.Tesseract) return ok();
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => ok();
    s.onerror = () => ko(new Error('Chargement de Tesseract impossible'));
    document.head.appendChild(s);
  });
}

export function preparer() {
  clearTimeout(minuterieRepos);
  if (promesse) return promesse;
  promesse = (async () => {
    await chargerScript(BASE + 'tesseract.min.js');
    const w = await window.Tesseract.createWorker('fra', 1, {
      workerPath: BASE + 'worker.min.js',
      corePath: BASE + 'core/',
      langPath: BASE + 'lang',
      gzip: true,
      workerBlobURL: false,
    });
    await w.setParameters({ tessedit_pageseg_mode: '11', preserve_interword_spaces: '1' });
    travailleur = w;
    return w;
  })();
  promesse.catch(() => { promesse = null; travailleur = null; });
  return promesse;
}

/** Libère la mémoire après un moment sans lecture. */
function reposer(ms = 90000) {
  clearTimeout(minuterieRepos);
  minuterieRepos = setTimeout(async () => {
    const w = travailleur;
    travailleur = null;
    promesse = null;
    if (w) { try { await w.terminate(); } catch { /* rien */ } }
  }, ms);
}

/** Télécharge le moteur une première fois (en ligne) pour qu'il soit prêt hors ligne. */
export async function prechauffer() {
  await preparer();
  reposer(5000);
}

function preparerImage(source) {
  const l = source.width, h = source.height;
  const echelle = Math.min(1, 1600 / Math.max(l, h));
  const c = document.createElement('canvas');
  c.width = Math.round(l * echelle);
  c.height = Math.round(h * echelle);
  const cx = c.getContext('2d');
  cx.filter = 'grayscale(1) contrast(1.25)';
  cx.drawImage(source, 0, 0, c.width, c.height);
  return c;
}

const BRUIT = /^(produit d|product of|prodotto|producto d|mis en bouteille|bottled|imbottigliato|contient|contains|contiene|sulfites?\b|solfiti|vol\b|alc\b|alc\.|\d+ ?ml\b|\d+ ?cl\b|www|http|wine of|r[ée]colte|harvest|net\b|e\s?\d)/i;

function titre(t) {
  if (t !== t.toUpperCase() || !/[A-ZÀ-Ý]{3,}/.test(t)) return t;
  const petits = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'et', 'en', 'd', 'l', 'di', 'del', 'della', 'y', 'of', 'the', 'à', 'au', 'aux', 'sur']);
  return t.toLowerCase().split(/(\s+|-|')/).map((m, i) => {
    if (!m.trim() || m === '-' || m === "'") return m;
    if (i > 0 && petits.has(m)) return m;
    return m.charAt(0).toUpperCase() + m.slice(1);
  }).join('');
}

function nettoyer(t) {
  return t
    .replace(/[|_~^*#<>{}\[\]\\=]+/g, ' ')
    .replace(/[“”«»"]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^[^\p{L}\d]+|[^\p{L}\d.)]+$/gu, '')
    .trim();
}

function suggestions(data) {
  const lignes = [];
  for (const b of data.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) {
    lignes.push({ texte: l.text || '', conf: l.confidence || 0, h: (l.bbox.y1 - l.bbox.y0) || 0 });
  }
  const vues = new Set();
  return lignes
    .map(l => ({ ...l, texte: nettoyer(l.texte) }))
    .filter(l => {
      const lettres = (l.texte.match(/\p{L}/gu) || []).length;
      if (lettres < 3 || l.conf < 55) return false;
      if (lettres / l.texte.replace(/\s/g, '').length < 0.65) return false;
      if (BRUIT.test(l.texte)) return false;
      const cle = l.texte.toLowerCase();
      if (vues.has(cle)) return false;
      vues.add(cle);
      return true;
    })
    .sort((a, b) => b.h - a.h || b.conf - a.conf)
    .slice(0, 8)
    .map(l => titre(l.texte).slice(0, 60));
}

/** Lit le texte de l'étiquette et renvoie des suggestions, les plus gros caractères d'abord. */
export async function lireEtiquette(source) {
  const w = await preparer();
  try {
    const { data } = await w.recognize(preparerImage(source), {}, { blocks: true, text: true });
    return suggestions(data);
  } finally {
    reposer();
  }
}

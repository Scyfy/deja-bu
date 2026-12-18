// Déjà bu : caméra et lecture des codes-barres (zxing-wasm, sur le téléphone).
import { readBarcodes, prepareZXingModule } from './vendor/zxing/zxing-reader.js';

const URL_WASM = new URL('./vendor/zxing/zxing_reader.wasm', import.meta.url).href;
prepareZXingModule({
  overrides: { locateFile: (chemin, prefixe) => (chemin.endsWith('.wasm') ? URL_WASM : prefixe + chemin) },
});

const OPTIONS = {
  formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE'],
  tryHarder: true,
  tryRotate: true,
  tryInvert: false,
  tryDownscale: true,
  maxNumberOfSymbols: 1,
};

let video = null;
let flux = null;
let piste = null;
let actif = false;
let minuterie = null;
let tours = 0;
let surCode = () => {};
let torche = false;
const canevas = document.createElement('canvas');
const ctx = canevas.getContext('2d', { willReadFrequently: true });
let derniere = { code: null, n: 0, t: 0 };

/** Ramène les codes à une forme unique : un UPC-A à 12 chiffres devient un EAN-13 (0 devant). */
export function normaliserCode(texte) {
  const c = String(texte || '').replace(/\D/g, '');
  return c.length === 12 ? '0' + c : c;
}

export function initialiser(elVideo, rappel) {
  video = elVideo;
  surCode = rappel;
}

export const cameraActive = () => !!flux && flux.getVideoTracks().some(t => t.readyState === 'live');

export async function demarrerCamera(deviceId) {
  if (cameraActive()) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    const e = new Error('Caméra non offerte par ce navigateur');
    e.name = window.isSecureContext ? 'NotSupportedError' : 'InsecureError';
    throw e;
  }
  const contraintes = { width: { ideal: 1920 }, height: { ideal: 1080 } };
  if (deviceId) contraintes.deviceId = { exact: deviceId };
  else contraintes.facingMode = { ideal: 'environment' };
  try {
    flux = await navigator.mediaDevices.getUserMedia({ video: contraintes, audio: false });
  } catch (e) {
    if (deviceId && (e.name === 'OverconstrainedError' || e.name === 'NotFoundError')) {
      flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
    } else throw e;
  }
  piste = flux.getVideoTracks()[0] || null;
  torche = false;
  video.srcObject = flux;
  try { await video.play(); } catch { /* lecture automatique : iOS la permet, muette */ }
}

export function arreterCamera() {
  arreterLecture();
  if (flux) flux.getTracks().forEach(t => t.stop());
  flux = null;
  piste = null;
  torche = false;
  if (video) video.srcObject = null;
}

export function lancerLecture() {
  actif = true;
  derniere = { code: null, n: 0, t: 0 };
  if (!minuterie) planifier(60);
}

export function arreterLecture() {
  actif = false;
  clearTimeout(minuterie);
  minuterie = null;
}

function planifier(ms) {
  clearTimeout(minuterie);
  minuterie = setTimeout(tour, ms);
}

async function tour() {
  minuterie = null;
  if (!actif) return;
  if (!video || video.readyState < 2 || !video.videoWidth) { planifier(150); return; }
  const debut = performance.now();
  try {
    // Deux images sur trois : la bande du viseur. La troisième : l'image entière (code à la verticale).
    const image = extraire(tours++ % 3 === 2);
    const resultats = await readBarcodes(image, OPTIONS);
    if (actif && resultats.length) traiter(resultats[0]);
  } catch (e) {
    console.warn('Lecture du code', e);
  }
  if (actif && !minuterie) planifier(Math.max(30, 110 - (performance.now() - debut)));
}

function extraire(pleinCadre) {
  const vw = video.videoWidth, vh = video.videoHeight;
  let sx = 0, sy = 0, sw = vw, sh = vh;
  if (!pleinCadre) {
    sw = Math.round(vw * 0.92);
    sh = Math.round(Math.min(vh, sw * 0.62));
    sx = Math.round((vw - sw) / 2);
    sy = Math.round((vh - sh) / 2 - vh * 0.04);
    if (sy < 0) sy = 0;
  }
  const echelle = Math.min(1, 1000 / Math.max(sw, sh));
  canevas.width = Math.max(1, Math.round(sw * echelle));
  canevas.height = Math.max(1, Math.round(sh * echelle));
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, canevas.width, canevas.height);
  return ctx.getImageData(0, 0, canevas.width, canevas.height);
}

function traiter(r) {
  const code = normaliserCode(r.text);
  if (code.length < 8) return;
  const format = String(r.format || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
  const solide = format === 'EAN13' || format === 'UPCA';
  const t = Date.now();
  if (derniere.code === code && t - derniere.t < 1500) derniere.n += 1;
  else derniere = { code, n: 1, t };
  derniere.t = t;
  if (solide || derniere.n >= 2) surCode(code);
}

/** Lit un code sur une photo (repli quand la caméra en direct n'est pas offerte). */
export async function lireCodeSurImage(fichier) {
  const bitmap = await createImageBitmap(fichier);
  const echelle = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bitmap.width * echelle);
  c.height = Math.round(bitmap.height * echelle);
  const cx = c.getContext('2d', { willReadFrequently: true });
  cx.drawImage(bitmap, 0, 0, c.width, c.height);
  bitmap.close && bitmap.close();
  const res = await readBarcodes(cx.getImageData(0, 0, c.width, c.height), { ...OPTIONS, tryDownscale: true });
  return res.length ? normaliserCode(res[0].text) : null;
}

/** L'image courante de la caméra, à pleine résolution, dans un canevas. */
export function capturerImage() {
  if (!video || !video.videoWidth) return null;
  const c = document.createElement('canvas');
  c.width = video.videoWidth;
  c.height = video.videoHeight;
  c.getContext('2d').drawImage(video, 0, 0);
  return c;
}

export function torcheOfferte() {
  try { return !!(piste && piste.getCapabilities && piste.getCapabilities().torch); } catch { return false; }
}

export async function basculerTorche() {
  if (!piste) return false;
  torche = !torche;
  try { await piste.applyConstraints({ advanced: [{ torch: torche }] }); }
  catch { torche = false; }
  return torche;
}

export async function listerCameras() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return [];
  const appareils = await navigator.mediaDevices.enumerateDevices();
  return appareils.filter(a => a.kind === 'videoinput').map((a, i) => ({ id: a.deviceId, nom: a.label || `Caméra ${i + 1}` }));
}

export function cameraCourante() {
  try { return piste ? piste.getSettings().deviceId || '' : ''; } catch { return ''; }
}

// Déjà bu : dictée par la reconnaissance vocale intégrée à Safari (celle d'Apple, pas Claude).
// Dans une appli de l'écran d'accueil, elle n'existe pas sur toutes les versions d'iOS :
// sans elle, on se rabat sur le micro du clavier.

export const dicteeDispo = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition);

/** Démarre l'écoute. onTexte(texte) à chaque mot entendu; onFin(texte, erreur) à l'arrêt. Renvoie { arreter }. */
export function ecouter({ onTexte, onFin, lang = 'fr-CA' }) {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R) { onFin('', 'indisponible'); return { arreter() {} }; }
  const rec = new R();
  rec.lang = lang;
  rec.interimResults = true;
  rec.continuous = true;
  rec.maxAlternatives = 1;
  let final = '';
  let dernier = '';
  let erreur = null;
  let fini = false;
  rec.onresult = e => {
    let provisoire = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) final += r[0].transcript.trim() + ' ';
      else provisoire += r[0].transcript;
    }
    dernier = (final + provisoire).trim();
    onTexte(dernier);
  };
  rec.onerror = e => { erreur = e.error || 'erreur'; };
  rec.onend = () => { if (fini) return; fini = true; onFin((final.trim() || dernier).trim(), erreur); };
  try { rec.start(); } catch (e) { fini = true; onFin('', e.message || 'erreur'); }
  return { arreter() { try { rec.stop(); } catch { /* déjà arrêtée */ } } };
}

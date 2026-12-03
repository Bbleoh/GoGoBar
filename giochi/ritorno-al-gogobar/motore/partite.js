/* ════════════════════════════════════════════════════════════════
   I LIVELLI GIOCATI, per il menu dei livelli del titolo (utente, 2026-12-03: "a menu to select the levels after the
   first cutscene has been seen, that allows to select only played levels"), salvati sull'account GoGoBar ("I would like
   to save these on the account").
     introVista() / segnaIntroVista()   la scena iniziale vista (finita o saltata): da lì il titolo ha il menu
     giocati()                          { id: ingresso } dei livelli in cui si è giocato
     segnaGiocato(id, vito)             la prima volta che si arriva in un livello: quel che Vito ha entrando (la vita
                                        massima, le arepas e la macchinetta, le schede viste, i poteri). Solo la prima:
                                        tornando indietro e rientrando si avrebbe già quel che si prende lì dentro.
                                        Scegliendo il livello dal menu si riparte da lì, con la vita piena
     ingressoDi(id), menuLivelli(), ELENCO (i livelli del menu, in ordine; la palestra no: è per tarare)
   Dove sta:
     - con l'account GoGoBar: nel database, ritorno/<idAccount> = { intro, livelli: { id: ingresso } } (regole in
       firebase/regole.json), con una copia in questo browser (ritorno.partite.v1) per avere il menu subito.
       Al caricamento si legge il database e si uniscono le due (quel che manca al database ci va: anche quel che si
       era giocato da ospite, che allora passa all'account e lascia il browser, come i brani della home)
     - senza account (o se il database rifiuta, per esempio con le regole non ancora aggiornate): solo nel browser
════════════════════════════════════════════════════════════════ */
import { D } from './lingua.js';

const OSPITE = 'ritorno.livelli.v1', VISTA = 'ritorno.intro.vista.v1', COPIA = 'ritorno.partite.v1';
const ORA = { '.sv': 'timestamp' };
export const ELENCO = [
  { id: 'metro', num: D('PROLOGO', 'PROLOGO'), nome: D('IL METRO', 'EL METRO') },
  { id: 'ayura', num: '1', nome: 'AYURA' },
  { id: 'moda', num: '2', nome: 'LA VIA DE LA MODA' },
  { id: 'guayabal', num: '3', nome: 'AVENIDA GUAYABAL' },
  { id: 'laspalmas', num: '4', nome: 'LAS PALMAS' },
];
const leggiLS = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const scriviLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const togliLS = (k) => { try { localStorage.removeItem(k); } catch (e) {} };
const GA = () => window.GoGoAccount || null;
const account = () => { const a = GA(); return a && a.attivo ? a.stato().account : null; };

/* un ingresso in forma fissa: niente oggetti vuoti (il database li toglie: così le due copie si confrontano uguali) */
function ingresso(v) {
  const t = (v && v.trovati) || {}, out = { vitaMax: Math.max(1, Math.min(20, Number(v && v.vitaMax) || 3)), quando: Number(v && v.quando) || Date.now() };
  const trovati = {};
  for (const k of ['arepa', 'flash']) if (t[k]) trovati[k] = true;
  const schede = {}; for (const [k, on] of Object.entries(t.schede || {})) if (on && /^[a-z]{1,20}$/.test(k)) schede[k] = true;
  if (Object.keys(schede).length) trovati.schede = schede;
  if (Object.keys(trovati).length) out.trovati = trovati;
  const poteri = {}; for (const [k, on] of Object.entries((v && v.poteri) || {})) if (on && /^[a-z]{1,20}$/.test(k)) poteri[k] = true;
  if (Object.keys(poteri).length) out.poteri = poteri;
  return out;
}
const livelliDa = (o) => {
  const out = {};
  for (const [k, v] of Object.entries(o && typeof o === 'object' ? o : {})) if (ELENCO.some((l) => l.id === k) && v) out[k] = ingresso(v);
  return out;
};
/* due copie insieme: per livello vince il primo arrivo (quando più piccolo) */
function unisci(a, b) {
  const livelli = { ...a.livelli };
  for (const [k, v] of Object.entries(b.livelli)) if (!livelli[k] || v.quando < livelli[k].quando) livelli[k] = v;
  return { intro: !!(a.intro || b.intro), livelli };
}
function ospite() {
  let vista = false; try { vista = localStorage.getItem(VISTA) === '1'; } catch (e) {}
  return { intro: vista, livelli: livelliDa(leggiLS(OSPITE)) };
}
function copia(id) {
  const c = leggiLS(COPIA);
  return c && c.id === id ? { intro: !!c.intro, livelli: livelliDa(c.livelli) } : { intro: false, livelli: {} };
}
// quel che vale adesso (letto spesso dal titolo: tenuto finché qualcosa cambia)
let memo = null;
function progressi() {
  if (memo) return memo;
  const acc = account();
  memo = acc ? unisci(copia(acc.id), ospite()) : ospite();      // (con l'account, finché l'ospite non è passato: tutti e due)
  return memo;
}
const cambiato = () => { memo = null; };
addEventListener('storage', cambiato);                           // (un'altra scheda)

export const giocati = () => progressi().livelli;
export const ingressoDi = (id) => progressi().livelli[id] || null;
export const introVista = () => progressi().intro;
/* il titolo ha il menu: la scena iniziale vista e almeno un livello giocato */
export const menuLivelli = () => introVista() && ELENCO.some((l) => giocati()[l.id]);

function manda(id, corpo) {
  const a = GA();
  if (!a || !a.db) return Promise.resolve(false);
  return a.db('ritorno/' + id, 'PATCH', corpo, { keepalive: true }).then(() => true, () => false);   // (rifiutato: resta nella copia, si riprova)
}
export function segnaGiocato(id, v) {
  if (!ELENCO.some((l) => l.id === id) || progressi().livelli[id]) return;   // solo la prima volta
  const e = ingresso({ ...v, quando: Date.now() }), acc = account();
  if (acc) {
    const c = copia(acc.id); c.livelli[id] = e; scriviLS(COPIA, { id: acc.id, ...c });
    manda(acc.id, { ['livelli/' + id]: e });
  } else { const o = leggiLS(OSPITE) || {}; o[id] = e; scriviLS(OSPITE, o); }
  cambiato();
}
export function segnaIntroVista() {
  if (introVista()) return;
  const acc = account();
  if (acc) { const c = copia(acc.id); c.intro = true; scriviLS(COPIA, { id: acc.id, ...c }); manda(acc.id, { intro: ORA }); }
  else { try { localStorage.setItem(VISTA, '1'); } catch (e) {} }
  cambiato();
}

/* con l'account: si legge il database, si unisce, si manda su quel che gli manca; l'ospite passa all'account solo
   quando il database l'ha preso */
let inCorso = null;
export function sincronizza() {
  const acc = account(), a = GA();
  if (!acc || !a || !a.db) { cambiato(); return Promise.resolve(); }
  if (inCorso) return inCorso;
  inCorso = a.db('ritorno/' + acc.id).then((r) => {
    const remoto = { intro: !!(r && r.intro), livelli: livelliDa(r && r.livelli) };
    const tutto = unisci(remoto, unisci(copia(acc.id), ospite()));
    scriviLS(COPIA, { id: acc.id, ...tutto }); cambiato();
    const corpo = {};
    if (tutto.intro && !remoto.intro) corpo.intro = ORA;
    for (const [k, v] of Object.entries(tutto.livelli)) if (JSON.stringify(v) !== JSON.stringify(remoto.livelli[k])) corpo['livelli/' + k] = v;
    return (Object.keys(corpo).length ? a.db('ritorno/' + acc.id, 'PATCH', corpo) : Promise.resolve()).then(() => {
      togliLS(OSPITE); togliLS(VISTA); cambiato();                 // l'ospite è sull'account
    });
  }).catch(() => { cambiato(); }).then(() => { inCorso = null; });
  return inCorso;
}
if (GA() && GA().attivo) {
  Promise.resolve(GA().pronto).then(sincronizza, sincronizza);
  if (GA().suCambio) GA().suCambio(() => { cambiato(); sincronizza(); });   // entrato o uscito (anche da un'altra scheda)
}

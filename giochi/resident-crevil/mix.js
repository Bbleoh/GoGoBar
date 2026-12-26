/* Il mix dell'audio di Resident Crevil: un canale per ogni gruppo di suoni, in dB rispetto al volume
   scritto nel codice del gioco (0 = com'è). Lo usano sia il gioco sia il mixer (mixer.html).
   Il mixer salva le modifiche nel browser (localStorage) e le manda in diretta al gioco aperto in
   un'altra scheda; "Copia il mix" dà i valori da incollare qui sotto, in def, per farli diventare
   quelli di tutti. I def di adesso sono il mix di Leo del 16 novembre 2026. */
export const CANALI = [
  { id: 'generale', nome: 'Generale', gruppo: 'Uscita', def: 0 },
  { id: 'ambiente', nome: 'Notte (ambiente)', gruppo: 'Ambiente', def: -11, prova: { file: 'sfx/notte.mp3', loop: true, vol: 0.275 } },
  { id: 'fosso', nome: 'Fosso', gruppo: 'Ambiente', def: -18.5, prova: { file: 'sfx/fosso.mp3', loop: true, vol: 0.6 } },
  { id: 'passiSottobosco', nome: 'Passi sottobosco', gruppo: 'Chi gioca', def: -21.5, prova: { nastro: 'passi', caselle: [0, 1, 2, 3, 4], vol: 0.4 } },
  { id: 'passiSentiero', nome: 'Passi sentiero', gruppo: 'Chi gioca', def: -15.5, prova: { nastro: 'passi', caselle: [10, 11, 12, 13, 14], vol: 0.4 } },
  { id: 'passiAcqua', nome: "Passi nell'acqua", gruppo: 'Chi gioca', def: -20.5, prova: { nastro: 'passi', caselle: [24, 25, 26, 27, 28, 32], vol: 0.45 } },
  { id: 'salto', nome: 'Atterraggio', gruppo: 'Chi gioca', def: -11.5, prova: { nastro: 'passi', caselle: [20, 21], vol: 0.55, ogni: 1.2 } },
  { id: 'fiatone', nome: 'Fiatone', gruppo: 'Chi gioca', def: -17, prova: { file: 'sfx/fiatone.mp3', vol: 0.25 } },
  { id: 'interfaccia', nome: 'Torcia e telefono', gruppo: 'Chi gioca', def: -15.5, prova: { file: 'sfx/colpo.mp3', vol: 0.08, rate: 2.6 } },
  { id: 'foglio', nome: 'Foglio preso', gruppo: 'Chi gioca', def: -12.5, prova: { file: 'sfx/foglio.mp3', vol: 0.9 } },
  { id: 'roncola', nome: 'La tua roncola', gruppo: 'Chi gioca', def: -7, prova: { nastro: 'colpi', caselle: [0, 3, 6, 9], vol: 0.9, rate: 0.8 } },
  { id: 'colpi', nome: "Colpi sull'albero", gruppo: 'Guerrino', def: -14.5, prova: { nastro: 'colpi', caselle: [0, 3, 6, 9, 12, 15, 18, 21], vol: 0.9, eco: true } },
  { id: 'voce', nome: 'Voce (lettere)', gruppo: 'Guerrino', def: -10.5, prova: { blip: true } },
  { id: 'papiPassi', nome: 'Passi di Papi', gruppo: 'Papi', def: -12, prova: { nastro: 'passi', caselle: [5, 6, 7, 8, 9], vol: 0.8, rate: 0.52 } },
  { id: 'papiVersi', nome: 'Frasche e rami', gruppo: 'Papi', def: -21, prova: { file: 'sfx/frasche.mp3', vol: 1, rate: 0.6 } },
  { id: 'versi', nome: 'Grida di Papi, rantolo di Caro', gruppo: 'Papi', def: -5, prova: { file: ['sfx/papi-grido.mp3', 'sfx/papi-urlo.mp3', 'sfx/rantolo.mp3'], vol: 1 } },
  { id: 'papiRespiri', nome: 'Voce di Papi: ti segue', gruppo: 'Papi', def: -4, prova: { file: 'sfx/voce-respiri.mp3', vol: 1 } },
  { id: 'furia', nome: 'Voce di Papi: arrabbiato', gruppo: 'Papi', def: -9, prova: { file: 'sfx/voce-forti.mp3', vol: 1 } },
  { id: 'papiParla', nome: 'Voce di Papi: frasi in casa', gruppo: 'Papi', def: 0, prova: { file: 'sfx/voce-frasi.mp3', vol: 1 } },
  { id: 'jumpscare', nome: 'Jumpscare', gruppo: 'Papi', def: -3, prova: { file: 'sfx/timpano.mp3', vol: 1 } },
  { id: 'statico', nome: 'Statico', gruppo: 'Papi', def: -24, prova: { rumore: true, vol: 0.2 } },
  { id: 'ruggito', nome: 'Ruggito di Bimba', gruppo: 'Figli', def: -4, prova: { file: 'sfx/ruggito.mp3', vol: 1 } },
  { id: 'gore', nome: 'Sangue e carne', gruppo: 'Figli', def: -17, prova: { file: 'sfx/gore-lama.mp3', vol: 1 } },
  { id: 'canto', nome: 'Canto di Bimba (sul ramo)', gruppo: 'Figli', def: -6, prova: { file: 'sfx/canto-bimba.mp3', vol: 1 } },
  { id: 'temporale', nome: 'Temporale (pioggia e vento)', gruppo: 'Eventi', def: -6, prova: { file: 'sfx/tempesta.mp3', loop: true, vol: 0.9 } },
  { id: 'tuoni', nome: 'Tuoni', gruppo: 'Eventi', def: -6, prova: { file: ['sfx/tuono1.mp3', 'sfx/tuono2.mp3'], vol: 0.8 } },
  { id: 'portone', nome: 'Portone di casa di Papi', gruppo: 'Eventi', def: -1, prova: { file: ['sfx/portone.mp3', 'sfx/stanga.mp3'], vol: 1 } },
  { id: 'squillo', nome: 'Telefono che squilla', gruppo: 'Eventi', def: -6 },
  { id: 'introPapi', nome: 'Intro "Papi" (menu)', gruppo: 'Canzoni', def: -6, prova: { file: 'musica/intro-papi.mp3', loop: true, vol: 1 } },
  { id: 'radioCaro', nome: 'Radio di Caro ("Morte sul greppo")', gruppo: 'Canzoni', def: 0, prova: { file: 'musica/morte-sul-greppo.mp3', loop: true, vol: 1 } },
  { id: 'morteIntera', nome: '"Morte sul greppo" intera (titoli di coda)', gruppo: 'Canzoni', def: -4, prova: { file: 'musica/morte-sul-greppo-intera.mp3', loop: true, vol: 1 } },
  { id: 'cinghiale', nome: 'Cinghiale', gruppo: 'Eventi', def: -7.5, prova: { file: ['sfx/cinghiale-galoppo.mp3', 'sfx/cinghiale-verso.mp3'], vol: 1 } },
  { id: 'musica', nome: 'Colonna (tutta)', gruppo: 'Colonna sonora', def: -0.5 },
  { id: 'mus-foglio1', nome: 'Foglio 1', gruppo: 'Colonna sonora', def: -7.5, prova: { pezzo: 'foglio1' } },
  { id: 'mus-foglio2', nome: 'Foglio 2', gruppo: 'Colonna sonora', def: -7, prova: { pezzo: 'foglio2' } },
  { id: 'mus-foglio3', nome: 'Foglio 3', gruppo: 'Colonna sonora', def: -5, prova: { pezzo: 'foglio3' } },
  { id: 'mus-foglio4', nome: 'Foglio 4', gruppo: 'Colonna sonora', def: -7.5, prova: { pezzo: 'foglio4' } },
  { id: 'mus-foglio5', nome: 'Foglio 5', gruppo: 'Colonna sonora', def: -3.5, prova: { pezzo: 'foglio5' } },
  { id: 'mus-prossimita', nome: 'Prossimità', gruppo: 'Colonna sonora', def: -0.5, prova: { pezzo: 'prossimita' } },
  { id: 'mus-papi-in-vista', nome: 'Papi in vista', gruppo: 'Colonna sonora', def: -9, prova: { pezzo: 'papi-in-vista' } },
  { id: 'mus-fiato', nome: 'Battito (fiato)', gruppo: 'Colonna sonora', def: 0, prova: { pezzo: 'fiato' } },
  { id: 'mus-torcia', nome: 'Torcia accesa', gruppo: 'Colonna sonora', def: -1, prova: { pezzo: 'torcia' } },
  { id: 'mus-distanza', nome: 'Vicino alla casa di Papi', gruppo: 'Colonna sonora', def: -1, prova: { pezzo: 'distanza' } },
];
// volume di base di ogni pezzo della colonna nel gioco (lineare): i tre più bassi nel mix di Leo sono alzati
export const PEZZI = {
  foglio1: 1, foglio2: 1, foglio3: 1, foglio4: 1, foglio5: 1,
  prossimita: 1, 'papi-in-vista': 8, fiato: 1, torcia: 4, distanza: 4,
};
export const GIRO = 85.24, INIZIO_GIRO = 0.3;   // vedi strumenti/musica-prepara.py
export const CHIAVE = 'residentcrevil.mix', CANALE_DIRETTA = 'residentcrevil-mix';

// il mix in uso: i valori di def, più quelli salvati dal mixer in questo browser
export function caricaMix() {
  const m = {};
  for (const c of CANALI) m[c.id] = c.def;
  try { Object.assign(m, JSON.parse(localStorage.getItem(CHIAVE) || '{}')); } catch (e) {}
  return m;
}
export const lineare = db => db <= -60 ? 0 : Math.pow(10, db / 20);

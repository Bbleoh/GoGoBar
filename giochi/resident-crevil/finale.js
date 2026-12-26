/* Il finale (Leo, 25/12): Papi è a terra, dalla porta entra Guerrino, dice la sua e ti accompagna verso Capricchia.
   Mentre gli vai dietro suona "Morte sul greppo" intera e senza filtri, e passano i titoli di coda con le dieci Polaroid,
   una a sinistra e una a destra. I tempi li detta la canzone: i titoli partono col primo colpo, nel buco di silenzio
   si stacca dal bosco al paese, e si chiude con l'ultima nota. */
const BATTUTA = "Ah, hai sconfitto l'altra bestia, andiamoci a fare un Fernet.";
// i titoli del video "RESIDENT CREVIL": un testo = una riga in mezzo, due = ruolo e nome
const TITOLI = [
  [['Resident Crevil', 0, 'forte'], ['A GoGoBar Production']],
  [['Producer', 'Federico Crivellation'], ['Written by', 'Droga Calata'], ['Screenplay', 'S.T. Ouck Hazso']],
  [['Starring'], ['As Caro/E Tu', 'Federico Crivellato'], ['As Bimba', 'Markus G.I. Joe'], ["As Papi's head", 'Funluca Djisketty'], ["As Papi's legs", 'Franco Cele'], ['As Scared guy', 'Pippo Spavento'], ['As Comparsa n.1', "Al-Ma'arif Spavento"]],
  [['Based on a real story'], ['Like frfr'], ['no jojo'], ['real bro'], ['i swear'], ['ong'], ['no cap']],
  [['Special thanks to Er Tromba Srl.', 0, 'forte']],
];
const TEMPI = { titoli: 10.7, stacco: 84.2, riapre: 84.85, fermi: 111, buio: 117, fine: 121 };   // secondi della canzone
const PASSO = 1.5, DIETRO = 3.3;   // quanto va Guerrino, e quanto gli stai dietro
// dalla porta di Papi giù per il sentiero; e poi gli ultimi metri della carrareccia fino alle prime case
const BOSCO = [[286, -22], [281, -20.5], [280.5, -10], [273.5, -8.5], [266, -8], [262, -3.5], [254, -1.5], [249.5, 4], [243.5, 10], [225.5, 16.5], [190, 15], [155.5, 13.5], [150.5, 18.5]];
const PAESE = [[-54, 183.5], [-58.5, 188.5], [-68, 192.5], [-86, 195], [-101, 193], [-127, 198.5], [-135, 205]];

export function creaFinale(THREE, G) {
  const { io, guerrino, papi, CASA, camera } = G;
  const F = { stato: '', t: 0, T: 0, buf: null, sorg: null, chiesta: false }, scia = [];
  let titoli = null, corsa = 0, prima = 0, inizio = 0, yCam = 0, yGue = 0, via = null, veglia = null;

  // la canzone si scarica mentre combatti
  function prepara() {
    if (F.chiesta) return; F.chiesta = true;
    G.carica('musica/morte-sul-greppo-intera.mp3').then(b => { F.buf = b; if (F.stato === 'strada' && !F.sorg) suona(F.T); }, e => console.warn('canzone del finale non caricata', e));
  }
  function suona(da) {
    const s = G.ctx.createBufferSource(), g = G.ctx.createGain();
    s.buffer = F.buf; g.gain.value = G.volume(); s.connect(g); g.connect(G.uscita()); s.start(0, da);   // dritta all'uscita: niente filtri
    F.sorg = s; F.gain = g; inizio = G.ctx.currentTime - da;
  }

  function inizia() {
    F.stato = 'entra'; F.t = F.T = 0; F.detto = false; scia.length = 0;
    prepara(); G.scena();
    navigator.wakeLock?.request('screen').then(w => { veglia = w; }, () => {});   // due minuti senza toccare niente: il telefono non si spegne
    // si ferma sulla soglia, dalla parte dove Papi non è cascato
    const corpo = papi.rag ? Object.values(papi.rag.punti).map(q => q.p) : [];
    const spazio = z => Math.min(9, ...corpo.map(p => Math.hypot(p.x - (CASA.x - 4.3), p.z - (CASA.z + z))));
    F.z = [0, 1.3, -1.3].reduce((a, z) => spazio(z) > spazio(a) + 0.3 ? z : a, 0);
    Object.assign(guerrino, { mena: false, torna: false, riposo: 0, nascosto: false, tappa: 0, vel: 0 });
    if (guerrino.roncola) guerrino.roncola.visible = false;
    G.posa(guerrino, CASA.x - 11.5, CASA.z, Math.PI / 2); G.recita(guerrino, 'cammina', false, 0.01);
    yCam = camera.position.y; yGue = G.suolo(guerrino.x, guerrino.z);
    G.apriPorta();
  }

  // tu: da solo, coi piedi veri (passi, dondolio), lo sguardo su Guerrino
  function cammina(mx, mz, v, dt) {
    const dx = mx - io.x, dz = mz - io.z, d = Math.hypot(dx, dz), s = Math.min(d, v * dt), x0 = io.x, z0 = io.z;
    if (d > 0.01) { io.x += dx / d * s; io.z += dz / d * s; }
    G.spingi(io, 0.3);
    const fatto = Math.hypot(io.x - x0, io.z - z0); io.vel += (fatto / Math.max(dt, 1e-4) - io.vel) * Math.min(1, dt * 8);
    io.dondolo += fatto * 6.5; io.passi += fatto; if (io.passi > 0.8) { io.passi = 0; G.passo(); }
  }
  function guarda(dt, svelto) {
    const dx = guerrino.x - io.x, dz = guerrino.z - io.z, d = Math.max(0.6, Math.hypot(dx, dz)), k = Math.min(1, dt * svelto);
    const g = Math.atan2(-dx, -dz) - io.yaw; io.yaw += Math.atan2(Math.sin(g), Math.cos(g)) * k;
    io.pitch += (Math.max(-0.6, Math.min(0.6, Math.atan2(yGue + (F.stato === 'strada' ? 2 : 1.35) - yCam, d))) - io.pitch) * k;
    yCam += (G.suolo(io.x, io.z) + 1.65 - yCam) * Math.min(1, dt * 9);
    camera.position.set(io.x, yCam + Math.sin(io.dondolo) * 0.035 * Math.min(1, io.vel), io.z);
    camera.rotation.set(io.pitch, io.yaw, Math.sin(io.dondolo * 0.5) * 0.006 * io.vel, 'YXZ');
  }
  function mettiGuerrino(dt) {
    yGue += (G.suolo(guerrino.x, guerrino.z) - yGue) * Math.min(1, dt * 10);
    guerrino.g.position.set(guerrino.x, yGue, guerrino.z); guerrino.g.rotation.set(0, guerrino.rot, 0);
  }

  function parti() {
    F.stato = 'strada'; F.T = 0; prima = 0; guerrino.tappa = 0; via = BOSCO; scia.length = 0; scia.push([guerrino.x, guerrino.z]);
    if (F.buf) suona(0);
    G.maniVia(); creaTitoli();
  }
  function stacca() {
    F.staccato = true; via = PAESE; guerrino.tappa = 1;
    const [x, z] = PAESE[0], [x1, z1] = PAESE[1], l = Math.hypot(x1 - x, z1 - z), ux = (x1 - x) / l, uz = (z1 - z) / l;
    G.posa(guerrino, x, z, Math.atan2(ux, uz)); io.x = x - ux * DIETRO; io.z = z - uz * DIETRO;
    scia.length = 0; for (let k = DIETRO - 0.3; k > 0; k -= 0.3) scia.push([x - ux * k, z - uz * k]);
    yGue = G.suolo(x, z); yCam = G.suolo(io.x, io.z) + 1.65; io.yaw = Math.atan2(-ux, -uz); io.pitch = 0;
    G.viaDaCasa();
  }

  function creaTitoli() {
    titoli = document.createElement('div'); titoli.id = 'titoli';
    const n = document.createElement('div'); titoli.append(n);
    for (const gruppo of TITOLI) {
      const s = document.createElement('section');
      for (const [a, b, stile] of gruppo) {
        const r = document.createElement('p'); if (stile) r.className = stile;
        for (const t of b ? [a, b] : [a]) { const e = document.createElement('span'); e.textContent = t; r.append(e); }
        s.append(r);
      }
      n.append(s);
    }
    for (let i = 0; i < 10; i++) {
      const p = document.createElement('i'); p.className = i % 2 ? 'dx' : 'sx';
      p.style.backgroundPosition = `${(i % 5) * 25}% ${Math.floor(i / 5) * 100}%`;
      p.style.top = `calc(${4 + i * 8.4}% - 10vh)`; p.style.transform = `rotate(${[-4, 3, 2, -3, -2, 5, 3, -4, -3, 2][i]}deg)`;
      n.append(p);
    }
    document.body.append(titoli);
  }
  function muoviTitoli() {
    const n = titoli.firstChild, h = innerHeight, ultimo = n.querySelector('section:last-of-type p');
    const k = Math.max(0, Math.min(1, (F.T - TEMPI.titoli) / (TEMPI.fermi - TEMPI.titoli)));
    corsa = h / 2 + ultimo.offsetTop + ultimo.offsetHeight / 2;   // l'ultima riga si ferma in mezzo
    n.style.transform = `translate3d(0, ${(h - corsa * k).toFixed(1)}px, 0)`;
    titoli.style.opacity = Math.max(0, Math.min(1, (TEMPI.buio + 1.5 - F.T) / 1.5));
  }

  function aggiorna(dt) {
    if (!F.stato || F.stato === 'finito') return;
    F.t += dt; guerrino.vel = 0;
    if (F.stato === 'entra' || F.stato === 'parla') {
      const sx = CASA.x - 4.3, sz = CASA.z + F.z;
      if (F.stato === 'entra' && F.t > 0.9 && G.camminaSu([[CASA.x - 6.2, CASA.z], [sx, sz]], dt, 1.4, 0.1)) { F.stato = 'parla'; F.t = 0; }
      if (F.stato === 'parla') {
        G.giraVerso(Math.atan2(io.x - guerrino.x, io.z - guerrino.z), dt, 4);
        if (!F.detto && F.t > 0.5) { F.detto = true; G.dici(BATTUTA, 5200); }
        if (F.detto && G.zitto() && F.t > 1) parti();
      }
      mettiGuerrino(dt);
      // ti avvicini a lui, senza stargli addosso
      const d = Math.hypot(io.x - sx, io.z - sz);
      if (F.t > 0.7 || F.stato === 'parla') cammina(d > 2.9 ? CASA.x - 1.5 : io.x, d > 2.9 ? CASA.z + F.z * 0.5 : io.z, 1.7, dt); else io.vel *= Math.exp(-dt * 6);
      guarda(dt, 2.6);
      return;
    }
    // il tempo è quello della canzone (si ferma con lei, a scheda nascosta); senza canzone, quello del gioco
    F.T = F.sorg ? G.ctx.currentTime - inizio : F.T + dt;
    if (F.gain && F.T < TEMPI.fine) F.gain.gain.value = G.volume();
    if (!F.staccato && F.T >= TEMPI.stacco) { G.buio(1, 0); stacca(); }
    if (F.staccato && prima < TEMPI.riapre && F.T >= TEMPI.riapre) G.buio(0, 0);
    if (prima < TEMPI.buio && F.T >= TEMPI.buio) G.buio(1, 3);
    prima = F.T;
    G.camminaSu(via, dt, PASSO); mettiGuerrino(dt);
    const u = scia[scia.length - 1]; if (!u || Math.hypot(guerrino.x - u[0], guerrino.z - u[1]) > 0.3) scia.push([guerrino.x, guerrino.z]);
    while (scia.length > 1 && Math.hypot(scia[0][0] - io.x, scia[0][1] - io.z) < 0.45) scia.shift();
    const d = Math.hypot(guerrino.x - io.x, guerrino.z - io.z);
    cammina(scia[0][0], scia[0][1], Math.max(0, Math.min(2.6, PASSO + (d - DIETRO) * 0.9)), dt); guarda(dt, 2.2);
    muoviTitoli();
    if (F.T >= TEMPI.fine) finisci();
  }
  function finisci() {
    if (F.stato === 'finito') return; F.stato = 'finito';
    if (F.sorg) { F.gain.gain.setTargetAtTime(0, G.ctx.currentTime, 0.25); F.sorg.stop(G.ctx.currentTime + 1.5); }
    titoli?.remove(); titoli = null; veglia?.release?.(); G.buio(1, 0.6); G.fine();
  }
  // Esc, Invio, Start o un doppio tocco: dritto alla fine
  const attivo = () => !!F.stato && F.stato !== 'finito';
  let tocco = -1e9;
  addEventListener('keydown', e => { if (attivo() && (e.code === 'Escape' || e.code === 'Enter')) finisci(); });
  addEventListener('touchend', () => { const o = performance.now(); if (attivo() && F.stato === 'strada' && o - tocco < 350) finisci(); tocco = o; });
  // per la pagina di prova: salta a un punto della canzone
  function vai(T) { if (F.stato !== 'strada') return; if (F.sorg) { F.sorg.stop(); suona(T); } F.T = T; }
  return Object.assign(F, { prepara, inizia, aggiorna, finisci, parti, vai, attivo, TEMPI });
}

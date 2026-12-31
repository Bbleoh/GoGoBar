/* GOGOME 3D, l'operaio: gogome3d.js in un Worker, così la pagina non si blocca mai. Lo accende avatar.js.
   Messaggi in arrivo: { t: 'foto', n, av, vista, lato } · { t: 'apri', k, tela, quieto } · { t: <metodo del palco>, k, a: [argomenti] }. In uscita: { t: 'pronto', ok } · { t: 'foto', n, foto: Blob } · { t: 'visto', k } */
import { pronto, foto, palco, accendi } from './gogome3d.js?v=2';
const palchi = {};
onmessage = ({ data: m }) => {
  if (m.t === 'foto') foto(m.av, m).then(x => x && x.convertToBlob({ type: 'image/webp', quality: .9 })).then(b => postMessage({ t: 'foto', n: m.n, foto: b || null }), () => postMessage({ t: 'foto', n: m.n, foto: null }));
  else if (m.t === 'apri') palchi[m.k] = palco(m.tela, { quieto: m.quieto, visto: () => postMessage({ t: 'visto', k: m.k }) });
  else if (palchi[m.k]) { palchi[m.k][m.t](...m.a); if (m.t === 'via') delete palchi[m.k]; }
};
pronto.then(() => postMessage({ t: 'pronto', ok: accendi() }));

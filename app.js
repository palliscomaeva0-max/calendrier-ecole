/* Calendrier école : les cours, les présences à cocher, les examens en rouge.
   Tout ce que la personne coche ou ajoute reste sur son téléphone.
   Essais : ?photo&demo&jour=2027-01-05&heure=12:00&onglet=calendrier|presences|examens|vacances&mois=2027-02 */
'use strict';
const VERSION = '1.3';
const Q = new URLSearchParams(location.search);
const CLE = Q.get('cle') || 'calendrier-ecole';
const DEMO = Q.has('demo');
const NB = '\u00a0';
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const C = COURS.map(([d, a, z, m, n, x]) => ({ id: d + '-' + a.replace(':', ''), d, a, z, m, n, x: !!x, nom: NOMS[m] }));
/* Périodes sans cours lues dans l'horaire : premier jour, dernier jour, nom */
const G = CONGES.map(([d, f, nom]) => ({ d, f, nom, long: d !== f }));
const TOTAL = C.reduce((s, c) => s + c.n, 0);
const MINIMUM = Math.ceil(TOTAL * 2 / 3);

/* ---------- dates ---------- */
const maintenant = () => Q.get('jour') ? new Date(Q.get('jour') + 'T' + (Q.get('heure') || '12:00') + ':00') : new Date();
const deux = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate());
const midi = s => new Date(s + 'T12:00:00');
const moment = (d, h) => new Date(d + 'T' + (h || '23:59') + ':00');
const heure = t => { const [a, b] = t.split(':'); return Number(a) + NB + 'h' + (b === '00' ? '' : NB + b); };
const jourLong = s => { const d = midi(s); return JOURS[d.getDay()] + ' ' + d.getDate() + (d.getDate() === 1 ? 'er' : '') + ' ' + MOIS[d.getMonth()]; };
const jourCourt = s => { const d = midi(s); return JOURS[d.getDay()].slice(0, 3) + '. ' + d.getDate() + (d.getDate() === 1 ? 'er' : '') + ' ' + MOIS[d.getMonth()]; };
const jourMois = s => { const d = midi(s); return d.getDate() + (d.getDate() === 1 ? 'er' : '') + ' ' + MOIS[d.getMonth()]; };
const conge = d => G.find(g => g.d <= d && d <= g.f);
const periode = g => !g.long ? jourMois(g.d) : 'du ' + (g.d.slice(0, 7) === g.f.slice(0, 7) ? midi(g.d).getDate() + (midi(g.d).getDate() === 1 ? 'er' : '') : jourMois(g.d)) + ' au ' + jourMois(g.f);
const reprise = g => C.find(c => c.d > g.f);
const moisLong = mo => MOIS[Number(mo.slice(5)) - 1] + ' ' + mo.slice(0, 4);
const ecart = s => Math.round((midi(s) - midi(iso(maintenant()))) / 864e5);
const dans = s => { const n = ecart(s); return n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : n === -1 ? 'hier' : n > 0 ? 'dans ' + n + ' jours' : 'il y a ' + -n + ' jours'; };
const moisPlus = (mo, n) => { const d = new Date(Number(mo.slice(0, 4)), Number(mo.slice(5)) - 1 + n, 1); return iso(d).slice(0, 7); };
const maj = s => s.charAt(0).toUpperCase() + s.slice(1);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- ce qui reste sur le téléphone ----------
   p : { idCours: 1 (j'étais là) ou 2 (absence justifiée) }, ex : examens ajoutés, dep : examens de l'horaire déplacés */
const vide = () => ({ v: 1, p: {}, ex: [], dep: {} });
const propre = o => {
  const s = vide(); if (!o || typeof o !== 'object') return s;
  const bon = x => x && /^\d{4}-\d\d-\d\d$/.test(x.d) && (!x.a || /^\d\d:\d\d$/.test(x.a));
  for (const c of C) { const v = o.p && o.p[c.id]; if (v === 1 || v === 2) s.p[c.id] = v; const e = o.dep && o.dep[c.id]; if (c.x && bon(e)) s.dep[c.id] = { d: e.d, a: e.a || '' }; }
  if (Array.isArray(o.ex)) s.ex = o.ex.filter(e => bon(e) && e.nom).map(e => ({ id: String(e.id), nom: String(e.nom).slice(0, 80), d: e.d, a: e.a || '' }));
  return s;
};
let S = vide();
const lire = () => { if (DEMO) return; try { S = propre(JSON.parse(localStorage.getItem(CLE))); } catch (e) { S = vide(); } };
const garder = () => { if (DEMO) return; try { localStorage.setItem(CLE, JSON.stringify(S)); } catch (e) { message('Ton téléphone n’a pas pu garder ce changement.'); } };

/* ---------- calculs ---------- */
const commence = c => moment(c.d, c.a) <= maintenant();
const fini = c => moment(c.d, c.z) <= maintenant();
const estExamen = c => c.x && !S.dep[c.id];
const passes = () => C.filter(commence);
const heures = (l, f) => l.filter(f).reduce((s, c) => s + c.n, 0);
const examens = () => [
  ...C.filter(c => c.x).map(c => { const o = S.dep[c.id]; return { id: c.id, nom: c.nom, d: o ? o.d : c.d, a: o ? o.a : c.a, z: o ? '' : c.z, horaire: true, bouge: !!o, prevu: c.d }; }),
  ...S.ex.map(e => ({ id: e.id, nom: e.nom, d: e.d, a: e.a, z: '', horaire: false }))
].sort((x, y) => (x.d + (x.a || '99')).localeCompare(y.d + (y.a || '99')));
const examenPasse = e => e.d < iso(maintenant()) || (e.d === iso(maintenant()) && e.a && moment(e.d, e.z || e.a) <= maintenant());
/* Tout ce qui tombe un jour donné : les cours, puis les examens qui ne sont pas à leur place dans l'horaire */
const duJour = d => [
  ...C.filter(c => c.d === d).map(c => ({ t: 'cours', a: c.a, c })),
  ...examens().filter(e => e.d === d && (!e.horaire || e.bouge)).map(e => ({ t: 'examen', a: e.a || '00:00', e }))
].sort((x, y) => x.a.localeCompare(y.a));

/* ---------- petits morceaux d'écran ---------- */
const V = { onglet: 'calendrier', mois: '', jour: '', vue: 'date', ouvertes: {}, avant: null, feuille: null };
const $ = s => document.querySelector(s);
const COCHE = '<svg width="11" height="9" viewBox="0 0 11 9" aria-hidden="true"><path d="M1 4.6 4 7.6 10 1" fill="none" stroke="#FFFFFF" stroke-width="1.6"/></svg>';
const rond = c => {
  if (!commence(c)) return '';
  const v = S.p[c.id];
  return `<button class="rond ${v === 1 ? 'ok' : v === 2 ? 'autre' : ''}" role="checkbox" aria-checked="${v === 1}" aria-label="J’étais là : ${esc(c.nom)}, ${jourLong(c.d)}" data-a="coche" data-v="${c.id}">${v === 1 ? COCHE : v === 2 ? 'J' : ''}</button>`;
};
const quand = d => `<span class="quand"><b>${midi(d).getDate()}</b><i>${JOURS[midi(d).getDay()].slice(0, 3)}.</i></span>`;
const horaire = o => o.a ? (o.z ? heure(o.a) + ' à ' + heure(o.z) : 'à ' + heure(o.a)) : '';
const ligneCours = (c, date) => {
  const x = estExamen(c), just = S.p[c.id] === 2;
  const bas = [date ? jourCourt(c.d) : horaire(c), just ? 'absence justifiée' : ''].filter(Boolean).join(' · ');
  return `<div class="op cours${x ? ' exam' : ''}">${date ? '' : quand(c.d)}<button class="txt" data-a="cours" data-v="${c.id}">${x ? '<span class="etq">Examen</span>' : ''}<span class="n">${esc(c.nom)}</span><span class="petit">${bas}</span></button>${rond(c)}</div>`;
};
const ligneExamen = (e, long) => {
  const p = examenPasse(e);
  return `<div class="op cours exam${p ? ' fait' : ''}">${quand(e.d)}<button class="txt" data-a="examen" data-v="${e.id}">${long ? '' : '<span class="etq">Examen</span>'}<span class="n">${esc(e.nom)}</span><span class="petit">${[long ? MOIS[midi(e.d).getMonth()] : '', horaire(e), e.bouge ? 'date changée' : ''].filter(Boolean).join(' · ')}</span></button>${long ? `<span class="jx">${p ? 'passé' : dans(e.d)}</span>` : ''}</div>`;
};
const ligneConge = (g, d, long) => {
  const auj = iso(maintenant()), p = g.f < auj, r = long && g.long && reprise(g);
  return `<div class="op cours conge${long && p ? ' fait' : ''}">${quand(d)}<span class="txt"><span class="n">${g.long ? esc(g.nom) : 'Pas de cours'}</span><span class="petit">${periode(g)}${!g.long && g.nom !== 'Pas de cours' ? ', ' + esc(g.nom.charAt(0).toLowerCase() + g.nom.slice(1)) : ''}</span>${r ? `<span class="petit">reprise le ${jourLong(r.d)}</span>` : ''}</span>${long && !p ? `<span class="jx">${g.d <= auj ? 'en ce moment' : dans(g.d)}</span>` : ''}</div>`;
};
const marque = '<div class="marque-ligne"><div class="marque">CALENDRIER ÉCOLE</div><button class="points" data-a="menu" aria-label="Réglages"><i></i><i></i><i></i></button></div>';

/* ---------- les 3 pages ---------- */
function pageCalendrier() {
  const auj = iso(maintenant());
  const suite = C.find(c => !fini(c));
  let carte;
  if (suite) {
    const x = estExamen(suite), encours = commence(suite), ap = C.find(c => c.d === suite.d && c.a > suite.a);
    carte = `<div class="carte${x ? ' rouge-c' : ''}"><div class="in"><div class="label">${encours ? 'EN CE MOMENT' : x ? 'PROCHAIN COURS · EXAMEN' : 'PROCHAIN COURS'}</div>
      <div class="prochain">${esc(suite.nom)}</div><div class="sous">${maj(jourLong(suite.d))}, ${horaire(suite)}</div>
      ${ap ? `<div class="sous serre">puis ${esc(ap.nom)}, à ${heure(ap.a)}</div>` : ''}
      <div class="compte">${encours ? 'jusqu’à ' + heure(suite.z) : ecart(suite.d) === 0 ? 'ce soir' : dans(suite.d)}</div></div></div>`;
  } else carte = '<div class="carte"><div class="in"><div class="prochain">Année terminée</div><div class="sous">Tous tes cours sont passés. Bravo !</div></div></div>';
  const ex = examens().find(e => !examenPasse(e));
  const der = passes().filter(fini).pop();
  const rappel = der && !S.p[der.id] && ecart(der.d) > -8 ? `<div class="lien-rappel"><button data-a="onglet" data-v="presences">Étais-tu au cours ${ecart(der.d) === 0 ? 'de ce soir' : 'de ' + jourLong(der.d)} ? ›</button></div>` : '';
  const vac = suite && !commence(suite) && conge(auj);
  const enConge = vac && vac.long ? `<button class="en-conge" data-a="onglet" data-v="vacances"><b>${esc(vac.nom)}</b><br>jusqu’au ${jourLong(vac.f)}</button>` : '';
  const mo = V.mois, d1 = midi(mo + '-01'), nb = new Date(d1.getFullYear(), d1.getMonth() + 1, 0).getDate(), creux = (d1.getDay() + 6) % 7;
  let cases = 'LMMJVSD'.split('').map(l => `<i>${l}</i>`).join('') + '<span></span>'.repeat(creux);
  for (let j = 1; j <= nb; j++) {
    const d = mo + '-' + deux(j), l = duJour(d), cours = l.filter(o => o.t === 'cours'), g = conge(d), exam = l.some(o => o.t === 'examen' || estExamen(o.c));
    const la = cours.length && cours.every(o => S.p[o.c.id] === 1);
    cases += `<button data-a="jour" data-v="${d}" class="${[g ? 'vac' : '', g && (d === g.d || j === 1 || midi(d).getDay() === 1) ? 'vd' : '', g && (d === g.f || j === nb || midi(d).getDay() === 0) ? 'vf' : '', l.length ? 'plein' : '', exam ? 'exa' : '', d === auj ? 'auj' : '', d === V.jour ? 'choisi' : ''].join(' ').trim()}" aria-label="${jourLong(d)}${exam ? ', examen' : l.length ? ', cours' : g ? ', ' + esc(g.nom) : ''}"><b>${j}</b><span class="pts">${cours.length ? `<i class="${la ? 'la' : 'c'}"></i>` : ''}</span></button>`;
  }
  const jours = V.jour ? [V.jour] : Array.from({ length: nb }, (_, i) => mo + '-' + deux(i + 1));
  const items = jours.flatMap(duJour);
  const liste = jours.map((d, i) => {
    const g = conge(d);
    return (g && (g.d === d || i === 0) ? ligneConge(g, d) : '') + duJour(d).map(o => o.t === 'cours' ? ligneCours(o.c) : ligneExamen(o.e)).join('');
  }).join('');
  const pied = V.jour
    ? `<div class="boutons"><button class="btn" data-a="nouvel-examen" data-v="${V.jour}">+ EXAMEN CE JOUR-LÀ</button><button class="btn gris" data-a="tout-le-mois">TOUT LE MOIS</button></div>` : '';
  return `${marque}${installer()}${carte}${enConge}${ex && !(suite && ex.id === suite.id) ? `<button class="prochain-ex" data-a="onglet" data-v="examens">Prochain examen ${dans(ex.d)}<br><b>${esc(ex.nom)}</b></button>` : ''}${rappel}
    <div class="section"><div class="nav"><button class="fl" data-a="mois" data-v="-1" aria-label="Mois précédent">‹</button><span class="script">${maj(moisLong(mo))}</span><button class="fl" data-a="mois" data-v="1" aria-label="Mois suivant">›</button></div></div>
    <div class="cal ecole">${cases}</div>
    <div class="legende"><span><i class="c"></i>cours</span><span><i class="la"></i>j’étais là</span><span><i class="ex"></i>examen</span><span><i class="vc"></i>pas de cours</span></div>
    <div class="liste"><div class="entete"><span>${V.jour ? maj(jourLong(V.jour)) : 'Les cours ' + (/^[ao]/.test(MOIS[d1.getMonth()]) ? 'd’' : 'de ') + MOIS[d1.getMonth()]}</span><span class="v">${V.jour ? '' : items.length || ''}</span></div>${liste || `<div class="vide">${V.jour ? 'Pas de cours ce jour-là.' : 'Pas de cours ce mois-ci.'}</div>`}</div>${pied}`;
}

function pagePresences() {
  const p = passes(), la = heures(p, c => S.p[c.id] === 1), just = heures(p, c => S.p[c.id] === 2), donnees = heures(p, () => true);
  const nbCoches = p.filter(c => S.p[c.id]).length;
  const manque = Math.max(0, MINIMUM - la);
  const boutons = V.avant ? '<div class="boutons"><button class="btn gris" data-a="annuler">ANNULER</button></div>'
    : p.length && !nbCoches ? '<div class="boutons"><button class="btn" data-a="tout-cocher">J’ÉTAIS LÀ À TOUS LES COURS</button></div>' : '';
  let corps;
  if (V.vue === 'date') {
    const av = C.filter(c => !commence(c));
    corps = `${p.length ? `<div class="liste"><div class="entete"><span>Cours passés</span><span class="v">${p.filter(c => S.p[c.id] === 1).length} sur ${p.length}</span></div>${[...p].reverse().map(c => ligneCours(c, true)).join('')}</div>` : ''}
      ${av.length ? `<div class="liste avenir"><div class="entete"><span>Cours à venir</span><span class="v">${av.length}</span></div>${av.map(c => ligneCours(c, true)).join('')}</div>` : ''}`;
  } else {
    const ordre = Object.keys(NOMS).map(m => ({ m, l: C.filter(c => c.m === m) })).filter(o => o.l.length).sort((x, y) => x.l[0].d.localeCompare(y.l[0].d));
    corps = '<div class="liste">' + ordre.map(({ m, l }) => {
      const n = heures(l, c => S.p[c.id] === 1), t = heures(l, () => true), o = V.ouvertes[m];
      return `<button class="matiere" data-a="matiere" data-v="${m}" aria-expanded="${!!o}"><span class="haut-m"><span class="n">${esc(NOMS[m])}</span><span class="chiffre">${n}${NB}h <em>sur ${t}</em></span></span><span class="barre"><i style="width:${Math.round(n / t * 100)}%"></i></span></button>${o ? l.map(c => ligneCours(c, true)).join('') : ''}`;
    }).join('') + '</div>';
  }
  return `${marque}<div class="tete"><div class="script">Mes présences</div></div>
    <div class="carte"><div class="in"><div class="label">HEURES OÙ J’ÉTAIS LÀ</div><div class="montant">${la}<span class="u">h</span></div>
      <div class="sous">sur ${donnees}${NB}h de cours déjà donnés</div><div class="barre jauge"><i style="width:${Math.min(100, la / TOTAL * 100)}%"></i><u style="left:${MINIMUM / TOTAL * 100}%"></u></div>
      <div class="petit haut-p">${manque ? `Encore ${manque}${NB}h pour les 2/3 de l’année (${MINIMUM}${NB}h sur ${TOTAL})` : `Les 2/3 de l’année sont atteints (${MINIMUM}${NB}h sur ${TOTAL})`}</div>${just ? `<div class="petit">et ${just}${NB}h d’absence justifiée</div>` : ''}</div></div>
    ${boutons}
    <div class="vues"><button class="vue ${V.vue === 'date' ? 'actif' : ''}" data-a="vue" data-v="date">PAR DATE</button><button class="vue ${V.vue === 'matiere' ? 'actif' : ''}" data-a="vue" data-v="matiere">PAR MATIÈRE</button></div>
    <div class="note serre">Touche le rond si tu étais là. Touche le nom pour une absence justifiée.</div>
    ${corps}
    <div class="note">Minimum demandé à tous : 2/3 de présences. En stage, c’est 100${NB}% en principe, absences justifiées comprises. Un justificatif s’envoie dans les 48 heures.</div>`;
}

function pageExamens() {
  const l = examens(), av = l.filter(e => !examenPasse(e)), pa = l.filter(examenPasse).reverse();
  return `${marque}<div class="tete"><div class="script">Mes examens</div></div>
    ${av.length ? `<div class="intro">${av.length} ${av.length > 1 ? 'examens à venir. Le prochain est' : 'examen à venir,'} ${dans(av[0].d)}.</div>` : ''}
    <div class="liste"><div class="entete"><span>À venir</span><span class="v">${av.length || ''}</span></div>${av.map(e => ligneExamen(e, true)).join('') || '<div class="vide">Plus aucun examen à venir.</div>'}</div>
    <div class="boutons"><button class="btn" data-a="nouvel-examen">+ EXAMEN</button></div>
    ${pa.length ? `<div class="liste"><div class="entete"><span>Passés</span><span class="v">${pa.length}</span></div>${pa.map(e => ligneExamen(e, true)).join('')}</div>` : ''}
    <div class="note">Dates soulignées sur ton horaire du 23 septembre 2026 : sauf exception, l’examen tombe à la dernière séance du cours. Si une date change, touche l’examen.</div>`;
}

function pageVacances() {
  const auj = iso(maintenant()), longues = G.filter(g => g.long), seuls = G.filter(g => !g.long);
  const ici = longues.find(g => g.d <= auj && g.f >= auj), suiv = longues.find(g => g.d > auj), r = ici && reprise(ici);
  const intro = ici ? `Pas de cours jusqu’au ${jourLong(ici.f)}.${r ? ` Reprise le ${jourLong(r.d)}.` : ''}` : suiv ? `Prochaines vacances ${dans(suiv.d)}.` : '';
  return `${marque}<div class="tete"><div class="script">Mes vacances</div></div>
    ${intro ? `<div class="intro">${intro}</div>` : ''}
    <div class="liste"><div class="entete"><span>Périodes sans cours</span></div>${longues.map(g => ligneConge(g, g.d, true)).join('')}</div>
    <div class="liste"><div class="entete"><span>Lundis sans cours</span></div>${seuls.map(g => ligneConge(g, g.d, true)).join('')}</div>
    <div class="note">Dates lues sur ton horaire du 23 septembre 2026 : du lendemain de ton dernier cours à la veille de la reprise.</div>`;
}

const PAGES = { calendrier: ['Calendrier', pageCalendrier], presences: ['Présences', pagePresences], examens: ['Examens', pageExamens], vacances: ['Vacances', pageVacances] };
function dessiner(haut) {
  $('#app').innerHTML = `<div class="page ${V.onglet}">${PAGES[V.onglet][1]()}</div>`;
  $('#tabs').innerHTML = Object.entries(PAGES).map(([k, [n]]) => `<button class="tab ${k === V.onglet ? 'actif' : ''}" data-a="onglet" data-v="${k}">${n}</button>`).join('');
  $('#tabs').hidden = false;
  if (haut) window.scrollTo(0, 0);
}
/* Dans Safari, l'appli n'est pas encore sur l'écran d'accueil, et les deux ont chacun leur mémoire */
const installer = () => (Q.has('install') || (/iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches))
  ? `<div class="astuce">Avant de cocher : touche Partager, puis «${NB}Sur l’écran d’accueil${NB}», et ouvre l’appli depuis son icône.</div>` : '';

/* ---------- feuilles, dialogue, message ---------- */
function ouvrir(html) { V.feuille = true; $('#feuille .feuille-in').innerHTML = html; $('#feuille').classList.add('ouverte'); $('#feuille').scrollTop = 0; document.body.classList.add('bloque'); }
function fermer() { V.feuille = null; $('#feuille').classList.remove('ouverte'); document.body.classList.remove('bloque'); if (document.activeElement) document.activeElement.blur(); }
const tete = (t, long) => `<div class="tete"><button class="fermer" data-a="fermer" aria-label="Fermer">✕</button><div class="script ${long ? 'long' : ''}">${t}</div></div>`;
let minuteur;
function message(t) { const m = $('#message'); m.textContent = t; m.classList.add('vu'); clearTimeout(minuteur); minuteur = setTimeout(() => m.classList.remove('vu'), 3200); }
function demander(t, oui, suite) {
  const d = document.createElement('div'); d.className = 'dialogue';
  d.innerHTML = `<div class="boite"><div class="in"><p>${t}</p><div class="boutons"><button class="btn gris" data-d="non">ANNULER</button><button class="btn plein" data-d="oui">${oui}</button></div></div></div>`;
  d.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; e.stopPropagation(); d.remove(); if (b.dataset.d === 'oui') suite(); });
  document.body.append(d);
}
function feuilleCours(id) {
  const c = C.find(x => x.id === id), v = S.p[id], x = estExamen(c);
  const b = (n, t) => `<button class="btn ${v === n ? 'plein' : ''}" data-a="presence" data-v="${id}|${n}">${t}</button>`;
  ouvrir(`${tete(x ? 'Examen' : 'Mon cours')}<div class="nom-cours${x ? ' rouge-n' : ''}">${esc(c.nom)}</div><div class="intro">${maj(jourLong(c.d))}<br>${horaire(c)}</div>
    ${commence(c) ? `<div class="boutons pile">${b(1, 'J’ÉTAIS LÀ')}${b(2, 'ABSENCE JUSTIFIÉE')}${v ? `<button class="btn gris" data-a="presence" data-v="${id}|0">EFFACER</button>` : ''}</div>` : `<div class="note">Tu pourras cocher ta présence dès le début du cours.</div>`}
    ${c.x ? `<div class="boutons"><button class="btn gris" data-a="examen" data-v="${id}">CHANGER LA DATE DE L’EXAMEN</button></div>` : ''}`);
}
function feuilleExamen(id, jour) {
  const e = id ? examens().find(x => x.id === id) : { nom: '', d: jour || '', a: '18:15' };
  const autres = [...new Set(C.map(c => c.nom))];
  ouvrir(`${tete(id ? 'Mon examen' : 'Nouvel examen')}
    ${e.horaire ? `<div class="nom-cours rouge-n">${esc(e.nom)}</div>` : `<div class="champ"><span class="k">Nom</span><input class="v" id="ex-nom" maxlength="80" placeholder="Analyse financière" value="${esc(e.nom)}" autocomplete="off"></div>`}
    <div class="champ"><span class="k">Date</span><input class="v" id="ex-date" type="date" value="${e.d}"></div>
    <div class="champ"><span class="k">Heure</span><input class="v" id="ex-heure" type="time" value="${e.a || ''}"></div>
    <div class="erreur" id="ex-erreur"></div>
    <div class="boutons"><button class="btn plein" data-a="ok-examen" data-v="${id || ''}">ENREGISTRER</button>${e.horaire ? (e.bouge ? `<button class="btn gris" data-a="remettre" data-v="${id}">REMETTRE AU ${midi(e.prevu).getDate()} ${MOIS[midi(e.prevu).getMonth()].toUpperCase()}</button>` : '') : id ? `<button class="btn gris" data-a="oter-examen" data-v="${id}">SUPPRIMER</button>` : ''}</div>
    ${id ? '' : `<div class="etiquette">ou choisis un cours</div><div class="choix">${autres.map(n => `<button class="btn" data-a="nom-examen" data-v="${esc(n)}">${esc(n)}</button>`).join('')}</div>`}`);
}
function feuilleMenu() {
  const base = 'webcal://' + (location.host || 'exemple.be') + location.pathname.replace(/[^/]*$/, '');
  const l = (t, p, a) => `<${a.startsWith('href') ? 'a' : 'button'} class="op ligne-menu" ${a}><span class="txt"><span class="n">${t}</span><span class="petit">${p}</span></span><span class="fleche">›</span></${a.startsWith('href') ? 'a' : 'button'}>`;
  ouvrir(`${tete('Réglages')}<div class="liste"><div class="entete"><span>Dans le Calendrier de l’iPhone</span></div>
    ${l('Ajouter mes cours', `Touche, puis «${NB}S’abonner${NB}»`, `href="${base}cours.ics"`)}${l('Ajouter mes examens', 'Dans un calendrier à part, en rouge', `href="${base}examens.ics"`)}${l('Ajouter mes vacances', 'Dans un calendrier à part, en doré', `href="${base}conges.ics"`)}
    <div class="entete"><span>Mes coches et mes examens</span></div>
    ${l('Sauvegarder', 'Un fichier à garder dans Fichiers', 'data-a="sauver"')}${l('Restaurer', 'Reprendre une sauvegarde', 'data-a="restaurer"')}</div>
    <div class="note">Tout ce que tu coches reste sur ton téléphone.<br>Horaire du 23 septembre 2026. Version ${VERSION}.</div><input type="file" id="fichier" accept=".json,application/json" hidden>`);
}
async function sauver() {
  const nom = 'calendrier-ecole-' + iso(maintenant()) + '.json', f = new File([JSON.stringify({ appli: 'calendrier-ecole', ...S })], nom, { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; }
  } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function reprendre(texte) {
  let o; try { o = JSON.parse(texte); } catch (e) { o = null; }
  if (!o || o.appli !== 'calendrier-ecole') { message('Ce fichier n’est pas une sauvegarde de cette appli.'); return; }
  demander('Remplacer tes coches et tes examens par ceux de la sauvegarde ?', 'REMPLACER', () => { S = propre(o); V.avant = null; garder(); fermer(); dessiner(); message('Sauvegarde reprise.'); });
}

/* ---------- gestes ---------- */
const FAIRE = {
  onglet: v => { V.onglet = v; V.avant = null; if (v === 'calendrier') { V.mois = iso(maintenant()).slice(0, 7); V.jour = ''; V.mois = moisUtile(); } dessiner(true); },
  mois: v => { V.mois = moisPlus(V.mois, Number(v)); V.jour = ''; dessiner(); },
  jour: v => { V.jour = V.jour === v ? '' : v; dessiner(); },
  'tout-le-mois': () => { V.jour = ''; dessiner(); },
  vue: v => { V.vue = v; dessiner(); },
  matiere: v => { V.ouvertes[v] = !V.ouvertes[v]; dessiner(); },
  coche: v => { if (S.p[v] === 1) delete S.p[v]; else S.p[v] = 1; V.avant = null; garder(); dessiner(); },
  'tout-cocher': () => { V.avant = JSON.stringify(S.p); passes().forEach(c => { S.p[c.id] = 1; }); garder(); dessiner(); message('Décoche les cours où tu n’étais pas là.'); },
  annuler: () => { S.p = JSON.parse(V.avant); V.avant = null; garder(); dessiner(); },
  cours: v => feuilleCours(v),
  presence: v => { const [id, n] = v.split('|'); if (n === '0') delete S.p[id]; else S.p[id] = Number(n); V.avant = null; garder(); fermer(); dessiner(); },
  examen: v => feuilleExamen(v),
  'nouvel-examen': v => feuilleExamen('', v),
  'nom-examen': v => { $('#ex-nom').value = v; $('#feuille').scrollTop = 0; },
  'ok-examen': v => {
    const c = C.find(x => x.id === v), d = $('#ex-date').value, a = $('#ex-heure').value, nom = c ? c.nom : $('#ex-nom').value.trim();
    if (!nom) { $('#ex-erreur').textContent = 'Écris le nom de l’examen.'; return; }
    if (!d) { $('#ex-erreur').textContent = 'Choisis la date.'; return; }
    if (c) { if (d === c.d && a === c.a) delete S.dep[v]; else S.dep[v] = { d, a }; }
    else { const e = { id: v || 'x' + Date.now(), nom, d, a }, i = S.ex.findIndex(x => x.id === v); if (i < 0) S.ex.push(e); else S.ex[i] = e; }
    garder(); fermer(); if (V.onglet === 'calendrier') { V.mois = d.slice(0, 7); V.jour = ''; } dessiner(); message('Examen noté pour ' + jourLong(d) + '.');
  },
  remettre: v => { delete S.dep[v]; garder(); fermer(); dessiner(); message('Date de l’horaire remise.'); },
  'oter-examen': v => demander('Supprimer cet examen ?', 'SUPPRIMER', () => { S.ex = S.ex.filter(e => e.id !== v); garder(); fermer(); dessiner(); }),
  menu: () => feuilleMenu(), fermer: () => fermer(), sauver: () => sauver(), restaurer: () => $('#fichier').click()
};
/* Pendant les congés, le calendrier s'ouvre sur le mois du prochain cours */
const moisUtile = () => {
  const auj = iso(maintenant()), mo = auj.slice(0, 7);
  if (C.some(c => c.d >= auj && c.d.startsWith(mo)) || examens().some(e => e.d >= auj && e.d.startsWith(mo))) return mo;
  const s = C.find(c => c.d > auj); return s ? s.d.slice(0, 7) : mo;
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && FAIRE[b.dataset.a]) FAIRE[b.dataset.a](b.dataset.v); });
document.addEventListener('change', e => { if (e.target.id === 'fichier' && e.target.files[0]) e.target.files[0].text().then(reprendre); });
/* Retour sur l'appli un autre jour : elle se remet à la date */
let vuLe = '';
document.addEventListener('visibilitychange', () => { if (document.hidden || V.feuille) return; const j = iso(maintenant()); if (j !== vuLe) { V.mois = moisUtile(); V.jour = ''; } vuLe = j; dessiner(); });

/* ---------- départ ---------- */
if (Q.has('photo')) document.body.classList.add('photo');
if (Q.get('demo') === 'coches') { passes().forEach((c, i) => { if (i % 9 !== 4) S.p[c.id] = 1; else if (i === 13) S.p[c.id] = 2; }); }
lire();
vuLe = iso(maintenant());
V.mois = Q.get('mois') || moisUtile(); V.jour = Q.get('j') || ''; V.vue = Q.get('vue') || 'date'; V.onglet = PAGES[Q.get('onglet')] ? Q.get('onglet') : 'calendrier';
dessiner(true);
if (Q.get('ouvre') === 'cours') feuilleCours(Q.get('id')); else if (Q.get('ouvre') === 'examen') feuilleExamen(Q.get('id') || ''); else if (Q.get('ouvre') === 'menu') feuilleMenu();
/* Une nouvelle version s'affiche d'elle-même dès qu'elle est arrivée, sauf si une feuille est ouverte */
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const avait = !!navigator.serviceWorker.controller; let fait = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (avait && !fait && !V.feuille) { fait = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); })).catch(() => {});
}

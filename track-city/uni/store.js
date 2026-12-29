/* What the university keeps about its student. Every box is stored on this device at once and in the site's own database as soon as it can be. */
import { look, today } from './engine.js';
import { spokenLang } from './langs.js';
const L = window.CityLink, subs = [], box = n => L.box('uni/' + n, () => subs.forEach(f => f()));

export const me = box('me'), en = box('en'), log = box('log'), sc = box('sc'), hw = box('hw'), miss = box('miss'), st = box('st'), run = box('run');
/* one stored paper per attempt: the answers he gave, the marks and what the teacher wrote on them */
export const attempt = id => box('a-' + id);
export const onNews = f => subs.push(f), draft = { get: (k, d) => L.LS.get('uni:' + k, d), set: (k, v) => L.LS.set('uni:' + k, v) };
export const toast = m => L.toast(m), use = n => L.use(n);

/* ---- the courses: the catalogue once, each course when it is opened ---- */
const here = p => new URL(p, import.meta.url), got = {};
const load = p => got[p] ||= fetch(here(p)).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { delete got[p]; throw e; });
export let cat = [];
export const open = async () => { cat = await load('./c/index.json'); return cat; };
export const course = id => load(`./c/${id}.json`);
export const C = id => cat.find(c => c.id === id);
export const lang = id => { const c = C(id); return c ? c.lang : 'py'; };
export const spoken = id => spokenLang(lang(id));

/* every course is a system of its own, printed in its own ink. This is the one he is in now */
export const cur = () => { const s = draft.get('sys', ''); if (C(s)) return s; const E = enrolled(); return E.length ? E[E.length - 1].id : ''; };
export const enter = id => { if (draft.get('sys', '') !== id) draft.set('sys', id); };
export const ink = id => { const [x, k] = (C(id) || {}).ink || [8, 1]; return { '--h': x, '--k': k }; };

/* ---- where he stands ---- */
export const records = () => ({ log: log.map, sc: sc.map, hw: hw.map });
export const enrolled = () => cat.filter(c => en.map[c.id]).sort((a, b) => (en.map[a.id].on || 0) - (en.map[b.id].on || 0));
export const stand = (id, now = Date.now()) => en.map[id] && C(id) ? look(en.map[id], C(id), records(), now) : null;
export const all = (now = Date.now()) => enrolled().map(c => stand(c.id, now));

/* the notebook of mistakes: what is due today, for one course or all of them */
export const dueMiss = (id, now = Date.now()) => { const t = today(now); return Object.keys(miss.map).filter(k => (!id || k.startsWith(id + ':')) && miss.map[k][1] <= t); };
export const missOf = id => Object.fromEntries(Object.entries(miss.map).filter(([k]) => k.startsWith(id + ':')).map(([k, v]) => [k.slice(id.length + 1), v]));

/* the city map shows how far he is */
export const report = () => { const A = all(); if (!A.length) return; const done = A.reduce((a, S) => a + S.lec.filter(l => l.done).length + (S.mid.rec ? 1 : 0) + (S.fin.rec ? 1 : 0), 0); L.report('uni', done, A.length * 16); };
export const visit = (title, hash) => L.here('uni', title, hash);

/* leaves a course: its place in the term and everything marked in it */
export const drop = id => { const mine = k => k.startsWith(id + ':'); [log, sc, hw, miss, st].forEach(b => b.match({}, mine)); en.set(id, null); if (run.map.x && run.map.x.c === id) run.set('x', null); };

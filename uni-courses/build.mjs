/* Turns the course texts in this folder into track-city/uni/c/*.json, the catalogue that the registration page opens with, and what the
   rest of the city says about the university. course.mjs reads the courses that are typed, tongue.mjs the spoken languages.
   Run: node uni-courses/build.mjs [course …]   (no arguments: all of them) */
import fs from 'node:fs'; import path from 'node:path';
import { HERE, CITY, done } from './engines.mjs'; import { course } from './course.mjs'; import { tongue, TONGUES } from './tongue.mjs';

let bad = 0; const fail = (where, what) => { bad++; console.error('✗', where, '—', what); };
const write = C => {
  const { lec, q, hw, ...meta } = C, row = a => a.map(x => JSON.stringify(x)).join(',\n');
  fs.writeFileSync(`${CITY}uni/c/${C.id}.json`, `{"meta":${JSON.stringify(meta)},\n"lec":[\n${row(lec)}\n],\n"q":[\n${row(q)}\n],\n"hw":[\n${row(hw)}\n]}\n`);
  const kinds = {}; q.forEach(x => { const k = x.b + ':' + x.k; kinds[k] = (kinds[k] || 0) + 1; });
  console.log(C.id, lec.length, 'lectures,', lec.reduce((a, l) => a + l.s.length, 0), 'slides,', q.length, 'questions,', hw.length, 'assignments,', Math.round(fs.statSync(`${CITY}uni/c/${C.id}.json`).size / 1024), 'KB', JSON.stringify(kinds));
  lec.forEach((l, i) => { const n = q.filter(x => x.l === i + 1 && x.b === 'q').length, m = q.filter(x => x.l === i + 1 && x.b === 'x').length, min = Math.round(l.v.reduce((a, v) => a + v[2], 0) / 60); console.log(`  ${i + 1}. ${l.t} — ${l.s.length} slides, ${n} quiz, ${m} exam, ${min} min of video${l.key.length < 4 ? ' KEYS?' : ''}${l.do.length < 2 ? ' DO?' : ''}`); });
};
/* a language course is written another way, and takes its lessons from the page of that language */
const spoken = f => (/^lang: (\w+)/m.exec(fs.readFileSync(path.join(HERE, f), 'utf8')) || [])[1], topics = lang => Object.fromEntries(JSON.parse(fs.readFileSync(`${CITY}${lang}/data.json`, 'utf8')).topics.map(t => [t.id, t]));
const want = process.argv.slice(2), files = fs.readdirSync(HERE).filter(f => f.endsWith('.txt') && (!want.length || want.includes(f.slice(0, -4))));
for (const f of files) { const lang = spoken(f); write(TONGUES.includes(lang) ? tongue(path.join(HERE, f), { fail, lessons: topics(lang) }) : await course(f, fail)); } await done();

/* the catalogue the registration page opens with: every course without its slides and questions */
/* the systems in the order the hall shows them: [area, hue of the ink, how strong it is] */
const CODE = 'البرمجة', DATA = 'البيانات وحل المسائل', TALK = 'اللغات', SYSTEMS = {
  cs101: [CODE, 28, 1], web101: [CODE, 258, .95], be101: [CODE, 152, .68], mob101: [CODE, 52, .62], ai101: [CODE, 340, 1.1], gen101: [CODE, 295, 1.15], dev101: [CODE, 235, .6], sec101: [CODE, 205, .45], test101: [CODE, 118, .57], game101: [CODE, 38, .8], emb101: [CODE, 88, .52], ux101: [CODE, 358, 1],
  da101: [DATA, 8, 1], ps101: [DATA, 318, .98], de101: [TALK, 78, .55], fr101: [TALK, 250, .78], es101: [TALK, 47, .68], it101: [TALK, 150, .7], zh101: [TALK, 25, 1.03], en101: [TALK, 270, 1] };
const have = Object.keys(SYSTEMS).filter(id => fs.existsSync(`${CITY}uni/c/${id}.json`));
fs.writeFileSync(`${CITY}uni/c/index.json`, '[\n' + have.map(id => {
  const { meta, lec, q, hw } = JSON.parse(fs.readFileSync(`${CITY}uni/c/${id}.json`, 'utf8')), { code, name, short, lang, need, gain, after, project } = meta;
  const [area, hue, k] = SYSTEMS[id]; return JSON.stringify({ id, code, name, short, lang, area, ink: [hue, k], need, gain, after, project, slides: lec.reduce((a, l) => a + l.s.length, 0), q: q.length, lec: lec.map(l => ({ t: l.t, goal: l.goal, do: l.do.length, v: l.v.map(v => Math.max(1, Math.round(v[2] / 60))) })), hw: hw.map(h => ({ after: h.after, t: h.t })) });
}).join(',\n') + '\n]\n');

/* ---- what the rest of the city says about the university: the link from a district to its own system, the numbers on the board, and the search ---- */
const cat = JSON.parse(fs.readFileSync(`${CITY}uni/c/index.json`, 'utf8')), some = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : `${n.toLocaleString('en-US')} ${n % 100 > 2 && n % 100 < 11 ? few : many}`;
const total = f => cat.reduce((a, c) => a + f(c), 0), inside = `${some(cat.length, 'سيستم واحد', 'سيستمين', 'سيستمات', 'سيستم')} و${some(total(c => c.lec.length), 'محاضرة', 'محاضرتين', 'محاضرات', 'محاضرة')}، وبنك فيه ${some(total(c => c.q), 'سؤال', 'سؤالين', 'أسئلة', 'سؤال')}`;
const own = { data: 'da101', problems: 'ps101', german: 'de101', french: 'fr101', spanish: 'es101', italian: 'it101', chinese: 'zh101', english: 'en101' };
const sys = id => { if (id === 'metro') return ['systems', 'سيستمات البرمجة', 'ادرس البرمجة في الجامعة']; const c = cat.find(x => x.id === own[id]); return c && [c.id, `سيستم ${c.short}`, `ادرس ${c.short} في الجامعة`]; };
const stops = `${CITY}city/stops.js`; fs.writeFileSync(stops, fs.readFileSync(stops, 'utf8').replace(/ sys: \[[^\]]*\],/g, '').replace(/\{ id: '(\w+)',/g, (m, id) => { const s = sys(id); return s ? `${m} sys: [${s.map(x => `'${x}'`).join(', ')}],` : m; }).replace(/(id: 'uni'[^}]*in: ')[^']*'/, (_, a) => `${a}${inside}'`));
const at = [...fs.readFileSync(stops, 'utf8').matchAll(/\{ id: '(\w+)'/g)].findIndex(m => m[1] === 'uni'), find = `${CITY}search.json`, plain = s => s.replace(/`([^`]+)`/g, '$1').replace(/[‹›]/g, '');
const rows = JSON.parse(fs.readFileSync(find, 'utf8')).rows.filter(r => r[0] !== at);
cat.forEach(c => { rows.push([at, 0, `سيستم ${c.short}`, plain(`${c.name}. ${c.gain}`), c.id]); c.lec.forEach((l, i) => rows.push([at, 2, plain(l.t), `محاضرة ${i + 1} في سيستم ${c.short}`, `${c.id}-l${i + 1}`])); });
fs.writeFileSync(find, '{"rows":[\n' + rows.map(r => JSON.stringify(r)).join(',\n') + '\n]}\n'); console.log('city:', inside, '| search rows', rows.length);
if (bad) { console.error(bad + ' problems'); process.exit(1); }

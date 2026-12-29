/* The languages of the university. The spoken ones are taught by ear; the others are typed: each has a file name, its colours,
   the depth of one step of indentation, and the keys that a phone keyboard hides. */
export const TALK = ['de', 'fr', 'es', 'it', 'zh', 'en'];
export const spokenLang = lang => TALK.includes(lang);

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), b = (c, s) => `<b class="${c}">${esc(s)}</b>`;
/* one pattern whose groups are the colours, in order: a match of group i gets the letter i of `kinds` */
const by = (re, kinds) => code => { let out = '', at = 0; code.replace(re, (m, ...g) => { const i = g.findIndex(x => typeof x === 'number'), k = g.slice(0, i).findIndex(x => x !== undefined), c = kinds[k]; out += esc(code.slice(at, g[i])) + (c && c !== ' ' ? b(c, m) : esc(m)); at = g[i] + m.length; return m; }); return out + esc(code.slice(at)); };

const py = by(/("""[\s\S]*?"""|'''[\s\S]*?'''|f?"(?:\\.|[^"\\\n])*"?|f?'(?:\\.|[^'\\\n])*'?)|(#[^\n]*)|\b(\d[\d_]*(?:\.\d+)?)\b|\b(and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield|True|False|None)\b|\b([A-Za-z_]\w*)(?=\()|([A-Za-z_]\w*)/g, 'scnkf ');
const sql = by(/('(?:''|[^'])*'?)|(--[^\n]*)|\b(\d+(?:\.\d+)?)\b|\b(select|from|where|group|by|having|order|limit|offset|join|left|right|inner|outer|on|as|and|or|not|in|is|null|like|between|distinct|case|when|then|else|end|with|union|all|exists|asc|desc|over|partition|values|insert|into|create|table|index|unique|references|foreign|begin|commit|rollback|default|update|set|delete|primary|key|integer|text|real)\b|\b([A-Za-z_]\w*)(?=\()|([A-Za-z_]\w*)/gi, 'scnkf ');
const js = by(/(`(?:\\.|[^`\\])*`?|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|\b(\d[\d_]*(?:\.\d+)?n?)\b|\b(await|break|case|catch|continue|default|do|else|export|finally|for|if|import|in|of|return|switch|throw|try|while|yield|from(?=\s*['"]))\b|\b(async|class|const|extends|function|let|new|static|super|this|typeof|instanceof|var|void|delete|true|false|null|undefined)\b|([A-Za-z_$][\w$]*)(?=\s*\()|([A-Za-z_$][\w$]*)/g, 'scnktf ');

const value = by(/("[^"\n]*"?|'[^'\n]*'?)|(#[\da-f]{3,8}\b|-?(?:\d*\.)?\d+(?:%|[a-z]+)?)|([\w-]+)(?=\()|(--[\w-]+)|([\w-]+)/gi, 'snfas'), head = by(/(@[\w-]+|\b(?:and|not|only|or)\b)|(\([^)]*\))|([^\s@(][^@(]*)/g, 'knz');
const css = code => { let out = '', at = 0; code.replace(/(\/\*[\s\S]*?(?:\*\/|$))|([^{};/]+)(?=\{)|(--[\w-]+|[\w-]+)(\s*:\s*)([^;{}]*)/g, (m, c, sel, prop, colon, val, i) => { out += esc(code.slice(at, i)); out += c ? b('c', c) : sel !== undefined ? head(sel) : b('a', prop) + esc(colon) + value(val); at = i + m.length; return m; }); return out + esc(code.slice(at)); };
const attrs = code => { let out = '', at = 0; code.replace(/([\w:@.-]+)(\s*=\s*)("[^"]*"?|'[^']*'?|[^\s"'>=]+)?|("[^"]*"?|'[^']*'?)|([\w:@.-]+)/g, (m, a, eq, v, q, one, i) => { out += esc(code.slice(at, i)) + (a ? b('a', a) + esc(eq) + (v ? b('s', v) : '') : q ? b('s', q) : b('a', one)); at = i + m.length; return m; }); return out + esc(code.slice(at)); };
const html = code => {
  let out = '', at = 0; const re = /(<!--[\s\S]*?(?:-->|$))|(<!doctype[^>]*>?)|(<\/?)([a-z][\w-]*)((?:"[^"]*"?|'[^']*'?|[^"'>])*)(>?)/gi; let m;
  /* a piece of Arabic between two tags keeps its own order; the tags around it stay where they were typed */
  const words = t => t.replace(/^(\s*)([\s\S]*?)(\s*)$/, (_, a, x, z) => /[\u0600-\u06ff]/.test(x) ? x.split('\n').map(l => l.replace(/^(\s*)([\s\S]*)$/, (__, i, w) => i + (w ? b('w', w) : ''))).join('\n').replace(/^/, a) + z : esc(t));
  while ((m = re.exec(code))) {
    out += words(code.slice(at, m.index)); at = re.lastIndex; if (m[1]) { out += b('c', m[1]); continue; } if (m[2]) { out += b('t', m[2]); continue; } out += b('p', m[3]) + b('t', m[4]) + attrs(m[5]) + (m[6] ? b('p', m[6]) : '');
    const T = m[4].toLowerCase(); if (m[3] === '<' && (T === 'style' || T === 'script') && m[6]) { const end = code.toLowerCase().indexOf(`</${T}`, at), stop = end < 0 ? code.length : end; out += (T === 'style' ? css : js)(code.slice(at, stop)); at = re.lastIndex = stop; }
  } return out + words(code.slice(at));
};
/* the shell: the first word of every command stands out, then its options */
const sh = code => {
  const re = /(\n)|(\s+)|("(?:\\.|[^"\\])*"?|'[^']*'?)|(\$\{?[\w@#?*]+\}?)|(\$\(|[|;&(`]+)|([^\s|;&("'$`]+)|([\s\S])/g; let out = '', first = true, m;
  while ((m = re.exec(code))) {
    if (m[6]) { const w = m[6]; if (w[0] === '#') { const e = code.indexOf('\n', m.index), end = e < 0 ? code.length : e; out += b('c', code.slice(m.index, end)); re.lastIndex = end; continue; } if (!first) out += w[0] === '-' && w.length > 1 ? b('a', w) : esc(w); else if (/^\w+=/.test(w)) out += esc(w); else if (/^(if|then|else|elif|fi|for|in|do|done|while|case|esac|function|return|exit)$/.test(w)) { out += b('k', w); first = !/^(for|case|function|return|exit)$/.test(w); } else { out += b('f', w); first = w === 'sudo'; } }
    else if (m[3]) { out += b('s', m[0]); first = false; } else if (m[4]) { out += b('n', m[0]); first = false; } else { out += esc(m[0]); if (m[1] || m[5]) first = true; }
  } return out;
};
const json = by(/("(?:\\.|[^"\\\n])*"?)(?=\s*:)|("(?:\\.|[^"\\\n])*"?)|\b(true|false|null)\b|(-?\b\d+(?:\.\d+)?\b)/g, 'astn');
const yaml = by(/(#[^\n]*)|("[^"\n]*"?|'[^'\n]*'?)|([\w./-]+)(?=\s*:(?:\s|$))|\b(true|false|null)\b|\b(\d+(?:\.\d+)*)\b/gm, 'csatn');
const docker = by(/(^\s*#[^\n]*)|("[^"\n]*"?)|(^[A-Z]+)\b|(\$\{?\w+\}?)|(--[\w-]+)/gm, 'cskna');
const dart = by(/('''[\s\S]*?'''|r?"(?:\\.|[^"\\\n])*"?|r?'(?:\\.|[^'\\\n])*'?)|(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|\b(\d[\d_]*(?:\.\d+)?)\b|\b(as|assert|async|await|break|case|catch|continue|default|do|else|finally|for|if|import|in|is|on|rethrow|return|switch|throw|try|while|yield)\b|\b(abstract|class|const|dynamic|enum|extends|factory|false|final|get|implements|late|mixin|new|null|override|required|set|static|super|this|true|typedef|var|void|with|int|double|num|bool)\b|\b([A-Z]\w*)|\b([a-z_]\w*)(?=\()|([A-Za-z_]\w*)/g, 'scnktqf ');
const cpp = by(/("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|\b(0[xX][\da-fA-F]+|0[bB][01]+|\d[\d.]*[uUlLfF]*)\b|(#\s*\w+)|\b(break|case|continue|default|do|else|for|goto|if|return|switch|while)\b|\b(bool|byte|char|class|const|double|enum|extern|false|float|inline|int|long|private|public|short|signed|sizeof|static|String|struct|true|typedef|uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t|unsigned|void|volatile|word)\b|\b(HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|LED_BUILTIN|A[0-5])\b|\b([A-Za-z_]\w*)(?=\()|([A-Za-z_]\w*)/g, 'scnkktaf ');

const COMMON = ['(', ')', '{', '}', '[', ']', '=', ';', "'", '"', '`', '$', '>', '<', '+', '-', '*', '/', '%', '!', '&', '|', '?', ':', '.', ',', '_'];
export const LANG = {
  py: { name: 'Python', file: 'main.py', paint: py, pad: '    ', keys: [':', '(', ')', '[', ']', '"', '=', '_', '#', '+', '-', '*', '%', '<', '>', '{', '}'], more: /:\s*(#.*)?$/ },
  sql: { name: 'SQL', file: 'query.sql', paint: sql, pad: '  ', keys: ['*', ',', '(', ')', "'", '=', '<', '>', '.', '_', '%'] },
  js: { name: 'JavaScript', file: 'script.js', paint: js, pad: '  ', keys: COMMON, more: /[{([]\s*(\/\/.*)?$/ },
  html: { name: 'HTML', file: 'index.html', paint: html, pad: '  ', keys: ['<', '>', '/', '=', '"', '-', '.', '#', ':', ';', '{', '}', '(', ')', '!', '&'], more: /<(?!\/|!|(?:img|input|br|hr|meta|link|source)\b)[a-z][^<]*>\s*$/i },
  css: { name: 'CSS', file: 'style.css', paint: css, pad: '  ', keys: ['{', '}', ':', ';', '.', '#', '-', '%', '(', ')', ',', '@', '>', '*'], more: /\{\s*$/ },
  sh: { name: 'Bash', file: 'terminal', paint: sh, pad: '  ', keys: ['-', '/', '|', '>', '.', '*', '$', '"', "'", '~', '&', ';', '(', ')', '{', '}', '='], more: /\b(then|do|else)\s*$/ },
  dart: { name: 'Dart', file: 'main.dart', paint: dart, pad: '  ', keys: COMMON, more: /[{([]\s*(\/\/.*)?$/ }, cpp: { name: 'C++', file: 'main.cpp', paint: cpp, pad: '  ', keys: COMMON.concat('#'), more: /[{([]\s*(\/\/.*)?$/ }, ino: { name: 'Arduino', file: 'sketch.ino', paint: cpp, pad: '  ', keys: COMMON.concat('#'), more: /[{([]\s*(\/\/.*)?$/ },
  json: { name: 'JSON', file: 'data.json', paint: json, pad: '  ', keys: COMMON }, yaml: { name: 'YAML', file: 'config.yml', paint: yaml, pad: '  ', keys: COMMON }, docker: { name: 'Dockerfile', file: 'Dockerfile', paint: docker, pad: '  ', keys: COMMON }, txt: { name: '', file: 'steps.txt', paint: esc, pad: '  ', keys: [] }
};
export const langOf = l => LANG[l] || LANG.py, fileOf = l => langOf(l).file, paint = (code, lang) => langOf(lang).paint(code);

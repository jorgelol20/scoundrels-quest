#!/usr/bin/env node
/**
 * check-rules.mjs — Comprobaciones mecánicas de la constitución, sin LLM y sin dependencias.
 *
 * Uso (desde cualquier carpeta del repo):
 *   node scripts/check-rules.mjs [--base=<ref>] [--all]
 *
 * - `--base` (por defecto HEAD): rama o commit contra el que se compara el diff.
 *   Incluye cambios sin commit y ficheros nuevos sin seguimiento.
 * - `--all`: muestra todos los hallazgos (por defecto, los 40 primeros).
 *
 * Cubre: principio 3 (capas de `front/src/game/`, `setTimeout` y `Math.random` nuevos),
 * principio 4 (función exportada nueva sin test), principio 6 (texto visible hardcodeado:
 * heurística, solo avisos), principio 5 (ficheros de secretos) y cambios en ficheros
 * protegidos (1, 2 y 5: se avisa para comprobar que hay aprobación registrada).
 * NO ejecuta los tests (`pnpm test`) ni sustituye a la revisión de la spec.
 * Salida: `ERROR` = incumplimiento claro (código de salida 1); `WARN` = a revisar.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const baseArg = process.argv.find((a) => a.startsWith('--base='));
const BASE = baseArg ? baseArg.slice('--base='.length) : 'HEAD';
const SHOW_ALL = process.argv.includes('--all');
const MAX_LINES = 40;
const CODE_EXT = /\.(js|jsx|mjs|cjs|ts|tsx|php|json|css)$/;
const GAME_DIR = 'front/src/game';
const TEST_DIR = `${GAME_DIR}/__tests__`;

const findings = [];
const add = (level, where, msg) => findings.push({ level, where, msg });
const norm = (p) => p.replace(/\\/g, '/');
const git = (args) =>
  execFileSync('git', ['-c', 'core.quotepath=off', ...args], {
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

try {
  process.chdir(git(['rev-parse', '--show-toplevel']).trim());
} catch {
  console.error('check-rules: esto no es un repositorio git');
  process.exit(2);
}

/** Recorre una carpeta y devuelve las rutas de sus ficheros (con `/`). */
const walk = (dir) =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
        d.isDirectory()
          ? d.name === 'node_modules'
            ? []
            : walk(join(dir, d.name))
          : [norm(join(dir, d.name))],
      )
    : [];

/** Devuelve el código de una línea sin comentarios (heurística simple). */
const codeOf = (text) => {
  const s = text.trim();
  if (s.startsWith('//') || s.startsWith('*') || s.startsWith('/*')) return '';
  return text.replace(/\s\/\/.*$/, '');
};

const isTest = (f) => f.includes('/__tests__/') || /\.test\.[jt]sx?$/.test(f);

/** Líneas añadidas respecto a BASE (diff) más el contenido de ficheros sin seguimiento. */
function collectAdded() {
  const added = [];
  const changed = new Set();
  let diff = '';
  try {
    diff = git(['diff', '-U0', '--no-color', '--no-ext-diff', BASE]);
  } catch {
    console.error(`check-rules: referencia base inválida "${BASE}"`);
    process.exit(2);
  }
  let file = null;
  let line = 0;
  let inHunk = false;
  for (const raw of diff.split(/\r?\n/)) {
    if (raw.startsWith('diff --git ')) {
      inHunk = false;
      file = null;
      continue;
    }
    if (raw.startsWith('@@')) {
      const m = /\+(\d+)/.exec(raw);
      line = m ? Number(m[1]) : 0;
      inHunk = true;
      continue;
    }
    if (!inHunk) {
      if (raw.startsWith('+++ ')) {
        const p = raw.slice(4).split('\t')[0];
        if (p !== '/dev/null') {
          file = norm(p.replace(/^b\//, ''));
          changed.add(file);
        }
      }
      continue;
    }
    if (raw.startsWith('+')) {
      if (file) added.push({ file, line, text: raw.slice(1) });
      line++;
    }
  }
  const untracked = git(['ls-files', '--others', '--exclude-standard'])
    .split(/\r?\n/)
    .filter(Boolean)
    .map(norm);
  for (const f of untracked) {
    changed.add(f);
    if (!CODE_EXT.test(f)) continue;
    try {
      if (statSync(f).size > 512 * 1024) continue;
      readFileSync(f, 'utf8')
        .split(/\r?\n/)
        .forEach((text, i) => added.push({ file: f, line: i + 1, text }));
    } catch {
      /* fichero ilegible: se ignora */
    }
  }
  return { added, changed: [...changed] };
}

const { added, changed } = collectAdded();

// --- Principio 3: `game/` puro (se revisan los ficheros completos) -------------------------------
const GAME_RULES = [
  {
    re: /\bMath\.random\b/,
    msg: 'Math.random en game/ (solo se permite el fallback de uid en utils.js)',
    skip: (f) => f === `${GAME_DIR}/utils.js`,
  },
  { re: /\b(setTimeout|setInterval)\b/, msg: 'temporizador en game/ (devolver events; timers vía useScheduledTimeouts)' },
  { re: /\bdocument\./, msg: 'acceso a document en game/' },
  { re: /from\s+['"]react(?:-dom)?['"]|require\(\s*['"]react/, msg: 'import de React en game/' },
  { re: /from\s+['"][^'"]*\/context\/[^'"]*['"]/, msg: 'import de contexto en game/' },
  { re: /\bt\(\s*['"`]|\buseTranslation\b|from\s+['"]i18next['"]/, msg: 'i18n (t()) en game/' },
];
for (const f of walk(GAME_DIR)) {
  if (isTest(f)) continue;
  if (/\.jsx$/.test(f)) add('ERROR', f, 'fichero JSX dentro de game/');
  if (!/\.(js|mjs|cjs|ts)$/.test(f)) continue;
  readFileSync(f, 'utf8')
    .split(/\r?\n/)
    .forEach((text, i) => {
      const code = codeOf(text);
      if (!code) return;
      for (const r of GAME_RULES) if (!r.skip?.(f) && r.re.test(code)) add('ERROR', `${f}:${i + 1}`, r.msg);
    });
}

// --- Principios 3, 4 y 6: líneas añadidas ---------------------------------------------------------
const testText = walk(TEST_DIR)
  .map((f) => readFileSync(f, 'utf8'))
  .join('\n');
const JSX_TEXT = /<[A-Za-z][^<>]*>([^<>{}]*[A-Za-zÀ-ÿ]{3,}[^<>{}]*)<\/[A-Za-z]/;
const JSX_ATTR = /\b(?:placeholder|title|alt|aria-label|label)\s*=\s*"([^"{}]*[A-Za-zÀ-ÿ]{3,}[^"{}]*)"/;
const SECRET_LINE = /(api[_-]?key|secret|passw(?:or)?d|token)\s*[:=]\s*['"][A-Za-z0-9_\-/+=.]{16,}['"]/i;
const ENV_REF = /\{env:|process\.env|import\.meta\.env|\benv\(/;

for (const a of added) {
  const where = `${a.file}:${a.line}`;
  const code = codeOf(a.text);
  if (!code || isTest(a.file)) continue;

  if (a.file.startsWith('front/src/') && !a.file.startsWith(`${GAME_DIR}/`)) {
    if (/\bsetTimeout\s*\(/.test(code) && !a.file.endsWith('useScheduledTimeouts.js'))
      add('ERROR', where, 'setTimeout nuevo (usar useScheduledTimeouts)');
    if (a.file.startsWith('front/src/components/') && /\bMath\.random\b/.test(code))
      add('ERROR', where, 'Math.random nuevo en la vista');
    if (a.file.startsWith('front/src/components/') && a.file.endsWith('.jsx')) {
      if (JSX_TEXT.test(code)) add('WARN', where, 'posible texto visible hardcodeado en JSX (usar t())');
      else if (JSX_ATTR.test(code)) add('WARN', where, 'posible atributo visible hardcodeado (usar t())');
    }
  }

  if (a.file.startsWith(`${GAME_DIR}/`)) {
    const m = /^\s*export\s+(?:async\s+)?(?:const|function)\s+([A-Za-z0-9_$]+)/.exec(a.text);
    const isFn = /=>|\bfunction\b|=\s*(?:async\s*)?\(?\s*$/.test(a.text);
    if (m && isFn && !/^[A-Z0-9_]+$/.test(m[1]) && !new RegExp(`\\b${m[1].replace(/\$/g, '\\$')}\\b`).test(testText))
      add('ERROR', where, `función exportada "${m[1]}" sin test en __tests__/`);
  }

  if (CODE_EXT.test(a.file) && SECRET_LINE.test(code) && !ENV_REF.test(code))
    add('WARN', where, 'posible secreto en el diff');
}

// --- Principios 1, 2 y 5: ficheros protegidos y secretos -------------------------------------------
const PROTECTED = [
  [/^front\/(package\.json|pnpm-lock\.yaml)$/, 'dependencias del front'],
  [/^back\/(composer\.(json|lock)|docker-compose\.yml|Caddyfile)$/, 'stack/infra del back'],
  [/^back\/src\/routes\/api\.php$/, 'rutas/auth'],
  [/^back\/src\/database\/(migrations|seeders)\//, 'migración/seeder'],
  [/^(docs\/spec\/|SCOUNDRELSQUEST\.md$|docs\/constitution\.md$)/, 'spec/constitución'],
];
const SECRET_FILE = /(^|\/)\.env(\.(?!example$|sample$)[^/]*)?$|\.(pem|p12|pfx)$|(^|\/)id_(rsa|ed25519)$/;
for (const f of changed) {
  if (SECRET_FILE.test(f)) add('ERROR', f, 'fichero de secretos en el diff (nunca se sube)');
  for (const [re, what] of PROTECTED)
    if (re.test(f)) add('WARN', f, `cambio protegido (${what}): comprobar la aprobación registrada`);
}

// --- Informe -------------------------------------------------------------------------------------
const seen = new Set();
const unique = findings
  .filter((f) => {
    const k = `${f.level}|${f.where}|${f.msg}`;
    return seen.has(k) ? false : (seen.add(k), true);
  })
  .sort((x, y) => (x.level === y.level ? 0 : x.level === 'ERROR' ? -1 : 1));
const errors = unique.filter((f) => f.level === 'ERROR').length;
const warns = unique.length - errors;
const shown = SHOW_ALL ? unique : unique.slice(0, MAX_LINES);
for (const f of shown) console.log(`${f.level} ${f.where} — ${f.msg}`);
if (unique.length > shown.length) console.log(`… y ${unique.length - shown.length} más (usa --all)`);
console.log(
  `check-rules (base ${BASE}): ${errors} errores, ${warns} avisos en ${changed.length} ficheros cambiados.` +
    (errors === 0 ? ' Sin incumplimientos claros.' : ''),
);
process.exit(errors > 0 ? 1 : 0);

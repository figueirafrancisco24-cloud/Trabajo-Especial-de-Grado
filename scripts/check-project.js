'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT_DIR = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT_DIR, 'src');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const PUBLIC_JS_DIR = path.join(PUBLIC_DIR, 'js');
const TESTS_DIR = path.join(ROOT_DIR, 'tests');
const ENV_EXAMPLE_PATH = path.join(ROOT_DIR, '.env.example');

function listarArchivos(dir, filtro) {
  if (!fs.existsSync(dir)) return [];
  const salida = [];
  for (const entrada of fs.readdirSync(dir, { withFileTypes: true })) {
    const ruta = path.join(dir, entrada.name);
    if (entrada.isDirectory()) {
      salida.push(...listarArchivos(ruta, filtro));
    } else if (entrada.isFile() && filtro(ruta)) {
      salida.push(ruta);
    }
  }
  return salida.sort();
}

function rel(ruta) {
  return path.relative(ROOT_DIR, ruta).replace(/\\/g, '/');
}

function esJsOCjs(ruta) {
  return ruta.endsWith('.js') || ruta.endsWith('.cjs');
}

let fallos = 0;

function verificarSintaxis() {
  const archivos = [
    path.join(ROOT_DIR, 'server.js'),
    ...listarArchivos(SRC_DIR, esJsOCjs),
    ...listarArchivos(PUBLIC_JS_DIR, (r) => r.endsWith('.js')),
    path.join(ROOT_DIR, 'scripts', 'check-project.js'),
    ...listarArchivos(TESTS_DIR, (r) => r.endsWith('.test.js')),
  ].filter((r) => fs.existsSync(r));

  let errores = 0;
  for (const archivo of archivos) {
    const res = spawnSync(process.execPath, ['--check', archivo], {
      encoding: 'utf8',
    });
    if (res.status !== 0) {
      errores++;
      fallos++;
      console.error(`[ERROR sintaxis] ${rel(archivo)}`);
      if (res.stderr) console.error(res.stderr.trim());
    }
  }
  console.log(
    `[OK] Sintaxis verificada en ${archivos.length} archivos (${errores} errores).`
  );
}

function esReferenciaIgnorada(valor) {
  const v = valor.trim();
  return (
    !v ||
    v.startsWith('http://') ||
    v.startsWith('https://') ||
    v.startsWith('//') ||
    v.startsWith('#') ||
    v.startsWith('mailto:') ||
    v.startsWith('data:') ||
    v.startsWith('/') ||
    v.startsWith('javascript:')
  );
}

function verificarHtmlLocal() {
  const htmls = fs
    .readdirSync(PUBLIC_DIR, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.html'))
    .map((e) => path.join(PUBLIC_DIR, e.name))
    .sort();

  const patron = /\b(?:src|href)\s*=\s*"([^"]*)"/gi;
  let totalRefs = 0;
  let errores = 0;

  for (const html of htmls) {
    const contenido = fs.readFileSync(html, 'utf8');
    let match;
    while ((match = patron.exec(contenido)) !== null) {
      const crudo = match[1].trim();
      if (esReferenciaIgnorada(crudo)) continue;
      totalRefs++;
      const limpio = crudo.split('#')[0].split('?')[0];
      if (!limpio) continue;
      const destino = path.resolve(path.dirname(html), limpio);
      if (!fs.existsSync(destino)) {
        errores++;
        fallos++;
        console.error(
          `[ERROR html] ${rel(html)} -> referencia inexistente: ${crudo}`
        );
      }
    }
  }

  console.log(
    `[OK] Referencias locales en ${htmls.length} HTML verificadas (${totalRefs} enlaces, ${errores} faltantes).`
  );
}

function verificarEnvExample() {
  if (!fs.existsSync(ENV_EXAMPLE_PATH)) {
    fallos++;
    console.error('[ERROR env] Falta .env.example en la raíz del proyecto.');
    return;
  }

  const envContenido = fs.readFileSync(ENV_EXAMPLE_PATH, 'utf8');
  const definidas = new Set();
  for (const linea of envContenido.split(/\r?\n/)) {
    const limpia = linea.trim();
    if (!limpia || limpia.startsWith('#')) continue;
    const m = limpia.match(/^([A-Z0-9_]+)\s*=/);
    if (m) definidas.add(m[1]);
  }

  const fuentes = [
    path.join(ROOT_DIR, 'server.js'),
    ...listarArchivos(SRC_DIR, esJsOCjs),
  ];
  const usadas = new Set();
  const patronEnv = /process\.env\.([A-Z0-9_]+)/g;

  for (const archivo of fuentes) {
    const texto = fs.readFileSync(archivo, 'utf8');
    let match;
    while ((match = patronEnv.exec(texto)) !== null) {
      usadas.add(match[1]);
    }
  }

  const faltantes = [...usadas].filter((v) => !definidas.has(v)).sort();
  if (faltantes.length > 0) {
    fallos += faltantes.length;
    console.error(
      `[ERROR env] Variables usadas en código y ausentes en .env.example: ${faltantes.join(', ')}`
    );
  } else {
    console.log(
      `[OK] .env.example cubre las ${usadas.size} variables process.env.* usadas (${definidas.size} definidas).`
    );
  }
}

verificarSintaxis();
verificarHtmlLocal();
verificarEnvExample();

if (fallos > 0) {
  console.error(`\nVerificación finalizada con ${fallos} error(es).`);
  process.exit(1);
}
console.log('\nVerificación estática completada sin errores.');

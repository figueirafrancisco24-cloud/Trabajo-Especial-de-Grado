'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const paths = require('../src/config/paths');
const { ROOT_DIR, PUBLIC_DIR, ASSETS_DIR } = paths;
const SRC_DIR = path.join(ROOT_DIR, 'src');

function listarModulos(dir) {
  const salida = [];
  for (const entrada of fs.readdirSync(dir, { withFileTypes: true })) {
    const ruta = path.join(dir, entrada.name);
    if (entrada.isDirectory()) {
      salida.push(...listarModulos(ruta));
    } else if (
      entrada.isFile() &&
      (ruta.endsWith('.js') || ruta.endsWith('.cjs'))
    ) {
      salida.push(ruta);
    }
  }
  return salida.sort();
}

test('todos los módulos en src/ cargan sin errores y exponen exportaciones clave', () => {
  const modulos = listarModulos(SRC_DIR);
  assert.ok(modulos.length >= 40, `Se esperaban >= 40 módulos en src/, encontrados: ${modulos.length}`);

  for (const archivo of modulos) {
    const cargado = require(archivo);
    assert.ok(
      cargado !== undefined,
      `El módulo ${path.relative(ROOT_DIR, archivo)} no exportó ningún valor`
    );
  }

  const portafolios = require('../src/modules/portfolios/portafolios-api');
  const posiciones = require('../src/modules/portfolios/portafolios-posiciones-api');
  const extras = require('../src/modules/portfolios/portafolios-extra-api');
  const analisis = require('../src/modules/analysis/analisis-api');
  const analisisCartera = require('../src/modules/analysis/analisis-cartera-api');
  const historico = require('../src/modules/analysis/historico-api');
  const noticias = require('../src/modules/market/noticias-api');
  const sentimiento = require('../src/modules/market/sentimiento-api');
  const a1 = require('../src/modules/a1/a1-api');
  const news = require('../src/modules/market/news');
  const tasas = require('../src/modules/market/tasas');
  const market = require('../src/modules/market/market');
  const mailer = require('../src/clients/mailer');
  const seguimiento = require('../src/modules/rebalance/rebalanceo-seguimiento');
  const contexto = require('../src/modules/a1/a1-contexto-entrada');

  assert.equal(typeof portafolios.registrarPortafolios, 'function');
  assert.equal(typeof posiciones.registrarPosiciones, 'function');
  assert.equal(typeof extras.registrarExtras, 'function');
  assert.equal(typeof analisis.registrarAnalisis, 'function');
  assert.equal(typeof analisisCartera.registrarAnalisisCartera, 'function');
  assert.equal(typeof historico.registrarHistorico, 'function');
  assert.equal(typeof noticias.registrarNoticias, 'function');
  assert.equal(typeof sentimiento.registrarSentimiento, 'function');
  assert.equal(typeof a1.registrarA1, 'function');
  assert.equal(typeof news.getNews, 'function');
  assert.equal(typeof tasas.getTasas, 'function');
  assert.equal(typeof market.getLideres, 'function');
  assert.equal(typeof mailer.enviarCodigo, 'function');
  assert.equal(typeof seguimiento.crearSeguimiento, 'function');
  assert.equal(typeof contexto.construirContextoEntrada, 'function');
});

test('src/config/paths.js resuelve rutas físicas existentes', () => {
  assert.ok(fs.existsSync(path.join(PUBLIC_DIR, 'index.html')));
  assert.ok(fs.existsSync(path.join(PUBLIC_DIR, 'login.html')));
  assert.ok(fs.existsSync(path.join(ASSETS_DIR, 'logo.png')));
  assert.ok(
    fs.existsSync(path.join(ROOT_DIR, 'sql', '2026-11-04-esquema-completo.sql'))
  );
});

test('sesiones-locales.cjs gestiona crear, verificar, estado, actividad y revocar', () => {
  const crearGestor = require('../src/modules/auth/sesiones-locales.cjs');
  const gestor = crearGestor('secreto-de-prueba-muy-largo-123456');

  const token = gestor.crear({ id: 7, usuario: 'inversor_demo' });
  assert.equal(typeof token, 'string');

  const payload = gestor.verificar(token);
  assert.equal(payload.id, 7);
  assert.equal(payload.usuario, 'inversor_demo');

  const estadoInicial = gestor.estado(token);
  assert.equal(typeof estadoInicial.expiraEn, 'number');
  assert.equal(estadoInicial.inactividadMs, 15 * 60 * 1000);

  const estadoActualizado = gestor.actividad(token);
  assert.ok(estadoActualizado.expiraEn >= estadoInicial.expiraEn);

  gestor.revocar(token);
  assert.throws(() => gestor.verificar(token), /Sesion vencida/);
});

test('rebalanceo-seguimiento.js clasifica ordinario, vigilancia, critica y no_evaluable', () => {
  const { crearSeguimiento } = require('../src/modules/rebalance/rebalanceo-seguimiento');

  const res = crearSeguimiento({
    portafolio: { riesgo: 20 },
    activos: [
      { simbolo: 'ORD' },
      { simbolo: 'VIG' },
      { simbolo: 'CRI' },
      { simbolo: 'OLD' },
    ],
    lotes: [
      { simbolo: 'ORD', fecha: '2026-01-10', monto: 100, cantidad: 1 },
      { simbolo: 'VIG', fecha: '2026-01-10', monto: 100, cantidad: 1 },
      { simbolo: 'CRI', fecha: '2026-01-10', monto: 100, cantidad: 1 },
      { simbolo: 'OLD', fecha: '2026-01-10', monto: 100, cantidad: 1 },
    ],
    series: {
      ORD: { actual: 95, fechaActual: '2026-05-10' },
      VIG: { actual: 88, fechaActual: '2026-05-10' },
      CRI: { actual: 80, fechaActual: '2026-05-10' },
      OLD: { actual: 90, fechaActual: '2026-05-01' }, // > 7 días
    },
    hoy: '2026-05-10',
  });

  assert.equal(res.automatizarOperacion, false);
  const porSimbolo = Object.fromEntries(res.posiciones.map((p) => [p.simbolo, p]));
  assert.equal(porSimbolo.ORD.estado, 'ordinario');
  assert.equal(porSimbolo.VIG.estado, 'vigilancia');
  assert.equal(porSimbolo.CRI.estado, 'critica');
  assert.equal(porSimbolo.OLD.estado, 'no_evaluable');
  assert.equal(porSimbolo.ORD.automatizarOperacion, false);
  assert.equal(porSimbolo.VIG.automatizarOperacion, false);
  assert.equal(porSimbolo.CRI.automatizarOperacion, false);
  assert.equal(porSimbolo.OLD.automatizarOperacion, false);
});

test('a1-contexto-entrada.js calcula nivelReferenciaTolerancia y valida errores', () => {
  const { construirContextoEntrada } = require('../src/modules/a1/a1-contexto-entrada');
  const ahora = new Date('2026-05-10T12:00:00Z');

  const contexto = construirContextoEntrada({
    paquete: {
      evidencias: [
        {
          id: 'cotizacion_01',
          valor: 200,
          unidad: 'USD',
          fechaDato: '2026-05-10T11:00:00Z',
        },
        { id: 'tecnico_ema20', valor: 195, intervalo: 'daily', fechaDato: '2026-05-09' },
        { id: 'tecnico_ema50', valor: 190, intervalo: 'daily', fechaDato: '2026-05-09' },
        { id: 'tecnico_ema200', valor: 180, intervalo: 'daily', fechaDato: '2026-05-09' },
        { id: 'tecnico_rsi14', valor: 55, intervalo: 'daily', fechaDato: '2026-05-09' },
      ],
    },
    toleranciaPorAccion: 20,
    ahora,
  });

  assert.equal(contexto.nivelReferenciaTolerancia, 160);
  assert.equal(contexto.descensoHipoteticoPorAccion, 40);
  assert.equal(contexto.lecturaTecnica.utilizable, true);

  assert.throws(
    () =>
      construirContextoEntrada({
        paquete: { evidencias: [] },
        toleranciaPorAccion: 10,
        ahora,
      }),
    /tolerancia/i
  );

  assert.throws(
    () =>
      construirContextoEntrada({
        paquete: { evidencias: [{ id: 'cotizacion_01', valor: 100, unidad: 'VES' }] },
        toleranciaPorAccion: 15,
        ahora,
      }),
    /USD/i
  );
});

test('datos-economicos.js expone series INPC_MENSUAL y BCV_CIERRES numéricas', () => {
  const { INPC_MENSUAL, BCV_CIERRES } = require('../src/modules/market/datos-economicos');
  assert.ok(INPC_MENSUAL && typeof INPC_MENSUAL === 'object');
  assert.ok(BCV_CIERRES && typeof BCV_CIERRES === 'object');

  const inpcEntries = Object.entries(INPC_MENSUAL);
  const bcvEntries = Object.entries(BCV_CIERRES);
  assert.ok(inpcEntries.length > 0);
  assert.ok(bcvEntries.length > 0);

  for (const [mes, valor] of inpcEntries) {
    assert.match(mes, /^\d{4}-\d{2}$/);
    assert.equal(typeof valor, 'number');
    assert.ok(Number.isFinite(valor));
  }
  for (const [mes, valor] of bcvEntries) {
    assert.match(mes, /^\d{4}-\d{2}$/);
    assert.equal(typeof valor, 'number');
    assert.ok(Number.isFinite(valor) && valor > 0);
  }
});

test('server.js aplica fail-fast si falta JWT_SECRET', () => {
  const envLimpio = { ...process.env };
  delete envLimpio.JWT_SECRET;
  envLimpio.DOTENV_CONFIG_PATH = path.join(ROOT_DIR, '.env.__no_existe__');

  const res = spawnSync(process.execPath, [path.join(ROOT_DIR, 'server.js')], {
    cwd: ROOT_DIR,
    env: envLimpio,
    encoding: 'utf8',
    timeout: 5000,
  });

  assert.equal(res.status, 1);
  assert.match(res.stderr, /Falta JWT_SECRET en \.env/);
});

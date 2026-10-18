// portafolios-api.js — Portafolios, modos, activos y buscador de acciones
const PERIODOS = ['3-5', '5-7', '7-10'];
const RIESGOS = [15, 20, 25];
const MODOS = ['A1', 'B1'];
const MAX_ACTIVOS = 50;

// ---------- Validaciones ----------
function validar(body) {
  const b = body || {};
  const motivo = typeof b.motivo === 'string' ? b.motivo.trim() : '';
  const periodo = String(b.periodo || '');
  const riesgo = Number(b.riesgo);
  if (motivo.length < 5 || motivo.length > 500) return { error: 'El motivo debe tener entre 5 y 500 caracteres.' };
  if (!PERIODOS.includes(periodo)) return { error: 'Selecciona un periodo de tiempo válido.' };
  if (!RIESGOS.includes(riesgo)) return { error: 'Selecciona un riesgo a tolerar válido.' };
  return { motivo, periodo, riesgo };
}

function validarActivos(lista) {
  if (!Array.isArray(lista)) return { error: 'Lista de activos inválida.' };
  if (lista.length > MAX_ACTIVOS) return { error: 'Máximo ' + MAX_ACTIVOS + ' activos por portafolio.' };
  const vistos = new Set();
  const out = [];
  for (const a of lista) {
    const simbolo = String((a && a.simbolo) || '').trim().toUpperCase();
    if (!/^[A-Z0-9._\-]{1,15}$/.test(simbolo)) return { error: 'Símbolo inválido: ' + simbolo.slice(0, 15) };
    if (vistos.has(simbolo)) continue;
    vistos.add(simbolo);
    out.push({
      simbolo,
      nombre: String((a && a.nombre) || '').slice(0, 120),
      bolsa: String((a && a.bolsa) || '').slice(0, 30),
      moneda: String((a && a.moneda) || '').slice(0, 8)
    });
  }
  return { activos: out };
}

// ---------- Buscador de ACCIONES (solo type = stock) ----------
const TIMEOUT_MS = 8000;
const CACHE_MS = 5 * 60 * 1000;
const EXCL_TYPESPECS = ['dr', 'preferred', 'right', 'warrant', 'unit'];
const BOLSAS_US = ['NASDAQ', 'NYSE', 'AMEX', 'NYSE ARCA', 'NYSE American', 'CBOE'];

async function fetchJson(url, headers) {
  const ctrl = new AbortController();
  const to = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(url, {
      signal: ctrl.signal,
      headers: Object.assign({
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
        Accept: 'application/json, text/plain, */*'
      }, headers || {})
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(to); }
}

const limpiar = (s) => String(s == null ? '' : s).replace(/<[^>]*>/g, '').trim();
const simboloOk = (s) => /^[A-Z0-9._\-]{1,15}$/.test(s);

// TradingView: solo type "stock", sin certificados (DR), preferentes, warrants, etc.
function normalizarTV(resp) {
  let lista = (resp && Array.isArray(resp.symbols)) ? resp.symbols : [];
  lista = lista.filter((s) => {
    if (!s || s.type !== 'stock') return false;
    const t = Array.isArray(s.typespecs) ? s.typespecs : [];
    return !t.some((x) => EXCL_TYPESPECS.includes(x));
  });
  const prim = lista.filter((s) => s.is_primary_listing === true);
  if (prim.length) lista = prim;
  const orden = (s) => { const i = BOLSAS_US.indexOf(limpiar(s.exchange)); return i === -1 ? 99 : i; };
  lista = lista.slice().sort((a, b) => orden(a) - orden(b));
  const vistos = new Set();
  const out = [];
  for (const s of lista) {
    const simbolo = limpiar(s.symbol).toUpperCase();
    if (!simboloOk(simbolo)) continue;
    const key = simbolo + '|' + limpiar(s.exchange);
    if (vistos.has(key)) continue;
    vistos.add(key);
    out.push({ simbolo, nombre: limpiar(s.description), bolsa: limpiar(s.exchange), moneda: limpiar(s.currency_code) });
    if (out.length >= 8) break;
  }
  return out;
}

// Yahoo Finance (respaldo): solo quoteType EQUITY (descarta ETF, índices, fondos, cripto, divisas, futuros)
function normalizarYahoo(resp) {
  const lista = (resp && Array.isArray(resp.quotes)) ? resp.quotes : [];
  const out = [];
  for (const q of lista) {
    if (!q || q.quoteType !== 'EQUITY') continue;
    const simbolo = limpiar(q.symbol).toUpperCase();
    if (!simboloOk(simbolo)) continue;
    out.push({ simbolo, nombre: limpiar(q.shortname || q.longname), bolsa: limpiar(q.exchDisp || q.exchange), moneda: '' });
    if (out.length >= 8) break;
  }
  return out;
}

async function buscarTV(q) {
  const url = 'https://symbol-search.tradingview.com/symbol_search/v3/?' + new URLSearchParams({
    text: q, hl: '0', exchange: '', lang: 'es', search_type: 'stock', start: '0', domain: 'production'
  });
  return normalizarTV(await fetchJson(url, { Origin: 'https://www.tradingview.com', Referer: 'https://www.tradingview.com/' }));
}

async function buscarYahoo(q) {
  const url = 'https://query2.finance.yahoo.com/v1/finance/search?' + new URLSearchParams({
    q, quotesCount: '12', newsCount: '0', listsCount: '0', lang: 'es-US'
  });
  return normalizarYahoo(await fetchJson(url));
}

const cacheBusq = new Map();
async function buscarAcciones(q) {
  const key = q.toLowerCase();
  const hit = cacheBusq.get(key);
  if (hit && Date.now() - hit.t < CACHE_MS) return hit.data;
  let items = [], fuente = 'TradingView', errores = [];
  try { items = await buscarTV(q); } catch (e) { errores.push('TV: ' + e.message); }
  if (!items.length) {
    try { items = await buscarYahoo(q); fuente = 'Yahoo Finance'; } catch (e) { errores.push('Yahoo: ' + e.message); }
  }
  if (!items.length && errores.length === 2) throw new Error(errores.join(' | '));
  const data = { fuente, items };
  if (cacheBusq.size > 500) cacheBusq.clear();
  cacheBusq.set(key, { t: Date.now(), data });
  return data;
}

const limites = new Map();
function excedeLimite(uid) {
  const now = Date.now();
  const e = limites.get(uid) || { t: now, n: 0 };
  if (now - e.t > 60000) { e.t = now; e.n = 0; }
  e.n++;
  limites.set(uid, e);
  return e.n > 90;
}

// ---------- Rutas ----------
function registrarPortafolios(app, requireAuth, pool, wrap) {
  // Las tablas se crean/actualizan solas al arrancar el servidor.
  (async () => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS portafolios (
        id                SERIAL PRIMARY KEY,
        usuario_id        INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
        motivo            TEXT NOT NULL,
        periodo           VARCHAR(10) NOT NULL,
        riesgo_por_accion SMALLINT NOT NULL,
        creado_en         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        actualizado_en    TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`);
    await pool.query(`ALTER TABLE portafolios ADD COLUMN IF NOT EXISTS modo VARCHAR(4)`);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS portafolio_activos (
        id            SERIAL PRIMARY KEY,
        portafolio_id INTEGER NOT NULL REFERENCES portafolios(id) ON DELETE CASCADE,
        simbolo       VARCHAR(15) NOT NULL,
        nombre        TEXT,
        bolsa         VARCHAR(30),
        moneda        VARCHAR(8),
        agregado_en   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (portafolio_id, simbolo)
      )`);
  })().catch((e) => console.error('Esquema portafolios:', e.message));

  const idParam = (req) => { const id = Number(req.params.id); return Number.isInteger(id) && id > 0 ? id : null; };
  const esMio = async (id, uid) => (await pool.query(`SELECT 1 FROM portafolios WHERE id=$1 AND usuario_id=$2`, [id, uid])).rows.length > 0;

  // Crear portafolio (paso 1: motivo, periodo, riesgo)
  app.post('/api/portafolios', requireAuth, wrap(async (req, res) => {
    const v = validar(req.body);
    if (v.error) return res.status(400).json({ error: v.error });
    const r = await pool.query(
      `INSERT INTO portafolios(usuario_id, motivo, periodo, riesgo_por_accion) VALUES($1,$2,$3,$4) RETURNING id`,
      [req.user.id, v.motivo, v.periodo, v.riesgo]);
    res.status(201).json({ ok: true, id: r.rows[0].id });
  }));

  // Editar paso 1
  app.put('/api/portafolios/:id', requireAuth, wrap(async (req, res) => {
    const id = idParam(req);
    if (!id) return res.status(400).json({ error: 'Portafolio inválido.' });
    const v = validar(req.body);
    if (v.error) return res.status(400).json({ error: v.error });
    const r = await pool.query(
      `UPDATE portafolios SET motivo=$1, periodo=$2, riesgo_por_accion=$3, actualizado_en=NOW() WHERE id=$4 AND usuario_id=$5 RETURNING id`,
      [v.motivo, v.periodo, v.riesgo, id, req.user.id]);
    if (!r.rows.length) return res.status(404).json({ error: 'Portafolio no encontrado.' });
    res.json({ ok: true, id });
  }));

  // Guardar el modo elegido (A1 = IA, B1 = ya tengo activos)
  app.put('/api/portafolios/:id/modo', requireAuth, wrap(async (req, res) => {
    const id = idParam(req);
    const modo = String((req.body || {}).modo || '');
    if (!id || !MODOS.includes(modo)) return res.status(400).json({ error: 'Modo inválido.' });
    const r = await pool.query(
      `UPDATE portafolios SET modo=$1, actualizado_en=NOW() WHERE id=$2 AND usuario_id=$3 RETURNING id`, [modo, id, req.user.id]);
    if (!r.rows.length) return res.status(404).json({ error: 'Portafolio no encontrado.' });
    res.json({ ok: true, id, modo });
  }));

  // Guardar la lista de activos (reemplaza la lista completa)
  app.put('/api/portafolios/:id/activos', requireAuth, wrap(async (req, res) => {
    const id = idParam(req);
    if (!id) return res.status(400).json({ error: 'Portafolio inválido.' });
    const v = validarActivos((req.body || {}).activos);
    if (v.error) return res.status(400).json({ error: v.error });
    if (!(await esMio(id, req.user.id))) return res.status(404).json({ error: 'Portafolio no encontrado.' });
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(`DELETE FROM portafolio_activos WHERE portafolio_id=$1`, [id]);
      for (const a of v.activos) {
        await client.query(
          `INSERT INTO portafolio_activos(portafolio_id, simbolo, nombre, bolsa, moneda) VALUES($1,$2,$3,$4,$5)`,
          [id, a.simbolo, a.nombre, a.bolsa, a.moneda]);
      }
      await client.query(`UPDATE portafolios SET actualizado_en=NOW() WHERE id=$1`, [id]);
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; }
    finally { client.release(); }
    res.json({ ok: true, id, total: v.activos.length });
  }));

  // Contexto completo de un portafolio (esto es lo que más adelante se enviará a la IA)
  app.get('/api/portafolios/:id', requireAuth, wrap(async (req, res) => {
    const id = idParam(req);
    if (!id) return res.status(400).json({ error: 'Portafolio inválido.' });
    const p = (await pool.query(
      `SELECT id, motivo, periodo, riesgo_por_accion AS riesgo, modo, creado_en, actualizado_en FROM portafolios WHERE id=$1 AND usuario_id=$2`,
      [id, req.user.id])).rows[0];
    if (!p) return res.status(404).json({ error: 'Portafolio no encontrado.' });
    const activos = (await pool.query(
      `SELECT simbolo, nombre, bolsa, moneda FROM portafolio_activos WHERE portafolio_id=$1 ORDER BY agregado_en`, [id])).rows;
    res.json({ portafolio: p, activos });
  }));

  app.get('/api/portafolios', requireAuth, wrap(async (req, res) => {
    const r = await pool.query(
      `SELECT id, motivo, periodo, riesgo_por_accion AS riesgo, modo, creado_en FROM portafolios WHERE usuario_id=$1 ORDER BY creado_en DESC`,
      [req.user.id]);
    res.json({ portafolios: r.rows });
  }));

  // Buscador con autocompletado (solo acciones)
  app.get('/api/activos/buscar', requireAuth, async (req, res) => {
    const q = String(req.query.q || '').trim().slice(0, 40);
    if (!q) return res.json({ fuente: null, items: [] });
    if (excedeLimite(req.user.id)) return res.status(429).json({ error: 'Demasiadas búsquedas. Espera un momento.' });
    try { res.set('Cache-Control', 'no-store'); res.json(await buscarAcciones(q)); }
    catch (e) { console.error('Búsqueda de acciones:', e.message); res.status(502).json({ error: 'No se pudo buscar acciones ahora.' }); }
  });
}

module.exports = { registrarPortafolios, validar, validarActivos, normalizarTV, normalizarYahoo };

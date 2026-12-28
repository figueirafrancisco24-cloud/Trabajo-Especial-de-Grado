'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');

const { DATA_LOCAL_DIR } = require('../../config/paths');
const CARPETA = DATA_LOCAL_DIR;
const VIGENCIA_MS = 24 * 60 * 60 * 1000;
const PAUSA_ERROR_MS = 15 * 60 * 1000;

const pendientes = new Map();
const errores = new Map();

const DEFINICIONES = [
  { id: 'ema200', funcion: 'EMA', periodo: 200 },
  { id: 'ema50', funcion: 'EMA', periodo: 50 },
  { id: 'ema20', funcion: 'EMA', periodo: 20 },
  { id: 'rsi14', funcion: 'RSI', periodo: 14 }
];

function fechaValida(valor) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;

  const fecha = new Date(valor + 'T00:00:00Z');

  return !Number.isNaN(fecha.getTime())
    && fecha.toISOString().slice(0, 10) === valor;
}

function valorValido(valor, funcion) {
  return Number.isFinite(valor) && (
    funcion === 'RSI'
      ? valor >= 0 && valor <= 100
      : valor > 0
  );
}

async function descargarIndicador(ticker, definicion) {
  const clave = process.env.ALPHAVANTAGE_API_KEY?.trim();

  if (!clave) {
    throw new Error('Falta ALPHAVANTAGE_API_KEY.');
  }

  const url = new URL('https://www.alphavantage.co/query');

  for (const [nombre, valor] of Object.entries({
    function: definicion.funcion,
    symbol: ticker,
    interval: 'daily',
    time_period: definicion.periodo,
    series_type: 'close',
    apikey: clave
  })) {
    url.searchParams.set(nombre, String(valor));
  }

  const controlador = new AbortController();
  const timeout = setTimeout(() => controlador.abort(), 30000);

  try {
    const respuesta = await fetch(url, {
      signal: controlador.signal,
      headers: { Accept: 'application/json' }
    });

    if (!respuesta.ok) {
      throw new Error(`Alpha Vantage respondió HTTP ${respuesta.status}.`);
    }

    const datos = await respuesta.json();

    const campoAviso = ['Note', 'Information', 'Error Message']
  .find(campo => datos?.[campo]);

  if (campoAviso) {
    let detalle = String(datos[campoAviso]);

    for (const nombre of [
      'ALPHAVANTAGE_API_KEY',
      'FINNHUB_API_KEY',
      'GEMINI_API_KEY',
      'DATABASE_URL',
      'JWT_SECRET'
    ]) {
      const secreto = process.env[nombre];

      if (secreto) {
        detalle = detalle.split(secreto).join('[SECRETO_OCULTO]');
      }
    }

    detalle = detalle
      .replace(
        /(?:https?|postgres|postgresql):\/\/\S+/gi,
        '[URL_OCULTA]'
      )
      .replace(
        /((?:api[_ -]?key|token|secret)\s*[:=]\s*)[^\s,;]+/gi,
        '$1[SECRETO_OCULTO]'
      )
      .replace(/[\r\n\t]+/g, ' ')
      .slice(0, 450);

    console.warn('[A1 aviso técnico]', JSON.stringify({
      ticker,
      indicador: definicion.id,
      campo: campoAviso,
      detalle
    }));

    throw new Error(
      `Alpha Vantage devolvió ${campoAviso} al consultar `
      + `${definicion.id}. Revisa el diagnóstico del servidor.`
    );
  }

    const originales = datos[
      `Technical Analysis: ${definicion.funcion}`
    ];

    if (
      !originales ||
      typeof originales !== 'object' ||
      Array.isArray(originales)
    ) {
      throw new Error(`No se recibió ${definicion.id}.`);
    }

    const serie = {};

    for (const [fecha, fila] of Object.entries(originales)) {
      const original = fila?.[definicion.funcion];

      if (
        !fechaValida(fecha) ||
        original === null ||
        original === undefined ||
        String(original).trim() === ''
      ) continue;

      const valor = Number(original);

      if (valorValido(valor, definicion.funcion)) {
        serie[fecha] = valor;
      }
    }

    if (!Object.keys(serie).length) {
      throw new Error(`No hay observaciones válidas de ${definicion.id}.`);
    }

    return serie;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('Tiempo de espera agotado al consultar indicadores.');
    }

    if (error instanceof TypeError) {
      throw new Error('No se pudo conectar con el proveedor de indicadores.');
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function sincronizar(ticker, series, hoy = new Date()) {
  const fechaActual = hoy.toISOString().slice(0, 10);

  // Política conservadora: no utilizar observaciones del día actual.
  const comunes = Object.keys(series.ema200)
    .filter(fecha =>
      fecha < fechaActual &&
      DEFINICIONES.every(definicion =>
        Object.hasOwn(series[definicion.id], fecha)
      )
    )
    .sort();

  const fecha = comunes[comunes.length - 1];

  if (!fecha) {
    throw new Error('No hay una fecha común válida entre los indicadores.');
  }

  const indicadores = {};

  for (const definicion of DEFINICIONES) {
    indicadores[definicion.id] = {
      valor: series[definicion.id][fecha],
      fecha,
      intervalo: 'daily',
      serieSolicitada: 'close',
      periodo: definicion.periodo,
      fuente: 'Alpha Vantage',
      calculadoPor: 'Proveedor'
    };
  }

  return {
    ticker,
    fechaAnalisis: fecha,
    consultadoEn: hoy.toISOString(),
    indicadores,
    criterio:
      'Última fecha común anterior al día actual; '
      + 'no se utiliza la sesión actual.',
    limitaciones: [
      'La fecha del análisis puede ser anterior a la cotización visible.',
      'No se confirma aquí la compatibilidad de ajustes con otras fuentes.',
      'No comparar directamente con una cotización de otra fecha '
        + 'para determinar distancias de entrada.'
    ]
  };
}

function cacheValida(datos, ticker) {
  if (
    datos?.ticker !== ticker ||
    !fechaValida(datos.fechaAnalisis || '')
  ) return false;

  const edad = Date.now() - Date.parse(datos.consultadoEn);

  if (!Number.isFinite(edad) || edad < 0 || edad >= VIGENCIA_MS) {
    return false;
  }

  return DEFINICIONES.every(definicion => {
    const item = datos.indicadores?.[definicion.id];

    return item?.fecha === datos.fechaAnalisis
      && item.intervalo === 'daily'
      && valorValido(item.valor, definicion.funcion);
  });
}

async function cargar(ticker) {
  const archivo = path.join(
    CARPETA,
    `${ticker}-indicadores.json`
  );

  try {
    const local = JSON.parse(await fs.readFile(archivo, 'utf8'));

    if (cacheValida(local, ticker)) {
      return { ...local, desdeCache: true };
    }
  } catch {
    // Una copia ausente o inválida no se utilizará para el análisis.
  }

  const fallo = errores.get(ticker);

  if (fallo && Date.now() - fallo < PAUSA_ERROR_MS) {
    throw new Error(
      'La consulta de indicadores falló recientemente. '
      + 'Espera unos minutos antes de repetirla.'
    );
  }

  try {
    const series = {};

    for (let i = 0; i < DEFINICIONES.length; i++) {
      const definicion = DEFINICIONES[i];

      series[definicion.id] = await descargarIndicador(
        ticker,
        definicion
      );

      if (i < DEFINICIONES.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 15000));
      }
    }

    const resultado = sincronizar(ticker, series);

    await fs.mkdir(CARPETA, { recursive: true });

    const temporal = archivo + '.tmp';

    await fs.writeFile(
      temporal,
      JSON.stringify(resultado, null, 2),
      'utf8'
    );

    await fs.rename(temporal, archivo);

    errores.delete(ticker);

    return { ...resultado, desdeCache: false };
  } catch (error) {
    if (errores.size >= 200) {
      errores.delete(errores.keys().next().value);
    }

    errores.set(ticker, Date.now());
    throw error;
  }
}

async function obtenerIndicadoresSincronizados(valor) {
  const ticker = String(valor || '').trim().toUpperCase();

  if (!/^[A-Z][A-Z0-9.-]{0,14}$/.test(ticker)) {
    throw new Error('Ticker inválido.');
  }

  if (!pendientes.has(ticker)) {
    const tarea = cargar(ticker).finally(() => {
      pendientes.delete(ticker);
    });

    pendientes.set(ticker, tarea);
  }

  return pendientes.get(ticker);
}

module.exports = {
  obtenerIndicadoresSincronizados,
  sincronizar
};
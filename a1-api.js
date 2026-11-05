'use strict';
  // LUMEN_SIMULACION_SWITCH_V1
  const SIMULACION_ACTIVA = false;

const express = require('express');
const rateLimit = require('express-rate-limit');

const {
  obtenerEmpresa,
  obtenerCotizacion,
  obtenerMetricas,
  buscarEmpresas
} = require('./finnhub-client');

const {
  registrarEvidenciasA1
} = require('./a1-evidencias-api');

const {
  normalizarFundamentales
} = require('./a1-fundamentales');

const {
  simularInversion
} = require('./a1-simulacion');

const {
  obtenerHistoricoConCache
} = require('./a1-historico-cache');

function registrarA1(app, requireAuth, pool) {
  const router = express.Router();

  const cache = new Map();
  const pendientes = new Map();
  const CACHE_MS = 60 * 1000;
  const MAX_CACHE = 100;

  router.use(requireAuth);

  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  router.use(rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    keyGenerator: req => String(req.user.id),
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Demasiadas consultas A1. Espera un minuto.'
    }
  }));

  async function conCache(clave, cargar) {
    const anterior = cache.get(clave);

    if (anterior && Date.now() - anterior.fecha < CACHE_MS) {
      return { ...anterior.datos, desdeCache: true };
    }

    if (!pendientes.has(clave)) {
      const tarea = Promise.resolve()
        .then(cargar)
        .then(datos => {
          if (cache.size >= MAX_CACHE && !cache.has(clave)) {
            cache.delete(cache.keys().next().value);
          }

          cache.set(clave, {
            fecha: Date.now(),
            datos
          });

          return datos;
        })
        .finally(() => pendientes.delete(clave));

      pendientes.set(clave, tarea);
    }

    const datos = await pendientes.get(clave);
    return { ...datos, desdeCache: false };
  }

  router.get('/buscar', async (req, res) => {
    const consulta = typeof req.query.q === 'string'
      ? req.query.q.trim()
      : '';

    if (consulta.length < 2 || consulta.length > 80) {
      return res.status(400).json({
        error: 'Escribe entre 2 y 80 caracteres.'
      });
    }

    if (!process.env.FINNHUB_API_KEY?.trim()) {
      return res.status(503).json({
        error: 'El servicio de datos A1 no está configurado.'
      });
    }

    try {
      const datos = await conCache(
        'buscar:' + consulta.toLowerCase(),
        () => buscarEmpresas(consulta)
      );

      res.json(datos);
    } catch {
      console.error('[A1 búsqueda] No se pudo consultar al proveedor.');

      res.status(502).json({
        error: 'No se pudo completar la búsqueda.'
      });
    }
  });

  router.get('/empresa/:ticker', async (req, res) => {
    const ticker = String(req.params.ticker || '')
      .trim()
      .toUpperCase();

    if (!/^[A-Z][A-Z0-9.-]{0,14}$/.test(ticker)) {
      return res.status(400).json({
        error: 'Ticker inválido.'
      });
    }

    if (!process.env.FINNHUB_API_KEY?.trim()) {
      return res.status(503).json({
        error: 'El servicio de datos A1 no está configurado.'
      });
    }

    try {
      const datos = await conCache('empresa:' + ticker, async () => {
        const empresa = await obtenerEmpresa(ticker);
        const cotizacion = await obtenerCotizacion(ticker);

        let metricas = null;
        const advertencias = [];

        try {
          const resultado = await obtenerMetricas(ticker);

          metricas = {
            valoresOriginales: resultado.metricas,
            consultadoEn: resultado.consultadoEn
          };
        } catch {
          advertencias.push(
            'No se pudieron obtener las métricas financieras. '
            + 'La ficha está incompleta.'
          );
        }

        return {
          tipo: 'datos_de_empresa',
          empresa,
          cotizacion,
          metricas,
          fundamentales: normalizarFundamentales(
            metricas?.valoresOriginales,
            {
              moneda: empresa.moneda,
              consultadoEn: metricas?.consultadoEn
            }
          ),
          advertencias,
          capacidades: {
            perfil: true,
            cotizacion: true,
            metricas: metricas !== null,
            historico36Meses: false,
            indicadoresTecnicos: false,
            compatibilidad: false,
            distribucionCalculada: false
          },
          permitirAsignacionCapital: false,
          aviso:
            'Datos de referencia. No constituyen una recomendación '
            + 'ni una evaluación de compatibilidad con el portafolio.',
          obtenidoEn: new Date().toISOString()
        };
      });

      res.json(datos);
    } catch {
      console.error(`[A1 ficha ${ticker}] No se pudo cargar la ficha.`);

      res.status(502).json({
        error: 'No se pudo cargar una ficha válida.'
      });
    }
  });

  router.get('/portafolios/:id/contexto', async (req, res) => {
    if (!/^[1-9]\d*$/.test(req.params.id)) {
      return res.status(400).json({
        error: 'Portafolio inválido.'
      });
    }

    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id > 2147483647) {
      return res.status(400).json({
        error: 'Portafolio inválido.'
      });
    }

    try {
      const resultado = await pool.query(
        `SELECT id, motivo, periodo, riesgo_por_accion, modo
         FROM portafolios
         WHERE id = $1 AND usuario_id = $2`,
        [id, req.user.id]
      );

      const portafolio = resultado.rows[0];

      if (!portafolio) {
        return res.status(404).json({
          error: 'Portafolio no encontrado.'
        });
      }

      if (portafolio.modo !== 'A1') {
        return res.status(409).json({
          error: 'El portafolio no está configurado en modo A1.'
        });
      }

      res.json({
        portafolioId: portafolio.id,
        origen: 'postgresql',
        perfilObjetivo: 'moderado',
        perfil: {
          proposito: portafolio.motivo,
          horizonte: portafolio.periodo,
          toleranciaPorAccion: portafolio.riesgo_por_accion,
          unidadTolerancia: 'porcentaje',
          baseTolerancia: 'precio_de_entrada_por_accion'
        },
        presupuestoCentavos: null,
        evaluacionDeIdoneidadCompleta: false,
        enviadoAProveedorIA: false,
        permitirAsignacionCapital: false
      });
    } catch {
      console.error('[A1 contexto] No se pudo consultar el portafolio.');

      res.status(500).json({
        error: 'No se pudo cargar el contexto del portafolio.'
      });
    }
  });

    router.get('/simulacion/:ticker', async (req, res) => {
    if (!SIMULACION_ACTIVA) {
      return res.status(503).json({
        simulacionSuspendida: true,
        error: 'La simulación histórica está suspendida temporalmente. El análisis A1 sigue disponible.'
      });
    }

    const ticker = String(req.params.ticker || '')
      .trim()
      .toUpperCase();

    const anios = typeof req.query.anios === 'string'
      ? Number(req.query.anios)
      : NaN;

    const montoCentavos = typeof req.query.centavos === 'string'
      ? Number(req.query.centavos)
      : NaN;

    if (
      !/^[A-Z][A-Z0-9.-]{0,14}$/.test(ticker) ||
      ![1,2, 3].includes(anios) ||
      !Number.isSafeInteger(montoCentavos) ||
      montoCentavos <= 0 ||
      montoCentavos > 10000000000
    ) {
      return res.status(400).json({
        error:
          'Revisa el ticker, el periodo de uno, dos o tres años '
          + 'y el monto expresado en centavos.'
      });
    }

    if (!process.env.FINNHUB_API_KEY?.trim()) {
      return res.status(503).json({
        error: 'El servicio de datos de empresa no está configurado.'
      });
    }

    try {
      const datosEmpresa = await conCache(
        'perfil-simulacion:' + ticker,
        async () => ({
          empresa: await obtenerEmpresa(ticker)
        })
      );

      if (datosEmpresa.empresa.moneda !== 'USD') {
        return res.status(422).json({
          error:
            'Esta versión solo permite simular empresas '
            + 'identificadas en USD.'
        });
      }

      const carga = await obtenerHistoricoConCache(ticker);

      const resultado = simularInversion({
        historico: carga.historico,
        montoCentavos,
        anios
      });

      if (
        !Array.isArray(resultado.puntos) ||
        resultado.puntos.length < 2 ||
        !Number.isFinite(resultado.valorFinal) ||
        !Number.isFinite(resultado.ganancia) ||
        !Number.isFinite(resultado.rendimientoPorcentual)
      ) {
        throw new Error('Resultado de simulación inválido.');
      }

      res.json({
        ...resultado,
        moneda: 'USD',
        historicoReutilizado: carga.reutilizado,
        actualizacionFallida: carga.actualizacionFallida,
        advertenciaHistorico: carga.advertencia,
        permitirAsignacionCapital: false,
        representaCompraReal: false
      });
    } catch {
      console.error(
        `[A1 simulación ${ticker}] No se pudo completar la simulación.`
      );

      res.status(502).json({
        error:
          'No se pudo completar la simulación. '
          + 'Puede faltar histórico suficiente o existir un problema '
          + 'de acceso, cuota o disponibilidad del proveedor.'
      });
    }
  });

  registrarEvidenciasA1(router, pool);
  app.use('/api/a1', router);
}

module.exports = { registrarA1 };
'use strict';

function errorDatos(mensaje) {
  const error = new Error(mensaje);
  error.status = 422;
  error.codigo = 'HISTORICO_INSUFICIENTE_O_INVALIDO';
  return error;
}

async function simularDesdeBD({
  pool,
  ticker,
  montoCentavos,
  anios,
  hoy = new Date()
}) {
  if (
    !/^[A-Z][A-Z0-9.-]{0,14}$/.test(ticker) ||
    ![1, 2, 3].includes(anios) ||
    !Number.isSafeInteger(montoCentavos) ||
    montoCentavos <= 0 ||
    montoCentavos > 10000000000
  ) {
    const error = new Error('Parámetros de simulación inválidos.');
    error.status = 400;
    throw error;
  }

  const mesActual = hoy.toISOString().slice(0, 7) + '-01';
  const cantidad = anios * 12 + 1;

  const consulta = await pool.query(`
    SELECT
      fecha::TEXT AS fecha,
      mes::TEXT AS mes,
      precio_cierre::TEXT AS precio,
      moneda,
      fuente,
      ajuste
    FROM public.simulacion_precios_mensuales
    WHERE ticker = $1
      AND validado = TRUE
      AND moneda = 'USD'
      AND mes < $2::DATE
    ORDER BY mes DESC
    LIMIT $3
  `, [ticker, mesActual, cantidad]);

  const filas = consulta.rows.reverse();

  if (filas.length !== cantidad) {
    throw errorDatos(
      `Se requieren ${cantidad} cierres mensuales validados `
      + `para simular ${anios} año(s). Disponibles: ${filas.length}.`
    );
  }

  const ajustes = new Set(filas.map(fila => fila.ajuste));
  const fuentes = new Set(filas.map(fila => fila.fuente));

  if (
    ajustes.size !== 1 ||
    !['splits', 'splits_y_dividendos'].includes(filas[0].ajuste)
  ) {
    throw errorDatos(
      'La serie debe tener un ajuste homogéneo y confirmado '
      + 'por splits, o por splits y dividendos.'
    );
  }

  if (fuentes.size !== 1) {
    throw errorDatos(
      'La serie mezcla fuentes. Debe normalizarse antes de simular.'
    );
  }

  let anterior = null;

  const barras = filas.map(fila => {
    const [anio, mes] = fila.mes.slice(0, 7).split('-').map(Number);
    const indice = anio * 12 + mes - 1;
    const precio = Number(fila.precio);

    if (anterior !== null && indice !== anterior + 1) {
      throw errorDatos(
        `Hay meses faltantes o duplicados cerca de ${fila.fecha}.`
      );
    }

    if (!Number.isFinite(precio) || precio <= 0) {
      throw errorDatos(`Precio inválido en ${fila.fecha}.`);
    }

    anterior = indice;

    return {
      fecha: fila.fecha,
      cierreAjustado: precio
    };
  });

  const capitalInicial = montoCentavos / 100;
  const precioInicial = barras[0].cierreAjustado;

  const puntos = barras.map(barra => {
    const factor = barra.cierreAjustado / precioInicial;

    return {
      fecha: barra.fecha,
      cierreAjustado: barra.cierreAjustado,
      valor: capitalInicial * factor,
      rendimientoPorcentual: (factor - 1) * 100
    };
  });

  const final = puntos[puntos.length - 1];

  if (!puntos.every(punto =>
    Number.isFinite(punto.valor) &&
    Number.isFinite(punto.rendimientoPorcentual)
  )) {
    throw errorDatos('El cálculo produjo valores fuera de rango.');
  }

  const ajuste = filas[0].ajuste;

  return {
    ticker,
    fuente: 'PostgreSQL local',
    fuenteDatos: filas[0].fuente,
    ajuste,
    moneda: 'USD',
    generadoEn: hoy.toISOString(),
    anios,
    desde: puntos[0].fecha,
    hasta: final.fecha,
    capitalInicial,
    valorFinal: final.valor,
    ganancia: final.valor - capitalInicial,
    rendimientoPorcentual: final.rendimientoPorcentual,
    puntos,
    historicoReutilizado: true,
    actualizacionFallida: false,
    advertenciaHistorico:
      `La simulación finaliza el ${final.fecha}; no es una cotización actual.`,
    permitirAsignacionCapital: false,
    representaCompraReal: false,
    metodologia:
      'Capital inicial multiplicado por la razón entre el precio '
      + 'ajustado de cada mes y el precio ajustado inicial.',
    limitaciones: [
      'Escenario retrospectivo, no predicción.',
      'Se permiten fracciones de acciones.',
      'Se excluye el mes actual incompleto.',
      'No se muestran movimientos intramensuales.',
      'No se descuentan comisiones ni impuestos.',
      ajuste === 'splits'
        ? 'Rendimiento del precio ajustado por splits; excluye dividendos.'
        : 'Se utiliza la serie ajustada por splits y dividendos del proveedor.',
      'No representa una recomendación ni una compra real.'
    ]
  };
}

module.exports = { simularDesdeBD };

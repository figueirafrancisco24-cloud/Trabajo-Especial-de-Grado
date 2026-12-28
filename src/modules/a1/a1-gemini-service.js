'use strict';

const {
  ESQUEMA,
  INSTRUCCIONES,
  solicitarGemini,
  validarRespuesta
} = require('../../clients/gemini-client');

const {
  construirEsquemaDecision,
  INSTRUCCIONES_DECISION,
  separarYValidarFiltros,
  decidirEntrada
} = require('./a1-decision-entrada');

const {
  prepararAnalisis
} = require('./a1-preparacion-ia');

const {
  auditarAnalisis
} = require('./a1-auditoria-service');

function prepararSolicitudIA({
  paquete,
  incluirProposito = false
}) {
  // Se recalcula: no se confía en una preparación anterior.
  const preparacion = prepararAnalisis(paquete);
  const contexto = preparacion.contextoEntrada;
  const perfilGuardado = paquete.contextoPortafolio;

  const idsPermitidos = new Set(
    preparacion.idsEvidenciasUtilizables
  );

  const evidencias = structuredClone(
    paquete.evidencias.filter(
      item => idsPermitidos.has(item.id)
    )
  );

  if (evidencias.some(item => item.id === 'entrada_hipotetica_01')) {
    throw new Error('El paquete ya contiene una entrada hipotética.');
  }

  evidencias.push({
    id: 'entrada_hipotetica_01',
    tipo: 'calculo_del_sistema',
    ticker: paquete.empresa.ticker,
    calculadoEn: preparacion.preparadoEn,
    datos: structuredClone(contexto),
    evidenciasOrigen: ['cotizacion_01'],
    limitacion:
      'Entrada hipotética. No representa una compra, '
      + 'una orden stop ni una garantía de pérdida máxima.'
  });

  const faltantes = structuredClone(paquete.faltantes);

  if (
    !contexto.lecturaTecnica.utilizable &&
    !faltantes.some(
      item => item.bloque === 'lectura_tecnica_utilizable'
    )
  ) {
    faltantes.push({
      bloque: 'lectura_tecnica_utilizable',
      motivo:
        'No hay cuatro indicadores sincronizados y suficientemente '
        + 'recientes para esta lectura.'
    });
  }

  if (!faltantes.some(
    item => item.bloque === 'valoracion_relativa'
  )) {
    faltantes.push({
      bloque: 'valoracion_relativa',
      motivo:
        'No se han incorporado comparables o referencias históricas '
        + 'para interpretar la valoración.'
    });
  }

  if (
    incluirProposito &&
    (
      typeof perfilGuardado.proposito !== 'string' ||
      perfilGuardado.proposito.length > 500
    )
  ) {
    throw new Error('El propósito no es válido para esta solicitud.');
  }

  const perfilUsuario = {
    tipo: 'formulario_guardado',
    perfilObjetivo: 'moderado',
    horizonte: perfilGuardado.horizonte,
    toleranciaPorAccion: perfilGuardado.toleranciaPorAccion,
    unidadTolerancia: 'porcentaje',
    evaluacionDeIdoneidadCompleta: false,
    propositoIncluido: incluirProposito
  };

  if (incluirProposito) {
    perfilUsuario.proposito = perfilGuardado.proposito;
  }

  const advertencias = (paquete.advertencias || []).filter(
    texto =>
      !texto.startsWith(
        'No se ha incorporado todavía un precio de entrada hipotético'
      )
  );

  // Se seleccionan expresamente los campos enviados al proveedor.
  // No se incluye contextoPortafolio, IDs de usuario o credenciales.
  const paqueteParaIA = {
    version: paquete.version,
    generadoEn: paquete.generadoEn,
    empresa: structuredClone(paquete.empresa),
    coberturaTecnica: contexto.lecturaTecnica.utilizable
      ? structuredClone(paquete.coberturaTecnica)
      : null,
    coberturaNoticias: structuredClone(paquete.coberturaNoticias),
    evidencias,
    faltantes,
    contextoEntrada: contexto,
    restriccionesInterpretacion: {
      cotizacionIncluida: true,
      esperarIndicadoresDelDiaActual: false,
      comparacionNumericaPrecioMediasCertificada: false,
      afirmarCruceActualPermitido: false,
      permitirAsignacionCapital: false
    },
    advertencias: [
      ...advertencias,
      ...contexto.advertencias
    ]
  };

  const contenido = JSON.stringify({
    perfilUsuario,
    paquete: paqueteParaIA
  });

  if (Buffer.byteLength(contenido, 'utf8') > 200000) {
    throw new Error('El paquete excede el tamaño permitido.');
  }

  return {
    contenido,
    paqueteParaIA,
    contextoEntrada: contexto,
    propositoIncluido: incluirProposito
  };
}

async function analizarConGemini({
  paquete,
  consentimientoIA,
  incluirProposito = false
}) {
  if (consentimientoIA !== true) {
    throw new Error('Se necesita autorización explícita para consultar Gemini.');
  }

  const clave = process.env.GEMINI_API_KEY?.trim();
  const modelo = process.env.GEMINI_MODEL?.trim()
    .replace(/^models\//, '');

  if (!clave || !modelo) {
    throw new Error('Faltan GEMINI_API_KEY o GEMINI_MODEL.');
  }

  if (!/^[a-zA-Z0-9._-]+$/.test(modelo)) {
    throw new Error('Identificador de modelo inválido.');
  }

  const solicitud = prepararSolicitudIA({
    paquete,
    incluirProposito
  });

  const tieneMetricas = solicitud.paqueteParaIA.evidencias.some(
    item => item.tipo === 'metrica_financiera'
  );

  const tieneLecturaTecnica =
    solicitud.contextoEntrada.lecturaTecnica.utilizable;

  if (!tieneMetricas || !tieneLecturaTecnica) {
    const bloques = [];

    if (!tieneMetricas) {
      bloques.push('métricas financieras');
    }

    if (!tieneLecturaTecnica) {
      bloques.push('indicadores técnicos utilizables');
    }

    throw new Error(
      'No se consultó Gemini porque no se pudieron completar: '
      + bloques.join(' e ')
      + '. Esto no es una evaluación negativa de la empresa. '
      + 'Revisa el diagnóstico de proveedores antes de repetir.'
    );
  }


  const fraseAnterior =
    'El perfil de esta prueba es ficticio e incompleto.';

  if (!INSTRUCCIONES.includes(fraseAnterior)) {
    throw new Error(
      'Las instrucciones del cliente cambiaron. '
      + 'Revisa la adaptación del perfil antes de continuar.'
    );
  }

  const instrucciones = INSTRUCCIONES
    .replace(
      fraseAnterior,
      'El perfil procede del formulario guardado del usuario, '
      + 'pero no es una evaluación completa de idoneidad.'
    )
    .replace(
      'REGLAS ADICIONALES DE LA VERSION 1.1:',
      'REGLAS ADICIONALES DE LA VERSION 1.2:'
    )
    + '\nEl propósito puede estar omitido por privacidad. '
    + 'No lo inventes ni solicites datos personales. '
    + 'Si falta una lectura técnica utilizable, '
    + 'lecturaTecnica debe ser insuficiente.';

  const controlador = new AbortController();
  const timeout = setTimeout(() => controlador.abort(), 120000);

  try {
    const respuesta = await solicitarGemini(
      'https://generativelanguage.googleapis.com/v1beta/models/'
      + encodeURIComponent(modelo)
      + ':generateContent',
      {
        method: 'POST',
        signal: controlador.signal,
        headers: {
          'x-goog-api-key': clave,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
           systemInstruction: {
            parts: [{
                text: instrucciones + '\n' + INSTRUCCIONES_DECISION
            }]
            },
          contents: [{
            role: 'user',
            parts: [{ text: solicitud.contenido }]
          }],
          generationConfig: {
            maxOutputTokens: 8192,
            responseMimeType: 'application/json',
            responseJsonSchema: construirEsquemaDecision(ESQUEMA)
          }
        })
      }
    );

    const datos = await respuesta.json().catch(() => null);

    if (!respuesta.ok) {
      // No se registra el mensaje del proveedor ni la clave.
      throw new Error(`Gemini respondió HTTP ${respuesta.status}.`);
    }

    const candidato = datos?.candidates?.[0];

    if (!candidato || candidato.finishReason !== 'STOP') {
      throw new Error('La generación fue bloqueada o quedó incompleta.');
    }

    const texto = (candidato.content?.parts || [])
      .filter(parte =>
        !parte.thought && typeof parte.text === 'string'
      )
      .map(parte => parte.text)
      .join('');

    let respuestaModelo;

    try {
    respuestaModelo = JSON.parse(texto);
    } catch {
    throw new Error('Gemini no devolvió JSON legible.');
    }

    const {
    resultadoBase: resultado,
    filtrosEntrada
    } = separarYValidarFiltros(
    respuestaModelo,
    solicitud.paqueteParaIA
    );

    validarRespuesta(resultado, solicitud.paqueteParaIA);
    const auditoria = auditarAnalisis({
    resultado,
    paquete: solicitud.paqueteParaIA,
    contextoEntrada: solicitud.contextoEntrada
    });

    if (!auditoria.aprobado) {
    throw new Error(
        'El análisis no superó la auditoría interna: '
        + auditoria.errores.join(' ')
    );
    }

    if (
      !solicitud.contextoEntrada.lecturaTecnica.utilizable &&
      resultado.lecturaTecnica !== 'insuficiente'
    ) {
      throw new Error(
        'La respuesta interpreta una lectura técnica no utilizable.'
      );
    }

    const conclusionPublica = decidirEntrada({
        filtrosEntrada,
        paquete: solicitud.paqueteParaIA,
        contextoEntrada: solicitud.contextoEntrada
    });

    return {
      modelo,
      generadoEn: new Date().toISOString(),
      ticker: paquete.empresa.ticker,
      esPrueba: true,
      origenPerfil: 'formulario_guardado',
      propositoIncluido: solicitud.propositoIncluido,
      enviadoAProveedorIA: true,
      permitirVeredictoFinal: false,
      permitirAsignacionCapital: false,
      politicaEntrada: {
        version: '1.2',
        cotizacionIncluida: true,
        comparacionPrecioConMediasPermitida: false,
        esperarIndicadoresDelDiaActual: false
      },
      contextoEntrada: solicitud.contextoEntrada,
      idsEvidenciasEnviadas:
        solicitud.paqueteParaIA.evidencias.map(item => item.id),
      validacion: {
        estructura: 'validada',
        referenciasExistentes: 'validadas',
        veracidadDeCadaAfirmacion: 'pendiente_de_revision'
      },
      auditoria,
      conclusionPublica,
      evaluacionFiltrosModelo: filtrosEntrada,
      resultado
    };
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(
        'Se agotó el tiempo total de Gemini. '
        + 'No se realizarán más intentos.'
      );
    }

    if (error instanceof TypeError) {
      throw new Error('No se pudo completar la conexión con Gemini.');
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = {
  prepararSolicitudIA,
  analizarConGemini
};
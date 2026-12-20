(() => {
  'use strict';

  let portafolioActivo = null;
  let version = 0;
  let controlador = null;

  function cancelarVista() {
    version++;
    controlador?.abort();
    controlador = null;
  }

  function nodo(tag, clase, texto) {
    const elemento = document.createElement(tag);
    if (clase) elemento.className = clase;
    if (texto != null) elemento.textContent = String(texto);
    return elemento;
  }

  function dinero(valor) {
    return new Intl.NumberFormat('es-VE', {
      style: 'currency',
      currency: 'USD'
    }).format(valor);
  }

  function lista(titulo, elementos, destino) {
    destino.append(nodo('h4', null, titulo));

    if (!elementos.length) {
      destino.append(nodo(
        'p',
        'cp-hint',
        'No se incluyeron elementos en este apartado.'
      ));
      return;
    }

    const ul = document.createElement('ul');

    for (const item of elementos) {
      const li = document.createElement('li');

      if (typeof item === 'string') {
        li.textContent = item;
      } else {
        li.append(
          nodo('p', null, item.texto),
          nodo(
            'p',
            'cp-hint',
            'Referencias: ' + item.evidencias.join(', ')
          )
        );
      }

      ul.append(li);
    }

    destino.append(ul);
  }

  function pintar(analisis, destino) {
    const resultado = analisis.resultado;
    const entrada = analisis.contextoEntrada;
    const contenido = document.createDocumentFragment();

    contenido.append(
      nodo('h3', null, 'Evaluación preliminar'),
      nodo('p', null, resultado.resumen),
      nodo(
        'p',
        'cp-hint',
        `Estado: ${resultado.estado}. `
        + `Negocio: ${resultado.evaluacionNegocio}. `
        + `Lectura técnica: ${resultado.lecturaTecnica}.`
      ),
      nodo('h4', null, 'Supuesto de entrada calculado por el servidor'),
      nodo(
        'p',
        null,
        `Precio hipotético: ${dinero(entrada.precioEntradaHipotetico)}. `
        + `Tolerancia: ${entrada.toleranciaPorAccion}%. `
        + `Descenso equivalente por acción: `
        + `${dinero(entrada.descensoHipoteticoPorAccion)}. `
        + `Nivel de referencia: ${dinero(entrada.nivelReferenciaTolerancia)}.`
      ),
      nodo(
        'p',
        'cp-hint',
        'No representa una compra ni garantiza una pérdida máxima. '
        + 'Fecha de cotización: '
        + new Date(entrada.fechaPrecioEntrada).toLocaleString('es-VE')
        + '. Fecha técnica: '
        + (entrada.lecturaTecnica.fecha || 'No disponible')
        + '.'
      )
    );

    lista('Argumentos a favor', resultado.argumentosFavor, contenido);
    lista('Argumentos en contra', resultado.argumentosContra, contenido);
    lista('Condiciones de revisión', resultado.condicionesRevision, contenido);
    lista('Datos faltantes', resultado.datosFaltantes, contenido);

    contenido.append(nodo(
      'p',
      'cp-hint',
      `Modelo: ${analisis.modelo}. Generado: `
      + new Date(analisis.generadoEn).toLocaleString('es-VE')
      + '. Se validaron estructura e identificadores de referencias; '
      + 'la veracidad de las afirmaciones sigue pendiente de revisión. '
      + 'Esta evaluación no ejecuta compras ni asigna capital.'
    ));

    destino.replaceChildren(contenido);
  }

  document.addEventListener('portafolio:vista', evento => {
    cancelarVista();

    const id = Number(evento.detail?.portafolioId);

    portafolioActivo =
      evento.detail?.vista === 'a1'
      && Number.isSafeInteger(id)
      && id > 0
        ? id
        : null;
  });

    document.addEventListener('a1:ficha-lista', async evento => {
    cancelarVista();

    const ficha = document.getElementById('a1Ficha');
    const ticker = evento.detail?.ticker;
    const portafolioId = portafolioActivo;

    if (
      !ficha ||
      !portafolioId ||
      !/^[A-Z][A-Z0-9.-]{0,14}$/.test(ticker || '')
    ) {
      return;
    }

    ficha.querySelector('#a1AnalisisIntegrado')?.remove();

    const panel = nodo('section', 'a1e-panel');
    panel.id = 'a1AnalisisIntegrado';

    const estado = nodo('p', 'cp-hint');
    estado.setAttribute('role', 'status');
    estado.setAttribute('aria-live', 'polite');

    const resultado = nodo('div');

    panel.append(
      nodo('h3', null, 'Evaluación con IA'),
      estado,
      resultado
    );

    ficha.append(panel);

    const turno = version;
    const solicitud = new AbortController();
    const solicitudId = crypto.randomUUID();

    controlador = solicitud;

    const timeout = setTimeout(
      () => solicitud.abort(),
      330000
    );

    estado.textContent =
      'Buscando un análisis guardado para esta empresa y tu perfil. '
      + 'Si no existe, se preparará automáticamente con Gemini.';

    try {
      const respuesta = await fetch(
        '/api/a1/portafolios/' + portafolioId
        + '/analisis/' + encodeURIComponent(ticker),
        {
          method: 'POST',
          credentials: 'same-origin',
          signal: solicitud.signal,
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            solicitudId,
            consentimientoIA: true,
            incluirProposito: true
          })
        }
      );

      if (respuesta.status === 401) {
        window.location.replace('/login');
        return;
      }

      const datos = await respuesta.json().catch(() => null);

      if (turno !== version || !panel.isConnected) return;

      if (!respuesta.ok) {
        throw new Error(
          datos?.error || 'No se pudo obtener el análisis.'
        );
      }

      if (
        datos?.portafolioId !== portafolioId ||
        datos.analisis?.ticker !== ticker ||
        datos.analisis.permitirAsignacionCapital !== false
      ) {
        throw new Error(
          'La respuesta no corresponde a esta empresa y portafolio.'
        );
      }

      pintar(datos.analisis, resultado);

      const fecha = new Date(datos.analisis.generadoEn);

      const fechaTexto = Number.isNaN(fecha.getTime())
        ? 'Fecha no disponible'
        : fecha.toLocaleString('es-VE', {
            timeZone: 'America/Caracas'
          });

      const origen = datos.respuestaReutilizada
        ? 'Análisis recuperado de la caché.'
        : 'Análisis generado con Gemini.';

      const guardado = datos.guardadoEnPostgreSQL
        ? 'Guardado en la base de datos.'
        : 'El servidor no confirmó el guardado permanente.';

      estado.textContent =
        origen + ' ' + guardado
        + ' Generado: ' + fechaTexto
        + '. No se han agregado activos ni registrado compras.';

      document.dispatchEvent(new CustomEvent('a1:analisis-listo', {
        detail: {
          portafolioId,
          ticker,
          analisis: datos.analisis,
          reutilizado: datos.respuestaReutilizada === true
        }
      }));
    } catch (error) {
      if (turno !== version || !panel.isConnected) return;

      estado.textContent = error.name === 'AbortError'
        ? 'Se agotó la espera. El servidor podría seguir trabajando. '
          + 'No repitas la consulta inmediatamente.'
        : error.message;
    } finally {
      clearTimeout(timeout);

      if (controlador === solicitud) {
        controlador = null;
      }
    }
  });
})();
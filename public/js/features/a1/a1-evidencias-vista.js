(() => {
  'use strict';

  let portafolioActivo = null;
  let version = 0;
  let controlador = null;

  function cancelar() {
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

  function numero(valor) {
    return typeof valor === 'number' && Number.isFinite(valor)
      ? valor.toLocaleString('es-VE', {
          maximumFractionDigits: 4
        })
      : 'No disponible';
  }

  function fecha(valor) {
    if (!valor) return 'No disponible';

    if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
      const [anio, mes, dia] = valor.split('-');
      return `${dia}/${mes}/${anio}`;
    }

    const instante = new Date(valor);

    return Number.isNaN(instante.getTime())
      ? 'Fecha no válida'
      : instante.toLocaleString('es-VE');
  }

  function enlaceSeguro(valor) {
    try {
      const url = new URL(valor);

      if (
        !['https:', 'http:'].includes(url.protocol) ||
        url.username ||
        url.password
      ) {
        return null;
      }

      return url.href;
    } catch {
      return null;
    }
  }

  function pintar(paquete, destino) {
    const contenido = document.createDocumentFragment();
    const evidencias = paquete.evidencias;

    const tecnicos = evidencias.filter(
      item => item.tipo === 'indicador_tecnico'
    );

    const noticias = evidencias.filter(
      item => item.tipo === 'contenido_publicado'
    );

    const fundamentales = evidencias.filter(
      item => item.tipo === 'metrica_financiera'
    );

    contenido.append(
      nodo(
        'p',
        'cp-hint',
        `Paquete generado: ${fecha(paquete.generadoEn)}. `
        + `Referencias financieras: ${fundamentales.length}. `
        + `Noticias: ${noticias.length}. `
        + `Indicadores: ${tecnicos.length}.`
      ),
      nodo(
        'p',
        'cp-hint',
        'Estas evidencias se consultan por separado. '
        + 'La cotización de este paquete puede diferir de la ficha '
        + 'cargada anteriormente.'
      ),
      nodo('h3', null, 'Indicadores técnicos')
    );

    if (tecnicos.length) {
      contenido.append(nodo(
        'p',
        'cp-hint',
        'Fecha técnica: '
        + fecha(paquete.coberturaTecnica?.fechaAnalisis)
        + '. ' + (paquete.coberturaTecnica?.criterio || '')
      ));

      const tabla = nodo('table', 'a1e-tabla');
      const cabecera = document.createElement('thead');
      const filaCabecera = document.createElement('tr');

      for (const texto of ['Indicador', 'Valor', 'Fecha', 'Proveedor']) {
        const celda = nodo('th', null, texto);
        celda.scope = 'col';
        filaCabecera.append(celda);
      }

      cabecera.append(filaCabecera);

      const cuerpo = document.createElement('tbody');

      const etiquetas = {
        ema20: 'EMA 20',
        ema50: 'EMA 50',
        ema200: 'EMA 200',
        rsi14: 'RSI 14'
      };

      for (const item of tecnicos) {
        const fila = document.createElement('tr');

        fila.append(
          nodo('td', null, etiquetas[item.nombre] || item.nombre),
          nodo('td', null, numero(item.valor)),
          nodo('td', null, fecha(item.fechaDato)),
          nodo('td', null, item.proveedor)
        );

        cuerpo.append(fila);
      }

      tabla.append(cabecera, cuerpo);

      const envoltorio = nodo('div', 'a1e-tabla-scroll');
      envoltorio.append(tabla);
      contenido.append(envoltorio);

      contenido.append(nodo(
        'p',
        'cp-hint',
        'Las EMA están expresadas en unidades de la serie de precios '
        + 'del proveedor; el RSI utiliza una escala de 0 a 100. '
        + 'No se certifica la compatibilidad de ajustes con Finnhub '
        + 'ni un cruce en la sesión actual.'
      ));
    } else {
      contenido.append(nodo(
        'p',
        'cp-hint',
        'No se obtuvieron indicadores técnicos para este paquete.'
      ));
    }

    contenido.append(nodo('h3', null, 'Noticias consultadas'));

    if (paquete.coberturaNoticias) {
      contenido.append(nodo(
        'p',
        'cp-hint',
        'Ventana consultada: '
        + fecha(paquete.coberturaNoticias.desde)
        + ' a '
        + fecha(paquete.coberturaNoticias.hasta)
        + '.'
      ));
    }

    if (!noticias.length) {
      contenido.append(nodo(
        'p',
        'cp-hint',
        'No se recibieron noticias válidas. '
        + 'Esto no demuestra ausencia de riesgos.'
      ));
    }

    for (const noticia of noticias) {
      const articulo = nodo('article', 'a1e-noticia');

      articulo.append(
        nodo('h4', null, noticia.titular),
        nodo(
          'p',
          'cp-hint',
          `${noticia.medio || 'Medio no identificado'} · `
          + fecha(noticia.publicadoEn)
        ),
        nodo('p', null, noticia.resumen || 'Sin resumen disponible.'),
        nodo(
          'p',
          'cp-hint',
          'Referencia: ' + noticia.id
          + '. Titular y resumen; no se ha leído el artículo completo.'
        )
      );

      const url = enlaceSeguro(noticia.url);

      if (url) {
        const enlace = nodo('a', 'a1e-enlace', 'Abrir publicación');
        enlace.href = url;
        enlace.target = '_blank';
        enlace.rel = 'noopener noreferrer';
        articulo.append(enlace);
      }

      contenido.append(articulo);
    }

    contenido.append(nodo('h3', null, 'Información pendiente'));

    if (paquete.faltantes.length) {
      const lista = document.createElement('ul');

      for (const faltante of paquete.faltantes) {
        lista.append(nodo('li', null, faltante.motivo));
      }

      contenido.append(lista);
    } else {
      contenido.append(nodo(
        'p',
        'cp-hint',
        'El paquete no enumera faltantes. '
        + 'Esto no certifica que la evaluación sea completa.'
      ));
    }

    const detalles = document.createElement('details');
    detalles.append(nodo('summary', null, 'Advertencias del paquete'));

    const listaAdvertencias = document.createElement('ul');

    for (const advertencia of paquete.advertencias || []) {
      listaAdvertencias.append(nodo('li', null, advertencia));
    }

    detalles.append(listaAdvertencias);

    contenido.append(
      detalles,
      nodo(
        'p',
        'cp-hint',
        'Sin veredicto de inversión, sin asignación de capital '
        + 'y sin envío a Gemini.'
      )
    );

    destino.replaceChildren(contenido);
  }

  document.addEventListener('portafolio:vista', evento => {
    cancelar();

    const id = Number(evento.detail?.portafolioId);

    portafolioActivo =
      evento.detail?.vista === 'a1'
      && Number.isSafeInteger(id)
      && id > 0
        ? id
        : null;
  });

  document.addEventListener('a1:ficha-lista', evento => {
    cancelar();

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

    ficha.querySelector('#a1Evidencias')?.remove();

    const panel = nodo('section', 'a1e-panel');
    panel.id = 'a1Evidencias';

    const boton = nodo(
      'button',
      'cp-btn cp-btn-ghost',
      'Consultar evidencias'
    );

    boton.type = 'button';

    const estado = nodo('p', 'cp-hint');
    estado.setAttribute('role', 'status');
    estado.setAttribute('aria-live', 'polite');

    const resultado = nodo('div');

    panel.append(
      nodo('h3', null, 'Noticias e indicadores'),
      nodo(
        'p',
        'cp-hint',
        'La consulta puede tardar cerca de tres minutos '
        + 'si necesita descargar los cuatro indicadores. '
        + 'No genera una recomendación.'
      ),
      boton,
      estado,
      resultado
    );

    ficha.append(panel);

    boton.addEventListener('click', async () => {
      cancelar();

      const turno = version;
      const solicitud = new AbortController();
      controlador = solicitud;

      const timeout = setTimeout(() => solicitud.abort(), 210000);

      boton.disabled = true;
      estado.textContent = 'Consultando evidencias… No es necesario repetir.';
      resultado.replaceChildren();

      try {
        const respuesta = await fetch(
          '/api/a1/portafolios/' + portafolioId
          + '/evidencias/' + encodeURIComponent(ticker),
          {
            credentials: 'same-origin',
            signal: solicitud.signal
          }
        );

        if (respuesta.status === 401) {
          window.location.replace('/login');
          return;
        }

        const paquete = await respuesta.json();

        if (turno !== version || !panel.isConnected) return;

        if (!respuesta.ok) {
          throw new Error(paquete.error || 'No se pudieron cargar las evidencias.');
        }

        if (
          paquete.empresa?.ticker !== ticker ||
          paquete.contextoPortafolio?.portafolioId !== portafolioId ||
          !Array.isArray(paquete.evidencias) ||
          !Array.isArray(paquete.faltantes) ||
          paquete.controles?.permitirAsignacionCapital !== false ||
          paquete.controles?.enviadoAProveedorIA !== false
        ) {
          throw new Error(
            'La respuesta no corresponde a la empresa, '
            + 'el portafolio o los controles esperados.'
          );
        }

        pintar(paquete, resultado);

        estado.textContent = paquete.faltantes.length
          ? 'Evidencias cargadas con información pendiente.'
          : 'Evidencias cargadas. Revisa sus fechas y limitaciones.';
      } catch (error) {
        if (turno !== version || !panel.isConnected) return;

        estado.textContent = error.name === 'AbortError'
          ? 'Se agotó el tiempo de espera. '
            + 'La tarea del servidor podría seguir en curso; '
            + 'no repitas la consulta inmediatamente.'
          : error.message;
      } finally {
        clearTimeout(timeout);

        if (controlador === solicitud) controlador = null;

        if (turno === version && panel.isConnected) {
          boton.disabled = false;
        }
      }
    });
  });
})();

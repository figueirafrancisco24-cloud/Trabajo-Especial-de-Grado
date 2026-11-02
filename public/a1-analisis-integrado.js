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
      + 'Sin asignación de capital y sin guardado permanente.'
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

  document.addEventListener('a1:ficha-lista', evento => {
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

    const controles = nodo('div');

    controles.innerHTML = `
      <p class="cp-hint">
        Se enviarán a Google Gemini los datos de la empresa,
        evidencias de mercado, horizonte, tolerancia y el supuesto
        de entrada. El propósito escrito se omite salvo que lo autorices.
        La consulta puede consumir cuota o generar cargos según tu cuenta.
      </p>

      <p>
        <label>
          <input type="checkbox" data-proposito>
          Incluir también mi propósito escrito.
          Revisa que no contenga datos personales.
        </label>
      </p>

      <p>
        <label>
          <input type="checkbox" data-consentimiento>
          Autorizo el envío descrito para esta consulta preliminar.
        </label>
      </p>

      <button type="button" class="cp-btn cp-btn-primary"
        data-generar disabled>
        Generar evaluación preliminar
      </button>
    `;

    const consentimiento = controles.querySelector('[data-consentimiento]');
    const proposito = controles.querySelector('[data-proposito]');
    const boton = controles.querySelector('[data-generar]');

    const estado = nodo('p', 'cp-hint');
    estado.setAttribute('role', 'status');
    estado.setAttribute('aria-live', 'polite');

    const resultado = nodo('div');
    let ocupado = false;
    let finalizado = false;
    let solicitudId = null;

    function actualizar() {
      boton.disabled = ocupado || finalizado || !consentimiento.checked;
    }

    consentimiento.addEventListener('change', actualizar);

    proposito.addEventListener('change', () => {
      solicitudId = null;
      finalizado = false;
      consentimiento.checked = false;
      resultado.replaceChildren();
      estado.textContent = 'Cambió el contenido a enviar. Autoriza nuevamente.';
      actualizar();
    });

    panel.append(
      nodo('h3', null, 'Evaluación con IA'),
      controles,
      estado,
      resultado
    );

    ficha.append(panel);

    boton.addEventListener('click', async () => {
      if (ocupado || finalizado || !consentimiento.checked) return;

      const confirmado = window.confirm(
        `¿Consultar Gemini para ${ticker}? `
        + 'Se enviarán las evidencias y el perfil descritos. '
        + (proposito.checked
          ? 'También se enviará tu propósito escrito. '
          : 'Tu propósito escrito no se enviará. ')
        + 'La evaluación será preliminar y puede consumir cuota.'
      );

      if (!confirmado) return;

      solicitudId ||= crypto.randomUUID();

      const turno = version;
      const solicitud = new AbortController();
      controlador = solicitud;
      const timeout = setTimeout(() => solicitud.abort(), 330000);

      ocupado = true;
      actualizar();
      consentimiento.disabled = true;
      proposito.disabled = true;

      resultado.replaceChildren();
      estado.textContent =
        'Preparando evidencias y consultando Gemini. '
        + 'Puede tardar varios minutos. No repitas la solicitud.';

      try {
        const respuesta = await fetch(
          '/api/a1/portafolios/' + portafolioId
          + '/analisis/' + encodeURIComponent(ticker),
          {
            method: 'POST',
            credentials: 'same-origin',
            signal: solicitud.signal,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              solicitudId,
              consentimientoIA: true,
              incluirProposito: proposito.checked
            })
          }
        );

        if (respuesta.status === 401) {
          window.location.replace('/login');
          return;
        }

        const datos = await respuesta.json();

        if (turno !== version || !panel.isConnected) return;

        if (!respuesta.ok) {
          throw new Error(datos.error || 'No se pudo generar el análisis.');
        }

        if (
          datos.portafolioId !== portafolioId ||
          datos.analisis?.ticker !== ticker ||
          datos.analisis.permitirAsignacionCapital !== false
        ) {
          throw new Error('La respuesta no corresponde a esta solicitud.');
        }

        pintar(datos.analisis, resultado);
        finalizado = true;
        estado.textContent =
          'Evaluación recibida. No se guardaron compras ni asignaciones.';
      } catch (error) {
        if (turno !== version || !panel.isConnected) return;

        estado.textContent = error.name === 'AbortError'
          ? 'Se agotó la espera. El servidor podría seguir trabajando. '
            + 'No reinicies ni generes otro intento inmediatamente.'
          : error.message;
      } finally {
        clearTimeout(timeout);

        if (controlador === solicitud) controlador = null;

        if (turno === version && panel.isConnected) {
          ocupado = false;
          consentimiento.disabled = false;
          proposito.disabled = false;
          actualizar();
        }
      }
    });
  });
})();
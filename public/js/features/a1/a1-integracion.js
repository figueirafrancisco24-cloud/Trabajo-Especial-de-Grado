(() => {
  'use strict';
  

  let montado = false;
  let version = 0;
  let consultaActual = 0;
  let fichaActual = 0;

  const solicitudes = new Set();
  let ui;

  function nodo(tag, clase, texto) {
    const elemento = document.createElement(tag);
    if (clase) elemento.className = clase;
    if (texto != null) elemento.textContent = String(texto);
    return elemento;
  }

  function cancelarSolicitudes() {
    for (const controlador of solicitudes) controlador.abort();
    solicitudes.clear();
  }

  async function consultar(url) {
    const controlador = new AbortController();
    solicitudes.add(controlador);

    const timeout = setTimeout(() => controlador.abort(), 60000);

    try {
      const respuesta = await fetch(url, {
        credentials: 'same-origin',
        signal: controlador.signal
      });

      if (respuesta.status === 401) {
        window.location.replace('/login');
        throw new Error('La sesión ha expirado.');
      }

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(datos.error || 'No se pudo completar la consulta.');
      }

      return datos;
    } finally {
      clearTimeout(timeout);
      solicitudes.delete(controlador);
    }
  }

  function mensajeError(error) {
    return error.name === 'AbortError'
      ? 'La consulta fue cancelada o superó el tiempo de espera.'
      : error.message;
  }

  function montar() {
    if (montado) return true;

    const paso = document.getElementById('cpPasoA1');
    if (!paso) return false;

    const placeholder = paso.querySelector('.cp-mode');
    const acciones = paso.querySelector('.cp-actions');

    const contenido = nodo('div', 'a1-integracion');
    contenido.id = 'a1Integracion';

    contenido.innerHTML = `
      <section aria-labelledby="a1PerfilTitulo">
        <h2 id="a1PerfilTitulo">Tu perfil guardado</h2>
        <div id="a1PerfilResumen" class="cp-summary"></div>
      </section>

      <section aria-labelledby="a1BuscarTitulo">
        <h2 id="a1BuscarTitulo">Consulta una empresa</h2>
        <p class="cp-hint">
            Al abrir una ficha se buscará primero un análisis guardado.
            Si no existe uno vigente para tu perfil, se enviarán a Google
            Gemini las evidencias de la empresa y tu perfil, incluido el
            propósito escrito. Esto puede consumir cuota.
            No incluyas datos personales en el propósito.
            Consultar una empresa no la agrega al portafolio
            ni representa una compra.
        </p>

        <label class="cp-label" for="a1Consulta">
          Nombre o ticker
        </label>

        <div class="a1i-busqueda">
          <input id="a1Consulta" class="cp-input"
            type="search" minlength="2" maxlength="80"
            autocomplete="off" spellcheck="false"
            placeholder="Ejemplo: Apple o AAPL" disabled>

          <button id="a1Buscar" class="cp-btn cp-btn-primary"
            type="button" disabled>
            Buscar
          </button>
        </div>

        <p id="a1Estado" class="cp-hint"
          role="status" aria-live="polite"></p>

        <div id="a1Resultados" class="a1i-resultados"></div>
      </section>

      <section id="a1Ficha" aria-label="Ficha de empresa" hidden></section>

      <p class="cp-hint">
        Los datos son informativos. La evaluación de entrada,
        la propuesta y la asignación de capital aún no están activadas.
      </p>
    `;

    if (placeholder) placeholder.replaceWith(contenido);
    else if (acciones) acciones.before(contenido);
    else paso.append(contenido);

    const subtitulo = paso.querySelector('.cp-sub');
    if (subtitulo) {
      subtitulo.textContent =
        'Explora empresas utilizando el perfil que guardaste.';
    }

    const obtener = id => contenido.querySelector('#' + id);

    ui = {
      perfil: obtener('a1PerfilResumen'),
      consulta: obtener('a1Consulta'),
      buscar: obtener('a1Buscar'),
      estado: obtener('a1Estado'),
      resultados: obtener('a1Resultados'),
      ficha: obtener('a1Ficha')
    };

    ui.buscar.addEventListener('click', buscar);

    ui.consulta.addEventListener('keydown', evento => {
      if (evento.key === 'Enter') {
        evento.preventDefault();
        buscar();
      }
    });

    ui.consulta.addEventListener('input', () => {
      consultaActual++;
      fichaActual++;
      ui.resultados.replaceChildren();
      ui.ficha.replaceChildren();
      ui.ficha.hidden = true;
      ui.estado.textContent = '';
    });

    montado = true;
    return true;
  }

  function chip(etiqueta, valor) {
    const caja = nodo('div', 'cp-chip');
    caja.append(
      nodo('div', 'cp-chip-label', etiqueta),
      nodo('div', 'cp-chip-val', valor)
    );
    return caja;
  }

  async function abrir(portafolioId) {
    if (!montar()) return;

    const turno = version;

    ui.perfil.replaceChildren();
    ui.resultados.replaceChildren();
    ui.ficha.replaceChildren();
    ui.ficha.hidden = true;
    ui.consulta.value = '';
    ui.consulta.disabled = true;
    ui.buscar.disabled = true;
    ui.estado.textContent = 'Cargando el perfil guardado…';

    if (!Number.isSafeInteger(portafolioId) || portafolioId <= 0) {
      ui.estado.textContent =
        'No hay un portafolio válido. Vuelve al formulario.';
      return;
    }

    try {
      const datos = await consultar(
        '/api/a1/portafolios/' + portafolioId + '/contexto'
      );

      if (turno !== version) return;

      const perfil = datos.perfil;

      ui.perfil.append(
        chip('Perfil objetivo', datos.perfilObjetivo),
        chip('Horizonte', perfil.horizonte + ' años'),
        chip('Tolerancia por acción', perfil.toleranciaPorAccion + '%'),
        chip('Propósito', perfil.proposito)
      );

      ui.consulta.disabled = false;
      ui.buscar.disabled = false;
      ui.estado.textContent =
        'Perfil cargado. Busca una empresa para consultar sus datos.';
    } catch (error) {
      if (turno !== version) return;
      ui.estado.textContent = mensajeError(error);
    }
  }

  async function buscar() {
    if (!ui || ui.consulta.disabled) return;

    const consulta = ui.consulta.value.trim();

    if (consulta.length < 2 || consulta.length > 80) {
      ui.estado.textContent = 'Escribe entre 2 y 80 caracteres.';
      return;
    }

    const turno = version;
    const numero = ++consultaActual;
    fichaActual++;

    ui.resultados.replaceChildren();
    ui.ficha.replaceChildren();
    ui.ficha.hidden = true;
    ui.buscar.disabled = true;
    ui.estado.textContent = 'Buscando…';

    try {
      const datos = await consultar(
        '/api/a1/buscar?q=' + encodeURIComponent(consulta)
      );

      if (turno !== version || numero !== consultaActual) return;

      const items = Array.isArray(datos.items) ? datos.items : [];

      for (const empresa of items) {
        const boton = nodo(
          'button',
          'cp-btn cp-btn-ghost a1i-resultado',
          empresa.ticker + ' · ' + empresa.nombre
        );

        boton.type = 'button';
        boton.addEventListener('click', () => cargarFicha(empresa.ticker));
        ui.resultados.append(boton);
      }

      ui.estado.textContent = items.length
        ? 'Selecciona una empresa para abrir su ficha.'
        : 'No se encontraron coincidencias.';
    } catch (error) {
      if (turno !== version || numero !== consultaActual) return;
      ui.estado.textContent = mensajeError(error);
    } finally {
      if (turno === version) ui.buscar.disabled = false;
    }
  }

  function formatear(valor, decimales = 2) {
    return typeof valor === 'number' && Number.isFinite(valor)
      ? valor.toLocaleString('es-VE', {
          maximumFractionDigits: decimales
        })
      : 'No disponible';
  }

  function fechaLegible(valor) {
    if (!valor) return 'No disponible';
    const fecha = new Date(valor);
    return Number.isNaN(fecha.getTime())
      ? 'No disponible'
      : fecha.toLocaleString('es-VE');
  }

  function valorFundamental(campo) {
    if (!campo.disponible) return 'No disponible';

    let valor = formatear(campo.valor);

    if (campo.unidad === 'porcentaje') valor += '%';
    if (campo.unidad === 'veces') valor += ' veces';
    if (campo.unidad === 'moneda_por_accion' && campo.moneda) {
      valor += ' ' + campo.moneda;
    }

    return valor;
  }

  async function cargarFicha(ticker) {
    const turno = version;
    const numero = ++fichaActual;

    ui.ficha.replaceChildren();
    ui.ficha.hidden = true;
    ui.estado.textContent = 'Cargando ficha de ' + ticker + '…';

    try {
      const datos = await consultar(
        '/api/a1/empresa/' + encodeURIComponent(ticker)
      );

      if (turno !== version || numero !== fichaActual) return;

      const empresa = datos.empresa;
      const cotizacion = datos.cotizacion;
      const contenido = document.createDocumentFragment();

      contenido.append(
        nodo('h2', null, empresa.nombre + ' · ' + empresa.ticker),
        nodo(
          'p',
          'cp-hint',
          [empresa.bolsa, empresa.industria, empresa.pais]
            .filter(Boolean).join(' · ')
        )
      );

      const resumen = nodo('div', 'cp-summary');

      resumen.append(
        chip(
          'Cotización',
          formatear(cotizacion.precio) + ' ' + (empresa.moneda || '')
        ),
        chip(
          'Variación de sesión',
          formatear(cotizacion.variacionPorcentual) + (
            typeof cotizacion.variacionPorcentual === 'number' ? '%' : ''
          )
        ),
        chip('Fecha de cotización', fechaLegible(cotizacion.fechaCotizacion))
      );

      contenido.append(resumen, nodo('h3', null, 'Datos financieros'));

      const lista = nodo('dl', 'a1i-metricas');
      const campos = datos.fundamentales?.campos || [];

      for (const campo of campos) {
        const fila = nodo('div', 'a1i-metrica');
        fila.append(
          nodo('dt', null, campo.nombre),
          nodo('dd', null, valorFundamental(campo)),
          nodo('small', 'cp-hint', campo.periodo)
        );
        lista.append(fila);
      }

      contenido.append(lista);

      for (const advertencia of datos.advertencias || []) {
        contenido.append(nodo('p', 'cp-hint', advertencia));
      }

      for (const observacion of datos.fundamentales?.observaciones || []) {
        contenido.append(nodo('p', 'cp-hint', observacion));
      }

      contenido.append(nodo('p', 'cp-hint', datos.aviso));

      ui.ficha.replaceChildren(contenido);
      ui.ficha.hidden = false;
      document.dispatchEvent(new CustomEvent('a1:ficha-lista', {
        detail: {
          ticker: empresa.ticker,
          moneda: empresa.moneda
        }
      }));
      ui.estado.textContent =
        'Ficha cargada. No se ha agregado la empresa al portafolio.';
    } catch (error) {
      if (turno !== version || numero !== fichaActual) return;
      ui.estado.textContent = mensajeError(error);
    }
  }

  document.addEventListener('portafolio:vista', evento => {
    
    version++;
    consultaActual++;
    fichaActual++;
    cancelarSolicitudes();

    if (evento.detail?.vista === 'a1') {
      abrir(Number(evento.detail.portafolioId));
    }
  });
})();
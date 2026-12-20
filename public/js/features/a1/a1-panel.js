(() => {
  'use strict';
  // LUMEN_SIMULACION_SWITCH_V1
  const SIMULACION_ACTIVA = true;

  const S = {
    perfil: null,
    id: null,
    vista: null,
    empresa: null,
    revision: 0,
    busqueda: 0
  };

  const gets = new Set();
  const cacheIA = new Map();
  const cacheSim = new Map();

  let host;
  let ui;
  let timer;
  let opciones = [];
  let activo = -1;
  let colaIA = Promise.resolve();

  const $ = id => host.querySelector('#' + id);

  function el(tag, clase, texto) {
    const nodo = document.createElement(tag);
    if (clase) nodo.className = clase;
    if (texto != null) nodo.textContent = String(texto);
    return nodo;
  }

  const dinero = valor => Number.isFinite(valor)
    ? new Intl.NumberFormat('es-VE', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 2
      }).format(valor)
    : 'No disponible';

  const num = valor => Number.isFinite(valor)
    ? valor.toLocaleString('es-VE', {
        maximumFractionDigits: 2
      })
    : 'No disponible';

  function fecha(valor) {
    if (!valor) return 'No disponible';

    if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
      return valor.split('-').reverse().join('/');
    }

    const d = new Date(valor);

    return Number.isNaN(d.getTime())
      ? 'No disponible'
      : d.toLocaleString('es-VE', {
          timeZone: 'America/Caracas'
        });
  }

  function diaCaracas() {
    const partes = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Caracas',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date());

    const valores = Object.fromEntries(
      partes.map(parte => [parte.type, parte.value])
    );

    return `${valores.year}-${valores.month}-${valores.day}`;
  }

  function cancelarGET() {
    for (const controlador of gets) controlador.abort();
    gets.clear();
  }

  async function api(url, opcionesPeticion = {}, tiempo = 60000) {
    const controlador = new AbortController();
    const esGET = !opcionesPeticion.method
      || opcionesPeticion.method === 'GET';

    if (esGET) gets.add(controlador);

    const timeout = setTimeout(
      () => controlador.abort(),
      tiempo
    );

    try {
      const respuesta = await fetch(url, {
        ...opcionesPeticion,
        credentials: 'same-origin',
        signal: controlador.signal
      });

      if (respuesta.status === 401) {
        location.replace('/login');
        throw new Error('La sesión ha expirado.');
      }

      const datos = await respuesta.json().catch(() => {
        throw new Error('El servidor no devolvió JSON válido.');
      });

      if (!respuesta.ok) {
        const error = new Error(
          datos.error || 'No se pudo completar la consulta.'
        );

        error.status = respuesta.status;
        throw error;
      }

      return datos;
    } finally {
      clearTimeout(timeout);
      gets.delete(controlador);
    }
  }

  function errorTexto(error) {
    return error.name === 'AbortError'
      ? 'Consulta cancelada o tiempo de espera agotado.'
      : error.message;
  }

  function vigente(empresa) {
    return Boolean(
      empresa
      && S.empresa === empresa
      && S.vista === 'a1'
      && host?.isConnected
    );
  }

  function clavePerfil(perfil) {
    return JSON.stringify([
      diaCaracas(),
      perfil.portafolioId,
      perfil.perfilObjetivo,
      perfil.perfil.horizonte,
      perfil.perfil.toleranciaPorAccion,
      perfil.perfil.proposito,
      true
    ]);
  }

  function guardarLimitado(mapa, clave, valor) {
    if (mapa.size >= 50 && !mapa.has(clave)) {
      mapa.delete(mapa.keys().next().value);
    }

    mapa.set(clave, {
      fecha: Date.now(),
      valor
    });
  }

  function cacheVigente(mapa, clave) {
    const entrada = mapa.get(clave);

    return entrada && Date.now() - entrada.fecha < 300000
      ? entrada.valor
      : null;
  }

  function montar() {
    if (host) return true;

    const paso = document.getElementById('cpPasoA1');
    if (!paso) return false;

    host = el('div', 'a1v');
    host.id = 'a1Panel';

    host.innerHTML = `
      <div class="a1v-perfil" id="a1Perfil"></div>

      <div class="a1v-preferencias">
        <p class="a1v-nota">
          Al pulsar «Ver ficha», se buscará un análisis guardado
          para esta empresa y tu perfil. Si no existe uno vigente,
          se consultará Google Gemini automáticamente, incluyendo
          tu propósito, horizonte y tolerancia.
          Puede consumir cuota. No incluyas datos personales
          en el propósito. Consultar no agrega el activo
          ni ejecuta una compra.
        </p>
      </div>

      <section id="a1Inicio">
        <label class="a1v-etiqueta" for="a1Texto">
          Busca una acción
        </label>

        <div class="a1v-buscador">
          <input
            class="cp-input"
            id="a1Texto"
            placeholder="Nombre o ticker: Apple, AAPL…"
            type="search"
            autocomplete="off"
            maxlength="80"
            disabled
            role="combobox"
            aria-autocomplete="list"
            aria-expanded="false"
            aria-controls="a1Sugerencias"
          >
          <div
            class="a1v-sugerencias"
            id="a1Sugerencias"
            role="listbox"
            hidden
          ></div>
        </div>

        <p
          id="a1BusquedaEstado"
          class="a1v-nota"
          role="status"
          aria-live="polite"
        ></p>
      </section>

      <section id="a1Detalle" hidden>
        <div id="a1Cabecera" class="a1v-cabecera"></div>

        <div
          class="a1v-tabs"
          role="tablist"
          aria-label="Información de empresa"
        >
          <button
            type="button"
            role="tab"
            id="a1TabResumen"
            aria-controls="a1Resumen"
            data-tab="Resumen"
          >Resumen</button>

          <button
            type="button"
            role="tab"
            id="a1TabSimulacion"
            aria-controls="a1Simulacion"
            data-tab="Simulacion"
          >Simulación</button>

          <button
            type="button"
            role="tab"
            id="a1TabFinancieros"
            aria-controls="a1Financieros"
            data-tab="Financieros"
          >Datos financieros</button>
        </div>

        <section
          role="tabpanel"
          id="a1Resumen"
          aria-labelledby="a1TabResumen"
        >
          <div class="a1v-grid">
            <div id="a1AnalisisHost"></div>
            <div id="a1SimResumenHost"></div>
          </div>
        </section>

        <section
          role="tabpanel"
          id="a1Simulacion"
          aria-labelledby="a1TabSimulacion"
          hidden
        ></section>

        <section
          role="tabpanel"
          id="a1Financieros"
          aria-labelledby="a1TabFinancieros"
          hidden
        ></section>
      </section>
    `;

    
    if (!SIMULACION_ACTIVA) {
      const botonSim = host.querySelector('#a1TabSimulacion');
      if (botonSim) {
        botonSim.hidden = true;
        botonSim.disabled = true;
        botonSim.style.display = 'none';
      }
      const resumenSim = host.querySelector('#a1SimResumenHost');
      if (resumenSim) resumenSim.hidden = true;
      const panelSim = host.querySelector('#a1Simulacion');
      if (panelSim) panelSim.hidden = true;
      const grid = host.querySelector('#a1Resumen .a1v-grid');
      if (grid) grid.style.gridTemplateColumns = 'minmax(0, 1fr)';
    }

    const placeholder = paso.querySelector('.cp-mode');

    if (placeholder) {
      placeholder.replaceWith(host);
    } else {
      paso.querySelector('.cp-actions')?.before(host);
    }

    if (!host.isConnected) paso.append(host);

    const subtitulo = paso.querySelector('.cp-sub');

    if (subtitulo) {
      subtitulo.textContent =
        'Explora empresas y consulta su análisis.';
    }

    ui = {
      texto: $('a1Texto'),
      opciones: $('a1Sugerencias'),
      estado: $('a1BusquedaEstado'),
      detalle: $('a1Detalle')
    };

    ui.texto.addEventListener('input', () => {
      clearTimeout(timer);
      S.busqueda++;

      opciones = [];
      activo = -1;
      cerrarLista();

      const consulta = ui.texto.value.trim();
      ui.estado.textContent = '';

      if (consulta.length < 2) return;

      timer = setTimeout(() => buscar(consulta), 300);
    });

    ui.texto.addEventListener('keydown', evento => {
      if (evento.key === 'Escape') {
        cerrarLista();
        return;
      }

      if (!opciones.length || ui.opciones.hidden) return;

      if (
        evento.key === 'ArrowDown'
        || evento.key === 'ArrowUp'
      ) {
        evento.preventDefault();

        const direccion = evento.key === 'ArrowDown' ? 1 : -1;

        activo = (
          activo + direccion + opciones.length
        ) % opciones.length;

        pintarOpciones();
      } else if (evento.key === 'Enter' && activo >= 0) {
        evento.preventDefault();
        abrirFicha(opciones[activo].ticker);
      }
    });

    document.addEventListener('click', evento => {
      if (!host.querySelector('.a1v-buscador').contains(evento.target)) {
        cerrarLista();
      }
    });

    host.querySelectorAll('[data-tab]').forEach(boton => {
      boton.addEventListener('click', () => {
        seleccionarTab(boton.dataset.tab);
      });
    });

    const tabs = [...host.querySelectorAll('[role="tab"]')].filter(b => !b.hidden && !b.disabled);

    tabs.forEach((boton, indice) => {
      boton.addEventListener('keydown', evento => {
        const teclas = [
          'ArrowLeft',
          'ArrowRight',
          'Home',
          'End'
        ];

        if (!teclas.includes(evento.key)) return;

        evento.preventDefault();

        const destino = evento.key === 'Home'
          ? 0
          : evento.key === 'End'
            ? tabs.length - 1
            : (
                indice
                + (evento.key === 'ArrowRight' ? 1 : -1)
                + tabs.length
              ) % tabs.length;

        tabs[destino].click();
        tabs[destino].focus();
      });
    });

    return true;
  }

  function cerrarLista() {
    ui.opciones.hidden = true;
    ui.texto.setAttribute('aria-expanded', 'false');
    ui.texto.removeAttribute('aria-activedescendant');
  }

  function pintarOpciones() {
    ui.opciones.replaceChildren();

    opciones.forEach((empresa, indice) => {
      const boton = el(
        'button',
        'a1v-opcion' + (indice === activo ? ' activa' : '')
      );

      boton.type = 'button';
      boton.id = 'a1Opcion' + indice;
      boton.tabIndex = -1;
      boton.setAttribute('role', 'option');
      boton.setAttribute(
        'aria-selected',
        String(indice === activo)
      );

      boton.append(
        el('span', '', empresa.ticker + ' · ' + empresa.nombre),
        el('span', 'a1v-ver', 'Ver ficha →')
      );

      boton.addEventListener('click', () => {
        abrirFicha(empresa.ticker);
      });

      ui.opciones.append(boton);
    });

    ui.opciones.hidden = false;
    ui.texto.setAttribute('aria-expanded', 'true');

    if (activo >= 0) {
      ui.texto.setAttribute(
        'aria-activedescendant',
        'a1Opcion' + activo
      );

      document.getElementById('a1Opcion' + activo)
        ?.scrollIntoView({ block: 'nearest' });
    }
  }

  async function buscar(consulta) {
    const numero = ++S.busqueda;
    const revision = S.revision;

    ui.estado.textContent = 'Buscando…';

    try {
      const datos = await api(
        '/api/a1/buscar?q=' + encodeURIComponent(consulta)
      );

      if (
        numero !== S.busqueda
        || revision !== S.revision
        || consulta !== ui.texto.value.trim()
        || S.vista !== 'a1'
      ) {
        return;
      }

      opciones = (
        Array.isArray(datos.items) ? datos.items : []
      ).filter(empresa =>
        /^[A-Z][A-Z0-9.-]{0,14}$/.test(empresa.ticker || '')
      );

      activo = -1;

      ui.estado.textContent = opciones.length
        ? 'Selecciona Ver ficha.'
        : 'Sin coincidencias.';

      if (opciones.length) pintarOpciones();
      else cerrarLista();
    } catch (error) {
      if (
        numero === S.busqueda
        && revision === S.revision
        && S.vista === 'a1'
      ) {
        ui.estado.textContent = errorTexto(error);
      }
    }
  }

  function seleccionarTab(nombre) {
    if (!SIMULACION_ACTIVA && nombre === 'Simulacion') nombre = 'Resumen';

    for (const tab of ['Resumen', 'Simulacion', 'Financieros']) {
      $('a1' + tab).hidden = tab !== nombre;

      const boton = $('a1Tab' + tab);
      boton.setAttribute(
        'aria-selected',
        String(tab === nombre)
      );
      boton.tabIndex = tab === nombre ? 0 : -1;
    }

    if (S.empresa?.simPanel) {
      const destino = nombre === 'Simulacion'
        ? $('a1Simulacion')
        : $('a1SimResumenHost');

      destino.append(S.empresa.simPanel);
    }
  }

  async function abrirFicha(ticker) {
    if (
      !S.perfil
      || S.vista !== 'a1'
      || !/^[A-Z][A-Z0-9.-]{0,14}$/.test(ticker || '')
    ) {
      return;
    }

    cerrarLista();
    clearTimeout(timer);

    S.busqueda++;
    S.revision++;
    cancelarGET();

    const revision = S.revision;
    S.empresa = null;

    $('a1Inicio').hidden = false;
    ui.detalle.hidden = false;
    ui.estado.textContent = '';

    $('a1Cabecera').replaceChildren(
      el('p', '', 'Cargando ' + ticker + '…')
    );

    for (const id of [
      'a1AnalisisHost',
      'a1SimResumenHost',
      'a1Simulacion',
      'a1Financieros'
    ]) {
      $(id).replaceChildren();
    }

    seleccionarTab('Resumen');

    try {
      const datos = await api(
        '/api/a1/empresa/' + encodeURIComponent(ticker)
      );

      if (
        revision !== S.revision
        || S.vista !== 'a1'
      ) {
        return;
      }

      const empresa = datos.empresa;
      const cotizacion = datos.cotizacion || {};

      if (empresa?.ticker !== ticker) {
        throw new Error(
          'La ficha no coincide con el ticker solicitado.'
        );
      }

      $('a1Cabecera').replaceChildren(
        el('h2', '', empresa.nombre + ' · ' + empresa.ticker),
        el(
          'p',
          'a1v-nota',
          [empresa.bolsa, empresa.industria]
            .filter(Boolean)
            .join(' · ')
        ),
        el(
          'div',
          'a1v-precio',
          num(cotizacion.precio) + ' ' + (empresa.moneda || '')
        ),
        el(
          'p',
          'a1v-nota',
          'Cotización: ' + fecha(cotizacion.fechaCotizacion)
        )
      );

      const vistaEmpresa = {
        ticker,
        nombre: empresa.nombre,
        bolsa: empresa.bolsa,
        moneda: empresa.moneda,
        perfil: structuredClone(S.perfil),
        peticionesIA: new Set(),
        tokenIA: null
      };

      S.empresa = vistaEmpresa;

      const permitidos = new Set([
        'margenBruto',
        'margenOperativo',
        'margenNeto',
        'crecimientoIngresos',
        'crecimientoBpa',
        'bpa',
        'precioBeneficio'
      ]);

      const grid = el('dl', 'a1v-financieros');

      for (const campo of datos.fundamentales?.campos || []) {
        if (!permitidos.has(campo.id)) continue;

        const unidad = campo.unidad === 'porcentaje'
          ? '%'
          : campo.unidad === 'veces'
            ? ' veces'
            : campo.moneda
              ? ' ' + campo.moneda
              : '';

        const valor = campo.disponible
          ? num(campo.valor) + unidad
          : 'No disponible';

        const tarjeta = el('div', 'a1v-metrica');

        tarjeta.append(
          el('dt', '', campo.nombre),
          el('dd', '', valor),
          el('small', 'a1v-nota', campo.periodo)
        );

        grid.append(tarjeta);
      }

      $('a1Financieros').append(grid);

      if (!grid.children.length) {
        $('a1Financieros').append(
          el('p', 'a1v-nota', 'Datos financieros no disponibles.')
        );
      }

      vistaEmpresa.estadoIA = el('p', 'a1v-nota', '');
      vistaEmpresa.estadoIA.setAttribute('role', 'status');
      vistaEmpresa.estadoIA.setAttribute('aria-live', 'polite');

      vistaEmpresa.analisis = el('div');

      const panelAnalisis = el('section', 'a1v-card');

      panelAnalisis.append(
        el('h3', '', 'Análisis'),
        vistaEmpresa.estadoIA,
        vistaEmpresa.analisis
      );

      $('a1AnalisisHost').append(panelAnalisis);

      montarSimulacion(vistaEmpresa);
      solicitarAnalisis(vistaEmpresa);
    } catch (error) {
      if (
        revision === S.revision
        && S.vista === 'a1'
      ) {
        $('a1Cabecera').replaceChildren(
          el('p', 'a1v-error', errorTexto(error))
        );
      }
    }
  }

  function montoCentavos(texto) {
    const valor = texto.trim().replace(',', '.');

    if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(valor)) {
      return null;
    }

    const [entero, decimal = ''] = valor.split('.');
    const centavos = Number(entero) * 100
      + Number(decimal.padEnd(2, '0'));

    return Number.isSafeInteger(centavos)
      && centavos > 0
      && centavos <= 10000000000
        ? centavos
        : null;
  }

  function grafica(puntos, capitalInicial) {
    if (
      !Number.isFinite(capitalInicial)
      || capitalInicial <= 0
      || !Array.isArray(puntos)
      || puntos.length < 2
      || puntos.length > 1000
      || puntos.some(p =>
        !Number.isFinite(p.valor) || p.valor <= 0
      )
    ) {
      throw new Error('Serie histórica no válida.');
    }

    const tiempos = puntos.map(p =>
      Date.parse(p.fecha + 'T00:00:00Z')
    );

    if (tiempos.some((t, i) =>
      !Number.isFinite(t) || (i > 0 && t <= tiempos[i - 1])
    )) {
      throw new Error('Fechas históricas no válidas.');
    }

    if (Math.abs(puntos[0].valor - capitalInicial) > 0.011) {
      throw new Error(
        'El primer punto no coincide con el capital inicial.'
      );
    }

    const rendimientos = puntos.map(p =>
      (p.valor / capitalInicial - 1) * 100
    );

    if (rendimientos.some(r => !Number.isFinite(r))) {
      throw new Error('Rendimientos históricos no válidos.');
    }

    function crear(tag, atributos = {}, contenido) {
      const n = document.createElementNS(
        'http://www.w3.org/2000/svg', tag
      );

      for (const [clave, valor] of Object.entries(atributos)) {
        n.setAttribute(clave, String(valor));
      }

      if (contenido != null) n.textContent = String(contenido);
      return n;
    }

    const formato = valor => {
      const v = Math.abs(valor) < 0.005 ? 0 : valor;
      return (v > 0 ? '+' : '') + num(v) + ' %';
    };

    const minimo = Math.min(0, ...rendimientos);
    const maximo = Math.max(0, ...rendimientos);
    const margen = Math.max((maximo - minimo) * 0.12, 1);
    const inferior = minimo - margen;
    const superior = maximo + margen;

    const izquierda = 92;
    const derecha = 620;
    const arriba = 36;
    const abajo = 240;

    const x = i => izquierda
      + (derecha - izquierda)
      * (tiempos[i] - tiempos[0])
      / (tiempos[tiempos.length - 1] - tiempos[0]);

    const y = valor => abajo
      - (valor - inferior)
      / (superior - inferior)
      * (abajo - arriba);

    const svg = crear('svg', {
      viewBox: '0 0 650 285',
      role: 'img',
      class: 'a1v-grafica'
    });

    svg.append(
      crear('title', {},
        'Rendimiento acumulado del precio, en porcentaje'
      ),
      crear('desc', {},
        'Cada punto compara el valor hipotético con el capital inicial. '
        + 'La línea de cero separa ganancias y pérdidas. '
        + 'Son observaciones mensuales, sin dividendos, comisiones '
        + 'ni impuestos.'
      ),
      crear('text', {
        x: izquierda,
        y: 18,
        fill: 'currentColor',
        'font-size': 12
      }, 'Rendimiento acumulado (%)')
    );

    for (let i = 0; i <= 4; i++) {
      const valor = inferior + (superior - inferior) * i / 4;

      svg.append(
        crear('line', {
          x1: izquierda,
          x2: derecha,
          y1: y(valor),
          y2: y(valor),
          stroke: 'currentColor',
          'stroke-opacity': 0.15
        }),
        crear('text', {
          x: izquierda - 12,
          y: y(valor) + 4,
          'text-anchor': 'end',
          fill: 'currentColor',
          'font-size': 12
        }, formato(valor))
      );
    }

    svg.append(
      crear('line', {
        x1: izquierda,
        x2: derecha,
        y1: y(0),
        y2: y(0),
        stroke: 'currentColor',
        'stroke-opacity': 0.65,
        'stroke-dasharray': '5 4'
      }),
      crear('text', {
        x: derecha - 4,
        y: y(0) - 7,
        'text-anchor': 'end',
        fill: 'currentColor',
        'font-size': 11
      }, '0 % · capital inicial')
    );

    const curva = crear('path', {
      d: rendimientos.map((r, i) =>
        `${i ? 'L' : 'M'} ${x(i)} ${y(r)}`
      ).join(' '),
      fill: 'none',
      stroke: '#00d9a3',
      'stroke-width': 2.5
    });

    svg.append(curva);

    rendimientos.forEach((r, i) => {
      const punto = crear('circle', {
        cx: x(i),
        cy: y(r),
        r: 4,
        fill: r < 0 ? '#ff8585' : '#00d9a3'
      });

      punto.append(crear('title', {},
        fecha(puntos[i].fecha) + ': ' + formato(r)
      ));

      svg.append(punto);
    });

    svg.append(
      crear('text', {
        x: izquierda,
        y: 270,
        fill: 'currentColor',
        'font-size': 12
      }, fecha(puntos[0].fecha)),
      crear('text', {
        x: derecha,
        y: 270,
        'text-anchor': 'end',
        fill: 'currentColor',
        'font-size': 12
      }, fecha(puntos[puntos.length - 1].fecha))
    );

    return svg;
  }

  function montarSimulacion(empresa) {
    if (!SIMULACION_ACTIVA) return;

    const panel = el('section', 'a1v-card a1v-sim');
    empresa.simPanel = panel;

    panel.innerHTML = `
      <h3>Simulación histórica</h3>
      <div class="a1v-controles">
        <div class="a1v-capital-fijo">
          <span>Capital hipotético inicial</span>
          <strong>1.000 USD</strong>
        </div>
        <label>
          Periodo
          <select class="cp-select" data-periodo>
            <option value="1">Un año</option>
            <option value="2">Dos años</option>
            <option value="3" selected>Tres años</option>
          </select>
        </label>
      </div>
    `;

    const CAPITAL_CENTAVOS = 100000;
    const periodo = panel.querySelector('[data-periodo]');
    const estado = el('p', 'a1v-nota');
    const salida = el('div');

    estado.setAttribute('role', 'status');
    estado.setAttribute('aria-live', 'polite');
    panel.append(estado, salida);
    $('a1SimResumenHost').append(panel);

    let secuencia = 0;
    let espera;

    async function calcular() {
      if (!vigente(empresa)) return;

      const numero = ++secuencia;
      const centavos = CAPITAL_CENTAVOS;
      const anios = Number(periodo.value);

      salida.replaceChildren();

      if (![1, 2, 3].includes(anios)) {
        estado.textContent =
          'Selecciona un periodo de uno, dos o tres años.';
        return;
      }

      estado.textContent = 'Calculando…';

      const clave = JSON.stringify([
        empresa.ticker,
        centavos,
        anios
      ]);

      try {
        const datos = cacheVigente(cacheSim, clave)
          || await api(
            '/api/a1/simulacion/' + empresa.ticker
            + '?' + new URLSearchParams({ anios, centavos })
          );

        if (
          !vigente(empresa)
          || numero !== secuencia
        ) {
          return;
        }

        if (
          datos.ticker !== empresa.ticker
          || datos.moneda !== 'USD'
          || datos.anios !== anios
          || Math.round(datos.capitalInicial * 100) !== centavos
          || ![
            datos.valorFinal,
            datos.ganancia,
            datos.rendimientoPorcentual
          ].every(Number.isFinite)
        ) {
          throw new Error('Simulación no válida.');
        }

        const grafico = grafica(datos.puntos, datos.capitalInicial);
        guardarLimitado(cacheSim, clave, datos);

        const resumen = el('div', 'a1v-sim-totales');

        resumen.append(
          el('div', '', 'Valor hipotético final: ' + dinero(datos.valorFinal)),
          el(
            'div',
            '',
            (datos.ganancia >= 0 ? 'Ganancia hipotética: ' : 'Pérdida hipotética: ')
              + dinero(Math.abs(datos.ganancia))
          ),
          el(
            'div',
            '',
            num(datos.rendimientoPorcentual) + '% acumulado'
          )
        );

        const formatoUSD = valor =>
          new Intl.NumberFormat('es-VE', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
          }).format(valor) + ' USD';

        const variacion = datos.rendimientoPorcentual;
        const signo = variacion > 0 ? '+' : '';
        const accion = datos.ganancia > 0
          ? 'habrías ganado'
          : datos.ganancia < 0
            ? 'habrías perdido'
            : 'no habrías ganado ni perdido';

        const leyenda = el(
          'p',
          'a1v-sim-leyenda',
          datos.ganancia === 0
            ? `Si hubieras invertido 1.000 USD el ${fecha(datos.desde)}, `
              + `al ${fecha(datos.hasta)} ${accion} (0 %).`
            : `Si hubieras invertido 1.000 USD el ${fecha(datos.desde)}, `
              + `al ${fecha(datos.hasta)} ${accion} `
              + `${formatoUSD(Math.abs(datos.ganancia))} `
              + `(${signo}${num(variacion)} %).`
        );

        salida.append(resumen, grafico, leyenda);
        estado.textContent = '';

      } catch (error) {
        if (
          vigente(empresa)
          && numero === secuencia
        ) {
          estado.textContent = errorTexto(error);
        }
      }
    }


    periodo.addEventListener('change', () => {
      clearTimeout(espera);
      calcular();
    });

    if (empresa.moneda === 'USD') {
      calcular();
    } else {
      periodo.disabled = true;
      estado.textContent =
        'Simulación disponible solo para empresas identificadas en USD.';
    }
  }

  function validarAnalisis(analisis) {
    const resultado = analisis?.resultado;
    const entrada = analisis?.contextoEntrada;
    const conclusion = analisis?.conclusionPublica;

    if (
      !resultado
      || typeof resultado.resumen !== 'string'
      || !entrada
      || analisis.permitirAsignacionCapital !== false
    ) {
      throw new Error('Respuesta de análisis no válida.');
    }

    if (
      !conclusion
      || ![
        'favorable',
        'esperar',
        'no_favorable',
        'no_evaluable'
      ].includes(conclusion.estado)
      || typeof conclusion.titulo !== 'string'
      || typeof conclusion.texto !== 'string'
    ) {
      throw new Error(
        'El análisis no contiene una conclusión pública válida.'
      );
    }
  }

  function pintarAnalisis(empresa, analisis) {
    validarAnalisis(analisis);

    const entrada = analisis.contextoEntrada;
    const conclusion = analisis.conclusionPublica;
    const fragmento = document.createDocumentFragment();

    fragmento.append(
      el('p', 'a1v-conclusion', conclusion.titulo),
      el('p', 'a1v-texto-analisis', conclusion.texto),
      el(
        'p',
        'a1v-entrada',
        `Entrada hipotética ${dinero(entrada.precioEntradaHipotetico)}`
          + ` · Tolerancia ${entrada.toleranciaPorAccion}%`
          + ` · Referencia ${dinero(entrada.nivelReferenciaTolerancia)}.`
      ),
      el(
        'p',
        'a1v-nota',
        'Referencia hipotética, no límite garantizado de pérdida.'
      ),
      el(
        'p',
        'a1v-nota',
        `Análisis: ${fecha(analisis.generadoEn)}`
          + ` · Cotización utilizada: ${fecha(entrada.fechaPrecioEntrada)}.`
      )
    );

    empresa.analisis.replaceChildren(fragmento);
    empresa.analisisRecibido = analisis;
  }

  function solicitarAnalisis(empresa) {
    if (!vigente(empresa)) return;

    const clave = empresa.ticker + ':' + clavePerfil(empresa.perfil);
    const previo = cacheVigente(cacheIA, clave);

    if (previo) {
      try {
        pintarAnalisis(empresa, previo);
        empresa.estadoIA.textContent =
          'Análisis reutilizado de esta sesión.';
      } catch (error) {
        empresa.estadoIA.textContent = errorTexto(error);
      }

      return;
    }

    if (empresa.peticionesIA.has(clave)) return;

    empresa.peticionesIA.add(clave);
    empresa.estadoIA.textContent =
      'Análisis en espera. Las consultas se procesan una a una…';

    colaIA = colaIA.catch(() => {}).then(async () => {
      if (!vigente(empresa)) {
        empresa.peticionesIA.delete(clave);
        return;
      }

      const token = {};
      empresa.tokenIA = token;

      try {
        const reutilizado = cacheVigente(cacheIA, clave);

        if (reutilizado) {
          pintarAnalisis(empresa, reutilizado);
          empresa.estadoIA.textContent =
            'Análisis reutilizado de esta sesión.';
          return;
        }

        empresa.estadoIA.textContent =
          'Consultando el análisis guardado. '
          + 'Si no existe uno vigente, se generará con Gemini…';

        const datos = await api(
          '/api/a1/portafolios/' + empresa.perfil.portafolioId
            + '/analisis/' + encodeURIComponent(empresa.ticker),
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              solicitudId: crypto.randomUUID(),
              consentimientoIA: true,
              incluirProposito: true
            })
          },
          330000
        );

        if (
          datos.portafolioId !== empresa.perfil.portafolioId
          || datos.analisis?.ticker !== empresa.ticker
        ) {
          throw new Error(
            'El análisis no corresponde al contexto.'
          );
        }

        validarAnalisis(datos.analisis);

        if (
          S.vista === 'a1'
          && S.id === empresa.perfil.portafolioId
        ) {
          guardarLimitado(cacheIA, clave, datos.analisis);
        }

        if (
          vigente(empresa)
          && empresa.tokenIA === token
        ) {
          pintarAnalisis(empresa, datos.analisis);

          const origen = datos.respuestaReutilizada
            ? 'Análisis recuperado de la caché del servidor.'
            : 'Análisis generado con Gemini.';

          const almacenamiento = datos.guardadoEnPostgreSQL
            ? ' Guardado en la base de datos.'
            : ' El servidor no confirmó el guardado permanente.';

          empresa.estadoIA.textContent =
            origen + almacenamiento;
        }
      } catch (error) {
        if (
          vigente(empresa)
          && empresa.tokenIA === token
        ) {
          const mensaje = error.name === 'AbortError'
            ? 'Se agotó la espera. El servidor podría seguir trabajando.'
            : errorTexto(error);

          empresa.estadoIA.textContent =
            mensaje + ' No se reintentará automáticamente.';
        }
      }
    });
  }

  document.addEventListener('portafolio:vista', async evento => {
    if (!montar()) return;

    S.revision++;
    S.busqueda++;
    clearTimeout(timer);
    cancelarGET();

    S.empresa = null;
    S.vista = evento.detail?.vista;

    if (S.vista !== 'a1') return;

    const id = Number(evento.detail.portafolioId);
    const revision = S.revision;

    S.id = id;
    S.perfil = null;
    cacheIA.clear();

    opciones = [];
    activo = -1;

    $('a1Inicio').hidden = false;
    ui.detalle.hidden = true;
    ui.texto.disabled = true;
    ui.texto.value = '';
    cerrarLista();

    $('a1Perfil').textContent = '';
    ui.estado.textContent = 'Cargando perfil…';

    try {
      if (!Number.isSafeInteger(id) || id <= 0) {
        throw new Error(
          'Vuelve al formulario para guardar el perfil.'
        );
      }

      const perfil = await api(
        '/api/a1/portafolios/' + id + '/contexto'
      );

      if (
        revision !== S.revision
        || S.vista !== 'a1'
      ) {
        return;
      }

      if (
        perfil.portafolioId !== id
        || !perfil.perfil
      ) {
        throw new Error(
          'El perfil recibido no corresponde al portafolio.'
        );
      }

      S.perfil = perfil;

      $('a1Perfil').textContent =
        `Perfil moderado · Horizonte ${perfil.perfil.horizonte} años`
          + ` · Tolerancia ${perfil.perfil.toleranciaPorAccion}% por acción`;

      ui.texto.disabled = false;
      ui.estado.textContent =
        'Escribe para ver sugerencias. '
        + 'El análisis comienza al pulsar Ver ficha.';
    } catch (error) {
      if (
        revision === S.revision
        && S.vista === 'a1'
      ) {
        ui.estado.textContent = errorTexto(error);
      }
    }
  });
})();
(() => {
  'use strict';

  let version = 0;
  let controlador = null;

  const dinero = valor => new Intl.NumberFormat('es-VE', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(valor);

  const porcentaje = valor => new Intl.NumberFormat('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(valor) + '%';

  function nodo(tag, clase, texto) {
    const elemento = document.createElement(tag);
    if (clase) elemento.className = clase;
    if (texto != null) elemento.textContent = String(texto);
    return elemento;
  }

  function cancelar() {
    version++;
    controlador?.abort();
    controlador = null;
  }

  function centavosDesdeTexto(texto) {
    const normalizado = texto.trim().replace(',', '.');

    if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(normalizado)) {
      return null;
    }

    const [entero, decimal = ''] = normalizado.split('.');
    const centavos = Number(entero) * 100
      + Number(decimal.padEnd(2, '0'));

    return Number.isSafeInteger(centavos)
      && centavos > 0
      && centavos <= 10000000000
      ? centavos
      : null;
  }

  function fechaCorta(valor) {
    const partes = String(valor).split('-');
    return partes.length === 3
      ? `${partes[2]}/${partes[1]}/${partes[0]}`
      : String(valor);
  }

  function tarjeta(etiqueta, valor) {
    const caja = nodo('div', 'cp-chip');
    caja.append(
      nodo('div', 'cp-chip-label', etiqueta),
      nodo('div', 'cp-chip-val', valor)
    );
    return caja;
  }

  function svgElemento(tag, atributos = {}, texto) {
    const elemento = document.createElementNS(
      'http://www.w3.org/2000/svg',
      tag
    );

    for (const [nombre, valor] of Object.entries(atributos)) {
      elemento.setAttribute(nombre, String(valor));
    }

    if (texto != null) elemento.textContent = texto;
    return elemento;
  }

  function crearGrafica(puntos, ticker) {
    const valores = puntos.map(punto => punto.valor);
    const minimo = Math.min(...valores);
    const maximo = Math.max(...valores);
    const margen = (maximo - minimo) * 0.1
      || Math.max(maximo * 0.05, 1);

    const inferior = Math.max(0, minimo - margen);
    const superior = maximo + margen;
    const ancho = 760;
    const alto = 300;
    const izquierda = 105;
    const derecha = 25;
    const arriba = 25;
    const abajo = 45;

    const fechas = puntos.map(punto =>
      Date.parse(punto.fecha + 'T00:00:00Z')
    );

    const duracion = fechas[fechas.length - 1] - fechas[0];

    if (
      fechas.some(fecha => !Number.isFinite(fecha))
      || duracion <= 0
      || fechas.some((fecha, i) => i > 0 && fecha <= fechas[i - 1])
    ) {
      throw new Error('La serie contiene fechas inválidas.');
    }

    const x = i => izquierda
      + ((fechas[i] - fechas[0]) / duracion)
      * (ancho - izquierda - derecha);

    const y = valor => arriba
      + ((superior - valor) / (superior - inferior))
      * (alto - arriba - abajo);

    const svg = svgElemento('svg', {
      viewBox: `0 0 ${ancho} ${alto}`,
      role: 'img',
      class: 'a1s-grafica'
    });

    svg.append(
      svgElemento(
        'title',
        {},
        `Evolución histórica del capital hipotético en ${ticker}`
      ),
      svgElemento(
        'desc',
        {},
        `Desde ${fechaCorta(puntos[0].fecha)} hasta `
        + `${fechaCorta(puntos[puntos.length - 1].fecha)}. `
        + 'El eje vertical muestra dólares y no comienza necesariamente en cero.'
      )
    );

    for (let i = 0; i <= 3; i++) {
      const valor = inferior + (superior - inferior) * i / 3;
      const posicion = y(valor);

      svg.append(
        svgElemento('line', {
          x1: izquierda,
          y1: posicion,
          x2: ancho - derecha,
          y2: posicion,
          stroke: 'currentColor',
          'stroke-opacity': 0.2
        }),
        svgElemento('text', {
          x: izquierda - 10,
          y: posicion + 4,
          'text-anchor': 'end',
          fill: 'currentColor',
          'font-size': 12
        }, dinero(valor))
      );
    }

    const recorrido = puntos.map((punto, i) =>
      `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(punto.valor)}`
    ).join(' ');

    svg.append(
      svgElemento('path', {
        d: recorrido,
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': 3
      }),
      svgElemento('text', {
        x: izquierda,
        y: alto - 10,
        fill: 'currentColor',
        'font-size': 12
      }, fechaCorta(puntos[0].fecha)),
      svgElemento('text', {
        x: ancho - derecha,
        y: alto - 10,
        'text-anchor': 'end',
        fill: 'currentColor',
        'font-size': 12
      }, fechaCorta(puntos[puntos.length - 1].fecha))
    );

    return svg;
  }

  function pintarResultado(host, datos, ticker) {
    const puntos = datos.puntos;

    if (
      !Array.isArray(puntos)
      || puntos.length < 2
      || puntos.length > 1000
      || !puntos.every(punto =>
        Number.isFinite(punto.valor) && punto.valor > 0
      )
      || ![
        datos.capitalInicial,
        datos.valorFinal,
        datos.ganancia,
        datos.rendimientoPorcentual
      ].every(Number.isFinite)
    ) {
      throw new Error('La respuesta de simulación no es válida.');
    }

    const contenido = document.createDocumentFragment();
    const resumen = nodo('div', 'cp-summary');

    resumen.append(
      tarjeta('Capital hipotético inicial', dinero(datos.capitalInicial)),
      tarjeta('Valor al final del periodo', dinero(datos.valorFinal)),
      tarjeta(
        datos.ganancia >= 0 ? 'Ganancia hipotética' : 'Pérdida hipotética',
        dinero(Math.abs(datos.ganancia))
      ),
      tarjeta('Rendimiento acumulado', porcentaje(datos.rendimientoPorcentual))
    );

    contenido.append(
      resumen,
      nodo(
        'p',
        'cp-hint',
        `Periodo efectivo: ${fechaCorta(datos.desde)} `
        + `a ${fechaCorta(datos.hasta)}. Fuente: ${datos.fuente}.`
      ),
      crearGrafica(puntos, ticker),
      nodo(
        'p',
        'cp-hint',
        'Observaciones mensuales unidas por una línea. '
        + 'El eje vertical no comienza necesariamente en cero. '
        + 'La gráfica no representa movimientos diarios.'
      ),
      nodo(
        'p',
        'cp-hint',
        'Fecha de descarga del histórico: '
        + new Date(datos.historicoDescargadoEn).toLocaleString('es-VE')
      )
    );

    if (datos.advertenciaHistorico) {
      contenido.append(
        nodo('p', 'a1s-aviso', datos.advertenciaHistorico)
      );
    } else if (datos.actualizacionFallida) {
      contenido.append(nodo(
        'p',
        'a1s-aviso',
        'No se pudo actualizar el histórico; se utiliza una copia anterior.'
      ));
    }

    contenido.append(nodo('p', 'cp-hint', datos.metodologia));

    const limitaciones = nodo('ul', 'cp-hint');

    for (const texto of datos.limitaciones || []) {
      limitaciones.append(nodo('li', null, texto));
    }

    contenido.append(limitaciones);
    host.replaceChildren(contenido);
  }

  document.addEventListener('portafolio:vista', cancelar);

  document.addEventListener('a1:ficha-lista', evento => {
    cancelar();

    const ficha = document.getElementById('a1Ficha');
    const { ticker, moneda } = evento.detail || {};

    if (!ficha || !/^[A-Z][A-Z0-9.-]{0,14}$/.test(ticker || '')) {
      return;
    }

    ficha.querySelector('#a1Simulador')?.remove();

    const panel = nodo('section', 'a1s-panel');
    panel.id = 'a1Simulador';
    panel.append(nodo('h3', null, 'Simulación histórica'));

    if (moneda !== 'USD') {
      panel.append(nodo(
        'p',
        'cp-hint',
        'La simulación está disponible solo para activos identificados en USD.'
      ));
      ficha.append(panel);
      return;
    }

    const controles = nodo('div', 'a1s-controles');

    controles.innerHTML = `
      <label class="cp-label">
        Monto hipotético en USD
        <input class="cp-input" data-monto
          type="text" inputmode="decimal" maxlength="12"
          autocomplete="off" placeholder="Ejemplo: 1000">
      </label>

      <label class="cp-label">
        Periodo histórico
        <select class="cp-select" data-periodo>
          <option value="2">Dos años</option>
          <option value="3" selected>Tres años</option>
        </select>
      </label>

      <button class="cp-btn cp-btn-primary"
        data-calcular type="button">
        Simular
      </button>
    `;

    const monto = controles.querySelector('[data-monto]');
    const periodo = controles.querySelector('[data-periodo]');
    const boton = controles.querySelector('[data-calcular]');
    const estado = nodo('p', 'cp-hint');
    const resultado = nodo('div');

    estado.setAttribute('role', 'status');
    estado.setAttribute('aria-live', 'polite');

    panel.append(
      nodo(
        'p',
        'cp-hint',
        '¿Cómo habría evolucionado este monto si se hubiera invertido '
        + 'al inicio del periodo? No es una predicción ni una compra.'
      ),
      controles,
      estado,
      resultado
    );

    ficha.append(panel);

    function invalidar() {
      cancelar();
      resultado.replaceChildren();
      estado.textContent = 'Datos modificados. Pulsa Simular para recalcular.';
      boton.disabled = false;
    }

    monto.addEventListener('input', invalidar);
    periodo.addEventListener('change', invalidar);

    boton.addEventListener('click', async () => {
      const centavos = centavosDesdeTexto(monto.value);
      const anios = Number(periodo.value);

      if (centavos === null || ![2, 3].includes(anios)) {
        resultado.replaceChildren();
        estado.textContent =
          'Introduce un monto positivo de hasta 100.000.000 USD, '
          + 'con un máximo de dos decimales y sin separadores de miles.';
        return;
      }

      cancelar();
      const turno = version;
      const solicitud = new AbortController();
      controlador = solicitud;

      const timeout = setTimeout(() => solicitud.abort(), 60000);

      boton.disabled = true;
      resultado.replaceChildren();
      estado.textContent = 'Calculando la simulación…';

      try {
        const parametros = new URLSearchParams({
          anios: String(anios),
          centavos: String(centavos)
        });

        const respuesta = await fetch(
          '/api/a1/simulacion/' + encodeURIComponent(ticker)
          + '?' + parametros,
          {
            credentials: 'same-origin',
            signal: solicitud.signal
          }
        );

        if (respuesta.status === 401) {
          window.location.replace('/login');
          return;
        }

        const datos = await respuesta.json();

        if (turno !== version || !panel.isConnected) return;

        if (!respuesta.ok) {
          throw new Error(datos.error || 'No se pudo simular.');
        }

        if (
          datos.ticker !== ticker
          || datos.moneda !== 'USD'
          || datos.anios !== anios
          || Math.round(datos.capitalInicial * 100) !== centavos
        ) {
          throw new Error('La respuesta no corresponde a esta solicitud.');
        }

        pintarResultado(resultado, datos, ticker);
        estado.textContent =
          'Simulación calculada. No se guardaron compras ni asignaciones.';
      } catch (error) {
        if (turno !== version || !panel.isConnected) return;

        estado.textContent = error.name === 'AbortError'
          ? 'La consulta superó el tiempo de espera.'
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
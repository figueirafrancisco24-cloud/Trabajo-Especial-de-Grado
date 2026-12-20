/* Senda · Gráfica principal de Resumen (estilo Stitch dashboard_senda_resumen) */
(function () {
  'use strict';

  var canvas = document.getElementById('resumenChart');
  if (!canvas || !window.Chart) return;

  var chart = null;
  var currentRange = 'YTD';

  function getSeries() {
    var d = window.APP_DATA || window.DATA || null;
    if (d && Array.isArray(d.prices) && d.prices.length) {
      return d.prices.map(function (p) {
        return { date: p.date || p.d || '', close: Number(p.close != null ? p.close : p.c) };
      }).filter(function (p) { return isFinite(p.close); });
    }
    return [
      { date: 'Ene', close: 256.4 }, { date: 'Feb', close: 254.8 }, { date: 'Mar', close: 246.63 },
      { date: 'Abr', close: 263.2 }, { date: 'May', close: 271.5 }, { date: 'Jun', close: 275.0 },
      { date: 'Jul', close: 286.4 }, { date: 'Ago', close: 294.1 }, { date: 'Sep', close: 298.7 },
      { date: 'Oct', close: 304.2 }, { date: 'Nov', close: 308.82 }
    ];
  }

  function sliceByRange(all, range) {
    var n = all.length;
    if (range === '1M') return all.slice(Math.max(0, n - 22));
    if (range === '3M') return all.slice(Math.max(0, n - 66));
    if (range === '1A') return all.slice(Math.max(0, n - 252));
    return all;
  }

  function ema(values, period) {
    var k = 2 / (period + 1), out = [], prev = values[0];
    for (var i = 0; i < values.length; i++) {
      prev = i === 0 ? values[i] : values[i] * k + prev * (1 - k);
      out.push(Number(prev.toFixed(2)));
    }
    return out;
  }

  function render(range) {
    currentRange = range || currentRange;
    var pts = sliceByRange(getSeries(), currentRange);
    var labels = pts.map(function (p) { return p.date; });
    var closes = pts.map(function (p) { return p.close; });
    var ema20 = ema(closes, Math.min(20, Math.max(3, Math.floor(closes.length / 4))));

    var isDark = document.documentElement.classList.contains('dark');
    var lineColor = isDark ? '#34d399' : '#006b5f';
    var emaColor = isDark ? 'rgba(130, 211, 255, 0.7)' : 'rgba(0, 102, 134, 0.65)';
    var gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)';
    var tickColor = isDark ? '#94a3b8' : '#5b6577';

    var ctx = canvas.getContext('2d');
    var grad = ctx.createLinearGradient(0, 0, 0, canvas.height || 260);
    grad.addColorStop(0, isDark ? 'rgba(52, 211, 153, 0.28)' : 'rgba(0, 107, 95, 0.20)');
    grad.addColorStop(1, 'rgba(52, 211, 153, 0.0)');

    if (chart) chart.destroy();
    chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Cierre',
            data: closes,
            borderColor: lineColor,
            backgroundColor: grad,
            borderWidth: 2.5,
            fill: true,
            tension: 0.32,
            pointRadius: 0,
            pointHoverRadius: 5
          },
          {
            label: 'EMA 20',
            data: ema20,
            borderColor: emaColor,
            borderWidth: 1.5,
            borderDash: [5, 4],
            fill: false,
            tension: 0.32,
            pointRadius: 0
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function (c) { return c.dataset.label + ': $' + Number(c.parsed.y).toFixed(2); }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: tickColor, maxTicksLimit: 6, font: { size: 11 } }
          },
          y: {
            grid: { color: gridColor },
            ticks: {
              color: tickColor,
              maxTicksLimit: 5,
              font: { size: 11 },
              callback: function (v) { return '$' + Number(v).toFixed(0); }
            }
          }
        }
      }
    });

    var priceEl = document.getElementById('price');
    var bigEl = document.getElementById('resumenPriceBig');
    if (priceEl && bigEl && priceEl.textContent && priceEl.textContent.trim() !== '—') {
      bigEl.textContent = priceEl.textContent.trim();
    } else if (bigEl && closes.length) {
      bigEl.textContent = '$' + closes[closes.length - 1].toFixed(2);
    }
  }

  document.querySelectorAll('#resumenRangeGroup .st-range-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('#resumenRangeGroup .st-range-btn').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      render(btn.getAttribute('data-range'));
    });
  });

  document.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('#themeToggle, #settingsThemeBtn')) {
      setTimeout(function () { render(currentRange); }, 60);
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(function () { render('YTD'); }, 120); });
  } else {
    setTimeout(function () { render('YTD'); }, 120);
  }
})();

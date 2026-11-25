(() => {
  'use strict';

  document.documentElement.classList.add(
    'lumen-restaurando-vista'
  );

  // Salida de emergencia si falla la carga del módulo de navegación.
  setTimeout(() => {
    const raiz = document.documentElement;

    if (raiz.classList.contains('lumen-restaurando-vista')) {
      raiz.classList.remove('lumen-restaurando-vista');
      console.warn(
        '[Navegación] Se agotó la espera de restauración.'
      );
    }
  }, 20000);
})();

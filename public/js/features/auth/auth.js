(() => {
  const $ = (id) => document.getElementById(id);
  const stage = $('authStage');
  const overlayTitle = $('overlayTitle');
  const overlayDesc = $('overlayDesc');
  const overlayBtnLabel = $('overlaySwitchLabel');
  const overlayBtn = $('overlaySwitchBtn');
  const views = ['login', 'register', 'verify', 'forgot', 'reset'];
  const alertBox = $('alert');
  const state = { correo: '', timers: {}, isSweeping: false };

  function setOverlayContent(isRegister) {
    if (!overlayTitle || !overlayDesc || !overlayBtnLabel) return;
    if (isRegister) {
      overlayTitle.textContent = '¿Ya tienes cuenta?';
      overlayDesc.textContent = 'Inicia sesión para retomar el análisis y seguimiento de tu portafolio.';
      overlayBtnLabel.textContent = 'Iniciar sesión';
    } else {
      overlayTitle.textContent = '¿Nuevo aquí?';
      overlayDesc.textContent = 'Crea tu cuenta en segundos para registrar tu portafolio y comparar tu rendimiento real.';
      overlayBtnLabel.textContent = 'Crear cuenta';
    }
  }

  // Transición de cortina completa exacta al video LOGIN.mp4
  function transitionTo(name) {
    if (state.isSweeping) return;
    const isReg = name === 'register';

    if (stage && (name === 'login' || name === 'register')) {
      state.isSweeping = true;
      stage.classList.add('is-sweeping');

      setTimeout(() => {
        show(name);
        stage.classList.toggle('is-register', isReg);
        setOverlayContent(isReg);

        setTimeout(() => {
          stage.classList.remove('is-sweeping');
          state.isSweeping = false;
        }, 220);
      }, 260);
    } else {
      show(name);
    }
  }

  function show(name) {
    views.forEach((v) => $('view-' + v).classList.toggle('hidden', v !== name));
    clearAlert();
    const first = $('view-' + name).querySelector('input');
    if (first) setTimeout(() => first.focus(), 30);
  }

  function msg(text, type = 'error') {
    alertBox.textContent = text;
    alertBox.className = 'alert ' + type;
    if (type === 'error') {
      alertBox.classList.remove('shake');
      void alertBox.offsetWidth;
      alertBox.classList.add('shake');
    }
  }
  function clearAlert() { alertBox.className = 'alert hidden'; alertBox.textContent = ''; }

  async function api(path, body) {
    const r = await fetch('/api/auth/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
    let data = {}; try { data = await r.json(); } catch (_) {}
    if (!r.ok) { const e = new Error(data.error || 'Error de conexión.'); e.data = data; throw e; }
    return data;
  }
  async function busy(form, fn) {
    const btn = form.querySelector('.btn'); const label = btn.textContent;
    btn.disabled = true; btn.textContent = 'Procesando…';
    try { await fn(); } catch (e) { msg(e.message); } finally { btn.disabled = false; btn.textContent = label; }
  }

  document.querySelectorAll('[data-go]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    transitionTo(a.dataset.go);
  }));

  if (overlayBtn) {
    overlayBtn.addEventListener('click', () => {
      const isCurrentlyRegister = stage && stage.classList.contains('is-register');
      transitionTo(isCurrentlyRegister ? 'login' : 'register');
    });
  }

  document.querySelectorAll('[data-eye]').forEach((b) => b.addEventListener('click', () => {
    const i = $(b.dataset.eye); const hide = i.type === 'text';
    i.type = hide ? 'password' : 'text'; b.textContent = hide ? 'Ver' : 'Ocultar';
  }));

  // Código de 6 dígitos
  function setupCode(box) {
    const ins = [...box.querySelectorAll('input')];
    ins.forEach((inp, i) => {
      inp.addEventListener('input', () => {
        inp.value = inp.value.replace(/\D/g, '').slice(-1);
        if (inp.value && i < 5) ins[i + 1].focus();
      });
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !inp.value && i > 0) ins[i - 1].focus();
        if (e.key === 'ArrowLeft' && i > 0) ins[i - 1].focus();
        if (e.key === 'ArrowRight' && i < 5) ins[i + 1].focus();
      });
      inp.addEventListener('paste', (e) => {
        e.preventDefault();
        const t = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
        t.split('').forEach((c, k) => { ins[k].value = c; });
        (ins[Math.min(t.length, 5)]).focus();
      });
    });
  }
  document.querySelectorAll('.code').forEach(setupCode);
  const getCode = (name) => [...document.querySelectorAll(`[data-code="${name}"] input`)].map((i) => i.value).join('');
  const clearCode = (name) => { const l = [...document.querySelectorAll(`[data-code="${name}"] input`)]; l.forEach((i) => (i.value = '')); l[0].focus(); };

  // Fortaleza de contraseña
  const pwOk = (p) => p.length >= 8 && p.length <= 72 && /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p);
  $('r-pw').addEventListener('input', (e) => {
    const p = e.target.value; let s = 0;
    if (p.length >= 8) s++; if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p) || p.length >= 12) s++;
    const bar = $('meter-bar');
    bar.style.width = (s * 25) + '%';
    bar.style.background = ['#ff5d6c', '#ff5d6c', '#ffb020', '#00d9a3', '#00d9a3'][s];
    $('meter-text').textContent = p ? ['Muy débil', 'Débil', 'Aceptable', 'Buena', 'Excelente'][s] : 'Usa mayúscula, minúscula y número.';
  });

  // Reenvío con cuenta regresiva
  function cooldown(btn, secs = 60) {
    clearInterval(state.timers[btn.id]); let n = secs; btn.disabled = true;
    const tick = () => { btn.textContent = n > 0 ? `Reenviar código (${n}s)` : 'Reenviar código'; if (n <= 0) { btn.disabled = false; clearInterval(state.timers[btn.id]); } n--; };
    tick(); state.timers[btn.id] = setInterval(tick, 1000);
  }
  async function resend(btn, proposito) {
    try { await api('resend-code', { correo: state.correo, proposito }); msg('Te enviamos un nuevo código.', 'ok'); cooldown(btn); }
    catch (e) { msg(e.message); }
  }
  $('v-resend').addEventListener('click', () => resend($('v-resend'), 'verificar_correo'));
  $('x-resend').addEventListener('click', () => resend($('x-resend'), 'reset_password'));

  function goVerify(correo) { state.correo = correo; $('v-mail').textContent = correo; show('verify'); cooldown($('v-resend')); }
  function enter() { window.location.href = '/'; }

  // LOGIN
  $('view-login').addEventListener('submit', (e) => {
    e.preventDefault();
    const identificador = $('l-id').value.trim(), password = $('l-pw').value;
    if (!identificador || !password) return msg('Completa todos los campos.');
    if (!$('l-terms').checked) return msg('Debes aceptar los Términos y Condiciones y la Política de Privacidad para continuar.');
    busy(e.target, async () => {
      try { await api('login', { identificador, password, aceptaTerminos: true }); enter(); }
      catch (err) { if (err.data && err.data.needsVerification) { goVerify(err.data.correo); msg('Verifica tu correo para continuar. Enviamos un código nuevo.', 'ok'); } else throw err; }
    });
  });

  // REGISTRO
  $('view-register').addEventListener('submit', (e) => {
    e.preventDefault();
    const usuario = $('r-user').value.trim(), correo = $('r-mail').value.trim(), password = $('r-pw').value;
    if (!/^[a-zA-Z0-9_.]{3,20}$/.test(usuario)) return msg('Usuario: 3-20 caracteres (letras, números, _ y .).');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) return msg('Correo inválido.');
    if (!pwOk(password)) return msg('La contraseña necesita 8+ caracteres, mayúscula, minúscula y número.');
    if (password !== $('r-pw2').value) return msg('Las contraseñas no coinciden.');
    if (!$('r-terms').checked) return msg('Debes aceptar los Términos y Condiciones y la Política de Privacidad para crear la cuenta.');
    busy(e.target, async () => { const r = await api('register', { usuario, correo, password, aceptaTerminos: true }); goVerify(r.correo); msg('Código enviado a su correo electrónico, por favor revise su Bandeja de Entrada (Incluyendo Spam).', 'ok'); });
  });

  // VERIFICAR
  $('view-verify').addEventListener('submit', (e) => {
    e.preventDefault(); const codigo = getCode('verify');
    if (codigo.length !== 6) return msg('Ingresa los 6 dígitos.');
    busy(e.target, async () => { try { await api('verify-email', { correo: state.correo, codigo }); enter(); } catch (err) { clearCode('verify'); throw err; } });
  });

  // OLVIDÉ
  $('view-forgot').addEventListener('submit', (e) => {
    e.preventDefault(); const correo = $('f-mail').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) return msg('Correo inválido.');
    busy(e.target, async () => {
      await api('forgot', { correo }); state.correo = correo; $('x-mail').textContent = correo; show('reset'); cooldown($('x-resend'));
      msg('Si el correo está registrado, recibirás un código.', 'ok');
    });
  });

  // RESET
  $('view-reset').addEventListener('submit', (e) => {
    e.preventDefault(); const codigo = getCode('reset'), password = $('x-pw').value;
    if (codigo.length !== 6) return msg('Ingresa los 6 dígitos.');
    if (!pwOk(password)) return msg('La contraseña necesita 8+ caracteres, mayúscula, minúscula y número.');
    if (password !== $('x-pw2').value) return msg('Las contraseñas no coinciden.');
    busy(e.target, async () => {
      await api('reset', { correo: state.correo, codigo, password });
      show('login'); $('l-id').value = state.correo; msg('Contraseña actualizada. Ya puedes iniciar sesión.', 'ok');
    });
  });
  if (new URLSearchParams(location.search).get('add') === '1') { msg('Estás agregando otra cuenta. Tu sesión actual seguirá activa.', 'ok'); }
})();

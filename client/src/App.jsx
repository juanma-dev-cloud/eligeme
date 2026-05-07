import { useEffect, useRef, useState } from 'react';
import './App.css';
import { compararLista } from './compara';
const ICO = { pc: '💻', phone: '📱', monitor: '🖥', periferico: '⌨️', componente: '⚡', otros: '📦' };
/** badge + foto si pollination falla: por producto real, no solo por sección */
const TIP = { smartphone: '📱', tablet: '📲', smartwatch: '⌚', feature_phone: '📞' };
const PIL = {
  smartphone: 'Smartphone',
  tablet: 'Tablet',
  smartwatch: 'Smartwatch',
  feature_phone: 'Móvil básico',
};
const CAT_PIL = { pc: 'PC', phone: 'Móvil', monitor: 'Monitor', periferico: 'Periférico', componente: 'Componente', otros: 'Otro' };
const IMG_BY_NAME = {
  'Portátil 15"': "/catalogo/d01.jpg",
  "Portátil gaming": "/catalogo/d02.jpg",
  "PC sobremesa oficina": "/catalogo/d03.jpg",
  "Mini PC": "/catalogo/d04.jpg",
  'Ultrabook 14"': "/catalogo/d05.jpg",
  "Chromebook": "/catalogo/d06.jpg",
  "Torre gamer RGB": "/catalogo/d07.jpg",
  "Smartphone Android": "/catalogo/d08.jpg",
  "iPhone 17 Pro": "/catalogo/d09.jpg",
  'Tablet 10"': "/catalogo/d10.jpg",
  "Smartwatch sport": "/catalogo/d11.jpg",
  "Android gama alta": "/catalogo/d12.jpg",
  "Teléfono básico": "/catalogo/d13.jpg",
  "Monitor 24\" IPS": "/catalogo/d14.jpg",
  "Altavoz BT": "/catalogo/d25.jpg",
  "Gamepad inalámbrico": "/catalogo/d26.jpg",
  "SSD NVMe 1TB": "/catalogo/d27.jpg",
  "RAM DDR4 16GB": "/catalogo/d28.jpg",
  "Fuente 650W 80+": "/catalogo/d29.jpg",
  "Router Wi‑Fi 6": "/catalogo/d30.jpg",
  "Switch 8 puertos": "/catalogo/d31.jpg",
  "Disco HDD 2TB": "/catalogo/d32.jpg",
  "Hub USB‑C 7 en 1": "/catalogo/d33.jpg",
  "SSD externo 500GB": "/catalogo/d34.jpg",
  "Placa base AM5": "/catalogo/d35.jpg",
  "Caja ATX mesh": "/catalogo/d36.jpg",
};
function imgOk(p = {}) { return IMG_BY_NAME[p.nombre] || p.imagen || ''; }
function pillYEmoji(p) {
  if (p.tipo && TIP[p.tipo]) return [PIL[p.tipo] || p.tipo, TIP[p.tipo]];
  const c = p.categoria || '';
  return [CAT_PIL[c] || c || '—', ICO[c] || '🛒'];
}
const ROOT = ((import.meta.env.VITE_API_URL || 'http://127.0.0.1:4000').replace(/\/$/, ''));

function FotoProd({ url, emoji }) {
  const [mal, setMal] = useState(!url);
  if (mal) return <div className="card-art" aria-hidden="true">{emoji}</div>;
  return (
    <div className="card-photo">
      <img src={url} alt="" referrerPolicy="no-referrer" loading="lazy" onError={() => setMal(true)} />
    </div>
  );
}
function api(path, opts = {}) {
  const h = { 'Content-Type': 'application/json', ...opts.headers };
  const t = localStorage.getItem('t');
  if (t) h.Authorization = 'Bearer ' + t;
  const u = path.startsWith('http') ? path : ROOT + path;
  return fetch(u, { ...opts, headers: h })
    .then(async (r) => {
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(typeof j.error === 'string' && j.error ? j.error : 'Error ' + r.status);
      return j;
    })
    .catch((e) => {
      if (e instanceof TypeError)
        throw new Error('No hay servidor API. En otra terminal: cd server → npm start (puerto 4000). Mongo no hace falta: sin él se guardan usuarios en archivo.');
      throw e instanceof Error ? e : new Error('fallo red');
    });
}
function nombreVisible(x = {}) {
  const n = String(x.nombre || '').trim();
  if (n) return n;
  const e = String(x.email || '').toLowerCase().trim();
  if (e === 'admin@admin.es') return 'administrador';
  if (e === 'hola@hola.es') return 'hola';
  return x.email || '';
}
function esSesionInvalida(msg = '') {
  const m = String(msg || '').toLowerCase();
  return m.includes('no user') || m.includes('token malo') || m.includes('sin token') || m.includes('401');
}
export default function App() {
  const [page, setPage] = useState(() => localStorage.getItem('page') || 'tienda');
  const [log, setLog] = useState(() => !!localStorage.getItem('t'));
  const [sesEmail, setSesEmail] = useState(() => localStorage.getItem('se') || '');
  const [email, setE] = useState(''), [pass, setP] = useState(''), [nom, setNom] = useState(''), [ape, setApe] = useState(''), [tel, setTel] = useState(''), [msg, setM] = useState('');
  const [adm, setAdm] = useState(false), [cred, setCred] = useState(0), [esp, setEsp] = useState(false), [cmpM, setCmpM] = useState(''), [miEmail, setMiEmail] = useState('');
  const [admTab, setAdmTab] = useState('usuarios'), [users, setUsers] = useState([]), [notifs, setNotifs] = useState([]), [uForm, setUForm] = useState(null), [nuevoE, setNuevoE] = useState(''), [nuevoP, setNuevoP] = useState('');
  const [list, setL] = useState([]), [cat, setCat] = useState(() => localStorage.getItem('cat') || 'todas');
  const [presC, setPresC] = useState(''), [usoC, setUsoC] = useState('general'), [prioC, setPrioC] = useState('mix'), [cmpOn, setCmpOn] = useState(false);
  const [paySecs, setPaySecs] = useState(0);
  const [payDone, setPayDone] = useState(false);
  const [toast, setToast] = useState('');
  const [credFlash, setCredFlash] = useState(false);
  const [prodVer, setProdVer] = useState(null);
  const [perfil, setPerfil] = useState({ email: '', nombre: '', apellidos: '', telefono: '' });
  const [editCampo, setEditCampo] = useState('');
  const [editVal, setEditVal] = useState('');
  const prevCred = useRef(0), prevEsp = useRef(false);
  const precioCmp = cat === 'todas' ? 4.99 : 2.99;
  function cerrarSesionPorError() {
    localStorage.removeItem('t');
    localStorage.removeItem('se');
    setLog(false);
    setSesEmail('');
    setAdm(false);
    setPage('login');
    setM('Tu sesión caducó. Entra de nuevo.');
  }
  async function syncMe() {
    let x;
    try { x = await api('/api/auth/me'); }
    catch (e) {
      if (!String(e.message || '').includes('404') || !sesEmail) throw e;
      x = await api('/api/auth/me?email=' + encodeURIComponent(sesEmail));
    }
    setAdm(!!x.admin);
    setMiEmail(nombreVisible(x));
    setPerfil({ email: x.email || '', nombre: x.nombre || '', apellidos: x.apellidos || '', telefono: x.telefono || '' });
    if (x.email) { localStorage.setItem('se', x.email); setSesEmail(x.email); }
    return x;
  }
  useEffect(() => {
    api('/api/productos')
      .then((x) => { setL(Array.isArray(x) ? x : []); })
      .catch(() => setL([]));
  }, []);
  useEffect(() => { localStorage.setItem('page', page); }, [page]);
  useEffect(() => { localStorage.setItem('cat', cat); }, [cat]);
  useEffect(() => { if (!log) setCmpOn(false); }, [log]);
  useEffect(() => {
    if (!log && (page === 'perfil' || page === 'admin' || page === 'pasarela')) setPage('tienda');
  }, [log, page]);
  useEffect(() => {
    if (!log) { setAdm(false); setCred(0); setEsp(false); setMiEmail(''); return; }
    syncMe().catch((e) => { if (esSesionInvalida(e.message)) cerrarSesionPorError(); });
    api('/api/comparativa/creditos').then((x) => { const n = x.n || 0, e = !!x.espera; setCred(n); setEsp(e); prevCred.current = n; prevEsp.current = e; }).catch(() => {});
  }, [log]);
  useEffect(() => {
    if (page !== 'perfil' || !log) return;
    syncMe().catch((e) => {
      if (esSesionInvalida(e.message)) cerrarSesionPorError();
    });
  }, [page, log]);
  useEffect(() => {
    if (!log || adm) return;
    const t = setInterval(async () => {
      try {
        const x = await api('/api/comparativa/creditos');
        const n = x.n || 0, e = !!x.espera;
        if (prevEsp.current && !e && n > prevCred.current) {
          setPayDone(true);
          setCmpM('Pago confirmado. Ya puedes comparar.');
          setToast('Pago realizado: se ha añadido 1 token para usar el comparador.');
          setCredFlash(true);
          setTimeout(() => setCredFlash(false), 3000);
          setTimeout(() => setToast(''), 2600);
          if (page === 'pasarela') setTimeout(() => setPage('tienda'), 1400);
        }
        setCred(n); setEsp(e); prevCred.current = n; prevEsp.current = e;
      } catch {}
    }, 3000);
    return () => clearInterval(t);
  }, [log, adm, page]);
  useEffect(() => {
    if (page !== 'pasarela') return;
    const t = setInterval(() => setPaySecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [page]);
  useEffect(() => {
    if (page !== 'admin' || !adm) return;
    (async () => {
      try { setUsers(await api('/api/admin/usuarios')); } catch (e) { setUsers([]); }
      try { setNotifs(await api('/api/admin/notificaciones')); } catch (e) { setNotifs([]); }
    })();
  }, [page, adm]);
  useEffect(() => {
    if (page !== 'admin' || !adm || admTab !== 'notifs') return;
    const t = setInterval(async () => {
      try { setNotifs(await api('/api/admin/notificaciones')); } catch (e) {}
    }, 1200);
    return () => clearInterval(t);
  }, [page, adm, admTab]);
  async function login() {
    try {
      const x = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password: pass }) });
      if (x.token) { localStorage.setItem('t', x.token); localStorage.setItem('se', x.email || email); setSesEmail(x.email || email); setLog(true); setAdm(!!x.admin); setMiEmail(nombreVisible({ ...x, email: x.email || email })); setM(''); setE(''); setP(''); setPage('tienda'); } else setM(x.error || 'error');
    } catch (e) { setM(String(e.message || 'error')); }
  }
  async function registro() {
    try {
      const x = await api('/api/auth/registro', { method: 'POST', body: JSON.stringify({ email, password: pass, nombre: nom, apellidos: ape, telefono: tel }) });
      if (x.ok) { setM('Listo: entra con tu email y contraseña.'); setNom(''); setApe(''); setTel(''); setPage('login'); } else setM(x.error);
    } catch (e) { setM(String(e.message || 'error')); }
  }
  async function refCred() {
    try { const x = await api('/api/comparativa/creditos'); const n = x.n || 0, e = !!x.espera; setCred(n); setEsp(e); prevCred.current = n; prevEsp.current = e; } catch (e) {}
  }
  async function solPago() {
    try { await api('/api/comparativa/solicitar', { method: 'POST', body: JSON.stringify({ euros: precioCmp }) }); setCmpM('Pedido al admin. Espera confirmación.'); setPayDone(false); setPaySecs(0); setPage('pasarela'); refCred(); }
    catch (e) { const m = String(e.message || ''); setCmpM(m.includes('404') ? '' : m); }
  }
  async function activCmp() {
    if (cmpOn) return;
    if (adm) { setCmpOn(true); setCmpM(''); return; }
    try { await api('/api/comparativa/usar', { method: 'POST' }); setCmpOn(true); setCmpM(''); refCred(); }
    catch (e) { const m = String(e.message || ''); setCmpM(m.includes('404') ? '' : m); }
  }
  function resetFiltros() {
    setPresC('');
    setUsoC('general');
    setPrioC('mix');
    setCmpOn(false);
  }
  async function loadAdmin() {
    try { setUsers(await api('/api/admin/usuarios')); } catch (e) { setUsers([]); }
    try { setNotifs(await api('/api/admin/notificaciones')); } catch (e) { setNotifs([]); }
  }
  async function saveUserEdit() {
    if (!uForm) return;
    const b = { email: uForm.email, uso: uForm.uso || undefined, presupuesto: uForm.presupuesto === '' || uForm.presupuesto == null ? undefined : Number(uForm.presupuesto) };
    if (uForm.password) b.password = uForm.password;
    await api('/api/admin/usuarios/' + uForm.id, { method: 'PUT', body: JSON.stringify(b) });
    setUForm(null); await loadAdmin();
  }
  async function crearAdmUser() {
    if (!nuevoE || !nuevoP) { alert('rellena email y clave'); return; }
    try {
      await api('/api/admin/usuarios', { method: 'POST', body: JSON.stringify({ email: nuevoE, password: nuevoP }) });
      setNuevoE(''); setNuevoP(''); await loadAdmin();
    } catch (e) { alert(String(e.message || 'error')); }
  }
  async function delUser(id) {
    if (!window.confirm('¿Borrar usuario?')) return;
    await api('/api/admin/usuarios/' + id, { method: 'DELETE' }); await loadAdmin();
  }
  async function aceptPagoNotif(id) {
    try { await api('/api/admin/notificaciones/confirmar', { method: 'POST', body: JSON.stringify({ id }) }); await loadAdmin(); } catch (e) { alert(e.message); }
  }
  async function guardarCampo(campo) {
    try {
      if (!campo) return;
      const body = { [campo]: editVal, email: sesEmail || perfil.email };
      let x;
      try {
        x = await api('/api/auth/me', { method: 'PUT', body: JSON.stringify(body) });
      } catch (e) {
        const m = String(e.message || '');
        if (!m.includes('404')) throw e;
        try { x = await api('/api/auth/me', { method: 'PATCH', body: JSON.stringify(body) }); }
        catch (e2) {
          const m2 = String(e2.message || '');
          if (!m2.includes('404')) throw e2;
          x = await api('/api/auth/me/editar', { method: 'POST', body: JSON.stringify(body) });
        }
      }
      if (x?.ok) {
        setPerfil((p) => ({ ...p, [campo]: editVal }));
        setEditCampo('');
        setEditVal('');
        if (x.user) setMiEmail(nombreVisible(x.user));
        await syncMe();
        setToast('Perfil actualizado.');
        setTimeout(() => setToast(''), 2200);
      }
    } catch (e) {
      const m = String(e.message || 'error');
      if (esSesionInvalida(m)) { cerrarSesionPorError(); return; }
      alert(m);
    }
  }
  const tit = { pc: 'PC y portátiles', phone: 'Smartphones y tablets', monitor: 'Monitores', periferico: 'Periféricos', componente: 'Componentes y redes', otros: 'Otros' };
  const ord = ['pc', 'phone', 'monitor', 'periferico', 'componente'];
  const grupos = ord.map((c) => ({ c, items: list.filter((p) => p.categoria === c) })).filter((g) => g.items.length);
  const demas = list.filter((p) => !ord.includes(p.categoria));
  if (demas.length) grupos.push({ c: 'otros', items: demas });
  const ver = cat === 'todas' ? list : list.filter((p) => p.categoria === cat);
  const key = (p, i) => (p._id != null ? String(p._id) : 'x' + i);

  function bloqueComparador(items) {
    if (!cmpOn) return null;
    const top = compararLista(items, presC, usoC, prioC);
    if (!top.length) return <div className="reco vacio">Sin productos dentro de tu máximo € en este bloque.</div>;
    const a = top[0];
    return (
      <div className="reco ideas-clave">
        <span className="tag">Idea clave</span>
        <p><strong>{a.p.nombre}</strong> — {a.p.precio} € · {a.texto}</p>
      </div>
    );
  }

  function mismo(p, q) { return q && String(p._id ?? p.nombre) === String(q._id ?? q.nombre); }

  function grilla(items) {
    const orden = cmpOn ? compararLista(items, presC, usoC, prioC) : [];
    const p1 = orden[0]?.p;
    return (
      <div className="grid">
        {items.map((pr, i) => {
          let cx = 'card';
          if (cmpOn && mismo(pr, p1)) cx += ' mejor';
          const catk = pr.categoria || '';
          const [txPill, em] = pillYEmoji(pr);
          return (
            <article key={key(pr, i)} className={cx} data-cat={catk}>
              <FotoProd url={imgOk(pr)} emoji={em} />
              <span className="catpill">{txPill}</span>
              <h3>{pr.nombre}</h3>
              <p className="spec">{pr.specs}</p>
              <div className="precWrap"><b className="price">{pr.precio} €</b><button type="button" className="buyBtn" onClick={() => setProdVer(pr)}>Ver</button></div>
            </article>
          );
        })}
      </div>
    );
  }

  const pasoValida = paySecs < 2 ? 'run' : 'ok';
  const pasoRegistra = paySecs >= 2 ? (paySecs < 4 ? 'run' : 'ok') : '';
  const pasoPendiente = cred > 0 ? 'ok' : (paySecs >= 4 ? 'run' : '');
  const pasoConfirmado = payDone ? 'ok run' : '';

  return (
    <div className="shell">
      {toast && <div className="toastSimple">{toast}</div>}
      <header className="bar">
        <div className="brand"><strong>ELIGEME</strong><span>tienda informática</span></div>
        <nav>
          <button type="button" onClick={() => { setPage('tienda'); setCat('todas'); }}>Catálogo</button>
          <button type="button" onClick={() => { setPage('tienda'); setCat('pc'); }}>PC / portátiles</button>
          <button type="button" onClick={() => { setPage('tienda'); setCat('phone'); }}>Smartphones</button>
          <button type="button" onClick={() => { setPage('tienda'); setCat('monitor'); }}>Monitores</button>
          <button type="button" onClick={() => { setPage('tienda'); setCat('periferico'); }}>Periféricos</button>
          <button type="button" onClick={() => { setPage('tienda'); setCat('componente'); }}>Componentes</button>
        </nav>
        <div className="auth">
          {log && <button type="button" className="outline" onClick={() => setPage('perfil')}>Mi perfil</button>}
          {log && adm && <button type="button" className="outline" onClick={() => setPage('admin')}>Admin</button>}
          {log ? <><span className="userSesion">{miEmail}</span><button type="button" onClick={() => { localStorage.removeItem('t'); localStorage.removeItem('se'); setSesEmail(''); setLog(false); setPage('tienda'); }}>Salir</button></> : (
            <><button type="button" className="outline" onClick={() => { setPage('login'); setM(''); }}>Login</button>
            <button type="button" onClick={() => { setPage('registro'); setM(''); }}>Registro</button></>
          )}
        </div>
      </header>
      <main className="main">
        {page === 'tienda' && (
          <>
            <section className="hero">
              <p className="hero-kicker">Comparación inteligente</p>
              <h1 className="hero-title">Tu compra tech, <span className="grad">comparada con sentido</span></h1>
              <p className="hero-desc">Decide con criterio: filtra por presupuesto y uso y te sugerimos lo que mejor encaja en cada categoría.</p>
              <div className="hero-bites">
                <span>✓ Comparativa por uso</span>
                <span>✓ {log ? 'Sugerencias por sección' : 'Comparador tras registro'}</span>
                <span>✓ Catálogo amplio IT</span>
              </div>
            </section>
            <p className="lead-sub">{log ? (adm ? 'Como administrador puedes usar el comparador directamente en todas las categorías.' : 'Comparar en catálogo completo cuesta 4,99 € y en una categoría concreta 2,99 €; pides el cobro, el admin lo confirma y ganas 1 uso del comparador.') : 'Aquí tienes todo el muestrario. Catálogo abierto; el comparador por presupuesto/uso solo está disponible si entras con tu cuenta.'}</p>
            {log ? (
              <div className="comparador panel">
                <strong>Comparador</strong>
                <div className={"hint credHintRow " + (credFlash ? "credFlash" : "")}>
                  {adm ? 'Puedes lanzar comparativas desde este panel.' : <>
                    <span>Tienes <b>{cred}</b> crédito(s). {credFlash && <span className="credPlus">+1</span>} {esp ? 'Hay una solicitud de pago en revisión.' : ''}</span>
                    <button type="button" className="ghostSmall credRefreshBtn" onClick={refCred}>Actualizar</button>
                  </>}
                </div>
                <div className="cols">
                  <label>Máximo € <input type="number" placeholder="vacío = sin límite" value={presC} onChange={(e) => setPresC(e.target.value)} /></label>
                  <label>Uso
                    <select value={usoC} onChange={(e) => setUsoC(e.target.value)}>
                      <option value="general">general</option>
                      <option value="gaming">juegos</option>
                      <option value="oficina">oficina</option>
                      <option value="estudio">estudio / creativo</option>
                      <option value="casa_light">uso suave / familia</option>
                      <option value="red">red / casa conectada</option>
                    </select>
                  </label>
                  <label>Prioridad
                    <select value={prioC} onChange={(e) => setPrioC(e.target.value)}>
                      <option value="mix">equilibrio</option>
                      <option value="precio">precio bajo</option>
                      <option value="potencia">más potencia</option>
                    </select>
                  </label>
                </div>
                {!adm && <div className="payRow">
                  <button type="button" className="outline" disabled={esp} onClick={solPago}>Pagar {precioCmp.toFixed(2).replace('.', ',')} €</button>
                </div>}
                <button type="button" className="go" disabled={(!adm && cred < 1) || cmpOn} onClick={activCmp}>Buscar mejor en cada categoría</button>
                <button type="button" className="ghostSmall" onClick={resetFiltros}>Restablecer filtros</button>
                {cmpM && !String(cmpM).includes('404') && <p className="hint">{cmpM}</p>}
              </div>
            ) : (
              <div className="comparador panel">
                <strong>Comparador solo con cuenta</strong>
                <p className="hint">Regístrate (gratis) o inicia sesión para usar presupuesto máximo, tipo de uso y ver la mejor opción en cada sección.</p>
                <button type="button" className="go" onClick={() => { setPage('login'); setM(''); }}>Entrar</button>
                <button type="button" className="outline" onClick={() => { setPage('registro'); setM(''); }}>Crear cuenta</button>
              </div>
            )}
            {cat === 'todas' ? grupos.map(({ c, items }) => (
              <section key={c} className="seccion panel" id={'sec-' + c} data-cat={c}>
                <div className="secHead">
                  <span className="ico" aria-hidden="true">{ICO[c] ?? '🛒'}</span>
                  <div className="secTit"><h2>{tit[c] || c}</h2><small>{log ? 'comparador de esta zona' : 'catálogo'}</small></div>
                </div>
                {bloqueComparador(items)}
                {grilla(items)}
              </section>
            )) : (
              <section className="seccion panel solo" data-cat={cat}>
                <div className="secHead">
                  <span className="ico" aria-hidden="true">{ICO[cat] ?? '🛒'}</span>
                  <div className="secTit"><h2 className="sec">{tit[cat] || cat}</h2><small>{log ? 'comparador de esta zona' : 'catálogo'}</small></div>
                </div>
                {bloqueComparador(ver)}
                {grilla(ver)}
              </section>
            )}
          </>
        )}
        {page === 'admin' && log && (
          <div className="formbox panel adminPanel">
            <div className="adminHead">
              <h2>Panel administrador</h2>
              <button type="button" className="btnBack" onClick={() => setPage('tienda')}>Volver</button>
            </div>
            {!adm ? <p className="hint">Solo el admin puede usar esto.</p> : (
              <>
                <div className="adminTabs">
                  <button type="button" className={admTab === 'usuarios' ? 'go' : 'ghostSmall'} onClick={() => setAdmTab('usuarios')}>Usuarios</button>
                  <button type="button" className={admTab === 'notifs' ? 'go' : 'ghostSmall'} onClick={() => setAdmTab('notifs')}>Notificaciones</button>
                </div>
                {admTab === 'usuarios' && (
                  <div className="adminUsuarios">
                    <p className="hint">Todos los registros. Crear / editar / borrar.</p>
                    <div className="nuevoUsuario">
                      <input value={nuevoE} onChange={(e) => setNuevoE(e.target.value)} placeholder="email nuevo" />
                      <input type="password" value={nuevoP} onChange={(e) => setNuevoP(e.target.value)} placeholder="clave" />
                      <button type="button" className="go" onClick={crearAdmUser}>Crear</button>
                    </div>
                    <table className="adminTable">
                      <thead><tr><th>Email</th><th>Uso</th><th>Presupuesto</th><th>Clave nueva</th><th></th></tr></thead>
                      <tbody>
                        {users.map((u) => (
                          <tr key={String(u._id)}>
                            {(uForm && uForm.id === String(u._id)) ? (
                              <>
                                <td><input value={uForm.email} onChange={(e) => setUForm({ ...uForm, email: e.target.value })} /></td>
                                <td><input value={uForm.uso} onChange={(e) => setUForm({ ...uForm, uso: e.target.value })} /></td>
                                <td><input value={String(uForm.presupuesto ?? '')} onChange={(e) => setUForm({ ...uForm, presupuesto: e.target.value })} placeholder="opcional" /></td>
                                <td><input type="password" value={uForm.password} onChange={(e) => setUForm({ ...uForm, password: e.target.value })} placeholder="vacío=no cambiar" /></td>
                                <td><button type="button" className="go" onClick={saveUserEdit}>Guardar</button>{' '}<button type="button" className="ghostSmall" onClick={() => setUForm(null)}>X</button></td>
                              </>
                            ) : (
                              <>
                                <td>{u.email}</td>
                                <td>{u.uso || '—'}</td>
                                <td>{u.presupuesto ?? '—'}</td>
                                <td>—</td>
                                <td><button type="button" className="btnEdit" onClick={() => setUForm({ id: String(u._id), email: u.email || '', uso: u.uso || '', presupuesto: String(u.presupuesto ?? ''), password: '' })}>Editar</button>{' '}<button type="button" className="btnEdit" onClick={() => delUser(String(u._id))}>Borrar</button></td>
                              </>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {admTab === 'notifs' && (
                  <div className="adminNotifs">
                    <p className="hint">Cuando un usuario pide el cobro simulado, aparece aquí. Aceptar suma 1 crédito para comparar.</p>
                    {notifs.length ? (
                      <ul className="payList">
                        {notifs.map((n) => (
                          <li key={n.id}><span><b>{n.email}</b></span><span>{n.mensaje}</span><button type="button" className="go" onClick={() => aceptPagoNotif(n.id)}>Aceptar pago simulado</button></li>
                        ))}
                      </ul>
                    ) : <p className="hint">No hay pendientes.</p>}
                  </div>
                )}
              </>
            )}
          </div>
        )}
        {page === 'perfil' && log && (
          <div className="formbox panel perfilBox">
            <h2>Mi perfil</h2>
            <div className="perfilFila"><small>Email</small><div className="perfilDato fijo">{perfil.email || '—'}</div></div>
            <div className="perfilFila"><small>Nombre</small>{editCampo === 'nombre' ? <div><input value={editVal} onChange={(e) => setEditVal(e.target.value)} placeholder="nombre" /><button type="button" onClick={() => guardarCampo('nombre')}>Guardar</button><button type="button" className="btnBack" onClick={() => setEditCampo('')}>Cancelar</button></div> : <div className="perfilView"><div className="perfilDato">{perfil.nombre || '—'}</div><button type="button" className="btnEdit" onClick={() => { setEditCampo('nombre'); setEditVal(perfil.nombre || ''); }}>Editar</button></div>}</div>
            <div className="perfilFila"><small>Apellidos</small>{editCampo === 'apellidos' ? <div><input value={editVal} onChange={(e) => setEditVal(e.target.value)} placeholder="apellidos" /><button type="button" onClick={() => guardarCampo('apellidos')}>Guardar</button><button type="button" className="btnBack" onClick={() => setEditCampo('')}>Cancelar</button></div> : <div className="perfilView"><div className="perfilDato">{perfil.apellidos || '—'}</div><button type="button" className="btnEdit" onClick={() => { setEditCampo('apellidos'); setEditVal(perfil.apellidos || ''); }}>Editar</button></div>}</div>
            <div className="perfilFila"><small>Teléfono</small>{editCampo === 'telefono' ? <div><input value={editVal} onChange={(e) => setEditVal(e.target.value)} placeholder="teléfono" /><button type="button" onClick={() => guardarCampo('telefono')}>Guardar</button><button type="button" className="btnBack" onClick={() => setEditCampo('')}>Cancelar</button></div> : <div className="perfilView"><div className="perfilDato">{perfil.telefono || '—'}</div><button type="button" className="btnEdit" onClick={() => { setEditCampo('telefono'); setEditVal(perfil.telefono || ''); }}>Editar</button></div>}</div>
            <button type="button" className="btnBack" onClick={() => setPage('tienda')}>Volver</button>
          </div>
        )}
        {page === 'pasarela' && log && !adm && (
          <div className="panel pasarela">
            <h2>Procesando pago</h2>
            <p className="hint">Conectando con pasarela... Tiempo: {paySecs}s</p>
            <div className="pasarelaSpin" aria-hidden="true" />
            <ul className="pasosPago">
              <li className={pasoValida}>Validando operación</li>
              <li className={pasoRegistra}>Registrando solicitud</li>
              <li className={pasoPendiente}>Pendiente de confirmación</li>
              <li className={pasoConfirmado}>Pago confirmado</li>
            </ul>
            <p className="hint">Te devolvemos al comparador automáticamente cuando se confirme.</p>
            <button type="button" className="ghost" onClick={() => setPage('tienda')}>Volver al catálogo</button>
          </div>
        )}
        {(page === 'login' || page === 'registro') && (
          <div className="formbox">
            <h2>{page === 'login' ? 'Entrar' : 'Registro'}</h2>
            <input value={email} onChange={(e) => setE(e.target.value)} placeholder="email" />
            <input type="password" value={pass} onChange={(e) => setP(e.target.value)} placeholder="contraseña" />
            {page === 'registro' && <input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="nombre" />}
            {page === 'registro' && <input value={ape} onChange={(e) => setApe(e.target.value)} placeholder="apellidos" />}
            {page === 'registro' && <input value={tel} onChange={(e) => setTel(e.target.value)} placeholder="teléfono (opcional)" />}
            {page === 'login' ? <button type="button" onClick={login}>Entrar</button> : <button type="button" onClick={registro}>Crear cuenta</button>}
            <button type="button" className="ghost" onClick={() => setPage('tienda')}>Volver</button>
            {msg && <p className="m">{msg}</p>}
          </div>
        )}
      </main>
      {prodVer && (
        <div className="modalWrap" onClick={() => setProdVer(null)}>
          <div className="modalBox" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modalClose" onClick={() => setProdVer(null)}>X</button>
            <h3>{prodVer.nombre}</h3>
            <div className="modalImg"><img src={imgOk(prodVer)} alt={prodVer.nombre} /></div>
            <p><b>Precio:</b> {prodVer.precio} €</p>
            <p><b>Categoría:</b> {prodVer.categoria || '—'}</p>
            <div className="specBox">
              <b>Características:</b>
              <ul className="specList">
                {String(prodVer.specs || '').split(/,\s+/).map((x) => x.trim()).filter(Boolean).map((x, i) => <li key={String(i)}>{x}</li>)}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

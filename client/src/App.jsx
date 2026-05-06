import { useEffect, useState } from 'react';
import './App.css';
import { DEMO } from './demoProductos';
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
function pillYEmoji(p) {
  if (p.tipo && TIP[p.tipo]) return [PIL[p.tipo] || p.tipo, TIP[p.tipo]];
  const c = p.categoria || '';
  return [CAT_PIL[c] || c || '—', ICO[c] || '🛒'];
}
const ROOT = (
  import.meta.env.DEV ? '' : ((import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, ''))
);

function FotoProd({ url, emoji }) {
  const [mal, setMal] = useState(!url);
  if (mal) return <div className="card-art" aria-hidden="true">{emoji}</div>;
  return (
    <div className="card-photo">
      <img referrerPolicy="no-referrer" src={url} alt="" loading="lazy" decoding="async" onError={() => setMal(true)} />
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
export default function App() {
  const [page, setPage] = useState('tienda');
  const [log, setLog] = useState(() => !!localStorage.getItem('t'));
  const [email, setE] = useState(''), [pass, setP] = useState(''), [msg, setM] = useState('');
  const [adm, setAdm] = useState(false), [cred, setCred] = useState(0), [esp, setEsp] = useState(false), [cmpM, setCmpM] = useState(''), [miEmail, setMiEmail] = useState('');
  const [admTab, setAdmTab] = useState('usuarios'), [users, setUsers] = useState([]), [notifs, setNotifs] = useState([]), [uForm, setUForm] = useState(null), [nuevoE, setNuevoE] = useState(''), [nuevoP, setNuevoP] = useState('');
  const [list, setL] = useState(DEMO), [cat, setCat] = useState('todas');
  const [presC, setPresC] = useState(''), [usoC, setUsoC] = useState('general'), [prioC, setPrioC] = useState('mix'), [cmpOn, setCmpOn] = useState(false);
  useEffect(() => {
    api('/api/productos')
      .then((x) => { if (Array.isArray(x) && x.length) setL(x); else setL(DEMO); })
      .catch(() => setL(DEMO));
  }, []);
  useEffect(() => { if (!log) setCmpOn(false); }, [log]);
  useEffect(() => {
    if (!log) { setAdm(false); setCred(0); setEsp(false); return; }
    api('/api/auth/me').then((x) => setAdm(!!x.admin)).catch(() => {});
    api('/api/comparativa/creditos').then((x) => { setCred(x.n || 0); setEsp(!!x.espera); }).catch(() => {});
  }, [log]);
  useEffect(() => {
    if (page !== 'admin' || !adm) return;
    (async () => {
      try { setUsers(await api('/api/admin/usuarios')); } catch (e) { setUsers([]); }
      try { setNotifs(await api('/api/admin/notificaciones')); } catch (e) { setNotifs([]); }
    })();
  }, [page, adm]);
  async function login() {
    try {
      const x = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password: pass }) });
      if (x.token) { localStorage.setItem('t', x.token); setLog(true); setAdm(!!x.admin); setM(''); setE(''); setP(''); setPage('tienda'); } else setM(x.error || 'error');
    } catch (e) { setM(String(e.message || 'error')); }
  }
  async function registro() {
    try {
      const x = await api('/api/auth/registro', { method: 'POST', body: JSON.stringify({ email, password: pass }) });
      if (x.ok) { setM('Listo: entra con tu email y contraseña.'); setPage('login'); } else setM(x.error);
    } catch (e) { setM(String(e.message || 'error')); }
  }
  async function refCred() {
    try { const x = await api('/api/comparativa/creditos'); setCred(x.n || 0); setEsp(!!x.espera); } catch (e) {}
  }
  async function solPago() {
    try { await api('/api/comparativa/solicitar', { method: 'POST' }); setCmpM('Pedido al admin. Espera confirmación.'); refCred(); }
    catch (e) { const m = String(e.message || ''); setCmpM(m.includes('404') ? '' : m); }
  }
  async function activCmp() {
    if (cmpOn) return;
    try { await api('/api/comparativa/usar', { method: 'POST' }); setCmpOn(true); setCmpM(''); refCred(); }
    catch (e) { const m = String(e.message || ''); setCmpM(m.includes('404') ? '' : m); }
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
    const a = top[0], b = top[1];
    return (
      <div className="reco ideas-clave">
        <span className="tag">Idea clave</span>
        <p><strong>{a.p.nombre}</strong> — {a.p.precio} € · {a.texto}</p>
        {b && <p className="reco2">2ª opción: {b.p.nombre} ({b.p.precio} €)</p>}
      </div>
    );
  }

  function mismo(p, q) { return q && String(p._id ?? p.nombre) === String(q._id ?? q.nombre); }

  function grilla(items) {
    const orden = cmpOn ? compararLista(items, presC, usoC, prioC) : [];
    const p1 = orden[0]?.p, p2 = orden[1]?.p;
    return (
      <div className="grid">
        {items.map((pr, i) => {
          let cx = 'card';
          if (cmpOn && mismo(pr, p1)) cx += ' mejor';
          else if (cmpOn && mismo(pr, p2)) cx += ' segunda';
          const catk = pr.categoria || '';
          const [txPill, em] = pillYEmoji(pr);
          return (
            <article key={key(pr, i)} className={cx} data-cat={catk}>
              <FotoProd url={pr.imagen} emoji={em} />
              <span className="catpill">{txPill}</span>
              <h3>{pr.nombre}</h3>
              <p className="spec">{pr.specs}</p>
              <div className="precWrap"><b className="price">{pr.precio} €</b><span className="buyHint">ver</span></div>
            </article>
          );
        })}
      </div>
    );
  }

  return (
    <div className="shell">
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
          {log && adm && <button type="button" className="outline" onClick={() => setPage('admin')}>Admin</button>}
          {log ? <button type="button" onClick={() => { localStorage.removeItem('t'); setLog(false); setPage('tienda'); }}>Salir</button> : (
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
            <p className="lead-sub">{log ? 'Cada comparativa son 2,99 € de pago simulado: pides el cobro, el admin lo confirma y ganas 1 uso del comparador.' : 'Aquí tienes todo el muestrario. Catálogo abierto; el comparador por presupuesto/uso solo está disponible si entras con tu cuenta.'}</p>
            {log ? (
              <div className="comparador panel">
                <strong>Comparador (2,99 € por comparativa, simulado)</strong>
                <p className="hint">Tienes <b>{cred}</b> crédito(s). {esp ? 'Hay una solicitud de pago en revisión.' : ''}</p>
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
                <div className="payRow">
                  <button type="button" className="outline" disabled={esp} onClick={solPago}>Pagar 2,99 € (simulado)</button>
                  <button type="button" className="ghostSmall" onClick={refCred}>Actualizar</button>
                </div>
                <button type="button" className="go" disabled={cred < 1 || cmpOn} onClick={activCmp}>Buscar mejor en cada categoría</button>
                <button type="button" className="ghostSmall" onClick={() => setCmpOn(false)}>Quitar filtros recomendados</button>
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
            <h2>Panel administrador</h2>
            <button type="button" className="ghost" onClick={() => setPage('tienda')}>Volver</button>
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
                                <td><button type="button" className="ghostSmall" onClick={() => setUForm({ id: String(u._id), email: u.email || '', uso: u.uso || '', presupuesto: String(u.presupuesto ?? ''), password: '' })}>Editar</button>{' '}<button type="button" className="ghostSmall" onClick={() => delUser(String(u._id))}>Borrar</button></td>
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
        {(page === 'login' || page === 'registro') && (
          <div className="formbox">
            <h2>{page === 'login' ? 'Entrar' : 'Registro'}</h2>
            <input value={email} onChange={(e) => setE(e.target.value)} placeholder="email" />
            <input type="password" value={pass} onChange={(e) => setP(e.target.value)} placeholder="contraseña" />
            {page === 'login' ? <button type="button" onClick={login}>Entrar</button> : <button type="button" onClick={registro}>Crear cuenta</button>}
            <button type="button" className="ghost" onClick={() => setPage('tienda')}>Volver</button>
            {msg && <p className="m">{msg}</p>}
          </div>
        )}
      </main>
    </div>
  );
}

// La cesta: pide los precios a casa-api (config.js) y pinta KPIs, gráfico y tabla.
const $ = (id) => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const eur = (x) => x == null ? '–' : x.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const pct = (x) => x == null ? '–' : (x > 0 ? '+' : '') + (x * 100).toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' %';
const clase = (x) => x == null || Math.abs(x) < 0.005 ? 'flat' : x > 0 ? 'up' : 'down';
const fechaLarga = (f) => new Date(f + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
const restarDias = (f, d) => { const x = new Date(f + 'T12:00'); x.setDate(x.getDate() - d); return x.toISOString().slice(0, 10); };

let DATOS = null, SEL = null, RANGO = 0;
let test = null;

// Serie comparable de un producto: €/kg para productos a peso aproximado, precio si no.
function serie(p) {
  return p.historial.map(([f, precio, ref]) => [f, p.aproximado && ref ? ref : precio]);
}
function serieCesta() {
  const n = DATOS.productos_cesta;
  const completos = DATOS.cesta.filter(([, , c]) => c === n);
  return (completos.length ? completos : DATOS.cesta).map(([f, t]) => [f, t]);
}
// Variación entre el primer valor dentro de la ventana y el último.
function variacion(s, dias) {
  if (s.length < 2) return null;
  const ult = s[s.length - 1];
  const desde = restarDias(ult[0], dias);
  const ini = s.find(([f]) => f >= desde);
  if (!ini || ini[0] === ult[0]) return null;
  return ult[1] / ini[1] - 1;
}

function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
}

function linea(svg, s, w, h, pad, conEjes) {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  if (!s.length) return;
  const vals = s.map(([, v]) => v);
  let min = Math.min(...vals), max = Math.max(...vals);
  if (max - min < max * 0.02) { min -= max * 0.02; max += max * 0.02; } // línea plana: margen visible
  const x = (i) => s.length === 1 ? w / 2 : pad + (i * (w - 2 * pad)) / (s.length - 1);
  const y = (v) => h - pad - ((v - min) * (h - 2 * pad)) / (max - min);
  const color = getComputedStyle(document.body).getPropertyValue('--accent');
  if (conEjes) {
    for (const v of [min, (min + max) / 2, max]) {
      el('line', { x1: 0, x2: w, y1: y(v), y2: y(v), stroke: 'currentColor', 'stroke-opacity': '.12', 'vector-effect': 'non-scaling-stroke' }, svg);
    }
  }
  const d = s.map(([, v], i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  if (s.length > 1) {
    el('path', { d, fill: 'none', stroke: color, 'stroke-width': conEjes ? 2.5 : 1.8, 'vector-effect': 'non-scaling-stroke',
                 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
  }
  const ult = s.length - 1;
  el('circle', { cx: x(ult), cy: y(s[ult][1]), r: conEjes ? 5 : 2.5, fill: color }, svg);
}

function pintarGrafico() {
  let s, titulo, unidad = '';
  if (SEL) {
    const p = DATOS.productos.find((q) => q.clave === SEL);
    s = serie(p);
    unidad = p.aproximado && p.unidad_ref ? ` / ${p.unidad_ref}` : '';
    titulo = `${p.nombre}`;
  } else {
    s = serieCesta();
    titulo = 'Precio de la cesta';
  }
  if (RANGO) { const desde = restarDias(s[s.length - 1][0], RANGO); s = s.filter(([f]) => f >= desde); }
  $('g-tit').textContent = titulo;
  linea($('grafico'), s, 1000, 220, 14, true);
  const vals = s.map(([, v]) => v);
  $('g-pie').textContent = s.length < 2
    ? `De momento solo hay datos del ${fechaLarga(s[0][0])}: ${eur(s[0][1])}${unidad}. El gráfico crecerá cada día.`
    : `${fechaLarga(s[0][0])} → ${fechaLarga(s[s.length - 1][0])} · mínimo ${eur(Math.min(...vals))}${unidad} · máximo ${eur(Math.max(...vals))}${unidad} · ahora ${eur(vals[vals.length - 1])}${unidad}`;
  document.querySelectorAll('#filas tr').forEach((tr) => tr.classList.toggle('sel', tr.dataset.clave === SEL));
}

function pintar() {
  const d = DATOS;
  $('sub').textContent = `${d.super} · ${d.productos.length} productos${d.actualizado ? ' · actualizado ' + new Date(d.actualizado).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' }) : ''}`;
  const sc = serieCesta();
  $('k-total').textContent = eur(sc[sc.length - 1][1]);
  const v30 = variacion(sc, 30);
  $('k-30').textContent = pct(v30); $('k-30').className = 'v ' + clase(v30);
  if (v30 == null) $('k-30-l').textContent = 'Variación a 30 días (aún sin historia)';

  const filas = d.productos.map((p) => ({ p, s: serie(p), v: variacion(serie(p), 30) }));
  const conV = filas.filter((f) => f.v != null);
  const sube = conV.length ? conV.reduce((a, b) => (b.v > a.v ? b : a)) : null;
  const baja = conV.length ? conV.reduce((a, b) => (b.v < a.v ? b : a)) : null;
  for (const [id, f, dir] of [['k-sube', sube, 1], ['k-baja', baja, -1]]) {
    if (f && Math.sign(f.v) === dir) { $(id).textContent = pct(f.v); $(id).className = 'v ' + clase(f.v); $(id + '-l').textContent = f.p.nombre + ' (30 días)'; }
    else { $(id).textContent = '–'; $(id + '-l').textContent = dir > 0 ? 'Nada ha subido (30 días)' : 'Nada ha bajado (30 días)'; }
  }

  const tb = $('filas'); tb.textContent = '';
  for (const { p, s, v } of filas) {
    const h = p.historial[p.historial.length - 1];
    const tr = document.createElement('tr'); tr.dataset.clave = p.clave;
    const td = (txt, cls) => { const c = document.createElement('td'); if (cls) c.className = cls; if (txt != null) c.textContent = txt; tr.appendChild(c); return c; };
    const c1 = td(null);
    const n = document.createElement('div'); n.className = 'nom'; n.textContent = p.nombre; c1.appendChild(n);
    const de = document.createElement('div'); de.className = 'det'; de.textContent = `${p.nombre_super} · ${p.formato || ''}`; c1.appendChild(de);
    td(eur(h[1]) + (p.aproximado ? '*' : ''), 'n');
    td(h[2] != null && p.unidad_ref ? `${eur(h[2])}/${p.unidad_ref}` : '–', 'n hide-m');
    td(pct(v), 'n ' + clase(v));
    const cs = td(null, 'hide-m'); const sv = el('svg', { class: 'spark', viewBox: '0 0 110 28', preserveAspectRatio: 'none' }); cs.appendChild(sv);
    linea(sv, s.slice(-90), 110, 28, 3, false);
    tr.addEventListener('click', () => { SEL = SEL === p.clave ? null : p.clave; pintarGrafico(); });
    tb.appendChild(tr);
  }
  $('t-pie').textContent = d.productos.some((p) => p.aproximado) ? '* a peso: precio de una pieza media; se compara por €/kg' : '';
  pintarGrafico();
}

document.querySelectorAll('#rango button').forEach((b) => b.addEventListener('click', () => {
  RANGO = +b.dataset.d;
  document.querySelectorAll('#rango button').forEach((x) => x.classList.toggle('on', x === b));
  if (DATOS) pintarGrafico();
}));

// Pide los datos a casa-api y los deja con la misma forma que usa el resto del código.
const API = (window.CASA_API || '').replace(/\/$/, '');
$('api-link').href = API + '/docs';
const pedir = (ruta) => fetch(API + ruta).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });

Promise.all([pedir('/basket/summary'), pedir('/basket/products?history=true')])
  .then(([res, prods]) => {
    DATOS = {
      super: res.store,
      actualizado: res.updated_at,
      productos_cesta: res.basket_size,
      cesta: res.days.map((d) => [d.date, d.total, d.products]),
      productos: prods.filter((p) => p.history && p.history.length).map((p) => ({
        clave: p.key, nombre: p.name, nombre_super: p.store_name, formato: p.package,
        unidad_ref: p.unit, aproximado: p.approximate,
        historial: p.history.map((h) => [h.date, h.price, h.unit_price ?? null]),
      })),
    };
    pintar();
  })
  .catch((e) => { $('sub').textContent = 'No he podido cargar los datos (' + e.message + '). Prueba en un rato.'; });

// @ts-nocheck
/* Modelos 3D dos aviões (fuselagem torneada, asas em flecha, motores, pintura da companhia). */
import * as T from "three";

export const LIVERIES = [
  { n: "TAP Air Portugal", body: "#ffffff", belly: "#ffffff", stripe: "#d8232a", tail: "#00a651", text: "#00a651", eng: "#ffffff" },
  { n: "Ryanair", body: "#ffffff", belly: "#0b2a6f", stripe: "#f1c933", tail: "#0b2a6f", text: "#0b2a6f", eng: "#0b2a6f" },
  { n: "easyJet", body: "#ffffff", belly: "#ffffff", stripe: "#ff6600", tail: "#ff6600", text: "#ff6600", eng: "#ff6600" },
  { n: "Lufthansa", body: "#ffffff", belly: "#dfe3e8", stripe: "#0a1d3d", tail: "#0a1d3d", text: "#0a1d3d", eng: "#ffffff" },
  { n: "Emirates", body: "#ffffff", belly: "#ffffff", stripe: "#c8a45c", tail: "#d71921", text: "#d71921", eng: "#ffffff" },
  { n: "British Airways", body: "#ffffff", belly: "#1c2f6b", stripe: "#c8102e", tail: "#1c2f6b", text: "#1c2f6b", eng: "#1c2f6b" },
  { n: "KLM", body: "#00a1de", belly: "#ffffff", stripe: "#003d7c", tail: "#00a1de", text: "#ffffff", eng: "#ffffff" },
  { n: "Azores Airlines", body: "#ffffff", belly: "#ffffff", stripe: "#0077c8", tail: "#005b9f", text: "#005b9f", eng: "#005b9f" },
  { n: "DHL", body: "#ffcc00", belly: "#ffcc00", stripe: "#d40511", tail: "#ffcc00", text: "#d40511", eng: "#ffcc00" },
];
const GA_LIV = { n: "CS-AVA", body: "#f7f7f4", belly: "#f7f7f4", stripe: "#c8102e", tail: "#c8102e", text: "#1b2340", eng: "#f7f7f4" };

const lam = (c) => new T.MeshLambertMaterial({ color: c, side: T.DoubleSide });
const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); return o; };
const tube = (rAft, rFront, len, seg = 20) => { const g = new T.CylinderGeometry(rAft, rFront, len, seg); g.rotateX(Math.PI / 2); return g; };

/** Painel de asa: raiz em x=0 (bordo de ataque em z=0), ponta em x=span recuada `sweep`. */
function panel(span, cr, ct, sweep, th) {
  const t2 = th * 0.4;
  const v = [
    [0, th / 2, 0], [0, th / 2, cr], [span, t2 / 2, sweep + ct], [span, t2 / 2, sweep],
    [0, -th / 2, 0], [0, -th / 2, cr], [span, -t2 / 2, sweep + ct], [span, -t2 / 2, sweep],
  ];
  const p = [];
  for (const f of [[0, 1, 2, 3], [7, 6, 5, 4], [0, 3, 7, 4], [1, 5, 6, 2], [3, 2, 6, 7], [0, 4, 5, 1]])
    for (const i of [0, 1, 2, 0, 2, 3]) p.push(...v[f[i]]);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
}

function shape(m) {
  const tn = m.tn ?? Math.min(0.16, (2.6 * m.R) / m.L);
  const tt = m.tt ?? 1 - (5.5 * m.R) / m.L;
  return { tn, tt, tip: m.tip ?? 0.12, up: m.up ?? 0.75 };
}

/** Pintura: X = volta da fuselagem (0 = barriga, 0.5 = topo), Y = nariz (baixo) → cauda (cima). */
function skin(m, lv) {
  const W = 512, H = 2048, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d"), { tn, tt } = shape(m), win = "#18212f";
  const Y = (t) => (1 - t) * H;
  const band = (u0, u1, t0, t1, col) => { x.fillStyle = col; x.fillRect(u0 * W, Y(t1), (u1 - u0) * W, (t1 - t0) * H); };
  const both = (u0, u1, t0, t1, col) => { band(u0, u1, t0, t1, col); band(1 - u1, 1 - u0, t0, t1, col); };
  band(0, 1, 0, 1, lv.body);
  both(0, 0.17, 0, 1, lv.belly);
  both(0.17, 0.186, 0, 1, lv.stripe);
  let tx = m.tx ?? tn + 0.13, fs = 0.07;
  if (m.ga) {
    both(0.265, 0.4, 0.2, 0.43, win);
    band(0.3, 0.7, 0.165, 0.2, win);
    both(0.265, 0.4, 0.27, 0.28, lv.body);
    both(0.265, 0.4, 0.35, 0.36, lv.body);
    tx = 0.62; fs = 0.1;
  } else {
    const du = 0.14 / (2 * Math.PI * m.R);
    if (!m.frt)
      for (const [u, t0, t1] of m.rows || [[0.285, tn + 0.04, tt + 0.03]]) {
        const n = Math.round(((t1 - t0) * m.L) / 0.6);
        for (let i = 0; i < n; i++) { const t = t0 + ((t1 - t0) * i) / n; both(u - du, u + du, t, t + 0.3 / m.L, win); }
      }
    for (const t of [tn + 0.02, tt - 0.02]) both(0.2, 0.315, t, t + 0.9 / m.L, "rgba(0,0,0,.18)");
    const c0 = tn * 0.28, c1 = tn * 0.52;
    band(0.38, 0.62, c0, c1, win);
    x.fillStyle = lv.body;
    for (const u of [0.44, 0.5, 0.56]) x.fillRect(u * W - 2, Y(c1), 4, (c1 - c0) * H);
  }
  x.font = `800 ${Math.round(W * fs)}px "Bricolage Grotesque",Arial,sans-serif`;
  x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = lv.text;
  x.save(); x.translate(0.35 * W, Y(tx)); x.rotate(Math.PI / 2); x.fillText(lv.n, 0, 0); x.restore();
  x.save(); x.translate(0.65 * W, Y(tx)); x.rotate(-Math.PI / 2); x.fillText(lv.n, 0, 0); x.restore();
  const t = new T.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}

function fuselage(m, tex) {
  const N = 56, pts = [], { L, R } = m, { tn, tt, tip, up } = shape(m), sy = m.sy ?? 1;
  for (let j = 0; j <= N; j++) {
    const t = j / N;
    let r = R;
    if (t < tn) r = R * Math.sqrt(Math.max(0, 1 - (1 - t / tn) ** 2));
    else if (t > tt) r = R * (1 - (1 - tip) * ((t - tt) / (1 - tt)) ** 1.5);
    pts.push(new T.Vector2(Math.max(r, 0.02), (t - 0.5) * L));
  }
  const g = new T.LatheGeometry(pts, 32);
  g.rotateX(Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getZ(i) / L + 0.5;
    let y = p.getY(i) * sy;
    if (t > tt) y += R * up * ((t - tt) / (1 - tt)) ** 2;
    if (t < tn) y -= R * 0.18 * (1 - t / tn) ** 2;
    p.setY(i, y);
  }
  g.computeVertexNormals();
  return new T.Mesh(g, new T.MeshPhongMaterial({ map: tex, side: T.DoubleSide, shininess: 45, specular: 0x333333 }));
}

export function buildAircraft(m, lvIn) {
  const lv = m.ga ? GA_LIV : lvIn, g = new T.Group(), { L, R } = m, half = m.span / 2, jet = !m.prop, { up } = shape(m);
  g.add(fuselage(m, skin(m, lv)));
  const wm = lam(0xc8ccd2), tm = lam(lv.tail), em = lam(lv.eng), dk = lam(0x1a1d24), gm = lam(0x8a8f9c), props = [];
  if (m.hump) {
    const h = mesh(new T.SphereGeometry(R * 0.74, 20, 14), new T.MeshPhongMaterial({ color: lv.body, shininess: 45, specular: 0x333333 }), 0, R * 0.52, -L * 0.27);
    h.scale.set(1, 1, (L * 0.2) / (R * 0.74));
    g.add(h);
  }
  /* asas */
  const cr = m.cr ?? L * 0.17, ct = m.ct ?? cr * 0.27, sw = m.sw ?? half * 0.5, wz = m.wz ?? -L * 0.14;
  const wy = m.high ? R * 0.9 : -R * 0.55, dih = m.high ? 0 : 0.09, th = cr * 0.11;
  for (const s of [1, -1]) {
    const w = mesh(panel(half, cr, ct, sw, th), wm, 0, wy, wz);
    w.scale.x = s; w.rotation.z = s * dih;
    if (m.winglet) { const wl = mesh(panel(half * 0.09, ct, ct * 0.45, ct * 0.9, th * 0.4), tm, half, 0, sw); wl.rotation.z = 1.25; w.add(wl); }
    g.add(w);
  }
  /* motores */
  const er = m.er ?? (jet ? R * 0.56 : R * 0.34), el = jet ? er * 3.1 : er * 5.5;
  const prop = (r, n) => {
    const q = new T.Group();
    for (let i = 0; i < n; i++) { const bg = new T.BoxGeometry(r * 0.13, r, 0.06); bg.translate(0, r / 2, 0); const b = mesh(bg, dk); b.rotation.z = (i * Math.PI * 2) / n; q.add(b); }
    const sg = new T.ConeGeometry(r * 0.16, r * 0.4, 12); sg.rotateX(-Math.PI / 2); sg.translate(0, 0, -r * 0.1);
    q.add(mesh(sg, gm));
    props.push(q);
    return q;
  };
  const engine = (x, y, z) => {
    const e = new T.Group();
    e.position.set(x, y, z);
    e.add(mesh(tube(er * 0.72, er, el), em));
    if (jet) {
      e.add(mesh(new T.CircleGeometry(er * 0.86, 24), dk, 0, 0, -el / 2 - 0.03));
      const sg = new T.ConeGeometry(er * 0.26, er * 0.45, 12); sg.rotateX(-Math.PI / 2);
      e.add(mesh(sg, lam(0xe8e8e8), 0, 0, -el / 2 - 0.05 - er * 0.22));
      e.add(mesh(tube(0.05, er * 0.5, el * 0.35), gm, 0, 0, el / 2 + el * 0.17));
    } else { const q = prop(R * 1.35, 6); q.position.z = -el / 2 - 0.1; e.add(q); }
    g.add(e);
  };
  if (m.rear)
    for (const s of [1, -1]) { engine(s * (R + er * 1.05), R * 0.35, L * 0.26); g.add(mesh(new T.BoxGeometry(er, er * 0.3, el * 0.5), wm, s * (R + er * 0.2), R * 0.35, L * 0.26)); }
  else
    for (const f of m.eng ?? [jet ? 0.33 : 0.3])
      for (const s of [1, -1]) {
        const x = s * half * f, y = wy + half * f * Math.sin(dih) - (m.high ? er * 0.35 : er + R * 0.12), z = wz + sw * f - el * 0.25;
        engine(x, y, z);
        if (!m.high) g.add(mesh(new T.BoxGeometry(er * 0.25, er * 0.7, el * 0.6), wm, x, y + er * 0.95, z + el * 0.2));
      }
  if (m.noseProp) { const q = prop(0.95, 2); q.position.set(0, -R * 0.16, -L / 2 - 0.03); g.add(q); }
  /* cauda */
  const fh = m.fh ?? R * 2.9, fc = L * 0.15, fz = L / 2 - fc * 1.15, fy = R * 0.5, fsw = fh * (jet ? 0.75 : 0.4);
  const fin = mesh(panel(fh, fc, fc * 0.38, fsw, cr * 0.08), tm, 0, fy, fz);
  fin.rotation.z = Math.PI / 2;
  g.add(fin);
  const hh = m.hs ?? half * 0.36, hc = L * 0.095;
  const hy = m.ttail ? fy + fh * 0.97 : R * up * 0.55, hz = m.ttail ? fz + fsw : L / 2 - hc * 1.5;
  for (const s of [1, -1]) {
    const h = mesh(panel(hh, hc, hc * 0.4, jet ? hh * 0.55 : hh * 0.15, cr * 0.06), wm, 0, hy, hz);
    h.scale.x = s; h.rotation.z = s * (m.ttail ? 0 : 0.1);
    g.add(h);
  }
  /* trem */
  const gl = m.gl ?? R * 2, gg = new T.Group(), wr = m.wr ?? Math.max(0.28, R * 0.3), leg = lam(0x9aa0aa), ty = lam(0x15161c);
  const add = (x, z, n, y0) => {
    gg.add(mesh(new T.BoxGeometry(wr * 0.3, gl + y0, wr * 0.3), leg, x, (y0 - gl) / 2, z));
    for (let i = 0; i < n; i++) {
      const w = new T.Mesh(new T.CylinderGeometry(wr, wr, wr * 0.5, 14), ty);
      w.rotation.z = Math.PI / 2;
      w.position.set(x + (i - (n - 1) / 2) * wr * 0.9, -gl + wr, z);
      gg.add(w);
    }
  };
  const mx = m.gx ?? Math.max(R * 1.15, half * 0.15), mz = m.gz ?? wz + cr * 0.7, y0 = m.high ? -R * 0.3 : wy;
  add(0, m.gn ?? -L * 0.4, m.ga ? 1 : 2, 0);
  add(mx, mz, m.big ? 4 : m.ga ? 1 : 2, y0);
  add(-mx, mz, m.big ? 4 : m.ga ? 1 : 2, y0);
  g.add(gg);
  g.userData.gear = gg;
  g.userData.props = props;
  return g;
}

const mk = (n, t, m, s) => ({
  n, t, m, sc: 1, gun: 0, gr: [m.gl ?? m.R * 2], cd: m.L * 1.2 + 8,
  bv: Math.round(s.vm / 3.2) + "%", ba: Math.round((s.tr / 1.15) * 100) + "%", ...s,
});

/** vm/vs em m/s; seats = lugares; cargo = kg; price em €. O avião 0 é a avioneta inicial da carreira. */
export const PLANES = [
  mk("Cessna 172", "Avioneta · hélice", { ga: 1, prop: 1, high: 1, noseProp: 1, eng: [], L: 8.3, R: 0.68, span: 11, cr: 1.63, ct: 1.3, sw: 0.15, wz: -2.3, tn: 0.16, tt: 0.42, tip: 0.14, up: 0.5, fh: 1.9, hs: 1.7, gl: 1.3, gx: 1.2, gz: -0.9, gn: -3, wr: 0.2 },
    { vm: 70, ac: 3.2, vs: 24, pm: 0.45, pr: 1.6, tr: 0.9, seats: 3, cargo: 250, price: 0, fixed: true }),
  mk("ATR 72-600", "Regional · turbo-hélice", { prop: 1, high: 1, ttail: 1, L: 27.2, R: 1.4, span: 27, cr: 2.9, ct: 1.6, sw: 0.6, wz: -2.5, fh: 4.7, gl: 2.5, gx: 1.6 },
    { vm: 145, ac: 4.2, vs: 42, pm: 0.36, pr: 1.2, tr: 0.6, seats: 70, cargo: 7000, price: 9000 }),
  mk("Embraer E195", "Comercial · regional a jato", { L: 38.7, R: 1.5, span: 28.7, winglet: 1 },
    { vm: 215, ac: 5.8, vs: 50, pm: 0.38, pr: 1.2, tr: 0.55, seats: 120, cargo: 12000, price: 70000 }),
  mk("Boeing 717", "Comercial · motores atrás", { L: 37.8, R: 1.67, span: 28.4, rear: 1, ttail: 1, wz: -1.5, er: 0.8 },
    { vm: 210, ac: 6, vs: 52, pm: 0.38, pr: 1.2, tr: 0.55, seats: 110, cargo: 11000, price: 80000 }),
  mk("Airbus A320", "Comercial · médio curso", { L: 37.6, R: 1.98, span: 35.8, winglet: 1 },
    { vm: 225, ac: 5.8, vs: 54, pm: 0.36, pr: 1.1, tr: 0.5, seats: 180, cargo: 16000, price: 150000 }),
  mk("Boeing 737-800", "Comercial · médio curso", { L: 39.5, R: 1.88, span: 35.8, winglet: 1 },
    { vm: 225, ac: 5.9, vs: 55, pm: 0.36, pr: 1.1, tr: 0.5, seats: 189, cargo: 18000, price: 160000 }),
  mk("Boeing 767-300F", "Cargueiro · só mercadoria", { L: 54.9, R: 2.5, span: 47.6, frt: 1, winglet: 1 },
    { vm: 235, ac: 5.4, vs: 58, pm: 0.33, pr: 1, tr: 0.42, seats: 0, cargo: 52000, price: 220000 }),
  mk("Airbus A330-300", "Comercial · longo curso", { L: 63.7, R: 2.82, span: 60.3, winglet: 1, big: 1 },
    { vm: 240, ac: 5.2, vs: 58, pm: 0.32, pr: 1, tr: 0.4, seats: 290, cargo: 40000, price: 300000 }),
  mk("Boeing 777-300ER", "Comercial · longo curso", { L: 73.9, R: 3.1, span: 64.8, er: 1.9, big: 1 },
    { vm: 245, ac: 5.3, vs: 60, pm: 0.31, pr: 0.95, tr: 0.38, seats: 370, cargo: 55000, price: 600000 }),
  mk("Boeing 747-8", "Comercial · 4 motores", { L: 76.3, R: 3.25, span: 68.4, eng: [0.3, 0.6], er: 1.4, hump: 1, big: 1 },
    { vm: 250, ac: 5.2, vs: 62, pm: 0.3, pr: 0.9, tr: 0.36, seats: 410, cargo: 65000, price: 900000 }),
  mk("Airbus A380", "Comercial · dois pisos", { L: 72.7, R: 3.57, span: 79.8, eng: [0.28, 0.55], er: 1.6, sy: 1.18, rows: [[0.268, 0.16, 0.78], [0.33, 0.18, 0.72]], big: 1 },
    { vm: 245, ac: 5, vs: 62, pm: 0.3, pr: 0.9, tr: 0.35, seats: 550, cargo: 60000, price: 1500000 }),
  { n: "Mirage 2000", t: "Militar · asa delta · dispara", old: 2, sc: 1.7, vm: 300, ac: 11, vs: 58, pm: 0.6, pr: 1.7, tr: 0.9, gun: 1, cd: 20, gr: [1.7, -3, 2, 1.6], bv: "95%", ba: "80%", seats: 0, cargo: 0, price: 0 },
  { n: "F-15 Eagle", t: "Militar · caça ágil · dispara", old: 3, sc: 1.7, vm: 320, ac: 12, vs: 55, pm: 0.65, pr: 2, tr: 1.15, gun: 1, cd: 21, gr: [1.8, -4, 1.5, 1.8], bv: "75%", ba: "100%", seats: 0, cargo: 0, price: 0 },
];

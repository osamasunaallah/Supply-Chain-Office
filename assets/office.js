// AI Supply Chain Office, project website: the 3D office (three.js), driven by the page scroll. Plan, seen from the front:
//   left  - the four colleagues (02-05) in two rows, the coffee bar at the front
//   by the door - the secretary (01), next to Osama's room
//   right - Osama's office: marble wall with the office name, desk with one long curved screen, portfolio screen, lounge
// Screens face the person using them, so from the front we see their backs.
// Built from code only (no downloaded models). Server text reaches the page only via textContent.
import * as THREE from "three";
import { CSS2DRenderer, CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { FBXLoader } from "three/addons/loaders/FBXLoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
let seed = 7;
const srand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/* ---------------------------------------------------------------- plan */
const ROOM = { x0: -13.4, x1: 13.4, back: -8.1, front: 9.5, h: 4.3 };
const GLASS_X = 1.8;                      // Osama's glass wall
const DOOR = { z0: 3.2, z1: 4.9 };
const DESKS = {                           // desk centre; the colleague sits behind it (-z) facing the front (+z)
  procurement: { x: -10.2, z: -4.6, kit: "laptop" },
  invoices: { x: -5.0, z: -4.6, kit: "pc+printer" },
  reporting: { x: -10.2, z: 1.4, kit: "laptop+pc" },
  audit: { x: -5.0, z: 1.4, kit: "dual" },
  email: { x: -0.6, z: 4.6, kit: "pc" },
};
const EXEC = { x: 8.1, z: -3.3 };         // Osama's desk
const SEAT = .72;                         // how far behind the desk centre the chair is
const AISLE_Z = -1.8;
const MOOD_COLOR = { working: 0x5FD09B, needs: 0xE9B949, error: 0xF0605A, desk: 0x8FC7AC, break: 0xA9A39B, off: 0x6A6661, paused: 0x6F6C68 };

/* ---------------------------------------------------------------- textures */
function canvasTex(w, h, draw, { repeat = [1, 1] } = {}) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = 8;
  return t;
}
function grain(ctx, w, h, base, dark, lines = 90) {
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < lines; i++) {
    ctx.strokeStyle = dark; ctx.globalAlpha = rand(.04, .18); ctx.lineWidth = rand(.6, 2.2);
    ctx.beginPath();
    let y = rand(0, h);
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 32) ctx.lineTo(x, y += rand(-2.5, 2.5));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
const TEX = {};
function makeTextures() {
  TEX.floor = canvasTex(1024, 1024, (ctx, w, h) => {        // wide light-oak planks
    const tones = ["#B8946B", "#C29E74", "#AD8961", "#C7A47B", "#B4906A"];
    const pw = 256, ph = 42;
    for (let y = 0; y < h; y += ph) for (let x = -((y / ph) % 3) * 85; x < w; x += pw) {
      ctx.fillStyle = tones[Math.floor(srand() * tones.length)];
      ctx.fillRect(x, y, pw, ph);
      for (let k = 0; k < 6; k++) {
        ctx.strokeStyle = `rgba(90,62,38,${rand(.06, .16)})`; ctx.lineWidth = rand(.5, 1.4);
        ctx.beginPath(); const yy = y + rand(3, ph - 3); ctx.moveTo(x, yy);
        ctx.bezierCurveTo(x + pw * .3, yy + rand(-3, 3), x + pw * .7, yy + rand(-3, 3), x + pw, yy + rand(-2, 2)); ctx.stroke();
      }
      ctx.strokeStyle = "rgba(70,48,30,.35)"; ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, pw - 1, ph - 1);
    }
  }, { repeat: [6, 4.5] });
  TEX.walnut = canvasTex(512, 512, (ctx, w, h) => grain(ctx, w, h, "#5A3A25", "#1E120A", 120));
  TEX.oak = canvasTex(512, 512, (ctx, w, h) => grain(ctx, w, h, "#CDB08A", "#8A6A48", 90));
  const marble = (base, vein, veinAlpha) => (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, base[0]); g.addColorStop(1, base[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { ctx.fillStyle = `rgba(255,255,255,${rand(0, .025)})`; ctx.fillRect(rand(0, w), rand(0, h), rand(1, 4), rand(1, 4)); }
    for (let pass = 0; pass < 2; pass++) {
      ctx.filter = pass ? "none" : "blur(3px)";
      for (let i = 0; i < 16; i++) {
        ctx.strokeStyle = vein; ctx.globalAlpha = pass ? veinAlpha : veinAlpha * .14; ctx.lineWidth = pass ? rand(.6, 1.8) : rand(2, 4);
        let x = rand(0, w), y = rand(0, h), a = rand(0, TAU);
        ctx.beginPath(); ctx.moveTo(x, y);
        for (let s = 0; s < 60; s++) { a += rand(-.35, .35); x += Math.cos(a) * 14; y += Math.sin(a) * 14; ctx.lineTo(x, y);
          if (srand() < .04) { ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y); a += rand(-1, 1); } }
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1; ctx.filter = "none";
  };
  TEX.marbleDark = canvasTex(1024, 1024, marble(["#2E2B28", "#22201E"], "#CDBFAE", .38));
  TEX.marbleLight = canvasTex(1024, 512, marble(["#F2EEE8", "#E6E0D6"], "#8D857A", .32));
  TEX.rug = canvasTex(1024, 768, (ctx, w, h) => {
    ctx.fillStyle = "#3D4A42"; ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = .1;
    for (let i = 0; i < 9000; i++) { ctx.fillStyle = srand() < .5 ? "#000" : "#fff"; ctx.fillRect(rand(0, w), rand(0, h), 2, 2); }
    ctx.globalAlpha = 1; ctx.strokeStyle = "#C9A45C"; ctx.lineWidth = 6; ctx.strokeRect(36, 36, w - 72, h - 72);
  });
  TEX.rugSoft = canvasTex(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = "#D8CDBC"; ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = .1;
    for (let i = 0; i < 9000; i++) { ctx.fillStyle = srand() < .5 ? "#6E6253" : "#fff"; ctx.fillRect(rand(0, w), rand(0, h), 3, 3); }
    ctx.globalAlpha = 1;
  });
  TEX.shemagh = canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#F4F1EA"; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#B3261E";
    for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < w; x += 16) ctx.fillRect(x, y, 8, 8);
  }, { repeat: [2, 2] });
  TEX.sky = canvasTex(1024, 512, (ctx, w, h) => drawSky(ctx, w, h, true));
  TEX.skyNight = canvasTex(1024, 512, (ctx, w, h) => drawSky(ctx, w, h, false));
}
function drawSky(ctx, w, h, day) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  if (day) { g.addColorStop(0, "#A9CBE3"); g.addColorStop(.7, "#EBDDC6"); g.addColorStop(1, "#DCC9AA"); }
  else { g.addColorStop(0, "#0B1324"); g.addColorStop(.7, "#1D2236"); g.addColorStop(1, "#2B2530"); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  seed = 11;
  for (let layer = 0; layer < 3; layer++) {
    const col = day ? ["#BCC5CE", "#97A2AE", "#76808C"][layer] : ["#1A2133", "#151B2B", "#0F1422"][layer];
    ctx.fillStyle = col;
    for (let x = 0; x < w;) {
      const bw = 20 + srand() * 50, bh = (60 + srand() * 220) * (1 - layer * .18) + layer * 40;
      ctx.fillRect(x, h - bh, bw, bh);
      if (!day) {
        ctx.fillStyle = "rgba(255,214,140,.75)";
        for (let wy = h - bh + 8; wy < h - 6; wy += 9) for (let wx = x + 4; wx < x + bw - 4; wx += 7) if (srand() < .3) ctx.fillRect(wx, wy, 3, 4);
        ctx.fillStyle = col;
      }
      x += bw + 2 + srand() * 10;
    }
  }
  ctx.fillStyle = day ? "#65707C" : "#0D111C";
  ctx.beginPath(); ctx.moveTo(w * .62, h); ctx.lineTo(w * .64, h * .12); ctx.lineTo(w * .66, h); ctx.fill();
}
function abstractArt(k) {
  return canvasTex(360, 240, (ctx, w, h) => {
    ctx.fillStyle = "#EFE9DF"; ctx.fillRect(0, 0, w, h);
    const cols = ["#489774", "#C9A45C", "#403F3E", "#B8846A"];
    seed = Math.abs(Math.round(k * 13)) + 3;
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = cols[i % 4]; ctx.globalAlpha = .85;
      ctx.beginPath(); ctx.arc(srand() * w, srand() * h, 24 + srand() * 64, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.strokeStyle = "#2B2A29"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(20, h * .7); ctx.bezierCurveTo(w * .3, h * .2, w * .6, h * .9, w - 20, h * .3); ctx.stroke();
  });
}

/* ---------------------------------------------------------------- materials */
const M = {};
function makeMaterials() {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  M.walnut = std({ map: TEX.walnut, roughness: .55 });
  M.oak = std({ map: TEX.oak, roughness: .5 });
  M.brass = std({ color: 0xC9A45C, metalness: 1, roughness: .28 });
  M.metal = std({ color: 0x1E1E20, metalness: .6, roughness: .45 });      // matte black frames
  M.chrome = std({ color: 0xD9DCE0, metalness: 1, roughness: .2 });
  M.silver = std({ color: 0xC8CBCF, metalness: .85, roughness: .3 });
  M.spaceGray = std({ color: 0x55585D, metalness: .8, roughness: .35 });
  M.blackGloss = std({ color: 0x141415, metalness: .3, roughness: .18 });
  M.black = std({ color: 0x1A1A1C, roughness: .6 });
  M.leather = std({ color: 0x2A2522, roughness: .42, metalness: .05 });
  M.cognac = std({ color: 0x8A5634, roughness: .45, metalness: .05 });
  M.boucle = std({ color: 0xE7DFD3, roughness: .98 });
  M.mesh = std({ color: 0x2D2F31, roughness: .8 });
  M.cream = std({ color: 0xECE5D9, roughness: .8 });
  M.marbleDark = std({ map: TEX.marbleDark, roughness: .18, metalness: .05 });
  M.marbleLight = std({ map: TEX.marbleLight, roughness: .15, metalness: .02 });
  M.wall = std({ color: 0xDCD3C6, roughness: .92 });
  M.floor = std({ map: TEX.floor, roughness: .45 });
  M.base = std({ color: 0x2A2420, roughness: .9 });
  M.glass = new THREE.MeshPhysicalMaterial({ color: 0xe4f0ec, metalness: 0, roughness: .05, transparent: true,
    opacity: .12, side: THREE.DoubleSide, depthWrite: false });
  M.led = new THREE.MeshBasicMaterial({ color: 0xFFD9A0 });
  M.leaf = std({ color: 0x55723E, roughness: .7, side: THREE.DoubleSide });
  M.leafDark = std({ color: 0x31502C, roughness: .7, side: THREE.DoubleSide });
  M.olive = std({ color: 0x7F8E5D, roughness: .75, side: THREE.DoubleSide });
  M.soil = std({ color: 0x2A1E16, roughness: 1 });
  M.paper = std({ color: 0xF6F3EC, roughness: .9 });
  M.folderGreen = std({ color: 0x489774, roughness: .6 });
  M.ceramic = std({ color: 0xE9E3D8, roughness: .55 });
  M.stone = std({ color: 0xB9B0A3, roughness: .9 });
}
const screenMat = (hex) => new THREE.MeshBasicMaterial({ color: hex, toneMapped: false });

/* ---------------------------------------------------------------- helpers */
function box(w, h, d, mat, r = 0) {
  const g = r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function cyl(rt, rb, h, mat, seg = 24) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function put(parent, obj, x, y, z, ry = 0) { obj.position.set(x, y, z); obj.rotation.y = ry; parent.add(obj); return obj; }
function tag(obj, data) { obj.traverse((o) => { o.userData = { ...o.userData, ...data }; }); return obj; }

/* ---------------------------------------------------------------- furniture */
function deskModern(w = 2.0, d = .9) {              // white-oak top on thin black legs
  const g = new THREE.Group();
  put(g, box(w, .045, d, M.oak, .015), 0, .745, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(g, box(.04, .72, .04, M.metal), sx * (w / 2 - .06), .36, sz * (d / 2 - .06));
  for (const sx of [-1, 1]) put(g, box(.03, .03, d - .12, M.metal), sx * (w / 2 - .06), .7, 0);
  put(g, box(w - .2, .3, .02, M.metal), 0, .55, d / 2 - .08);    // modesty panel on the front
  put(g, box(.62, .004, .34, M.leather), 0, .77, -.18);           // desk pad in front of the person
  return g;
}
function chair(mat = M.mesh, high = false) {        // seat back on the -z side; the sitter faces +z
  const g = new THREE.Group();
  put(g, box(.52, .1, .5, mat, .04), 0, .47, 0);
  const back = put(g, box(.5, high ? .86 : .62, .08, mat, .04), 0, high ? 1.0 : .87, -.24); back.rotation.x = -.1;
  for (const s of [-1, 1]) {
    put(g, box(.05, .035, .34, M.metal, .012), s * .29, .66, -.02);
    put(g, cyl(.012, .012, .18, M.metal, 8), s * .29, .56, -.05);
  }
  put(g, cyl(.03, .03, .34, M.chrome, 12), 0, .26, 0);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU;
    const leg = put(g, box(.04, .025, .3, M.metal), Math.sin(a) * .15, .07, Math.cos(a) * .15); leg.rotation.y = a;
    put(g, new THREE.Mesh(new THREE.SphereGeometry(.028, 10, 8), M.black), Math.sin(a) * .29, .03, Math.cos(a) * .29);
  }
  return g;
}
// Monitor: the screen faces -z (toward the person behind the desk); the back with its stand faces +z.
function monitor(glow = 0x7FB8A0, w = .62, lift = .42) {
  const g = new THREE.Group();
  put(g, box(w, w * .58, .028, M.black, .01), 0, lift, 0);
  put(g, box(w * .5, w * .3, .03, M.black, .01), 0, lift, .025);                         // the rear housing
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w - .03, w * .58 - .03), screenMat(glow));
  face.position.set(0, lift, -.0145); face.rotation.y = Math.PI; g.add(face);
  put(g, box(.045, lift - .06, .03, M.metal, .01), 0, (lift - .06) / 2 + .01, .05);
  put(g, box(.22, .012, .17, M.metal, .005), 0, .006, .04);
  g.userData.screen = face;
  return g;
}
// One long curved monitor: an arc of screen around the person sitting at its centre (cz, toward -z)
function curvedMonitor(glow = 0xA8D8C2, R = 1.15, arc = 74, h = .3, lift = .24, cz = -1.12) {
  const g = new THREE.Group(), a = THREE.MathUtils.degToRad(arc), y = lift;
  const ring = (r, hh, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, hh, 72, 1, true, -a / 2, a), mat); m.position.set(0, y, cz); g.add(m); return m; };
  const face = ring(R, h - .02, screenMat(glow)); face.material.side = THREE.BackSide;           // faces the person
  ring(R + .028, h + .012, new THREE.MeshStandardMaterial({ color: 0x0E0F11, roughness: .45, metalness: .3, side: THREE.DoubleSide }));
  for (const yy of [h / 2 + .006, -h / 2 - .006]) {                                               // top and bottom edges of the shell
    const e = new THREE.Mesh(new THREE.RingGeometry(R - .004, R + .03, 72, 1, -Math.PI / 2 - a / 2, a), M.black);
    e.rotation.x = -Math.PI / 2; e.rotation.z = 0; e.position.set(0, y + yy, cz); g.add(e);
  }
  put(g, box(.06, lift - .1, .04, M.metal, .01), 0, (lift - .1) / 2 + .01, cz + R + .06);      // neck behind the middle
  put(g, box(.34, .012, .2, M.metal, .005), 0, .006, cz + R + .02);
  g.userData.screen = face;
  return g;
}
// Laptop: keyboard toward the person (-z), hinge at the back (+z); the lid's screen faces the person.
function laptop(glow = 0x8EC5F0, mat = M.silver) {
  const g = new THREE.Group();
  put(g, box(.34, .016, .24, mat, .006), 0, .008, 0);
  put(g, box(.29, .002, .1, M.black), 0, .017, -.04);                                  // keys
  const hinge = new THREE.Group(); hinge.position.set(0, .016, .12); g.add(hinge);
  put(hinge, box(.34, .012, .23, mat, .006), 0, 0, -.115);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(.31, .2), screenMat(glow));
  face.position.set(0, -.0065, -.115); face.rotation.x = Math.PI / 2; hinge.add(face);  // under the lid
  const logo = new THREE.Mesh(new THREE.CircleGeometry(.022, 16), new THREE.MeshBasicMaterial({ color: 0xEDEDED }));
  logo.position.set(0, .0066, -.115); logo.rotation.x = -Math.PI / 2; hinge.add(logo);  // on the back of the lid
  hinge.rotation.x = 1.92;                                                             // open, leaning back
  g.userData.screen = face;
  return g;
}
function deskLamp() {
  const g = new THREE.Group();
  put(g, cyl(.07, .08, .02, M.metal), 0, .01, 0);
  const arm = put(g, cyl(.008, .008, .42, M.metal, 8), 0, .22, 0); arm.rotation.z = .25;
  const shade = put(g, cyl(.04, .09, .12, M.brass, 18), -.08, .42, 0); shade.rotation.z = -.5;
  return g;
}
function plant(scale = 1, kind = "olive") {
  const g = new THREE.Group();
  put(g, cyl(.22 * scale, .17 * scale, .5 * scale, kind === "olive" ? M.stone : M.ceramic, 28), 0, .25 * scale, 0);
  put(g, cyl(.2 * scale, .2 * scale, .02, M.soil), 0, .49 * scale, 0);
  const height = kind === "olive" ? 1.7 : 1.15;
  put(g, cyl(.025 * scale, .04 * scale, height * scale, new THREE.MeshStandardMaterial({ color: 0x5B4632, roughness: .9 }), 8), 0, (.5 + height / 2) * scale, 0);
  const n = kind === "olive" ? 520 : 150;
  const leaves = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), kind === "olive" ? M.olive : M.leaf, n);
  leaves.castShadow = true;
  const d = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const cl = kind === "olive" ? Math.floor(srand() * 4) : 0;
    const cy = (kind === "olive" ? [1.55, 1.85, 2.05, 1.7][cl] : 1.32) * scale;
    const cx = (kind === "olive" ? [-.18, .15, -.02, .22][cl] : 0) * scale;
    const r = (kind === "olive" ? .34 : .42) * scale;
    const th = srand() * TAU, ph = Math.acos(2 * srand() - 1), rr = r * Math.cbrt(srand());
    d.position.set(cx + rr * Math.sin(ph) * Math.cos(th), cy + rr * Math.cos(ph) * .8, rr * Math.sin(ph) * Math.sin(th));
    d.rotation.set(srand() * TAU, srand() * TAU, srand() * TAU);
    if (kind === "olive") d.scale.set(.018 * scale, .006 * scale, .065 * scale);
    else d.scale.set(.09 * scale, .01 * scale, .14 * scale);
    d.updateMatrix(); leaves.setMatrixAt(i, d.matrix);
  }
  g.add(leaves);
  return g;
}
function smallPlant() {
  const g = new THREE.Group();
  put(g, cyl(.06, .05, .1, M.ceramic, 16), 0, .05, 0);
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * TAU;
    const l = put(g, new THREE.Mesh(new THREE.SphereGeometry(1, 6, 4), M.leafDark), Math.cos(a) * .03, .15, Math.sin(a) * .03);
    l.scale.set(.018, .07, .008); l.rotation.set(Math.sin(a) * .5, 0, Math.cos(a) * .5); l.castShadow = true;
  }
  return g;
}
// A snake plant in a matte stone pot: upright, tapered blades, each a little twisted and leaning out
function snakePlant() {
  const g = new THREE.Group();
  put(g, cyl(.075, .06, .14, M.stone, 28), 0, .07, 0);
  put(g, cyl(.068, .068, .012, M.soil, 24), 0, .136, 0);
  const blade = (h, w) => { const geo = new THREE.ConeGeometry(w, h, 4, 1); geo.translate(0, h / 2, 0); geo.scale(1, 1, .18); return geo; };
  const greens = [M.leafDark, M.leaf, M.leafDark, M.olive, M.leafDark, M.leaf, M.leafDark];
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * TAU + .4, r = i ? .028 : 0, h = [.36, .3, .27, .24, .31, .26, .22][i];
    const l = put(g, new THREE.Mesh(blade(h, .022), greens[i]), Math.cos(a) * r, .135, Math.sin(a) * r, a * 1.7);
    l.rotation.x = Math.sin(a) * .16 * (i ? 1 : 0); l.rotation.z = -Math.cos(a) * .16 * (i ? 1 : 0); l.castShadow = true;
  }
  return g;
}
// Desk papers: a loose stack of A4 sheets, slightly fanned
function paperStack(n = 6, mat = M.paper) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) { const p = put(g, box(.21, .0018, .297, mat), (i % 3 - 1) * .004, .001 + i * .0022, (i % 2) * .005, (i % 3 - 1) * .025); p.receiveShadow = true; }
  return g;
}
// A closed document folder with a few sheets peeking out
function docFolder(mat = M.folderGreen) {
  const g = new THREE.Group();
  put(g, box(.235, .004, .315, mat, .002), 0, .002, 0);
  put(g, paperStack(4), .006, .004, -.004);
  put(g, box(.235, .004, .315, mat, .002), 0, .014, .004, .02);
  return g;
}
function pen(mat = M.blackGloss) {
  const g = new THREE.Group();
  const b = put(g, cyl(.0045, .0045, .14, mat, 12), 0, .0045, 0); b.rotation.x = Math.PI / 2;
  const c = put(g, cyl(.005, .005, .035, M.brass, 12), 0, .0045, -.05); c.rotation.x = Math.PI / 2;
  return g;
}
function sofa(w = 2.4, mat = M.boucle) {           // faces +z
  const g = new THREE.Group();
  put(g, box(w, .36, .92, mat, .1), 0, .26, 0);
  put(g, box(w, .48, .24, mat, .11), 0, .6, -.34);
  for (const s of [-1, 1]) put(g, box(.24, .34, .92, mat, .11), s * (w / 2 - .12), .52, 0);
  for (let i = 0; i < 3; i++) put(g, box(w / 3 - .1, .14, .64, mat, .07), (i - 1) * (w / 3), .5, .06);
  return g;
}
function lounger(mat = M.cognac) {                 // faces +z
  const g = new THREE.Group();
  put(g, box(.72, .15, .7, mat, .06), 0, .4, 0);
  const back = put(g, box(.72, .55, .13, mat, .06), 0, .7, -.3); back.rotation.x = -.15;
  for (const s of [-1, 1]) put(g, box(.08, .2, .62, mat, .035), s * .36, .55, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(g, cyl(.014, .014, .33, M.metal, 8), sx * .32, .165, sz * .28);
  return g;
}
function bookshelf(w = 1.4, h = 2.6) {             // open side faces +z
  const g = new THREE.Group();
  put(g, box(w, h, .04, M.walnut), 0, h / 2, -.17);
  for (const s of [-1, 1]) put(g, box(.04, h, .36, M.metal), s * w / 2, h / 2, 0);
  const cols = [0x3F4A44, 0x8A5634, 0xC9A45C, 0x2B3A55, 0xE9E1D2, 0x1F1F22, 0x489774];
  for (let i = 0; i < 5; i++) {
    const y = .1 + i * (h - .1) / 5;
    put(g, box(w, .025, .36, M.walnut), 0, y, 0);
    if (i === 4) continue;
    let x = -w / 2 + .06;
    while (x < w / 2 - .12) {
      if (srand() < .14) {
        const o = srand() < .5 ? cyl(.04, .05, .18, M.brass, 12) : new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 12), M.ceramic);
        put(g, o, x + .06, y + .1, 0); o.castShadow = true; x += .18; continue;
      }
      const bw = rand(.025, .05), bh = rand(.22, .34);
      const b = put(g, box(bw, bh, rand(.18, .24), new THREE.MeshStandardMaterial({ color: cols[Math.floor(srand() * cols.length)], roughness: .8 })), x + bw / 2, y + .015 + bh / 2, 0);
      b.rotation.z = srand() < .1 ? .2 : 0; x += bw + .004;
    }
  }
  return g;
}
function pendant(withLight = true, mat = M.metal) {
  const g = new THREE.Group();
  put(g, cyl(.005, .005, 1.1, M.metal, 6), 0, .55, 0);
  g.add(new THREE.Mesh(new THREE.SphereGeometry(.2, 24, 12, 0, TAU, 0, Math.PI / 2), mat));
  const glow = new THREE.Mesh(new THREE.CircleGeometry(.18, 24), new THREE.MeshBasicMaterial({ color: 0xFFE4B8 }));
  glow.rotation.x = Math.PI / 2; glow.position.y = .005; g.add(glow);
  if (withLight) { const p = new THREE.PointLight(0xFFD7A0, 1.3, 4.5, 2); p.position.y = -.15; g.add(p); g.userData.light = p; }
  return g;
}
function nameplate(lines, w = .5, h = .14, tilt = 0) {
  const tex = canvasTex(512, 144, (ctx, cw, ch) => {
    const g = ctx.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, "#E6CC8A"); g.addColorStop(1, "#A9853F");
    ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = "#2B2117"; ctx.textAlign = "center";
    ctx.font = "700 52px Cambria, Georgia, serif"; ctx.fillText(lines[0], cw / 2, 62);
    ctx.font = "500 34px Segoe UI, sans-serif"; ctx.fillText(lines[1] || "", cw / 2, 112);
  });
  const g = new THREE.Group();
  const block = put(g, box(w, h, .03, new THREE.MeshStandardMaterial({ map: tex, metalness: .6, roughness: .3 })), 0, h / 2, 0);
  block.rotation.x = tilt;
  return g;
}

/* ---------------------------------------------------------------- people */
const SKIN = [0xC99A74, 0xB9875F, 0xD6A882, 0xA87452];
const LOOKS = {
  email: { suit: 0x2E2D2C, shirt: 0xF3F0EA, tie: 0x489774, skin: SKIN[0], hair: "short", hairCol: 0x1A1512 },
  procurement: { thobe: 0xF4F1EA, skin: SKIN[1], hair: "shemagh", beard: true },
  invoices: { suit: 0x1F2A44, shirt: 0xEAF0F6, tie: 0xC9A45C, skin: SKIN[2], hair: "short", hairCol: 0x2A1E16, moustache: true },
  audit: { suit: 0x3A3F45, shirt: 0xF6F3EE, tie: 0x6B2F2A, skin: SKIN[0], hair: "short", hairCol: 0x3A2A1E, glasses: true, waistcoat: true },
  reporting: { thobe: 0xF7F5F0, skin: SKIN[3], hair: "ghutra", beard: true },
  boss: { suit: 0x1B2236, shirt: 0xFFFFFF, tie: 0x3A2E1E, skin: SKIN[2], hair: "short", hairCol: 0x15110E, beard: true, pocket: true },
};

for (const k in LOOKS) LOOKS[k].id = k;

/* ---------------------------------------------------------------- real people
   Rocketbox avatars (Microsoft, MIT licence): rigged, textured office people. They are posed and animated
   here by aiming their bones: seated at the desk and typing, breathing, turning the head, walking, standing. */
const CAST = {
    // the secretary is his own full model (made from his photo with Hunyuan3D, rigged and animated with Mixamo)
  email: { mix: "SEC", file: "sec", v: 3 }, procurement: { dir: "BM06", code: "m025" },
  invoices: { dir: "BM03", code: "m020" }, audit: { dir: "BM02", code: "m008" },
  reporting: { dir: "BM01", code: "m005" }, boss: { mix: "BOSS", file: "boss", v: 1 },
};
const AV = {};
async function loadPeople() {
  const manager = new THREE.LoadingManager();
  manager.addHandler(/\.tga$/i, { setPath() { return this; }, load() { return new THREE.Texture(); } });   // textures are set below from compressed copies
  const fbx = new FBXLoader(manager), tl = new THREE.TextureLoader();
  const tex = (u, srgb) => { const t = tl.load(u); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  await Promise.all(Object.entries(CAST).map(async ([id, c]) => {
    if (c.mix) {                               // a full model with its own motions: textures kept at full size for the face
      const base = `assets/people/${c.mix}/`, f = c.file, q = "?v=" + c.v, g = await new GLTFLoader().loadAsync(base + f + ".glb" + q);
      const mat = new THREE.MeshStandardMaterial({ map: tex(base + f + "_color.jpg" + q, true), normalMap: tex(base + f + "_normal.jpg" + q),
        roughnessMap: tex(base + f + "_rough.jpg" + q), roughness: 1, metalness: 0, normalScale: new THREE.Vector2(.9, .9) });
      mat.map.anisotropy = 8;
      g.scene.traverse((o) => { if (o.isMesh) { if (!o.geometry.attributes.normal) smoothNormals(o.geometry); o.material = mat; o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
      g.scene.userData.clips = g.animations;
      AV[id] = g.scene; return;
    }
    const base = `assets/people/${c.dir}/`;
    const model = await fbx.loadAsync(base + "model.fbx");
    const T = {
      head: { map: tex(`${base}${c.head ? c.head : c.code}_head_color.jpg`, true), normalMap: tex(`${base}${c.code}_head_normal.jpg`) },
      body: { map: tex(`${base}${c.code}_body_color.jpg`, true), normalMap: tex(`${base}${c.code}_body_normal.jpg`) },
    };
    let opacity = null;
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
      const swap = (m) => {
        const n = (m.name || "").toLowerCase();
        if (n.includes("opacity")) {
          opacity = opacity || tex(`${base}${c.code}_opacity_color.jpg`);
          return new THREE.MeshStandardMaterial({ map: T.head.map, alphaMap: opacity, alphaTest: .45, transparent: false, side: THREE.DoubleSide, roughness: .8 });
        }
        const head = n.includes("head");
        return new THREE.MeshStandardMaterial({ ...(head ? T.head : T.body), roughness: head ? .55 : .78, normalScale: new THREE.Vector2(.8, .8) });
      };
      o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material);
    });
    AV[id] = model;
  }));
}

const BONE = (model, n) => model.getObjectByName("Bip01_" + n.replace(/ /g, "_")) || model.getObjectByName("Bip01 " + n);
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
function rotWorld(bone, q) {                     // turn a bone by a world-space rotation
  bone.parent.getWorldQuaternion(_q2);
  bone.quaternion.premultiply(_q2).premultiply(q).premultiply(_q2.invert());
  bone.updateMatrixWorld(true);
}
function aimBone(P, bone, child, dir) {               // point a bone at a direction given in the person's own frame
  bone.getWorldPosition(_v1); child.getWorldPosition(_v2);
  _v2.sub(_v1).normalize();
  _v3.copy(dir).normalize().applyQuaternion(P.rootQ);
  rotWorld(bone, _q.setFromUnitVectors(_v2, _v3));
}
function turnBone(P, bone, axis, angle) { _v3.copy(axis).applyQuaternion(P.rootQ); rotWorld(bone, _q.setFromAxisAngle(_v3, angle)); }

// smooth normals welded by position, so the texture seams leave no lines in the shading
function smoothNormals(geo) {
  const p = geo.attributes.position, n = p.count, id = new Int32Array(n), seen = new Map(), acc = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const k = `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`;
    let j = seen.get(k); if (j === undefined) { j = i; seen.set(k, i); } id[i] = j;
  }
  const ix = geo.index ? geo.index.array : null, tri = ix ? ix.length : n, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (let t = 0; t < tri; t += 3) {
    const i0 = ix ? ix[t] : t, i1 = ix ? ix[t + 1] : t + 1, i2 = ix ? ix[t + 2] : t + 2;
    A.fromBufferAttribute(p, i0); B.fromBufferAttribute(p, i1); C.fromBufferAttribute(p, i2);
    C.sub(B); B.sub(A); C.cross(B);                // area-weighted face normal
    for (const v of [i0, i1, i2]) { const j = id[v] * 3; acc[j] -= C.x; acc[j + 1] -= C.y; acc[j + 2] -= C.z; }
  }
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const j = id[i] * 3, x = acc[j], y = acc[j + 1], z = acc[j + 2], l = Math.hypot(x, y, z) || 1;
    out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l;
  }
  geo.setAttribute("normal", new THREE.BufferAttribute(out, 3));
}
function mixPerson(id) {
  const model = AV[id];
  const fix = new THREE.Group(); fix.add(model);
  const root = new THREE.Group(); root.add(fix);
  const mixer = new THREE.AnimationMixer(model), act = {};
  for (const c of model.userData.clips) act[c.name] = mixer.clipAction(c);
  const B = (n) => model.getObjectByName("mixamorig" + n);
  let mesh; model.traverse((o) => { if (o.isSkinnedMesh) mesh = o; });
  const pose = (n) => { mixer.stopAllAction(); act[n].reset().play(); mixer.update(0); root.updateMatrixWorld(true); };
  const measure = () => { mesh.computeBoundingBox(); return mesh.boundingBox.clone().applyMatrix4(mesh.matrixWorld); };
  // 1.76 m tall, feet on the floor, standing over his own spot
  pose("stand");
  let bx = measure(); fix.scale.setScalar(1.76 / (bx.max.y - bx.min.y)); root.updateMatrixWorld(true);
  bx = measure();
  const hip = (v) => root.worldToLocal(B("Hips").getWorldPosition(v));
  const h0 = hip(new THREE.Vector3());
  const standOff = new THREE.Vector3(-h0.x, -bx.min.y, -h0.z);
  // seated: his hips over the chair, at the chair's height
  pose("sit"); fix.position.copy(standOff); root.updateMatrixWorld(true);
  const h1 = hip(new THREE.Vector3());
  const seatOff = new THREE.Vector3(standOff.x - h1.x, standOff.y + (.6 - h1.y), standOff.z - h1.z);
  mixer.stopAllAction(); fix.position.copy(seatOff);
  const carry = new THREE.Group(); root.add(carry);
  return { real: true, mix: true, id, root, fix, model, mixer, act, cur: null, hand: B("RightHand"), standOff, seatOff, b: {},
    carry, arms: [{ el: carry }, { el: carry }], rootQ: new THREE.Quaternion() };
}
function mixPose(P, kind, t, flag) {
  const dt = Math.min(.1, Math.max(0, t - (P.lastT ?? t))); P.lastT = t;
  const want = kind === "seat" ? (flag ? "typing" : "sit") : kind === "walk" ? "walk" : "stand";
  if (want !== P.cur) {
    const next = P.act[want]; next.reset().setEffectiveWeight(1).play();
    if (P.cur) P.act[P.cur].crossFadeTo(next, .45, false);
    P.cur = want;
  }
  P.mixer.update(dt);
  P.fix.position.lerp(kind === "seat" ? P.seatOff : P.standOff, 1 - Math.exp(-dt * 6));
  P.root.updateMatrixWorld(true);
  P.root.worldToLocal(P.hand.getWorldPosition(P.carry.position));
}
function realPerson(id) {
  const model = AV[id], c = CAST[id];
  if (c.mix) return mixPerson(id);
  const fix = new THREE.Group(); fix.add(model);
  const root = new THREE.Group(); root.add(fix);
  // stand him up the right way, 1.76 m tall, facing +z
  let box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3());
  if (size.z > size.y * 1.5) { model.rotation.x = -Math.PI / 2; }
  root.updateMatrixWorld(true); box = new THREE.Box3().setFromObject(model); size = box.getSize(new THREE.Vector3());
  fix.scale.setScalar(1.76 / size.y);
  root.updateMatrixWorld(true);
  const b = {}; for (const n of ["Pelvis", "Spine", "Spine1", "Spine2", "Neck", "Head", "L Thigh", "L Calf", "L Foot", "L Toe0", "R Thigh", "R Calf", "R Foot", "R Toe0",
    "L UpperArm", "L Forearm", "L Hand", "L Finger2", "R UpperArm", "R Forearm", "R Hand", "R Finger2", "LEyeBlinkTop", "REyeBlinkTop"]) b[n] = BONE(model, n);
  const f = b["L Toe0"].getWorldPosition(new THREE.Vector3()).sub(b["L Foot"].getWorldPosition(new THREE.Vector3()));
  fix.rotation.y = -Math.atan2(f.x, f.z);
  root.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(model);
  fix.position.y = -box.min.y;
  root.updateMatrixWorld(true);
  const side = (n) => Math.sign(root.worldToLocal(b[n].getWorldPosition(new THREE.Vector3())).x) || 1;
  const P = { real: true, id, root, fix, model, b, baseY: fix.position.y, sL: side("L Thigh"), rootQ: new THREE.Quaternion(),
    pelvisY: root.worldToLocal(b.Pelvis.getWorldPosition(new THREE.Vector3())).y, bind: new Map(), blink: 2 + Math.random() * 3 };
  for (const o of Object.values(b)) if (o) P.bind.set(o, o.quaternion.clone());
  // the carry point follows his right hand
  const carry = new THREE.Group(); root.add(carry); P.carry = carry; P.arms = [{ el: carry }, { el: carry }];
  if (c.curls || c.glasses) {
    const hp = root.worldToLocal(b.Head.getWorldPosition(new THREE.Vector3()));
    const top = new THREE.Box3().setFromObject(model).max.y - root.position.y;
    if (c.curls) { const h = curlyHair(c.curls, (top - hp.y)); h.position.set(0, hp.y + (top - hp.y) * .52, hp.z + .004); root.add(h); root.updateMatrixWorld(true); b.Head.attach(h); }
    if (c.glasses) {
      const eyes = ["LEye", "REye"].map((n) => BONE(model, n)).filter(Boolean).map((o) => root.worldToLocal(o.getWorldPosition(new THREE.Vector3())));
      if (eyes.length === 2) { const gl = metalGlasses(eyes[0], eyes[1]); root.add(gl); root.updateMatrixWorld(true); b.Head.attach(gl); }
    }
  }
  if (c.wear) {
    const hp = root.worldToLocal(b.Head.getWorldPosition(new THREE.Vector3()));
    const top = new THREE.Box3().setFromObject(model).max.y - root.position.y;
    const w = headwear(c.wear); w.position.set(0, (hp.y + top) / 2 + .01, hp.z + .006); root.add(w);
    root.updateMatrixWorld(true); b.Head.attach(w);
  }
  return P;
}
// short curly hair: small curls over the top of the head, thinning to a fade above the ears and at the nape
function curlyHair({ col, big }, headH) {
  const g = new THREE.Group();
  const rx = .083 + (big ? .006 : 0), ry = headH * .5 + (big ? .006 : 0), rz = .1 + (big ? .006 : 0);
  const curl = new THREE.TorusGeometry(.0085, .0036, 6, 10);
  const mat = new THREE.MeshStandardMaterial({ color: col, roughness: .5, metalness: 0, envMapIntensity: .6 });
  const N = big ? 2600 : 2000, m = new THREE.InstancedMesh(curl, mat, N);
  const o = new THREE.Object3D(), d = new THREE.Vector3(); let n = 0, guard = 0;
  while (n < N && guard++ < N * 20) {
    d.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1); if (d.lengthSq() > 1 || d.lengthSq() < .01) continue; d.normalize();
    const f = Math.abs(Math.atan2(d.x, d.z));               // 0 at the face, pi at the back
    const line = f < .7 ? .42 - .1 * f : f < 1.9 ? .35 - .15 * (f - .7) : .17 - .25 * (f - 1.9);
    if (d.y < line) continue;
    const lift = (d.y - line) * (big ? .05 : .04) + Math.random() * .008;   // more volume on top, close at the edges
    o.position.set(d.x * (rx + lift), d.y * (ry + lift), d.z * (rz + lift));
    o.rotation.set(Math.random() * 6.3, Math.random() * 6.3, Math.random() * 6.3);
    o.scale.setScalar(.7 + Math.random() * .65 * Math.min(1, (d.y - line) * 4 + .3));
    o.updateMatrix(); m.setMatrixAt(n++, o.matrix);
  }
  m.count = n; m.castShadow = true; m.receiveShadow = true; g.add(m);
  return g;
}
// thin round metal frames, as in the auditor's photos
function metalGlasses(eL, eR) {
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0x2A2622, metalness: .9, roughness: .3 });
  const mid = eL.clone().add(eR).multiplyScalar(.5), half = Math.abs(eR.x - eL.x) / 2;
  g.position.copy(mid).add(new THREE.Vector3(0, -.001, .034));
  for (const s of [-1, 1]) {
    const r = put(g, new THREE.Mesh(new THREE.TorusGeometry(.021, .0011, 6, 36), mat), s * half, 0, 0); r.scale.set(1.08, .92, 1);
    put(g, new THREE.Mesh(new THREE.CircleGeometry(.021, 32), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .07, roughness: .05, metalness: .2 })), s * half, 0, -.0005).scale.set(1.08, .92, 1);
    const arm = put(g, new THREE.Mesh(new THREE.BoxGeometry(.0016, .0016, .11), mat), s * (half + .024), .004, -.056); arm.rotation.y = s * -.06;
  }
  const br = put(g, new THREE.Mesh(new THREE.TorusGeometry(half - .021, .001, 6, 16, Math.PI), mat), 0, .004, 0);
  return g;
}
function headwear(kind) {
  const g = new THREE.Group();
  const red = kind === "shemagh";
  if (red && !TEX.shemaghFine) {          // a fine red check, as woven cotton shemagh looks from a few metres
    TEX.shemaghFine = canvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = "#F3EFE7"; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#A8241D";
      for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) {
        if (((x + y) / 8) % 2 === 0) { ctx.fillRect(x + 1, y + 1, 4, 4); ctx.fillRect(x + 5, y + 2, 2, 2); }
      }
      ctx.globalAlpha = .5; for (let y = 0; y < h; y += 32) ctx.fillRect(0, y, w, 1);
    });
    TEX.shemaghFine.wrapS = TEX.shemaghFine.wrapT = THREE.RepeatWrapping; TEX.shemaghFine.repeat.set(3, 3);
  }
  const mat = red ? new THREE.MeshStandardMaterial({ map: TEX.shemaghFine, roughness: .92, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ color: 0xFBFAF6, roughness: .9, side: THREE.DoubleSide });
  const cap = put(g, new THREE.Mesh(new THREE.SphereGeometry(.118, 32, 16, 0, TAU, 0, Math.PI * .56), mat), 0, .0, -.004); cap.scale.set(1, 1.02, 1.08); cap.rotation.x = -.3;
  const drape = put(g, new THREE.Mesh(new THREE.CylinderGeometry(.12, .2, .42, 32, 1, true, .95, TAU - 1.9), mat), 0, -.17, -.02);
  for (const m of [cap, drape]) { m.castShadow = true; m.receiveShadow = true; }
  const agal = put(g, new THREE.Mesh(new THREE.TorusGeometry(.106, .0095, 10, 40), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: .5 })), 0, .055, -.012);
  agal.rotation.x = Math.PI / 2 - .3; agal.scale.set(1, 1.08, 1);
  return g;
}
const UP = new THREE.Vector3(0, 1, 0), RIGHT = new THREE.Vector3(1, 0, 0);
function realPose(P, kind, t, flag) {
  if (P.mix) return mixPose(P, kind, t, flag);
  const b = P.b, sL = P.sL;
  for (const [o, q] of P.bind) o.quaternion.copy(q);
  P.fix.position.y = P.baseY;
  if (kind === "seat") P.fix.position.y = P.baseY - (P.pelvisY - .6);
  if (kind === "walk") P.fix.position.y = P.baseY + Math.abs(Math.sin(t * 6)) * .02;
  P.root.updateMatrixWorld(true); P.root.getWorldQuaternion(P.rootQ);
  const D = (x, y, z) => _dir.set(x, y, z);
  const breathe = Math.sin(t * 1.7) * .012;
  if (kind === "seat") {
    turnBone(P, b.Spine, RIGHT, .06 + breathe);
    for (const [s, n] of [[sL, "L"], [-sL, "R"]]) {
      aimBone(P, b[n + " Thigh"], b[n + " Calf"], D(s * .08, -.1, 1));
      aimBone(P, b[n + " Calf"], b[n + " Foot"], D(s * .02, -1, .16));
      aimBone(P, b[n + " Foot"], b[n + " Toe0"], D(0, -.15, 1));
      const ty = flag ? Math.sin(t * 13 + (s > 0 ? 0 : 2.1)) * .05 : 0;
      aimBone(P, b[n + " UpperArm"], b[n + " Forearm"], D(s * .16, -.78, .55));
      aimBone(P, b[n + " Forearm"], b[n + " Hand"], D(-s * .2, -.12 + ty, 1));
      aimBone(P, b[n + " Hand"], b[n + " Finger2"], D(-s * .05, -.35, 1));
    }
    turnBone(P, b.Head, RIGHT, flag ? .1 : .02);
    turnBone(P, b.Head, UP, flag ? Math.sin(t * .7) * .05 : Math.sin(t * .4) * .3);
  } else if (kind === "walk") {
    for (const [s, n, ph] of [[sL, "L", 0], [-sL, "R", Math.PI]]) {
      const a = Math.sin(t * 6 + ph), knee = Math.max(0, -Math.sin(t * 6 + ph - .6)) * .7;
      aimBone(P, b[n + " Thigh"], b[n + " Calf"], D(s * .03, -1, a * .45));
      aimBone(P, b[n + " Calf"], b[n + " Foot"], D(0, -1, a * .45 - knee));
      aimBone(P, b[n + " Foot"], b[n + " Toe0"], D(0, -.2, 1));
      const carrying = flag && n === "R";
      aimBone(P, b[n + " UpperArm"], b[n + " Forearm"], carrying ? D(s * .1, -1, .35) : D(s * .1, -1, -a * .35));
      aimBone(P, b[n + " Forearm"], b[n + " Hand"], carrying ? D(-s * .2, -.2, 1) : D(0, -1, .25));
    }
    turnBone(P, b.Spine, RIGHT, .03);
  } else {
    for (const [s, n] of [[sL, "L"], [-sL, "R"]]) {
      aimBone(P, b[n + " Thigh"], b[n + " Calf"], D(s * .05, -1, .02));
      aimBone(P, b[n + " Calf"], b[n + " Foot"], D(0, -1, 0));
      aimBone(P, b[n + " Foot"], b[n + " Toe0"], D(0, -.2, 1));
      aimBone(P, b[n + " UpperArm"], b[n + " Forearm"], D(s * .12, -1, .15));
      aimBone(P, b[n + " Forearm"], b[n + " Hand"], D(-s * .25, -.5, 1));
    }
    turnBone(P, b.Spine, RIGHT, breathe);
    turnBone(P, b.Head, UP, Math.sin(t * 1.5) * .15);
  }
  // a blink every few seconds
  P.blink -= 1 / 60;
  if (P.blink < 0) { if (P.blink < -.12) P.blink = 2.5 + Math.random() * 3.5; else for (const n of ["LEyeBlinkTop", "REyeBlinkTop"]) if (b[n]) turnBone(P, b[n], RIGHT, .35); }
  // the carried folder sits in the right hand
  const hand = b[(sL > 0 ? "R" : "L") + " Hand"] || b["R Hand"];
  if (hand) P.root.worldToLocal(hand.getWorldPosition(P.carry.position));
}
const _dir = new THREE.Vector3();

// A head sculpted from a sphere: every vertex is pushed to form the face. Unit coordinates: x, y in -1..1, face toward +z.
const HEAD_S = { x: .09, y: .118, z: .104 };
let HEAD_GEO = null;
function headGeo() {
  if (HEAD_GEO) return HEAD_GEO;
  const g = new THREE.SphereGeometry(1, 72, 56), p = g.attributes.position, v = new THREE.Vector3();
  const G = (a, b, sa, sb) => Math.exp(-(a * a) / (sa * sa) - (b * b) / (sb * sb));
  const front = (x, y, z) => {
    let dz = 0;
    dz += .07 * G(x, y - .3, .55, .08);                                        // brow ridge
    for (const s of [-1, 1]) {
      dz -= .085 * G(x - s * .34, y - .13, .14, .11);                          // eye sockets
      dz += .05 * G(x - s * .46, y + .06, .17, .14);                           // cheekbones
      dz += .045 * G(x - s * .1, y + .2, .07, .05);                            // nostril wings
    }
    const ny = y > -.17 ? Math.min(1, Math.max(0, (.2 - y) / .37)) : Math.max(0, 1 - (-.17 - y) / .06);
    dz += .2 * ny * ny * G(x, 0, .085 + .03 * ny, 1);                         // nose: thin bridge, rounder tip
    dz += .05 * G(x, y + .355, .2, .045) + .055 * G(x, y + .43, .18, .05);    // lips
    dz -= .025 * G(x, y + .39, .19, .015);                                    // the line of the mouth
    dz -= .02 * G(x, y + .52, .2, .05);                                       // the dip under the lower lip
    dz += .07 * G(x, y + .64, .2, .1);                                        // chin
    return dz;
  };
  const U = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let { x, y, z } = v;
    U[i * 3] = x; U[i * 3 + 1] = y; U[i * 3 + 2] = z;
    const low = Math.max(0, -y);
    x *= 1 - .32 * Math.pow(low, 1.4);                                       // jaw narrows to the chin
    if (z < 0) { z *= 1.1 - .25 * low; }                                     // fuller back of the skull, none under it
    else { z *= .93; if (y < 0) z *= 1 - .08 * low; z += front(x, y, z) * Math.min(1, z * 2.2); }
    if (y < -.55 && z > 0) y -= .05 * (z);                                   // chin drops a little forward
    p.setXYZ(i, x * HEAD_S.x, y * HEAD_S.y, z * HEAD_S.z);
  }
  g.computeVertexNormals();
  // the surface depth in front of any (x, y), so eyes, lips and brows sit on the face
  const pts = []; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) pts.push([p.getX(i), p.getY(i), p.getZ(i)]);
  const zAt = (ux, uy) => { const X = ux * HEAD_S.x * (1 - .32 * Math.pow(Math.max(0, -uy), 1.4)), Y = uy * HEAD_S.y; let best = 1e9, bz = 0;
    for (const [a, b, c] of pts) { const d = (a - X) ** 2 + (b - Y) ** 2; if (d < best) { best = d; bz = c; } } return bz; };
  // hair and beard are painted into the head's own surface (colour + a little volume), so their edges are soft
  const ss = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
  const lerpPts = (pts, t) => { for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a0, v0] = pts[i - 1], [a1, v1] = pts[i]; return v0 + (v1 - v0) * (t - a0) / (a1 - a0); } return pts[pts.length - 1][1]; };
  const HAIRLINE = [[0, .5], [.55, .44], [1.05, .3], [1.3, .2], [1.75, .2], [2.2, -.15], [3.15, -.45]];
  const BEARDTOP = [[0, -.25], [.3, -.24], [.6, -.12], [1.0, .02], [1.25, .16], [1.4, .2]];
  const hairW = (x, y, z) => { const f = Math.abs(Math.atan2(x, z)); return ss(lerpPts(HAIRLINE, f), lerpPts(HAIRLINE, f) + .07, y); };
  const beardW = (x, y, z) => {
    const f = Math.abs(Math.atan2(x, z)); if (f > 1.5) return 0;
    const top = lerpPts(BEARDTOP, f);
    const mouth = Math.exp(-(x * x) / (.22 * .22) - ((y + .4) ** 2) / (.055 * .055));
    return ss(top, top - .07, y) * (1 - ss(1.3, 1.5, f)) * (1 - Math.min(1, mouth * 1.6));
  };
  const variant = ({ hair, beard, skin, hairCol }) => {
    const vg = g.clone(), vp = vg.attributes.position, col = new Float32Array(vp.count * 3);
    const cs = new THREE.Color(skin), ch = new THREE.Color(hairCol), c = new THREE.Color();
    for (let i = 0; i < vp.count; i++) {
      const x = U[i * 3], y = U[i * 3 + 1], z = U[i * 3 + 2];
      const h = hair ? hairW(x, y, z) : 0, b = beard ? beardW(x, y, z) : 0, w = Math.max(h, b * .92);
      const o = h * (.005 + .01 * Math.max(0, y)) + b * .003;
      vp.setXYZ(i, vp.getX(i) + nrm.getX(i) * o, vp.getY(i) + nrm.getY(i) * o, vp.getZ(i) + nrm.getZ(i) * o);
      c.copy(cs).lerp(ch, w); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    vg.setAttribute("color", new THREE.BufferAttribute(col, 3)); vg.computeVertexNormals(); return vg;
  };
  HEAD_GEO = { geo: g, x: (u) => u * HEAD_S.x, y: (u) => u * HEAD_S.y, z: zAt, variant };
  return HEAD_GEO;
}
function person(look) {
  if (AV[look.id]) return realPerson(look.id);
  // A rounder, better-proportioned figure: tapered limbs, shoulders, a jaw, eyes, a nose and hands.
  // Joint positions are unchanged, so the seated, walking and standing poses still fit.
  const std = (c, r = .7) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const skin = new THREE.MeshPhysicalMaterial({ color: look.skin, roughness: .58, sheen: .4, sheenColor: 0xFFD9C2, sheenRoughness: .6 });
  const cloth = std(look.thobe || look.suit, look.thobe ? .88 : .62);
  const legMat = look.thobe ? cloth : std(look.suit, .62);
  const shade = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
  const ball = (r, mat, sx = 1, sy = 1, sz = 1, seg = 20) => { const m = shade(new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * .75)), mat)); m.scale.set(sx, sy, sz); return m; };
  const limb = (rTop, rBot, len, mat) => {                   // hangs down from its joint
    const g = new THREE.Group();
    const m = shade(new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, 18), mat)); m.position.y = -len / 2; g.add(m);
    g.add(ball(rTop, mat, 1, 1, 1, 16));
    return g;
  };
  const root = new THREE.Group();
  const pelvis = new THREE.Group(); root.add(pelvis);
  const P = { root, pelvis, legs: [], arms: [] };
  pelvis.add(ball(.165, legMat, 1.05, .62, .72));
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * .09, -.02, 0); pelvis.add(hip);
    hip.add(limb(.088, .066, .42, legMat));
    const knee = new THREE.Group(); knee.position.y = -.42; hip.add(knee);
    knee.add(limb(.064, .048, .38, legMat));
    const shoeMat = look.thobe ? std(0x5E412C, .55) : M.blackGloss;
    const shoe = put(knee, ball(.06, shoeMat, .85, .55, 1.9, 16), 0, -.41, .06);
    shoe.position.y = -.405;
    P.legs.push({ hip, knee });
  }
  const torso = new THREE.Group(); pelvis.add(torso); P.torso = torso;
  const top = look.waistcoat ? std(0x4A4F55, .6) : cloth;
  const waist = put(torso, shade(new THREE.Mesh(new THREE.CylinderGeometry(.15, .158, .2, 24), top)), 0, .12, 0);
  waist.scale.z = .7;
  const chest = shade(new THREE.Mesh(new THREE.CapsuleGeometry(.158, .22, 10, 24), top));
  chest.position.y = .38; chest.scale.set(1.22, 1, .7); torso.add(chest);
  for (const s of [-1, 1]) put(torso, ball(.072, look.waistcoat ? std(look.shirt, .8) : cloth), s * .2, .53, 0);
  const fz = .158 * .7;
  if (!look.thobe) {
    put(torso, box(.12, .3, .01, std(look.shirt, .8)), 0, .45, fz - .004);
    put(torso, box(.04, .27, .012, std(look.tie, .45)), 0, .43, fz + .002);
    put(torso, ball(.024, std(look.tie, .45), 1, .8, .6), 0, .575, fz);
    for (const s of [-1, 1]) { const lap = put(torso, box(.075, .26, .012, std(look.waistcoat ? 0x2E3237 : look.suit, .5)), s * .07, .47, fz); lap.rotation.z = s * .34; }
    if (look.pocket) put(torso, box(.06, .02, .01, std(0xFFFFFF)), -.12, .5, fz + .004);
  } else {
    put(torso, box(.028, .2, .01, std(0xE6E1D6)), 0, .5, fz);
    for (let i = 0; i < 3; i++) put(torso, ball(.008, std(0xD8D2C4)), 0, .56 - i * .06, fz + .006);
  }
  put(torso, cyl(.044, .052, .14, skin, 16), 0, .68, 0).castShadow = true;
  const head = new THREE.Group(); head.position.y = .835; head.scale.setScalar(.9); torso.add(head); P.head = head;   // about 7.5 heads tall
  for (const s of [-1, 1]) { const tr = put(torso, ball(.075, look.thobe ? cloth : top, 1.3, .5, .75), s * .1, .6, -.01); tr.rotation.z = s * -.42; }   // the slope from neck to shoulder
  if (!look.thobe) for (const s of [-1, 1]) { const c = put(torso, box(.06, .05, .012, std(look.shirt, .8)), s * .035, .64, .06); c.rotation.set(-.3, 0, s * .5); }   // shirt collar points
  else { const col = put(torso, new THREE.Mesh(new THREE.CylinderGeometry(.058, .066, .045, 22, 1, true), cloth), 0, .64, 0); col.material.side = THREE.DoubleSide; }
  // one sculpted head: brow ridge, eye sockets, nose, cheekbones, lips, chin and a tapered jaw in a single smooth surface
  const H = headGeo();
  const hairCol = look.hairCol || 0x2B2019;
  const skinV = skin.clone(); skinV.color.set(0xFFFFFF); skinV.vertexColors = true;
  const skull = shade(new THREE.Mesh(H.variant({ hair: look.hair === "short", beard: !!look.beard, skin: look.skin, hairCol }), skinV)); head.add(skull);
  const lip = std(new THREE.Color(look.skin).lerp(new THREE.Color(0x9A4E46), .35).getHex(), .5);
  put(head, ball(.0175, lip, 1.05, .26, .36), 0, H.y(-.355) , H.z(0, -.355) - .0035);   // upper lip tint
  put(head, ball(.0165, lip, 1, .33, .4), 0, H.y(-.43), H.z(0, -.43) - .004);           // lower lip
  const white = std(0xEDE7DE, .25), iris = std(look.eyeCol || 0x3B2716, .15), pupil = std(0x060606, .1), browMat = std(look.hairCol || 0x1E1711, .95);
  for (const s of [-1, 1]) {
    const ex = s * H.x(.34), ey = H.y(.13), ez = H.z(.34, .13);
    put(head, ball(.0128, white, 1, .82, .8, 18), ex, ey, ez - .007);
    put(head, ball(.0062, iris, 1, 1, .5, 14), ex, ey - .0005, ez + .0035);
    put(head, ball(.0032, pupil, 1, 1, .5, 10), ex, ey - .0005, ez + .0047);
    const lid = put(head, new THREE.Mesh(new THREE.SphereGeometry(.0136, 18, 8, 0, TAU, 0, Math.PI * .36), skin), ex, ey + .0005, ez - .0068);
    lid.rotation.x = .5; lid.castShadow = false;
    const by = H.y(.3), bz = H.z(.34, .3);
    const brow = put(head, new THREE.Mesh(new RoundedBoxGeometry(.03, .0055, .006, 2, .0025), browMat), s * H.x(.33), by, bz + .001);
    brow.rotation.set(-.25, s * .32, s * -.1);
    const ear = put(head, ball(.024, skin, .38, 1, .72, 16), s * H.x(.97), H.y(.02), -.006); ear.rotation.y = s * .35;
    put(ear, ball(.012, std(new THREE.Color(look.skin).multiplyScalar(.85).getHex(), .6), .5, .75, .6, 10), s * .004, -.002, .004);
  }
  if (look.hair === "short") {
    // the short cut is painted into the head surface (see headGeo); nothing else to add
  } else {
    const red = look.hair === "shemagh";
    const mat = red ? new THREE.MeshStandardMaterial({ map: TEX.shemagh, roughness: .9 }) : std(0xFBFAF6, .9);
    mat.side = THREE.DoubleSide;
    put(head, new THREE.Mesh(new THREE.SphereGeometry(.122, 28, 14, 0, TAU, 0, Math.PI * .55), mat), 0, .022, 0);
    const drape = put(head, new THREE.Mesh(new THREE.CylinderGeometry(.124, .2, .4, 28, 1, true, .95, TAU - 1.9), mat), 0, -.14, -.015);
    drape.castShadow = true;
    const agal = put(head, new THREE.Mesh(new THREE.TorusGeometry(.113, .013, 10, 32), std(0x111111, .5)), 0, .085, 0); agal.rotation.x = Math.PI / 2;
  }
  const hairy = std(look.hairCol || 0x2B2019, .95);

  if (look.glasses) {
    const gy = H.y(.13), gz = H.z(.34, .13) + .012;
    for (const s of [-1, 1]) { const r = put(head, new THREE.Mesh(new THREE.TorusGeometry(.0175, .0022, 8, 28), M.black), s * H.x(.34), gy, gz); r.scale.y = .86; }
    put(head, box(.018, .003, .003, M.black), 0, gy + .006, gz + .002);
    for (const s of [-1, 1]) { const arm = put(head, box(.003, .003, .09, M.black), s * H.x(.6), gy + .004, gz - .045); arm.rotation.y = s * .15; }
  }
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * .245, .52, 0); torso.add(sh);
    const sleeve = look.waistcoat ? std(look.shirt, .8) : cloth;
    sh.add(limb(.054, .046, .3, sleeve));
    const el = new THREE.Group(); el.position.y = -.3; sh.add(el);
    el.add(limb(.046, .036, .25, sleeve));
    put(el, cyl(.038, .036, .028, std(look.shirt || 0xF2EEE6, .8), 14), 0, -.25, 0);  // cuff
    const hand = new THREE.Group(); hand.position.set(0, -.272, 0); el.add(hand);
    put(hand, ball(.026, skin, 1.1, .8, .7), 0, -.004, 0);             // wrist
    put(hand, shade(new THREE.Mesh(new RoundedBoxGeometry(.068, .07, .026, 3, .011), skin)), 0, -.038, 0);   // palm
    const fingers = [[-.024, .028, .0078], [-.008, .032, .0083], [.008, .03, .0081], [.023, .024, .0072]];
    fingers.forEach(([fx, len, r], k) => {
      const f1 = new THREE.Group(); f1.position.set(-s * fx, -.072, 0); f1.rotation.x = .28 + k * .04; hand.add(f1);
      put(f1, shade(new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 10), skin)), 0, -len / 2, 0);
      const f2 = new THREE.Group(); f2.position.y = -len - .002; f2.rotation.x = .42; f1.add(f2);
      put(f2, shade(new THREE.Mesh(new THREE.CapsuleGeometry(r * .92, len * .75, 4, 10), skin)), 0, -len * .37, 0);
    });
    const th = new THREE.Group(); th.position.set(-s * .036, -.03, -.006); th.rotation.set(.35, 0, -s * .55); hand.add(th);
    put(th, shade(new THREE.Mesh(new THREE.CapsuleGeometry(.0095, .026, 4, 10), skin)), 0, -.016, 0);
    put(th, shade(new THREE.Mesh(new THREE.CapsuleGeometry(.0088, .02, 4, 10), skin)), 0, -.042, -.004);
    P.arms.push({ sh, el });
  }
  return P;
}
function poseSeat(P, t = 0, typing = false) {
  if (P.real) return realPose(P, "seat", t, typing);
  P.pelvis.position.set(0, .56, 0);
  for (const { hip, knee } of P.legs) { hip.rotation.set(-Math.PI / 2, 0, 0); knee.rotation.set(Math.PI / 2, 0, 0); }
  P.torso.rotation.x = .04;
  P.arms.forEach(({ sh, el }, i) => {
    sh.rotation.set(-.85, 0, (i ? -1 : 1) * .12);
    el.rotation.set(-.75 + (typing ? Math.sin(t * 14 + i * 2.1) * .07 : 0), 0, 0);
  });
  P.head.rotation.x = typing ? .12 : 0;
  P.head.rotation.y = typing ? 0 : Math.sin(t * .4) * .25;
}
function poseWalk(P, t, carrying) {
  if (P.real) return realPose(P, "walk", t, carrying);
  P.pelvis.position.set(0, .93 + Math.abs(Math.sin(t * 6)) * .025, 0);
  P.torso.rotation.x = .02;
  P.legs.forEach(({ hip, knee }, i) => {
    const ph = t * 6 + (i ? Math.PI : 0);
    hip.rotation.set(Math.sin(ph) * .45, 0, 0);
    knee.rotation.set(Math.max(0, -Math.sin(ph - .6)) * .7, 0, 0);
  });
  P.arms.forEach(({ sh, el }, i) => {
    if (carrying && i === 1) { sh.rotation.set(-.55, 0, -.1); el.rotation.set(-1.2, 0, 0); return; }
    sh.rotation.set(-Math.sin(t * 6 + (i ? Math.PI : 0)) * .35, 0, (i ? -1 : 1) * .06);
    el.rotation.set(-.2, 0, 0);
  });
  P.head.rotation.set(0, 0, 0);
}
function poseStand(P, t) {
  if (P.real) return realPose(P, "stand", t);
  P.pelvis.position.set(0, .93, 0);
  for (const { hip, knee } of P.legs) { hip.rotation.set(0, 0, 0); knee.rotation.set(0, 0, 0); }
  P.arms.forEach(({ sh, el }, i) => { sh.rotation.set(-.35, 0, (i ? -1 : 1) * .08); el.rotation.set(-1.0 - Math.sin(t * 3) * .08, 0, 0); });
  P.head.rotation.set(-.05, Math.sin(t * 1.5) * .15, 0);
}

/* ---------------------------------------------------------------- state */
let renderer, labelRenderer, scene, camera, controls, clock;
let container, cb = {};
let active = true, built = false;
const st = { agents: {}, sec: null, boss: null, screen: null, seenHandoffs: new Set(), S: null, selected: null };

/* ---------------------------------------------------------------- the room */
function buildRoom() {
  const W = ROOM.x1 - ROOM.x0, D = ROOM.front - ROOM.back, zc = (ROOM.front + ROOM.back) / 2;
  put(scene, box(W + .3, .5, D + .3, M.base), 0, -.26, zc);
  const floor = put(scene, new THREE.Mesh(new THREE.PlaneGeometry(W, D), M.floor), 0, 0, zc);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  put(scene, box(W + .32, .03, .05, M.brass), 0, -.01, ROOM.front + .15);

  // back wall (greige), walnut slats behind the team, marble feature wall in Osama's room
  put(scene, box(W, ROOM.h, .2, M.wall), 0, ROOM.h / 2, ROOM.back);
  const slats = new THREE.InstancedMesh(new THREE.BoxGeometry(.05, ROOM.h - .3, .05), M.walnut, 120);
  const d = new THREE.Object3D(); let i = 0;
  for (let x = ROOM.x0 + .3; x < -1.4 && i < 120; x += .12) { d.position.set(x, ROOM.h / 2, ROOM.back + .13); d.updateMatrix(); slats.setMatrixAt(i++, d.matrix); }
  slats.count = i; slats.castShadow = true; slats.receiveShadow = true; scene.add(slats);
  for (const x of [-10.2, -5.0]) {
    put(scene, box(1.86, 1.26, .04, M.metal), x, 2.75, ROOM.back + .2);
    put(scene, new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.2), new THREE.MeshStandardMaterial({ map: abstractArt(x), roughness: .8 })), x, 2.75, ROOM.back + .225);
  }
  put(scene, box(6.8, ROOM.h, .22, M.marbleDark), EXEC.x, ROOM.h / 2, ROOM.back + .03);
  for (const s of [-1, 1]) put(scene, box(.05, ROOM.h, .05, M.led), EXEC.x + s * 3.4, ROOM.h / 2, ROOM.back + .16).castShadow = false;
  put(scene, box(6.8, .05, .05, M.led), EXEC.x, ROOM.h - .03, ROOM.back + .16).castShadow = false;
  for (const s of [-1, 1]) { const w = new THREE.PointLight(0xFFC98A, 3.2, 5, 2); w.position.set(EXEC.x + s * 3.0, 2.6, ROOM.back + .6); scene.add(w); }

  // left wall: walnut panels with art; right wall: windows onto the city
  const sideLen = D - 1.4, sideZ = ROOM.back + sideLen / 2;
  put(scene, box(.2, ROOM.h, sideLen, M.walnut), ROOM.x0, ROOM.h / 2, sideZ);
  for (const z of [-5.5, -.5, 4.5]) {
    put(scene, box(.04, 1.26, 1.86, M.metal), ROOM.x0 + .12, 2.4, z);
    put(scene, new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.2), new THREE.MeshStandardMaterial({ map: abstractArt(z + 20), roughness: .8 })), ROOM.x0 + .145, 2.4, z, Math.PI / 2);
  }
  st.sky = put(scene, new THREE.Mesh(new THREE.PlaneGeometry(20, 8), new THREE.MeshBasicMaterial({ map: TEX.sky, toneMapped: false })), ROOM.x1 + 2.5, 2.6, 0, -Math.PI / 2);
  for (let z = ROOM.back; z <= ROOM.back + sideLen + .01; z += sideLen / 8) put(scene, box(.07, ROOM.h, .07, M.metal), ROOM.x1, ROOM.h / 2, z);
  put(scene, box(.26, .1, sideLen, M.metal), ROOM.x1, .05, sideZ);
  put(scene, box(.26, .1, sideLen, M.metal), ROOM.x1, ROOM.h - .05, sideZ);
  put(scene, new THREE.Mesh(new THREE.PlaneGeometry(sideLen, ROOM.h), M.glass), ROOM.x1, ROOM.h / 2, sideZ, -Math.PI / 2);
}

/* cut-metal lettering standing off a wall: a soft shadow on the wall, a few solid side layers and a polished face.
   The layers are solid, not see-through, with smooth alpha-to-coverage edges, so they never swap draw order
   (the old flicker) and their outline does not shimmer as the camera moves */
function softShadowTex(img, blur) {
  const W = img.width, H = img.height, pad = blur * 3;
  const c = document.createElement("canvas"); c.width = W + pad * 2; c.height = H + pad * 2;
  const ctx = c.getContext("2d");
  ctx.filter = `blur(${blur}px)`; ctx.drawImage(img, pad, pad); ctx.filter = "none";
  ctx.globalCompositeOperation = "source-in"; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, c.width, c.height);
  return { t: new THREE.CanvasTexture(c), sx: c.width / W, sy: c.height / H };
}
function metalLetters(parent, tex, w, h, x, y, z0, o = {}) {
  const { depth = .05, layers = 6, side = 0x55524E, face = 0xFFFFFF, metal = .8, rough = .3, env = 1.4, shadow = .32, drop = [.02, -.035], blur = 10 } = o;
  const s = softShadowTex(tex.image, blur);
  const sh = put(parent, new THREE.Mesh(new THREE.PlaneGeometry(w * s.sx, h * s.sy), new THREE.MeshBasicMaterial({ map: s.t, transparent: true, opacity: shadow,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), x + drop[0], y + drop[1], z0 + .002);
  sh.renderOrder = 1;
  const geo = new THREE.PlaneGeometry(w, h);
  const sideM = new THREE.MeshStandardMaterial({ map: tex, color: side, alphaTest: .5, alphaToCoverage: true, metalness: metal, roughness: Math.min(1, rough + .2) });
  for (let k = 1; k <= layers; k++) put(parent, new THREE.Mesh(geo, sideM), x, y, z0 + depth * k / (layers + 1));
  put(parent, new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, color: face, alphaTest: .5, alphaToCoverage: true, metalness: metal, roughness: rough, envMapIntensity: env })), x, y, z0 + depth);
}
function buildSign() {
  // the Energy Tracks logo on the marble wall, built up in layers so it stands off the stone like cut metal
  new THREE.TextureLoader().load("assets/logo-silver.png", (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const w = 4.4, h = w * 410 / 1213;
    metalLetters(scene, tex, w, h, EXEC.x, 2.32, ROOM.back + .12, { depth: .07, layers: 8, side: 0x8C8781, metal: .9, rough: .22, env: 2.6, shadow: .45, drop: [.035, -.055], blur: 8 });
  });
}

/* ---------------------------------------------------------------- portfolio screen */
function portfolioCanvas() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 576;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { c, ctx: c.getContext("2d"), tex };
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function drawPortfolio(P, S, t) {
  const { ctx, c } = P, w = c.width, h = c.height;
  const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#17171A"); g.addColorStop(1, "#211D19");
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const sx = ((t * 90) % (w + 600)) - 300;
  const sw = ctx.createLinearGradient(sx - 200, 0, sx + 200, 0);
  sw.addColorStop(0, "rgba(255,255,255,0)"); sw.addColorStop(.5, "rgba(255,255,255,.04)"); sw.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sw; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#E5D3B3"; ctx.font = "500 50px 'EB Garamond', Georgia, serif"; ctx.fillText("The team today", 48, 84);
  const agents = (S && S.agents) || [];
  agents.forEach((a, i) => {
    const y = 140 + i * 74;
    ctx.fillStyle = "rgba(255,255,255,.05)"; roundRect(ctx, 40, y, w - 80, 60, 14); ctx.fill();
    const on = a.status === "running";
    ctx.fillStyle = on ? "#E5D3B3" : "#6E6A64";
    ctx.beginPath(); ctx.arc(74, y + 30, on ? 8 + Math.sin(t * 5) * 1.5 : 7, 0, TAU); ctx.fill();
    ctx.fillStyle = "#F4F4F6"; ctx.font = "500 30px 'EB Garamond', Georgia, serif"; ctx.fillText(`${a.code}  ${a.name}`, 104, y + 40);
    ctx.fillStyle = on ? "#E5D3B3" : "#A3A3AD"; ctx.font = "italic 400 26px 'EB Garamond', Georgia, serif";
    const txt = on ? (a.current_task || "Working") : "Ready";
    ctx.fillText(txt, w - 60 - ctx.measureText(txt).width, y + 40);
  });
  P.tex.needsUpdate = true;
}

/* ---------------------------------------------------------------- Osama's office (the right side) */
function buildExec() {
  const ex = new THREE.Group(); scene.add(ex);
  // glass wall with black frames; the door is next to the secretary
  const H = 3.0, z0 = ROOM.back + .1, z1 = ROOM.front - .4;
  const pane = (za, zb) => {
    const L = zb - za, zc = (za + zb) / 2;
    put(ex, new THREE.Mesh(new THREE.PlaneGeometry(L, H), M.glass), GLASS_X, H / 2, zc, Math.PI / 2);
    put(ex, box(.05, .05, L, M.metal), GLASS_X, H, zc);
    put(ex, box(.05, .04, L, M.metal), GLASS_X, .02, zc);
  };
  pane(z0, DOOR.z0); pane(DOOR.z1, z1);
  for (const z of [z0, -2.4, DOOR.z0, DOOR.z1, z1]) put(ex, box(.05, H, .05, M.metal), GLASS_X, H / 2, z);
  put(ex, nameplate(["Eng. Osama", "Executive"], .62, .18), GLASS_X - .03, 1.95, DOOR.z0 - .45, -Math.PI / 2);

  // desk: marble top on a walnut base, one long curved screen facing Osama (we see its back)
  const rug = put(ex, new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4.6), new THREE.MeshStandardMaterial({ map: TEX.rug, roughness: .95 })), EXEC.x, .006, EXEC.z - .2);
  rug.rotation.x = -Math.PI / 2; rug.receiveShadow = true;
  const desk = put(ex, new THREE.Group(), EXEC.x, 0, EXEC.z);
  put(desk, box(3.0, .07, 1.2, M.marbleLight, .03), 0, .78, 0);
  put(desk, box(3.02, .02, 1.22, M.brass), 0, .735, 0);
  for (const s of [-1, 1]) {
    put(desk, box(.7, .72, 1.0, M.walnut, .03), s * 1.05, .36, 0);
    for (let k = 0; k < 6; k++) put(desk, box(.03, .66, .02, M.oak), s * 1.05 - .26 + k * .105, .36, .51);
  }
  put(desk, box(1.4, .5, .04, M.walnut, .01), 0, .46, .44);
  put(desk, curvedMonitor(0xA8D8C2), 0, .815, 0);                // one long curved screen wrapped around his chair
  put(desk, box(.44, .014, .14, M.silver, .005), 0, .823, -.22);
  put(desk, box(.07, .02, .11, M.silver, .02), .36, .825, -.22);
  put(desk, nameplate(["Eng. Osama", "Executive"], .44, .12, -.3), -.95, .815, .48);
  put(desk, cyl(.035, .03, .09, M.ceramic, 16), 1.15, .86, -.15);
  put(desk, snakePlant(), -1.3, .815, .12);
  // the work on the desk: reports to sign, a folder, a notebook with a pen, my phone
  put(desk, paperStack(9), .78, .815, -.12, -.18);
  put(desk, pen(), .95, .838, -.12, .5);
  put(desk, docFolder(), .55, .815, .2, .12);
  put(desk, docFolder(new THREE.MeshStandardMaterial({ color: 0x2E3A4A, roughness: .6 })), .58, .833, .18, -.05);
  put(desk, box(.15, .014, .21, M.leather, .004), -.36, .822, -.08, .22);            // notebook
  put(desk, pen(M.brass), -.28, .832, -.08, .1);
  put(desk, box(.075, .008, .155, M.blackGloss, .01), .32, .819, -.08, -.2);         // phone, face down
  put(desk, paperStack(3), -1.0, .815, -.2, .3);
  put(desk, deskLamp(), 1.3, .815, .25);
  st.tray = put(desk, new THREE.Group(), -.62, .815, -.28);
  put(ex, chair(M.leather, true), EXEC.x, 0, EXEC.z - .9);
  const boss = person(LOOKS.boss); put(ex, boss.root, EXEC.x, 0, EXEC.z - .88);
  st.boss = boss;
  for (const dx of [-.8, .8]) put(ex, lounger(M.cognac), EXEC.x + dx, 0, EXEC.z + 1.7, Math.PI + (dx < 0 ? -.2 : .2));
  put(ex, pendant(true, M.brass), EXEC.x, 3.2, EXEC.z);

  // the portfolio screen on the back wall faces the room; a credenza below it
  const P = portfolioCanvas(); st.screen = P;
  const sxp = (GLASS_X + EXEC.x - 3.4) / 2;
  put(ex, box(2.5, 1.45, .06, M.blackGloss, .02), sxp, 2.15, ROOM.back + .14);
  put(ex, new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.35), new THREE.MeshBasicMaterial({ map: P.tex, toneMapped: false })), sxp, 2.15, ROOM.back + .175);
  put(ex, box(2.5, .55, .48, M.walnut, .03), sxp, .3, ROOM.back + .38);
  put(ex, box(2.52, .03, .5, M.marbleDark), sxp, .59, ROOM.back + .38);
  put(ex, new THREE.Mesh(new THREE.SphereGeometry(.14, 24, 16), new THREE.MeshStandardMaterial({ color: 0x2B4A5E, metalness: .3, roughness: .4 })), sxp - .8, .82, ROOM.back + .38).castShadow = true;
  put(ex, cyl(.012, .05, .1, M.brass, 10), sxp - .8, .64, ROOM.back + .38);
  put(ex, smallPlant(), sxp + .85, .6, ROOM.back + .38);

  // bookcase, plants, lounge
  put(ex, bookshelf(1.5, 2.6), ROOM.x1 - .95, 0, ROOM.back + .42);
  put(ex, plant(1.15, "olive"), ROOM.x1 - .8, 0, -1.2);
  put(ex, plant(.85, "leafy"), GLASS_X + .6, 0, -1.6);
  put(ex, plant(1.0, "leafy"), ROOM.x1 - .8, 0, ROOM.front - 1.9);
  const lrug = put(ex, new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.6), new THREE.MeshStandardMaterial({ map: TEX.rugSoft, roughness: 1 })), 8.4, .006, 5.3);
  lrug.rotation.x = -Math.PI / 2; lrug.receiveShadow = true;
  put(ex, sofa(2.6), 8.4, 0, 3.9);
  put(ex, lounger(M.cognac), 5.9, 0, 5.5, Math.PI / 2);
  put(ex, lounger(M.cognac), 10.9, 0, 5.5, -Math.PI / 2);
  put(ex, cyl(.6, .6, .05, M.marbleDark, 40), 8.4, .4, 5.4);
  put(ex, cyl(.42, .5, .38, M.walnut, 40), 8.4, .19, 5.4);
  put(ex, box(.3, .05, .22, M.folderGreen), 8.25, .45, 5.35);
  put(ex, pendant(true, M.brass), 8.4, 2.6, 5.4);
  const fl = put(ex, new THREE.Group(), 12.2, 0, 3.4);
  put(fl, cyl(.16, .18, .03, M.metal), 0, .015, 0);
  put(fl, cyl(.015, .015, 1.6, M.metal, 8), 0, .8, 0);
  put(fl, cyl(.18, .24, .3, new THREE.MeshStandardMaterial({ color: 0xF4EADB, emissive: 0xFFD7A0, emissiveIntensity: .6 }), 24), 0, 1.65, 0);
  const fll = new THREE.PointLight(0xFFD7A0, 1.1, 4, 2); fll.position.y = 1.6; fl.add(fll);
  tag(ex, { exec: true });
}

/* ---------------------------------------------------------------- the team (the left side) */
function buildStations() {
  for (const [id, D] of Object.entries(DESKS)) {
    const g = put(scene, new THREE.Group(), D.x, 0, D.z);
    const pad = put(g, new THREE.Mesh(new THREE.CircleGeometry(1.5, 48), new THREE.MeshStandardMaterial({ map: TEX.rugSoft, roughness: 1 })), 0, .005, -.3);
    pad.rotation.x = -Math.PI / 2; pad.receiveShadow = true;
    const ring = put(g, new THREE.Mesh(new THREE.RingGeometry(1.46, 1.52, 64), new THREE.MeshBasicMaterial({ color: 0x8C8A86, transparent: true, opacity: .9, toneMapped: false })), 0, .01, -.3);
    ring.rotation.x = -Math.PI / 2;
    g.add(deskModern(2.0, .9));
    const screens = [];
    const addPC = (x, ry = 0) => screens.push(put(g, monitor(0x86C9AA), x, .77, .22, ry).userData.screen);
    const addMac = (x, ry = 0, mat = M.silver) => screens.push(put(g, laptop(0x8EC5F0, mat), x, .77, -.06, ry).userData.screen);
    if (D.kit === "pc") { addPC(0); put(g, box(.42, .014, .13, M.silver, .005), 0, .778, -.12); }
    if (D.kit === "laptop") addMac(-.1, -.08);
    if (D.kit === "pc+printer") {
      addPC(-.25, -.1);
      put(g, box(.42, .22, .36, M.cream, .03), .72, .88, .1);
      put(g, box(.3, .01, .2, M.paper), .72, .995, .05);
    }
    if (D.kit === "dual") { addPC(-.33, -.2); addPC(.33, .2); }
    if (D.kit === "laptop+pc") { addPC(-.32, -.12); addMac(.46, .3, M.spaceGray); }
    put(g, deskLamp(), -.82, .77, .26);
    put(g, smallPlant(), .85, .77, -.25);
    put(g, box(.24, .03, .32, M.paper), .55, .785, -.2, .2);
    put(g, chair(M.mesh), 0, 0, -SEAT - .06);
    const P = person(LOOKS[id]); put(g, P.root, 0, 0, -SEAT);
    const pend = put(g, pendant(true), 0, 2.6, -.2);
    tag(g, { agent: id });

    const lab = document.createElement("div"); lab.className = "lbl3d" + (id === "email" ? " sec" : "");
    const dot = document.createElement("span"); dot.className = "dot";
    const name = document.createElement("span"); const stt = document.createElement("span"); stt.className = "st";
    lab.append(dot, name, stt);
    lab.title = id === "email" ? "Write to Omar" : "Open his card";
    lab.addEventListener("click", (e) => { e.stopPropagation(); cb.onSelect && cb.onSelect(id); });
    const bub = document.createElement("div"); bub.className = "bub3d"; bub.hidden = true;
    // the secretary's name tag and bubble walk with him; the others stay over their desks
    const holder = id === "email" ? P.root : g, off = id === "email" ? 0 : -SEAT;
    put(holder, new CSS2DObject(lab), 0, 1.9, off);
    put(holder, new CSS2DObject(bub), 0, 2.3, off);
    st.agents[id] = { g, P, ring, screens, lab, dot, name, stt, bub, mood: "off", light: pend.userData.light };
  }
  st.sec = { ...st.agents.email, mode: "seat", path: [], back: [], seg: 0, segT: 0, hold: 0, trips: [], nextIdle: 16 };
  const folder = put(st.sec.P.arms[1].el, box(.24, .32, .025, M.folderGreen, .01), 0, st.sec.P.real ? -.1 : -.3, .06);
  folder.rotation.x = .2; folder.visible = false; st.sec.carry = folder;

  const bossLab = document.createElement("div"); bossLab.className = "lbl3d"; bossLab.textContent = "Eng. Osama · Executive";
  bossLab.addEventListener("click", () => cb.onExec && cb.onExec());
  put(scene, new CSS2DObject(bossLab), EXEC.x, 1.9, EXEC.z - .88);
  const bossBub = document.createElement("div"); bossBub.className = "bub3d amber"; bossBub.hidden = true;
  bossBub.addEventListener("click", () => cb.onExec && cb.onExec());
  put(scene, new CSS2DObject(bossBub), EXEC.x, 2.3, EXEC.z - .88); st.bossBub = bossBub;
}

function buildCommon() {
  // coffee bar at the front left, plants in the corners
  const bx = -10.4, bz = ROOM.front - 2.2;
  put(scene, box(2.6, .98, .62, M.walnut, .03), bx, .49, bz);
  put(scene, box(2.7, .05, .7, M.marbleLight, .02), bx, 1.0, bz);
  put(scene, box(.5, .42, .38, M.chrome, .04), bx - .6, 1.24, bz - .05);
  for (let i = 0; i < 3; i++) put(scene, cyl(.04, .035, .09, M.ceramic, 14), bx + .3 + i * .15, 1.07, bz + .15);
  for (const x of [bx - .7, bx + .7]) {
    put(scene, cyl(.2, .2, .05, M.cognac, 24), x, .75, bz + .75);
    put(scene, cyl(.015, .015, .72, M.metal, 8), x, .37, bz + .75);
    put(scene, cyl(.18, .2, .02, M.metal, 20), x, .01, bz + .75);
  }
  for (const [x, z, k, s] of [[ROOM.x0 + .8, ROOM.front - 1.1, "olive", 1], [ROOM.x0 + .8, ROOM.back + .8, "leafy", 1.05],
    [GLASS_X - .9, ROOM.back + .8, "leafy", .95], [-6.8, ROOM.front - 1.6, "leafy", .8]]) put(scene, plant(s, k), x, 0, z);
}

function buildLights() {
  scene.add(new THREE.HemisphereLight(0xFFF1E0, 0x3A2E24, .5));
  const sun = new THREE.DirectionalLight(0xFFE6C8, 2.3);
  sun.position.set(16, 22, 12); sun.target.position.set(0, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 14, bottom: -14, near: 1, far: 70 });
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 5;
  scene.add(sun, sun.target);
  st.sun = sun;
  const fill = new THREE.DirectionalLight(0xD6E2FF, .4); fill.position.set(-14, 10, 14); scene.add(fill);
}

/* ---------------------------------------------------------------- secretary walking */
function routeTo(to) {
  const sx = DESKS.email.x, sz = DESKS.email.z - SEAT, dz = (DOOR.z0 + DOOR.z1) / 2;
  if (to === "exec") return [[sx, sz], [sx + 1.5, sz], [GLASS_X, dz], [GLASS_X + 1.4, dz], [EXEC.x - 2.9, EXEC.z + 2.6], [EXEC.x - 1.85, EXEC.z - .4]];
  const D = DESKS[to];
  return [[sx, sz], [sx - 1.5, sz], [sx - 1.5, AISLE_Z], [D.x + 1.45, AISLE_Z], [D.x + 1.45, D.z - .45]];
}
function startTrip(to, text) {
  const S = st.sec;
  if (!S) return;
  if (S.mode !== "seat") { if (S.trips.length < 4) S.trips.push([to, text]); return; }
  S.path = routeTo(to); S.back = [...S.path].reverse();
  S.seg = 0; S.segT = 0; S.mode = "out"; S.to = to; S.text = text;
  S.carry.visible = true;
}
function faceTo(obj, dx, dz) { obj.rotation.y = Math.atan2(dx, dz); }
function updateSecretary(dt, t) {
  const S = st.sec; if (!S) return;
  const root = S.P.root, ox = DESKS.email.x, oz = DESKS.email.z;
  if (S.mode === "seat") {
    root.position.set(0, 0, -SEAT); root.rotation.y = 0;
    poseSeat(S.P, t, S.mood === "working");
    S.nextIdle -= dt;
    if (S.trips.length) { const [to, text] = S.trips.shift(); startTrip(to, text); }
    else if (S.nextIdle <= 0 && active && st.S) {
      S.nextIdle = rand(35, 65);
      const pending = st.S.approvals.length;
      if (pending && Math.random() < .5) startTrip("exec", `${pending} thing${pending > 1 ? "s" : ""} need${pending > 1 ? "" : "s"} your OK`);
      else { const ids = Object.keys(DESKS).filter((k) => k !== "email"); startTrip(ids[Math.floor(Math.random() * ids.length)], "The latest from the inbox"); }
    }
    return;
  }
  if (S.mode === "hold") {
    S.hold -= dt; poseStand(S.P, t);
    if (S.hold <= 0) { S.mode = "back"; S.path = S.back; S.seg = 0; S.segT = 0; S.bub.hidden = true; }
    return;
  }
  const a = S.path[S.seg], b = S.path[S.seg + 1];
  if (!b) {
    if (S.mode === "out") {
      S.mode = "hold"; S.hold = 3.4; S.carry.visible = false;
      S.bub.textContent = S.text; S.bub.hidden = false;
      const tgt = S.to === "exec" ? [EXEC.x, EXEC.z - .88] : [DESKS[S.to].x, DESKS[S.to].z - SEAT];
      faceTo(root, tgt[0] - a[0], tgt[1] - a[1]);
    } else S.mode = "seat";
    return;
  }
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || .001;
  S.segT += dt * 1.4 / len;
  if (S.segT >= 1) { S.seg++; S.segT = 0; return; }
  root.position.set(a[0] + (b[0] - a[0]) * S.segT - ox, 0, a[1] + (b[1] - a[1]) * S.segT - oz);
  faceTo(root, b[0] - a[0], b[1] - a[1]);
  poseWalk(S.P, t, S.carry.visible);
}

/* ---------------------------------------------------------------- state from the server */
function moodOf(a, working) {
  if (a.paused) return "paused";
  if (a.status === "error") return "error";
  if (a.status === "running") return "working";
  if (a.pending_approvals) return "needs";
  if (a.open_tasks) return "desk";
  return working ? "break" : "off";
}
const MOOD_TEXT = { paused: "Paused", error: "Has a problem", working: "Working", needs: "Needs you", desk: "Has tasks", break: "Ready", off: "Off duty" };

function update(S, selected) {
  st.S = S; st.selected = selected;
  if (!built) return;
  for (const a of S.agents) {
    const A = st.agents[a.id]; if (!A) continue;
    const m = moodOf(a, S.working);
    A.mood = m;
    if (a.id === "email") st.sec.mood = m;
    A.ring.material.color.setHex(MOOD_COLOR[m]);
    A.name.textContent = `${a.code} ${a.name}`;
    A.stt.textContent = "· " + MOOD_TEXT[m];
    A.dot.style.background = "#" + MOOD_COLOR[m].toString(16).padStart(6, "0");
    A.lab.classList.toggle("sel", a.id === selected);
    const on = S.working || m === "working";
    for (const s of A.screens) s.material.color.setHex(on ? (m === "error" ? 0xC65A52 : 0x86C9AA) : 0x15181C);
    if (A.light) A.light.intensity = S.working ? 1.2 : .6;
    if (a.id === "email" && st.sec.mode !== "seat") continue;          // on a walk he says what he carries
    if (m === "working" && a.current_task) { A.bub.textContent = a.current_task; A.bub.hidden = false; }
    else A.bub.hidden = true;                                          // "Needs you" is already on the name tag
  }
  const n = S.approvals.length;
  st.bossBub.hidden = !n;
  st.bossBub.textContent = `${n} waiting for you`;
  if (st.tray.children.length !== Math.min(n, 12)) {
    st.tray.clear();
    for (let i = 0; i < Math.min(n, 12); i++) { const p = box(.21, .006, .29, M.paper); p.position.set(rand(-.01, .01), .004 + i * .007, rand(-.01, .01)); p.rotation.y = rand(-.08, .08); st.tray.add(p); }
  }
  const day = S.working;
  st.sun.intensity = day ? 2.3 : .35;
  st.sun.color.setHex(day ? 0xFFE6C8 : 0x8FA6D8);
  st.sky.material.map = day ? TEX.sky : TEX.skyNight; st.sky.material.needsUpdate = true;
  renderer.toneMappingExposure = day ? .92 : .8;
  for (const h of [...(S.handoffs || [])].reverse()) {
    if (st.seenHandoffs.has(h.id)) continue;
    st.seenHandoffs.add(h.id);
    const fresh = (Date.now() - new Date(h.ts.replace(" ", "T")).getTime()) < 10 * 60 * 1000;
    if (fresh && DESKS[h.to_agent] && h.to_agent !== "email") startTrip(h.to_agent, h.label);
  }
}

/* ---------------------------------------------------------------- the team on the website (no server) */
const TEAM = [
  { id: "email", code: "01", name: "Omar, Executive Secretary", task: "Sorting 3 new emails" },
  { id: "procurement", code: "02", name: "Document Controller", task: "Saving a new PO to its folder" },
  { id: "invoices", code: "03", name: "Invoice Controller", task: "Filing a new scan" },
  { id: "audit", code: "04", name: "Procurement Auditor", task: "Comparing PR and PO lines" },
  { id: "reporting", code: "05", name: "Reporting Analyst", task: "Preparing the daily report" },
];
function teamState(focus) {
  return {
    working: true, approvals: [1, 2], handoffs: [],
    agents: TEAM.map((a) => ({
      id: a.id, code: a.code, name: a.name, paused: 0,
      status: a.id === focus ? "running" : "idle",
      current_task: a.id === focus ? a.task : null,
      open_tasks: 0, pending_approvals: 0,
    })),
  };
}

/* ---------------------------------------------------------------- the shell: ceiling, front wall, entrance */
const ENTRY = { x0: -4.9, x1: -3.1 };                 // the glass doors in the front wall
function buildShell() {
  const shell = new THREE.Group(); scene.add(shell);
  const W = ROOM.x1 - ROOM.x0, D = ROOM.front - ROOM.back, zc = (ROOM.front + ROOM.back) / 2;
  // ceiling: warm plaster with long light slots and a cove of light along the walls
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0xEFE9DF, roughness: .95 });
  const ceil = put(shell, new THREE.Mesh(new THREE.PlaneGeometry(W, D + 8), ceilMat), 0, ROOM.h, zc + 4);
  ceil.rotation.x = Math.PI / 2;
  const slot = new THREE.MeshBasicMaterial({ color: 0xFFF1DC, toneMapped: false });
  for (const x of [-10.2, -5.0]) for (const z of [-4.6, 1.4]) put(shell, box(.16, .02, 2.6, slot), x, ROOM.h - .012, z - .2);
  put(shell, box(.16, .02, 9, slot), -.6, ROOM.h - .012, 1.0);
  for (const z of [-5.5, -1.5]) put(shell, box(3.2, .02, .16, slot), EXEC.x, ROOM.h - .012, z);
  put(shell, box(W, .03, .05, M.led), 0, ROOM.h - .05, ROOM.back + .14);
  // front wall with a glass double door; the lobby outside
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xD9D0C2, roughness: .9 });
  const fz = ROOM.front;
  const seg = (a, b) => put(shell, box(b - a, ROOM.h, .24, wallMat), (a + b) / 2, ROOM.h / 2, fz);
  seg(ROOM.x0, ENTRY.x0 - .08); seg(ENTRY.x1 + .08, ROOM.x1);
  put(shell, box(ENTRY.x1 - ENTRY.x0 + .16, ROOM.h - 2.7, .24, wallMat), (ENTRY.x0 + ENTRY.x1) / 2, 2.7 + (ROOM.h - 2.7) / 2, fz);
  for (const x of [ENTRY.x0 - .04, ENTRY.x1 + .04]) put(shell, box(.08, 2.7, .3, M.brass), x, 1.35, fz);
  put(shell, box(ENTRY.x1 - ENTRY.x0 + .16, .08, .3, M.brass), (ENTRY.x0 + ENTRY.x1) / 2, 2.7, fz);
  st.doors = [];
  const half = (ENTRY.x1 - ENTRY.x0) / 2;
  for (const s of [-1, 1]) {
    const leaf = new THREE.Group();
    put(leaf, new THREE.Mesh(new THREE.PlaneGeometry(half - .02, 2.62), M.glass), 0, 1.33, 0);
    for (const y of [.02, 2.64]) put(leaf, box(half, .04, .05, M.brass), 0, y, 0);
    put(leaf, box(.025, 1.0, .05, M.brass), -s * (half / 2 - .12), 1.1, .06);          // pull handle
    leaf.userData.home = (ENTRY.x0 + ENTRY.x1) / 2 + s * half / 2; leaf.userData.s = s;
    put(shell, leaf, leaf.userData.home, 0, fz);
    st.doors.push(leaf);
  }
  // the sign over the door: cut brass letters standing off the wall in layers, like the Energy Tracks logo
  const signW = 3.7, signH = signW * 352 / 2048, signY = 3.38, sx = (ENTRY.x0 + ENTRY.x1) / 2, z0 = fz + .125;
  const drawSign = (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#FFFFFF";
    ctx.font = "500 220px 'EB Garamond', Georgia, serif";
    ctx.fillText("Supply Chain Office", w / 2, h * .54);
  };
  const signTex = canvasTex(2048, 352, drawSign);
  signTex.wrapS = signTex.wrapT = THREE.ClampToEdgeWrapping; signTex.anisotropy = 8;
  // draw again once the page's serif has loaded, so the sign is never set in the fallback face
  if (document.fonts) document.fonts.load("500 220px 'EB Garamond'").then(() => { const c = signTex.image; drawSign(c.getContext("2d"), c.width, c.height); signTex.needsUpdate = true; }).catch(() => {});
  const buildLetters = () => metalLetters(shell, signTex, signW, signH, sx, signY, z0, { depth: .06, side: 0x3A2A18, face: 0xB98A45, metal: .85, rough: .3, env: 1.5, shadow: .3, drop: [.02, -.04], blur: 12 });
  if (document.fonts) document.fonts.load("500 220px 'EB Garamond'").then(buildLetters, buildLetters); else buildLetters();
  // (the plate beside the door is gone: the sign above the door carries the name)
  // lobby: stone floor, its own walls and ceiling, a warm wash on the door
  put(shell, box(W, .1, 9, M.marbleLight), 0, -.05, fz + 4.6);
  put(shell, box(W, ROOM.h, .2, wallMat), 0, ROOM.h / 2, fz + 9);
  for (const x of [ROOM.x0, ROOM.x1]) put(shell, box(.2, ROOM.h, 9, wallMat), x, ROOM.h / 2, fz + 4.5);
  for (const x of [ENTRY.x0 - 2.2, ENTRY.x1 + 2.2]) put(shell, plant(1.1, "olive"), x, 0, fz + .8);
  const wash = new THREE.SpotLight(0xFFE2B8, 30, 9, .7, .6, 1.6);
  wash.position.set(-4, ROOM.h - .2, fz + 3.2); wash.target.position.set(-4, 1, fz); scene.add(wash, wash.target);
  shell.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
  // inside: soft fill so the room reads well at eye level under the ceiling
  for (const [x, z] of [[-7.6, -1.6], [-2.5, 4], [6.5, -1], [6.5, 5]]) { const L = new THREE.PointLight(0xFFE8CC, 9, 13, 1.6); L.position.set(x, ROOM.h - .4, z); scene.add(L); }
}

/* ---------------------------------------------------------------- camera director (eye level)
   The page calls Office.blend(a, b, t). Between two shots the camera walks a curve through a
   waypoint, so it goes round desks and through the glass door instead of through them. */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const EYE = 1.62;
const SH = {};
let view = { w: 1, h: 1, phone: false };
const at = (x, z, lx, ly, lz, y = EYE, lift = 0, side = 0) => ({ pos: V(x, y, z), tgt: V(lx, ly, lz), lift: view.phone ? lift : 0, side: view.phone ? 0 : side });
// side: slide the picture sideways so the subject sits in the middle of the part of the screen no text card covers
function freeSide(sel) {
  const el = document.querySelector(sel), W = view.w;
  if (!el || view.phone) return 0;
  const r = el.getBoundingClientRect();
  if (!r.width) return 0;
  const centre = r.left > W / 2 ? r.left / 2 : (r.right + W) / 2;
  return (centre / W - .5) * .62;                          // toward the free side, but nearer the middle
}   // lift: on phones, move the picture up above the text panel (share of the height)
function deskShot(D, side = 1) {                            // stand at the front corner of the desk
  // aim at the person, then slide the picture clear of the team card (phones: centred above the panel)
  return at(D.x + side * 2.2, D.z + 1.1, D.x, 1.0, D.z - SEAT, 1.56, .2, freeSide("#teamCard"));
}
function makeShots() {
  const ph = view.phone;
  SH.outside = at(-4.0, ROOM.front + 6.2, -4.0, 1.5, ROOM.front - 4);
  SH.door = at((ENTRY.x0 + ENTRY.x1) / 2, ROOM.front + (ph ? 8.2 : 6.7), (ENTRY.x0 + ENTRY.x1) / 2, 1.78, ROOM.front, 1.6);   // the whole door, its sign and a strip of floor
  SH.hero = at(-3.6, ROOM.front - 1.0, ph ? -3.4 : -.6, 1.3, -3.8, 1.68, .26);
  SH.flow = at(-.4, 7.4, -7.8, 1.0, -3.2, 1.75, .26);
  SH.email = deskShot(DESKS.email, 1);
  SH.procurement = deskShot(DESKS.procurement, 1);
  SH.invoices = deskShot(DESKS.invoices, 1);
  SH.audit = deskShot(DESKS.audit, 1);
  SH.reporting = deskShot(DESKS.reporting, 1);
  // the executive: seen from the front-left and a little above, so his monitors do not hide him
  SH.exec = at(EXEC.x - .4, EXEC.z + 2.25, EXEC.x, ph ? 1.12 : 1.62, EXEC.z - .88, 2.65, ph ? .28 : 0, freeSide("#control .card"));
  SH.day = at(EXEC.x + 1.4, ROOM.front - 1.4, -6.5, 1.05, -2.0, 1.8, .26);
  SH.close = at(EXEC.x, EXEC.z + 2.6, EXEC.x, ph ? .74 : 1.08, EXEC.z - .88, 2.0, ph ? .12 : 0);   // the executive at work, in the middle of the screen
  // into my curved monitor (a link out of the site): over my shoulder, then right up to the glass
  SH.card = at(EXEC.x - 1.55, EXEC.z - .1, EXEC.x - .05, .98, EXEC.z - .8, 1.38);   // the portfolio thumbnail: me at work
  SH.dive1 = at(EXEC.x + .42, EXEC.z - 1.5, EXEC.x, 1.05, EXEC.z + .03, 1.52);
  SH.dive2 = at(EXEC.x, EXEC.z - .36, EXEC.x, 1.055, EXEC.z + .03, 1.06);
}
// waypoints on the way from one shot to the next (keyed "a>b"); default: straight
function viaPoint(a, b) {
  const A = SH[a].pos, B = SH[b].pos, k = `${a}>${b}`, r = `${b}>${a}`;
  const W = {
    "door>hero": V(-3.9, EYE, ROOM.front + .4),
    "door>flow": V(-3.9, EYE, ROOM.front + .4),
    "flow>email": V(1.0, EYE, 7.2),
    "email>procurement": V(1.0, EYE, -2.6),
    "reporting>exec": V(.4, EYE, 4.05),
    "exec>day": V(EXEC.x - .5, EYE, 2.6),
    "close>dive1": V(EXEC.x + 1.5, 2.5, EXEC.z + .2),
  };
  const v = W[k] || W[r];
  return v ? v.clone() : A.clone().lerp(B, .5);
}
function curve(A, C, B, t) { const u = 1 - t; return V(0, 0, 0).addScaledVector(A, u * u).addScaledVector(C, 2 * u * t).addScaledVector(B, t * t); }

let camRate = 2.6, sway = 0;
const cam = { pos: V(0, 0, 0), tgt: V(0, 0, 0), lift: 0, side: 0 };
const want = { pos: V(0, 0, 0), tgt: V(0, 0, 0), lift: 0, side: 0 };
let blendArgs = ["door", "door", 0];
const ease = (x) => x * x * (3 - 2 * x);
function aim() {
  const [a, b, t] = blendArgs, A = SH[a] || SH.hero, B = SH[b] || A, k = ease(Math.max(0, Math.min(1, t)));
  want.pos.copy(a === b ? A.pos : curve(A.pos, viaPoint(a, b), B.pos, k));
  want.tgt.lerpVectors(A.tgt, B.tgt, k);
  want.lift = (A.lift || 0) + ((B.lift || 0) - (A.lift || 0)) * k;
  want.side = (A.side || 0) + ((B.side || 0) - (A.side || 0)) * k;
}
function blend(a, b, t) { blendArgs = [a, b, t]; if (SH.hero) aim(); }   // before the room is built only the request is kept

let reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
const intro = { t: 0, len: 1.6, done: false };
function frame() {
  const w = container.clientWidth, h = container.clientHeight;
  if (!w || !h) return;
  view = { w, h, phone: w < 760 };
  renderer.setSize(w, h);
  labelRenderer.setSize(w, h);
  camera.aspect = w / h;
  // a natural eye: about 68 degrees across on wide screens, never taller than 72 on phones
  const hf = THREE.MathUtils.degToRad(68);
  camera.fov = Math.min(72, Math.max(42, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hf / 2) / camera.aspect))));
  camera.updateProjectionMatrix();
  makeShots(); aim();
}
const _look = V(0, 0, 0);
function applyCamera() {
  if (Math.abs(cam.lift) > .001 || Math.abs(cam.side) > .001) camera.setViewOffset(view.w, view.h, -view.w * cam.side, view.h * cam.lift, view.w, view.h);
  else camera.clearViewOffset();
  camera.position.copy(cam.pos);
  // the head turns a little with the pointer; scrolling moves the feet
  const dir = V(0, 0, 0).subVectors(cam.tgt, cam.pos), dist = dir.length();
  const right = V(0, 0, 0).crossVectors(dir, V(0, 1, 0)).normalize();
  // the door, the last screen and the way into my monitor hold still; elsewhere the view leans a little with the mouse
  const [ba, bb, bt] = blendArgs, still = (n) => (/^(door|close|dive1|dive2)$/.test(n) ? 0 : 1);
  sway += ((still(ba) * (1 - bt) + still(bb) * bt) - sway) * .08;
  _look.copy(cam.tgt).addScaledVector(right, mouse.sx * dist * .09 * sway).add(V(0, mouse.sy * dist * .05 * sway, 0));
  camera.lookAt(_look);
}

let focusId = null;
let pendingFocus;
function focus(id) {
  if (!built) { pendingFocus = id; return; }
  if (id === focusId) return;
  focusId = id;
  update(teamState(id), id);
  for (const [k, A] of Object.entries(st.agents)) {
    A.lab.classList.toggle("on", k === id);
    A.ring.material.color.setHex(k === id ? 0xE5C58F : 0x8C8A86);
    A.ring.material.opacity = k === id ? 1 : .5;
  }
  const S = st.sec;
  if (!S) return;
  if (id === "email") { S.trips.length = 0; S.mode = "seat"; S.carry.visible = false; S.bub.hidden = true; S.nextIdle = 40; }
}

function loop() {
  requestAnimationFrame(loop);
  if (!active || document.hidden) { clock.getDelta(); return; }
  const dt = Math.min(.05, clock.getDelta()), t = clock.elapsedTime;
  const kk = 1 - Math.exp(-dt * camRate);
  cam.pos.lerp(want.pos, kk); cam.tgt.lerp(want.tgt, kk); cam.lift += (want.lift - cam.lift) * kk; cam.side += (want.side - cam.side) * kk;
  // the one opening moment: lights come up, the glass doors part, and you walk in
  if (!intro.done) {
    intro.t += dt;
    const k = Math.min(1, intro.t / intro.len);
    renderer.toneMappingExposure = .35 + .57 * Math.min(1, intro.t / 1.4);
    if (k >= 1) { intro.done = true; container.classList.add("lit"); }
  }
  if (st.doors) {
    // the doors part as you walk up to them, and glide shut behind you
    const close = cam.pos.z < ROOM.front - 2.5 || cam.pos.z > ROOM.front + 3.6 || Math.abs(cam.pos.x - (ENTRY.x0 + ENTRY.x1) / 2) > 3.5;
    for (const L of st.doors) { const goal = L.userData.home + (close ? 0 : L.userData.s * .86); L.position.x += (goal - L.position.x) * Math.min(1, dt * 2); }
  }
  const km = 1 - Math.exp(-dt * 2.2);
  mouse.sx += (mouse.x - mouse.sx) * km; mouse.sy += (mouse.y - mouse.sy) * km;
  applyCamera();

  for (const [id, A] of Object.entries(st.agents)) {
    if (id === "email") continue;
    A.P.root.rotation.y = 0;
    poseSeat(A.P, t + id.length, A.mood === "working");
  }
  if (st.boss) poseSeat(st.boss, t * .8, Math.sin(t * .3) > .2);
  if (focusId) { const A = st.agents[focusId]; if (A) A.ring.material.opacity = .75 + Math.sin(t * 3) * .25; }
  updateSecretary(dt, t);
  if (st.screen && (st.screen.last == null || t - st.screen.last > .1)) { drawPortfolio(st.screen, st.S, t); st.screen.last = t; }
  renderer.render(scene, renderCam || camera);
  if (!renderCam) labelRenderer.render(scene, camera);
}
function pick(ev) {
  const r = renderer.domElement.getBoundingClientRect();
  const v = new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  const ray = new THREE.Raycaster(); ray.setFromCamera(v, camera);
  for (const hit of ray.intersectObjects(scene.children, true)) {
    const u = hit.object.userData || {};
    if (u.agent) return cb.onSelect && cb.onSelect(u.agent);
  }
}

async function init(el, callbacks) {
  container = el; cb = callbacks || {};
  const small = Math.min(innerWidth, innerHeight) < 600;
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.25 : 1.5));   // phones: fewer pixels, smoother scrolling
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = reduce ? .92 : .35;
  el.append(renderer.domElement);
  labelRenderer = new CSS2DRenderer();
  Object.assign(labelRenderer.domElement.style, { position: "absolute", inset: "0", pointerEvents: "none" });
  labelRenderer.domElement.className = "labels";
  el.append(labelRenderer.domElement);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xCFC6B8);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(renderer), .04).texture;
  scene.environmentIntensity = .6;
  scene.fog = new THREE.Fog(0xD8CCBA, 16, 42);   // a warm haze gives the far end of the room depth

  camera = new THREE.PerspectiveCamera(60, 1, .05, 200);
  clock = new THREE.Clock();

  makeTextures(); makeMaterials();
  try { await loadPeople(); } catch (e) { console.warn("people: falling back to the drawn figures", e); }
  buildRoom(); buildSign(); buildExec(); buildStations(); buildCommon(); buildLights(); buildShell();
  if (small) st.sun.shadow.mapSize.set(1024, 1024);
  st.bossBub.classList.add("gone");

  let down = null;
  renderer.domElement.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener("pointerup", (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) pick(e); down = null; });
  if (matchMedia("(hover: hover) and (pointer: fine)").matches && !reduce) {
    addEventListener("pointermove", (e) => { mouse.x = (e.clientX / innerWidth - .5) * 2; mouse.y = -(e.clientY / innerHeight - .5) * 2; }, { passive: true });
  }
  new ResizeObserver(frame).observe(el);
  frame();
  aim(); cam.pos.copy(want.pos); cam.tgt.copy(want.tgt);
  if (reduce) { intro.done = true; el.classList.add("lit"); }
  built = true;
  update(teamState(null), null);
  for (const A of Object.values(st.agents)) A.ring.material.opacity = .5;
  if (pendingFocus !== undefined) focus(pendingFocus);
  loop();
}
function setActive(on) { active = on; if (on && built) { clock.getDelta(); frame(); } }

function snap() { if (!SH.hero) return; aim(); cam.pos.copy(want.pos); cam.tgt.copy(want.tgt); cam.lift = want.lift; cam.side = want.side; }
function rate(r) { camRate = r || 2.6; }
function look(px, pz, tx, ty, tz, py) { SH.card = at(EXEC.x + px, EXEC.z + pz, EXEC.x + tx, ty, EXEC.z + tz, py); blend("card", "card", 0); snap(); }   // framing helper for the thumbnail
let renderCam = null;   // local thumbnail helper only (not in the published copy)
function dbg() { return { THREE, scene, camera, renderer, ROOM, setCam: (c) => { renderCam = c; } }; }
window.Office = { dbg, init, blend, focus, setActive, snap, rate, look, team: TEAM };
window.dispatchEvent(new Event("office-ready"));

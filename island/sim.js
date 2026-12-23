// Nest Island concept: a living voxel island that grows with its flock.
// Shared by the page (index.html) and the headless test (shoot.mjs). THREE is passed in.

const TAU = Math.PI * 2;
const hash = (x, z, k = 0) => { const s = Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z, k) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(xi, zi, k), b = hash(xi + 1, zi, k), c = hash(xi, zi + 1, k), d = hash(xi + 1, zi + 1, k);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, z, k) => vnoise(x, z, k) * 0.6 + vnoise(x * 2.1, z * 2.1, k + 9) * 0.3 + vnoise(x * 4.3, z * 4.3, k + 17) * 0.1;
function rng(seed) { let s = (seed >>> 0) % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

// Island size follows the flock: small for a few birds, wide for many.
export const STAGES = {
  1: { iw: 18, id: 13, hill: 2, tree: { w: 2, h: 8, r: 4, arms: 3 }, water: 0, fw: 0.5 },
  2: { iw: 26, id: 19, hill: 3, tree: { w: 3, h: 10, r: 5, arms: 4 }, water: 1, fw: 0.58 },
  3: { iw: 36, id: 26, hill: 4, tree: { w: 3, h: 13, r: 6, arms: 4 }, water: 2, fw: 0.66 },
  4: { iw: 46, id: 34, hill: 5, tree: { w: 4, h: 16, r: 7, arms: 5 }, water: 2, fw: 0.72 },
  5: { iw: 58, id: 42, hill: 6, tree: { w: 5, h: 21, r: 9, arms: 6 }, water: 3, fw: 0.78 },
};

// Who lives there at each stage (kind.species). Each stage keeps the birds of the one before.
const ADD = {
  1: ['adult.pigeon', 'young.sparrow', 'chick.duck', 'egg.sparrow'],
  2: ['adult.pigeon', 'adult.crow', 'adult.duck', 'chick.quail', 'egg.crow'],
  3: ['adult.jackdaw', 'adult.lovebird', 'adult.lovebird', 'young.mandarin', 'stubby.fowl', 'chick.magpie'],
  4: ['adult.kestrel', 'adult.mandarin', 'adult.mandarin', 'young.crow', 'chick.penguin', 'egg.lovebird', 'egg.kestrel', 'stubby.sparrow'],
  5: ['adult.eagle', 'adult.parrot', 'adult.parrot', 'adult.penguin', 'adult.penguin', 'young.jackdaw', 'young.pigeon', 'chick.crow', 'egg.eagle', 'egg.parrot'],
};
export function population(stage) { const out = []; for (let s = 1; s <= stage; s++) out.push(...ADD[s]); return out; }
// English names for every species in birds.json (the app shows English by default).
export const NAMES = {
  pigeon: 'pigeon', fowl: 'chicken', sparrow: 'sparrow', duck: 'mallard', house: 'house sparrow', magpie: 'magpie', crow: 'crow', rook: 'rook',
  parrot: 'budgie', kestrel: 'kestrel', pheasant: 'pheasant', buzzard: 'buzzard', azure: 'azure-winged magpie', spotbill: 'spot-billed duck',
  jackdaw: 'jackdaw', cockatiel: 'cockatiel', lovebird: 'lovebird', penguin: 'Adélie penguin', russet: 'russet sparrow', raven: 'raven',
  mandarin: 'mandarin duck', peafowl: 'peacock', littleblue: 'little blue penguin', hawk: 'peregrine falcon', goshawk: 'goshawk',
  bluemag: 'red-billed blue magpie', eagle: 'golden eagle', baldeagle: 'bald eagle', gyr: 'gyrfalcon', macaw: 'macaw',
  fischer: "Fischer's lovebird", blackpigeon: 'black wood pigeon', vulture: 'vulture', emperor: 'emperor penguin', quail: 'quail',
  srimag: 'Sri Lanka blue magpie', hyacinth: 'hyacinth macaw', steller: "Steller's sea eagle", rockhopper: 'rockhopper penguin',
  java: 'Java sparrow', greyparrot: 'grey parrot', saker: 'saker falcon', merganser: 'scaly-sided merganser', greenpea: 'green peafowl',
  kakapo: 'kakapo', mariana: 'Mariana crow', phileagle: 'Philippine eagle', african: 'African penguin', baers: "Baer's pochard",
  kingfisher: 'kingfisher', hoopoe: 'hoopoe', woodpecker: 'woodpecker', eagleowl: 'eagle-owl', snowyowl: 'snowy owl', crane: 'red-crowned crane',
  heron: 'grey heron', flamingo: 'flamingo', swan: 'whooper swan', tit: 'Japanese tit', bulbul: 'bulbul', swallow: 'swallow', oriole: 'oriole',
  whiteeye: 'white-eye', toucan: 'toucan', puffin: 'puffin', hummingbird: 'hummingbird', cockatoo: 'cockatoo', kiwi: 'kiwi', gull: 'gull',
  barnowl: 'barn owl', cardinal: 'cardinal', robin: 'robin', cuckoo: 'cuckoo', ostrich: 'ostrich', pelican: 'pelican', quetzal: 'quetzal',
  hornbill: 'hornbill', shoebill: 'shoebill', albatross: 'albatross', spoonbill: 'spoonbill',
};
let KO = {};   // Korean names from birds.json (species[].name), filled by createWorld
let LANG = 'en';
const nameOf = (sp) => LANG === 'ko' ? (KO[sp] || '새') : (NAMES[sp] || 'bird');
// A bird's own name inside an event line is marked (\u0001, then \u0003 for my bird, the name, \u0002) so the page can color it
// (우 12-21 "이름이 있는 새들은 이름에 색상강조"); say() keeps the plain text and the pieces apart (event.text, event.parts).
const NAME_MARK = /[\u0001-\u0003]/g;
const markName = (name, me) => '\u0001' + (me ? '\u0003' : '') + name + '\u0002';
// Korean particles after a word: 이/가, 을/를, 와/과 by whether the last syllable has a final consonant. A bird's own name can
// end in a digit (its #tag) or a Latin letter: digits as they're read (영·일·삼·육·칠·팔 have one), and L, M, N as 엘·엠·엔.
const batchim = (w) => {
  const t = (w || '').replace(NAME_MARK, '').trim(), ch = t.slice(-1), c = ch.charCodeAt(0);
  if (c >= 0xac00 && c <= 0xd7a3) return (c - 0xac00) % 28 !== 0;
  return /[013678lmnLMN]/.test(ch);
};
const ga = (w) => w + (batchim(w) ? '이' : '가'), eul = (w) => w + (batchim(w) ? '을' : '를'), wa = (w) => w + (batchim(w) ? '과' : '와');
// What each kind of bird likes, by its order in birds.json (the same groups as the app's FlockIsland.habit).
let ORDER = {};
const SEATS_KEY = 'acci.island.seats.v2';   // where the eggs sat last time (createWorld)
const inOrder = (sp, list, extra) => list.includes(ORDER[sp]) || extra.includes(sp);
const SWIM = { has: (sp) => inOrder(sp, ['기러기목', '펭귄목', '도요목', '슴새목'], ['duck', 'mandarin', 'penguin']) };
const DUCK = { has: (sp) => inOrder(sp, ['기러기목'], ['duck', 'mandarin']) };
const RAPTOR = { has: (sp) => inOrder(sp, ['매목', '수리목', '올빼미목'], ['eagle', 'kestrel']) };
const SCRAPPY = { has: (sp) => inOrder(sp, ['참새목', '매목', '닭목'], ['crow', 'jackdaw', 'kestrel', 'magpie', 'sparrow', 'fowl']) };
const HOP = new Set(['sparrow', 'house', 'russet', 'java', 'parrot', 'lovebird', 'fischer', 'cockatiel', 'tit', 'bulbul', 'oriole', 'whiteeye', 'woodpecker', 'toucan', 'kingfisher', 'cockatoo', 'cardinal', 'robin', 'quetzal', 'hornbill']);
// Light through the day: sky hour → keyframes (the app maps real sunrise and sunset onto 6 and 19).
const DAY = [[0, 'night'], [4.6, 'night'], [6, 'dawn'], [7.6, 'day'], [17.4, 'day'], [19, 'dusk'], [20.4, 'night'], [24, 'night']];
// Weather looks: how grey the sky goes, how much the light drops, what falls.
export const WEATHER = {
  clear: { gray: 0, dim: 0, fall: null, fog: 0, wet: false },
  cloudy: { gray: 0.45, dim: 0.22, fall: null, fog: 0, wet: false },
  fog: { gray: 0.4, dim: 0.18, fall: null, fog: 1, wet: false },
  rain: { gray: 0.6, dim: 0.32, fall: 'rain', fog: 0, wet: true },
  snow: { gray: 0.42, dim: 0.12, fall: 'snow', fog: 0, wet: true },
  storm: { gray: 0.75, dim: 0.45, fall: 'rain', fog: 0, wet: true, flash: true },
};

export const LIGHTS = {
  dawn: { hemiSky: 0xf6d6e2, hemiGround: 0x7a7896, hemi: 1.1, sun: 0xffcfa8, sunI: 2.2, dir: [-1.0, 0.55, 0.45], amb: 0.26, sky: ['#f3b9cf', '#ffe6c4'], night: 0 },
  day: { hemiSky: 0xdfefff, hemiGround: 0x8a9a70, hemi: 1.15, sun: 0xfff4e0, sunI: 2.2, dir: [-0.6, 1.0, 0.55], amb: 0.25, sky: ['#6fb8ee', '#d6efff'], night: 0 },
  dusk: { hemiSky: 0xf6b98a, hemiGround: 0x6b5a7a, hemi: 0.9, sun: 0xff9a5c, sunI: 2.2, dir: [1.0, 0.4, 0.45], amb: 0.2, sky: ['#5a4f9c', '#f6a36a'], night: 0.3 },
  night: { hemiSky: 0x5a6aa8, hemiGround: 0x232a44, hemi: 0.7, sun: 0xa9c0ff, sunI: 0.8, dir: [0.5, 1.0, 0.3], amb: 0.14, sky: ['#08112e', '#27305f'], night: 1 },
};

const C = {
  grass: [0x8cc56a, 0x83bd62, 0x95cc72, 0x7db55c], grassDark: 0x6fa553, meadow: [0xa3d47a, 0x9acd70],
  dirt: [0x9a6a48, 0x8d5f40, 0xa47452], stone: [0xa08a86, 0x94807e, 0xab9590, 0x88767a],
  water: 0x6cc3e6, waterLight: 0x86d3ef, waterDeep: 0x58aedb, sand: [0xe8d6a8, 0xe2cd9b],
  bark: [0x7a5238, 0x6e4a32, 0x855a3d], barkDark: 0x5c3d29,
  leafTop: [0x93d46f, 0x8ccd68], leaf: [0x6fb85a, 0x64ad50, 0x76bf5f], leafUnder: [0x4f9445, 0x56994a], vine: 0x4a8c40,
  pine: [0x4f9a5a, 0x5aa866, 0x478f52], blossom: [0xf7b6d2, 0xfbd3e4, 0xffffff], blossomLeaf: [0xf3a3c4, 0xf8c2d8, 0xee93b9],
  fruit: 0xffb43c, flower: [0xf6a3c2, 0xffe08a, 0xffffff, 0xc9a6f2, 0xff8f8f], rock: [0xb8b3bd, 0xa8a3ad, 0x9d98a3], moss: 0x7fae5a,
  nest: [0xb08458, 0x9c7348, 0xc29a6a], nestIn: 0x6a4a30, berry: 0xd9435b, shroomCap: 0xe2483d, shroomStem: 0xf3ead8,
  lily: 0x5fae58, reed: 0x5a8f3e, reedTop: 0x8a6a40,
};

// ---------------- island ----------------
function makeIsland(stage, want = 0) {
  const S = STAGES[stage], IW = S.iw, ID = S.id, R = rng(101 + stage * 17);
  const pick = (a) => Array.isArray(a) ? a[Math.floor(R() * a.length)] : a;
  const vox = new Map(), K = (x, y, z) => x + ',' + y + ',' + z;
  const put = (x, y, z, c, kind = 'solid', extra) => { const v = { x, y, z, c, kind }; if (extra) Object.assign(v, extra); vox.set(K(x, y, z), v); return v; };
  const has = (x, y, z) => vox.has(K(x, y, z));
  const get = (x, y, z) => vox.get(K(x, y, z));
  const del = (x, y, z) => vox.delete(K(x, y, z));
  const deco = [];
  const top = {}, cells = [];
  const T = (x, z) => top[x + ',' + z];
  const TX = Math.round(IW * 0.3), TZ = Math.round(ID * 0.34);
  for (let x = 0; x < IW; x++) for (let z = 0; z < ID; z++) {
    const nx = (x - IW / 2 + 0.5) / (IW / 2), nz = (z - ID / 2 + 0.5) / (ID / 2);
    const r = Math.pow(Math.pow(Math.abs(nx), 2.3) + Math.pow(Math.abs(nz), 2.3), 1 / 2.3);
    const edge = 0.86 + 0.2 * (fbm(x * 0.17, z * 0.17, 1 + stage) - 0.5);
    if (r > edge) continue;
    const hx = (x - TX) / (IW * 0.34), hz = (z - TZ) / (ID * 0.4);
    const hill = Math.max(0, 1 - Math.sqrt(hx * hx + hz * hz));
    const hx2 = (x - IW * 0.8) / (IW * 0.18), hz2 = (z - ID * 0.3) / (ID * 0.22);
    const hill2 = stage >= 4 ? Math.max(0, 1 - Math.sqrt(hx2 * hx2 + hz2 * hz2)) : 0;
    const h = Math.round(hill * S.hill + hill2 * S.hill * 0.7 + (fbm(x * 0.22, z * 0.22, 3) - 0.5) * 1.4);
    top[x + ',' + z] = { x, z, h: Math.max(0, h), r: r / edge };
    cells.push([x, z]);
  }
  // water: a pond (2), a stream with a waterfall (3+), and a lake with two falls (5)
  const PX = IW * 0.66, PZ = ID * 0.52;
  const prx = IW * (S.water >= 3 ? 0.16 : S.water >= 2 ? 0.12 : 0.1), prz = ID * (S.water >= 3 ? 0.17 : S.water >= 2 ? 0.14 : 0.12);
  const pond = (x, z) => { const dx = (x + 0.5 - PX) / prx, dz = (z + 0.5 - PZ) / prz; return dx * dx + dz * dz < 1 + (fbm(x * 0.4, z * 0.4, 5) - 0.5) * 0.6; };
  const sw = S.water >= 3 ? 1.6 : 1.2;
  const streamX = (z) => PX - 1 + Math.sin(z * 0.45) * 1.6;
  const streamZ = (x) => PZ + Math.sin(x * 0.4) * 1.4;
  const stream1 = (x, z) => S.water >= 2 && z + 0.5 > PZ && Math.abs(x + 0.5 - streamX(z)) < sw;
  const stream2 = (x, z) => S.water >= 3 && x + 0.5 > PX && Math.abs(z + 0.5 - streamZ(x)) < sw * 0.85;
  if (S.water) for (const [x, z] of cells) { const t = T(x, z); if (pond(x, z) || stream1(x, z) || stream2(x, z)) { t.h = 0; t.water = true; } }
  const deep = 3 + Math.min(IW, ID) * 0.3;
  for (const [x, z] of cells) {
    const t = T(x, z);
    const depth = Math.round(3 + Math.pow(1 - t.r, 0.8) * deep + fbm(x * 0.3, z * 0.3, 7) * 5 + (hash(x, z, 2) > 0.9 ? 4 : 0) - (hash(x, z, 3) > 0.8 ? 3 : 0));
    for (let y = t.h; y > -depth; y--) {
      if (t.water && y === t.h) { put(x, y - 1, z, C.waterDeep); continue; }
      put(x, y, z, y === t.h ? pick(C.grass) : y >= t.h - 2 ? pick(C.dirt) : pick(C.stone));
    }
    if (t.water) put(x, 0, z, hash(x, z, 4) > 0.8 ? C.waterLight : C.water, 'water', { lower: 0.22 });
    else if (t.r > 0.82 && hash(x, z, 6) > 0.4) put(x, t.h - 1, z, C.grassDark);
  }
  const nearWater = (x, z, d = 1) => { for (let dx = -d; dx <= d; dx++) for (let dz = -d; dz <= d; dz++) { const n = T(x + dx, z + dz); if (n && n.water) return true; } return false; };
  for (const [x, z] of cells) { const t = T(x, z); if (!t.water && nearWater(x, z) && hash(x, z, 8) > 0.35) { put(x, t.h, z, pick(C.sand)); t.sand = true; } }
  // waterfalls where a stream leaves the island
  const falls = [];
  function fall(x, z, dx, dz) {
    for (let y = -1; y > -30; y--) for (const o of [0, -1]) {
      const fx = x + dx + (dz ? o : 0), fz = z + dz + (dx ? o : 0);
      put(fx, y, fz, y < -22 ? 0xbfe6f7 : (hash(o, y, 1) > 0.7 ? 0x9ad8f0 : 0x7cc9ea), 'fall', { alpha: y < -20 ? Math.max(0, 1 + (y + 20) / 9) : 1 });
    }
    falls.push({ x: x + dx + 0.5, y: 0.6, z: z + dz + 0.5, dx, dz });
  }
  if (S.water >= 2) for (let z = ID - 1; z > PZ; z--) { const x = Math.floor(streamX(z)); if (T(x, z) && T(x, z).water) { fall(x, z, 0, 1); break; } }
  if (S.water >= 3) for (let x = IW - 1; x > PX; x--) { const z = Math.floor(streamZ(x)); if (T(x, z) && T(x, z).water) { fall(x, z, 1, 0); break; } }

  // occupancy for things that stand on the ground
  const occ = new Set();
  const claim = (x, z, r = 0) => { for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) occ.add((x + dx) + ',' + (z + dz)); };
  const freeAt = (x, z, r = 1, edge = 0.86) => {
    for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) { const t = T(x + dx, z + dz); if (!t || t.water || t.sand || t.r > edge || occ.has((x + dx) + ',' + (z + dz))) return false; }
    return true;
  };
  const spot = (r, tries = 300, edge = 0.84, test) => { for (let i = 0; i < tries; i++) { const x = Math.floor(R() * IW), z = Math.floor(R() * ID); if (freeAt(x, z, r, edge) && (!test || test(x, z))) return [x, z]; } return null; };
  const perches = [], nests = [];

  function blob(cx, cy, cz, rx, ry, rz, cols, kind = 'leaf') {
    const X0 = Math.floor(cx - rx - 1), X1 = Math.ceil(cx + rx + 1), Y0 = Math.floor(cy - ry - 1), Y1 = Math.ceil(cy + ry + 1), Z0 = Math.floor(cz - rz - 1), Z1 = Math.ceil(cz + rz + 1);
    for (let x = X0; x <= X1; x++) for (let y = Y0; y <= Y1; y++) for (let z = Z0; z <= Z1; z++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, dz = (z + 0.5 - cz) / rz;
      const d = dx * dx + dy * dy + dz * dz;
      if (d <= 1 - (hash(x, y, z) - 0.5) * 0.35) { const e = get(x, y, z); if (!e || e.kind === 'leaf') put(x, y, z, pick(cols), kind); }
    }
  }
  // a nest is s voxels across (odd); its slots are where eggs sit, far enough apart that they never overlap
  function nest(nx, ny, nz, tree, s = 3) {
    const h = (s - 1) / 2, round = s > 3;
    // open the leaves over it and on the way to the camera (as it first looks), so eggs are not buried in the crown
    for (let i = -h - 1; i <= h + 1; i++) for (let j = -h - 1; j <= h + 1; j++) for (let k = 1; k <= 3; k++) { const e = get(nx + i, ny + k, nz + j); if (e && e.kind === 'leaf') del(nx + i, ny + k, nz + j); }
    const vx = Math.sin(0.66) * Math.cos(0.6), vy = Math.sin(0.6), vz = Math.cos(0.66) * Math.cos(0.6), rr = h + 0.7;
    for (let t = 0.5; t < 24; t += 0.5) {
      const px = nx + 0.5 + vx * t, py = ny + 0.8 + vy * t, pz = nz + 0.5 + vz * t;
      for (let i = Math.floor(px - rr); i <= px + rr; i++) for (let j = Math.floor(pz - rr); j <= pz + rr; j++) for (let k = Math.floor(py - rr); k <= py + rr; k++) {
        if ((i + 0.5 - px) ** 2 + (j + 0.5 - pz) ** 2 + (k + 0.5 - py) ** 2 > rr * rr) continue;
        const e = get(i, k, j); if (e && e.kind === 'leaf') del(i, k, j);
      }
    }
    for (let i = -h; i <= h; i++) for (let j = -h; j <= h; j++) {
      const d = Math.hypot(i, j);
      if (round && d > h + 0.4) continue;
      // a rising bough would poke up through the floor; the nest sits on it instead
      for (let k = 1; k <= 4; k++) { const e = get(nx + i, ny + k, nz + j); if (e && e.kind === 'trunk') del(nx + i, ny + k, nz + j); }
      const rim = round ? d > h - 0.6 : Math.abs(i) === h || Math.abs(j) === h, corner = !round && Math.abs(i) === h && Math.abs(j) === h;
      put(nx + i, ny, nz + j, rim ? pick(C.nest) : C.nestIn, 'nest', { sy: rim ? (round ? 0.7 : corner ? 0.45 : 0.6) : 0.25 });
    }
    let slots;
    if (!round) slots = [[0, -0.34], [0.3, 0.2], [-0.3, 0.2]];
    else { slots = [[0, 0]]; for (let r = 0.72; r <= h - 1.28; r += 0.72) { const n = Math.floor(TAU * r / 0.72); for (let k = 0; k < n; k++) slots.push([Math.cos(k / n * TAU + r) * r, Math.sin(k / n * TAU + r) * r]); } }
    nests.push({ x: nx + 0.5, y: ny + 0.3, z: nz + 0.5, tree, s, slots, egg: null, eggs: 0 });
  }
  // how many eggs a nest s voxels across holds (the slots nest() makes)
  const nestRoom = (s) => { if (s <= 3) return 3; let c = 1; for (let r = 0.72; r <= (s - 1) / 2 - 1.28; r += 0.72) c += Math.floor(TAU * r / 0.72); return c; };
  // the main tree: root flare, a leaning trunk, long boughs with their own crowns, a layered canopy, vines and blossoms
  let treeTop = 0, trunkC = [TX + 0.5, 0, TZ + 0.5];
  function mainTree(x0, z0, Tr) {
    const g = T(x0, z0).h, y0 = g + 1, w = Tr.w, h = Tr.h, r = Tr.r;
    const cx = x0 + 0.5, cz = z0 + 0.5;
    const nR = stage <= 1 ? 3 : 5 + (w >= 4 ? 2 : 0);
    for (let k = 0; k < nR; k++) {
      const a = k / nR * TAU + 0.4, len = Math.round(w * 0.9 + 1 + (k % 2) * (stage <= 2 ? 1 : 2));
      for (let s = 0; s <= len; s++) {
        const px = Math.round(cx - 0.5 + Math.cos(a) * (w / 2 + s)), pz = Math.round(cz - 0.5 + Math.sin(a) * (w / 2 + s)), t = T(px, pz);
        if (!t || t.water) break;
        const yy = s < len * (stage <= 2 ? 0.2 : 0.45) ? t.h + 1 + (w >= 4 && s === 0 ? 1 : 0) : t.h;
        put(px, yy, pz, C.barkDark, 'trunk'); if (s < len * 0.35 && w >= 3) put(px, y0, pz, C.barkDark, 'trunk');
        claim(px, pz);
      }
    }
    let top = [cx, y0, cz];
    for (let y = 0; y < h; y++) {
      const ww = y < 2 ? w + 1 : (y > h * 0.72 && w > 2 ? w - 1 : w);
      const ox = Math.round(Math.sin(y * 0.28 + 0.6) * 0.8 * Math.max(1, w / 3)), oz = Math.round(Math.cos(y * 0.21) * 0.5);
      const bx = Math.round(cx - ww / 2) + ox, bz = Math.round(cz - ww / 2) + oz;
      for (let i = 0; i < ww; i++) for (let j = 0; j < ww; j++) {
        if (ww >= 3 && (i === 0 || i === ww - 1) && (j === 0 || j === ww - 1)) continue;
        put(bx + i, y0 + y, bz + j, (hash(bx + i, y, bz + j) > 0.75 ? C.barkDark : pick(C.bark)), 'trunk');
      }
      top = [bx + ww / 2, y0 + y, bz + ww / 2];
    }
    claim(x0, z0, Math.ceil(w / 2) + 1);
    const arms = Tr.arms, tips = [];
    for (let i = 0; i < arms; i++) {
      const a = i / arms * TAU + 0.75 + (hash(i, 0, 9) - 0.5) * 0.6;
      const hs = Math.round(h * (0.6 + 0.24 * ((i * 0.618) % 1)));
      const len = Math.round(r * 0.75 + 2 + hash(i, 1, 9) * 2);
      const ox = Math.round(Math.sin(hs * 0.28 + 0.6) * 0.8 * Math.max(1, w / 3));
      let px = cx + ox - 0.5, py = y0 + hs, pz = cz - 0.5;
      for (let s = 0; s < len; s++) {
        px += Math.cos(a); pz += Math.sin(a); py += 0.6;
        const X = Math.round(px), Y = Math.round(py), Z = Math.round(pz);
        put(X, Y, Z, pick(C.bark), 'trunk');
        if (s < len * 0.5 && w >= 3) put(X, Y - 1, Z, pick(C.bark), 'trunk');
        if (w >= 4 && s < len * 0.3) put(X + 1, Y, Z, pick(C.bark), 'trunk');
      }
      tips.push({ x: px + 0.5, y: py, z: pz + 0.5, a, len, hs, ox });
    }
    // crowns: one per bough and a big one on top, flattened like an umbrella
    for (const [i, t] of tips.entries()) {
      const small = stage <= 2, rr = r * (small ? 0.82 : 0.66 + 0.1 * (i % 2));
      blob(t.x, t.y + rr * (small ? 0.1 : 0.3), t.z, rr, rr * (small ? 0.78 : 0.6), rr, C.leaf);
      perches.push({ x: t.x, y: 0, z: t.z, kind: 'crown', probe: true });
    }
    blob(top[0], top[1] + r * (stage <= 2 ? 0.15 : 0.35), top[2], r * 1.05, r * (stage <= 2 ? 0.95 : 0.7), r * 1.05, C.leaf);
    if (w >= 4) { blob(top[0] - r * 0.5, top[1] + r * 0.95, top[2] + r * 0.2, r * 0.6, r * 0.45, r * 0.6, C.leaf); blob(top[0] + r * 0.4, top[1] + r * 0.85, top[2] - r * 0.4, r * 0.55, r * 0.4, r * 0.55, C.leaf); }
    perches.push({ x: top[0], y: 0, z: top[2], kind: 'crown', probe: true });
    // nests: on the boughs, one to a bough, those facing the viewer first. Their number and size follow the eggs and
    // hatchlings on the island: room for every one of them, then one empty nest to spare while a bough is free.
    const boughs = tips.slice().sort((p, q) => Math.sin(q.a + 0.66) - Math.sin(p.a + 0.66));
    const sizes = [];
    for (let room = 0; room < want;) {
      if (sizes.length < boughs.length) sizes.push(3);
      else { const i = sizes.indexOf(Math.min(...sizes)); if (sizes[i] >= 11) break; sizes[i] += 2; }
      room = sizes.reduce((n, s) => n + nestRoom(s), 0);
    }
    if (sizes.length < boughs.length) sizes.push(3);
    sizes.forEach((s, i) => {
      const t = boughs[i], hh = (s - 1) / 2;
      // along the bough, out of the trunk and clear of the other nests
      let d = Math.max(t.len * 0.55, w / 2 + hh + 1), nx, ny, nz;
      for (;; d += 1) {
        nx = Math.round(cx + t.ox - 0.5 + Math.cos(t.a) * d); nz = Math.round(cz - 0.5 + Math.sin(t.a) * d); ny = Math.round(y0 + t.hs + d * 0.6) + 1;
        if (d >= t.len + 2 || !nests.some(n => Math.hypot(n.x - nx - 0.5, n.z - nz - 0.5) < (n.s + s) / 2 + 0.5 && Math.abs(n.y - ny) < 3)) break;
      }
      nest(nx, ny, nz, true, s);
    });
    treeTop = top[1] + r * 1.2;
    trunkC = [cx, y0, cz];
  }
  mainTree(TX, TZ, S.tree);
  function tree(x, z, hgt, r, cols = C.leaf) {
    const t = T(x, z), y0 = t.h + 1;
    for (let y = 0; y < hgt; y++) put(x, y0 + y, z, pick(C.bark), 'trunk');
    blob(x + 0.5, y0 + hgt + r * 0.3, z + 0.5, r, r * 0.8, r, cols);
    perches.push({ x: x + 0.5, y: 0, z: z + 0.5, kind: 'tree', probe: true });
    claim(x, z, 1);
  }
  function pine(x, z, hgt) {
    const y0 = T(x, z).h + 1;
    for (let y = 0; y < 2; y++) put(x, y0 + y, z, C.bark[0], 'trunk');
    for (let l = 0; l < hgt; l++) { const r = Math.max(0, Math.round((hgt - l) / 2.3)); for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.abs(i) + Math.abs(j) <= r + 0.5) put(x + i, y0 + 2 + l, z + j, pick(C.pine), 'leaf'); }
    perches.push({ x: x + 0.5, y: 0, z: z + 0.5, kind: 'pine', probe: true });
    claim(x, z, 1);
  }
  const N = (a) => a[stage - 1];
  for (let i = 0; i < N([1, 2, 4, 7, 11]); i++) { const p = spot(2); if (p) tree(p[0], p[1], 3 + Math.floor(R() * 3), 2 + (R() > 0.6 ? 1 : 0)); }
  for (let i = 0; i < N([0, 1, 3, 5, 8]); i++) { const p = spot(1); if (p) pine(p[0], p[1], 5 + Math.floor(R() * 4)); }
  for (let i = 0; i < N([0, 0, 1, 2, 3]); i++) { const p = spot(2); if (p) tree(p[0], p[1], 3 + Math.floor(R() * 2), 2.5, C.blossomLeaf); }
  for (let i = 0; i < N([2, 3, 6, 9, 13]); i++) {
    const p = spot(1); if (!p) continue; const [x, z] = p, y = T(x, z).h + 1;
    blob(x + 0.5, y + 0.6, z + 0.5, 1.4, 1.0, 1.4, C.leaf);
    if (stage >= 3 && R() > 0.4) for (let k = 0; k < 4; k++) deco.push({ x: x + 0.5 + (R() - 0.5) * 2.2, y: y + 0.3 + R() * 1.2, z: z + 0.5 + (R() - 0.5) * 2.2, s: 0.28, c: C.berry });
    claim(x, z, 1);
  }
  for (let i = 0; i < N([2, 3, 5, 8, 12]); i++) {
    const p = spot(0); if (!p) continue; const [x, z] = p, y = T(x, z).h + 1;
    put(x, y, z, pick(C.rock)); if (R() > 0.4) put(x + 1, y, z, pick(C.rock));
    if (R() > 0.6) { put(x, y + 1, z, pick(C.rock)); put(x, y, z + 1, pick(C.rock)); }
    if (stage >= 3) deco.push({ x: x + 0.5, y: y + 1 + (has(x, y + 1, z) ? 1 : 0), z: z + 0.5, s: 0.9, sy: 0.15, c: C.moss });
    perches.push({ x: x + 0.5, y: 0, z: z + 0.5, kind: 'rock', probe: true });
    claim(x, z, 1);
  }
  if (stage >= 4) {
    const p = spot(3, 300, 0.8); if (p) { const [x, z] = p, y = T(x, z).h + 1; for (let i = -2; i <= 2; i++) { put(x + i, y, z, i === -2 || i === 2 ? C.barkDark : pick(C.bark), 'trunk'); if (R() > 0.4) deco.push({ x: x + i + 0.5, y: y + 1, z: z + 0.5, s: 0.95, sy: 0.12, c: C.moss }); } perches.push({ x: x + 0.5, y: 0, z: z + 0.5, kind: 'log', probe: true }); claim(x, z, 2); }
  }
  // flowers in patches, mushrooms, reeds and lilies
  const patches = N([3, 5, 8, 12, 18]);
  for (let i = 0; i < patches; i++) {
    const p = spot(0, 100, 0.8); if (!p) continue; const col = pick(C.flower);
    for (let k = 0; k < 7; k++) { const x = p[0] + Math.round((R() - 0.5) * 4), z = p[1] + Math.round((R() - 0.5) * 3), t = T(x, z); if (!t || t.water || t.sand || has(x, t.h + 1, z)) continue; deco.push({ x: x + 0.3 + R() * 0.4, y: t.h + 1, z: z + 0.3 + R() * 0.4, s: 0.26, sy: 0.32, c: col }); deco.push({ x: x + 0.5, y: t.h + 1, z: z + 0.5, s: 0.1, sy: 0.22, c: C.grassDark }); }
  }
  if (stage >= 2) for (let i = 0; i < N([0, 3, 5, 7, 10]); i++) {
    const p = spot(0, 100, 0.84); if (!p) continue; const [x, z] = p, y = T(x, z).h + 1;
    deco.push({ x: x + 0.5, y, z: z + 0.5, s: 0.14, sy: 0.3, c: C.shroomStem }); deco.push({ x: x + 0.5, y: y + 0.28, z: z + 0.5, s: 0.42, sy: 0.18, c: C.shroomCap });
  }
  for (const [x, z] of cells) {
    const t = T(x, z), h = hash(x, z, 21);
    if (t.water) {
      if (stage >= 2 && h > 0.86 && !nearWater(x, z, 0) === false) { const pad = !stream1(x, z) && !stream2(x, z); if (pad) { deco.push({ x: x + 0.5, y: 0.8, z: z + 0.5, s: 0.7, sy: 0.06, c: C.lily }); if (h > 0.95) deco.push({ x: x + 0.6, y: 0.86, z: z + 0.4, s: 0.22, sy: 0.14, c: 0xf6a3c2 }); } }
      if (stage >= 3 && stream1(x, z) && h > 0.8) deco.push({ x: x + 0.5, y: 0.78, z: z + 0.5, s: 0.7, sy: 0.25, c: pick(C.rock) });
      continue;
    }
    if (has(x, t.h + 1, z)) continue;
    if (stage >= 2 && t.sand && h > 0.55) { for (let k = 0; k < 2; k++) { const ox = R() * 0.6 + 0.2, oz = R() * 0.6 + 0.2; deco.push({ x: x + ox, y: t.h + 1, z: z + oz, s: 0.1, sy: 0.8 + R() * 0.5, c: C.reed }); } if (h > 0.8) deco.push({ x: x + 0.5, y: t.h + 1.9, z: z + 0.5, s: 0.14, sy: 0.3, c: C.reedTop }); continue; }
    if (t.sand) continue;
    if (h > 0.94) deco.push({ x: x + 0.5, y: t.h + 1, z: z + 0.5, s: 0.3, sy: 0.34, c: pick(C.flower) });
    else if (h > 0.8) deco.push({ x: x + 0.5, y: t.h + 1, z: z + 0.5, s: 0.22, sy: 0.3, c: C.grassDark });
    if (stage >= 3 && fbm(x * 0.2, z * 0.2, 40) > 0.62 && !has(x, t.h + 1, z)) { const e = get(x, t.h, z); if (e) e.c = pick(C.meadow); }
  }
  // floating islets around the island
  const islets = [];
  const ISL = [[-0.28, 0.25, 0.3, 3], [1.22, 0.15, 0.55, 2], [1.12, 0.75, -0.2, 3], [-0.18, 0.85, 0.5, 2], [0.5, -0.32, 0.8, 2], [0.95, 1.25, 0.1, 2]];
  for (let i = 0; i < N([0, 1, 2, 4, 6]); i++) {
    const [fx, fz, fy, r] = ISL[i]; const cx = Math.round(IW * fx), cz = Math.round(ID * fz), cy = Math.round(3 + fy * S.hill * 2);
    for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) {
      if (x * x + z * z > r * r + 0.5) continue;
      const d = Math.round((r - Math.sqrt(x * x + z * z)) * 1.6 + 1 + hash(x, z, cx) * 2);
      put(cx + x, cy, cz + z, pick(C.grass));
      for (let y = 1; y <= d; y++) put(cx + x, cy - y, cz + z, y < 2 ? pick(C.dirt) : pick(C.stone));
    }
    if (r >= 3) { for (let y = 1; y <= 2; y++) put(cx, cy + y, cz, C.bark[0], 'trunk'); blob(cx + 0.5, cy + 4, cz + 0.5, 2, 1.6, 2, i % 2 ? C.blossomLeaf : C.leaf); perches.push({ x: cx + 0.5, y: 0, z: cz + 0.5, kind: 'islet', probe: true }); }
    else { blob(cx + 0.5, cy + 1.4, cz + 0.5, 1.2, 0.9, 1.2, C.leaf); perches.push({ x: cx + 0.5, y: 0, z: cz + 0.5, kind: 'islet', probe: true }); }
    for (let k = 0; k < 2; k++) { const v = { x: cx + 0.5 + (k ? 1.4 : -1.2), y: cy - 1 - k * 1.5, z: cz + 0.5 + (k ? -0.6 : 0.8) }; }
    islets.push([cx, cy, cz, r]);
  }
  // leaf shading, hanging vines, blossoms and fruit
  for (const v of vox.values()) {
    if (v.kind !== 'leaf') continue;
    const up = get(v.x, v.y + 1, v.z), dn = get(v.x, v.y - 1, v.z);
    const pinkish = C.blossomLeaf.includes(v.c);
    if (!up) { if (!pinkish && !C.pine.includes(v.c)) v.c = pick(C.leafTop); if (stage >= 3 && !pinkish && hash(v.x, v.y, v.z + 3) > 0.94) v.c = pick(C.blossom); else if (stage >= 5 && hash(v.x, v.y, v.z + 5) > 0.975) v.c = C.fruit; }
    else if (!dn && !pinkish && !C.pine.includes(v.c)) v.c = pick(C.leafUnder);
  }
  const hang = [];
  for (const v of vox.values()) if (v.kind === 'leaf' && !get(v.x, v.y - 1, v.z) && hash(v.x, v.y, v.z + 7) > (stage >= 4 ? 0.8 : 0.88) && !C.pine.includes(v.c)) hang.push(v);
  for (const v of hang) { const n = 1 + Math.floor(hash(v.x, v.z, 3) * (stage >= 4 ? 4 : 2)); for (let k = 1; k <= n; k++) if (!has(v.x, v.y - k, v.z)) deco.push({ x: v.x + 0.5, y: v.y - k, z: v.z + 0.5, s: 0.34, sy: 1, c: C.vine }); }

  // resolve perches to the top of whatever stands there
  const topAt = (x, z, from = 80) => { for (let y = from; y > -40; y--) { const e = get(Math.floor(x), y, Math.floor(z)); if (e && e.kind !== 'water' && e.kind !== 'fall') return y + 1; } return null; };
  for (const p of perches) p.y = topAt(p.x, p.z) ?? 0;
  for (const [cx, cy, cz] of islets) {}
  // the ground birds can walk on
  const walk = [], water = [];
  for (const [x, z] of cells) {
    const t = T(x, z);
    if (t.water) { if ([[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => (T(x + a, z + b) || {}).water) && t.r < 0.9) water.push([x + 0.5, z + 0.5]); continue; }
    if (t.r > 0.9 || has(x, t.h + 1, z)) continue;
    walk.push([x + 0.5, z + 0.5]);
  }
  const walkSet = new Set(walk.map(([x, z]) => Math.floor(x) + ',' + Math.floor(z)));
  const waterSet = new Set(water.map(([x, z]) => Math.floor(x) + ',' + Math.floor(z)));
  return { S, IW, ID, vox, deco, top, cells, perches, nests, falls, walk, walkSet, water, waterSet, treeTop, trunkC, islets, get };
}

// ---------------- geometry ----------------
const FACES = [
  [[1, 0, 0], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]],
  [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]],
  [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]],
  [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
  [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]],
  [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]],
];
// boxes: [x0,y0,z0,x1,y1,z1,hex]; each box gets a soft top-to-bottom shade
// b[7], when there, is a box cut on a slant (a beak, shapeBeak): its +x face is [y0, y1, z0, z1] instead of the box's own
function boxGeo(THREE, boxes, top = 1.05, bot = 0.84) {
  const pos = [], nor = [], col = [], idx = []; const c = new THREE.Color(); let v = 0;
  for (const b of boxes) {
    c.setHex(b[6]); const t = b[7];
    for (const [n, cs] of FACES) {
      const q = cs.map((s) => s[0] && t ? [b[3], s[1] ? t[1] : t[0], s[2] ? t[3] : t[2]] : [s[0] ? b[3] : b[0], s[1] ? b[4] : b[1], s[2] ? b[5] : b[2]]);
      let nn = n;
      if (t) {   // a slanted face has its own normal
        const cr = (o, p1, p2) => { const u = p1.map((x, i) => x - o[i]), w = p2.map((x, i) => x - o[i]); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };
        let m = cr(q[0], q[1], q[2]); if (Math.hypot(...m) < 1e-9) m = cr(q[0], q[2], q[3]);
        const l = Math.hypot(...m); if (l > 1e-9) nn = m.map((x) => x / l);
      }
      for (let j = 0; j < 4; j++) {
        const s = cs[j];
        pos.push(...q[j]); nor.push(...nn);
        const k = s[1] ? top : bot; col.push(c.r * k, c.g * k, c.b * k);
      }
      idx.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeBoundingSphere();
  return g;
}
const pixels = (rows, u, c, z = 0) => { const out = []; rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '1') out.push([(i - r.length / 2) * u, (rows.length - j) * u, z - u / 2, (i - r.length / 2 + 1) * u, (rows.length - j + 1) * u, z + u / 2, c]); })); return out; };

// ---------------- birds ----------------
// The models stack boxes: a patch of colour (a magpie's white belly, an egg's spots and band) is a box whose face lies in
// the same plane as the bigger box under it. Two faces in one plane fight over the depth buffer and the bird flickers
// in stripes and speckles (우 12-17 "새 그래픽이 … 지직거리는"). The later box is the one meant to show (the desktop
// pet draws it on top, cube.swift `lift`), so where a face of a box lies on a face of an earlier box, pointing the same
// way and covering some of it, that face moves out a hair, one step more than the face it sits on.
const LIFT = 0.008;   // model units (an island block is about 9): far above depth precision, far below a pixel
function liftCoplanar(boxes) {
  const lv = boxes.map(() => [0, 0, 0, 0, 0, 0]);   // steps out, per face: -x, -y, -z, +x, +y, +z
  const orig = boxes.map((b) => b.slice(0, 6));
  for (let i = 1; i < boxes.length; i++) {
    const b = orig[i];
    for (let f = 0; f < 6; f++) {
      const a = f % 3, u = (a + 1) % 3, w = (a + 2) % 3;
      let top = 0;
      for (let j = 0; j < i; j++) {
        const c = orig[j];
        if (Math.abs(c[f] - b[f]) > 1e-4) continue;
        if (Math.min(b[u + 3], c[u + 3]) - Math.max(b[u], c[u]) <= 1e-4 || Math.min(b[w + 3], c[w + 3]) - Math.max(b[w], c[w]) <= 1e-4) continue;
        top = Math.max(top, lv[j][f] + 1);
      }
      lv[i][f] = top;
    }
  }
  boxes.forEach((b, i) => { for (let f = 0; f < 6; f++) if (lv[i][f]) b[f] += (f < 3 ? -1 : 1) * LIFT * lv[i][f]; });
  return boxes;
}
// ---------------- beaks ----------------
// [beak:start] lab/egg-adopt/beak.js holds this same text (without `export`) for the adoption screen's guide magpie;
// change both together (.github/scripts/check-beaks.mjs compares them).
// The app's dolls don't show birds.json's beaks as they are (우 12-13 "부리가 좀 더 부리다울 순 없나"): an upper beak with a
// dark gap and a long flat lower beak under it looked like an open mouth with its tongue out. On load the app splits the head
// off the young and grown birds (BirdLook.withHead) and builds a closed beak cut on a slant (BirdLook.shapeBeak, every stage
// with a beak since 우 12-22 "새끼나 땅딸이나 모든 애들한테 부리 모양이 신형버전으로"). The island read birds.json as it is, so
// its birds still had the old beak (우 12-22 "둥지섬에서 확인해봤는데 왜 애들 부리가 … 전 디자인이지?"). These are the same
// steps as the Mac birdlook.swift and Windows BirdLook.cs; change all three together. Boxes here are objects
// { a: [x, y, z], b: [x, y, z], color, level, alt, eye, tip } with tip the +x face [y0, y1, z0, z1] of a box cut on a slant.
const BEAK_KIN = {};
for (const [k, ids] of Object.entries({
  duck: 'duck spotbill mandarin merganser baers swan', parrot: 'parrot cockatiel lovebird fischer macaw hyacinth greyparrot cockatoo', kakapo: 'kakapo',
  raptor: 'kestrel hawk gyr saker buzzard goshawk eagle baldeagle steller phileagle', vulture: 'vulture', owl: 'eagleowl snowyowl barnowl',
  kingfisher: 'kingfisher', hoopoe: 'hoopoe', hummingbird: 'hummingbird', kiwi: 'kiwi',
})) for (const id of ids.split(' ')) BEAK_KIN[id] = k;
const KEEP_KIN = new Set(['raptor', 'vulture', 'owl', 'kingfisher', 'hoopoe', 'hummingbird', 'kiwi']);   // hooked, long or curved: drawn as they are
const KEEP_SP = new Set(['pelican', 'shoebill', 'spoonbill', 'hornbill']);   // pouch, shoe, spoon, casque
const f32 = Math.fround;   // the apps count in 32-bit floats
const vol = (b) => (b.b[0] - b.a[0]) * (b.b[1] - b.a[1]) * (b.b[2] - b.a[2]);
const maxBy = (list, f) => { let r = null, v = -Infinity; for (const x of list) { const k = f(x); if (k > v) { v = k; r = x; } } return r; };
const minBy = (list, f) => { let r = null, v = Infinity; for (const x of list) { const k = f(x); if (k < v) { v = k; r = x; } } return r; };
const boxOf = (b, eyeAt) => ({ a: [b[0], b[1], b[2]].map(f32), b: [b[3], b[4], b[5]].map(f32), color: b[6] ?? 'ink', level: b.length > 7 && eyeAt !== 7 ? b[7] ?? 1 : 1, alt: b.length > 8 && eyeAt !== 7 ? b[8] ?? '' : '', eye: b[eyeAt] === 1 });

/** The lower beak's boxes in front of the head (front face at x mx1): the lowest beak box and those up to its height, when an
 *  upper beak sits over it (a pigeon's one-piece beak has none). BirdLook.jawOf. */
export function jawOf(bx, mx1) {
  const cand = bx.map((_, i) => i).filter((i) => !bx[i].eye && bx[i].a[0] >= f32(mx1 - 0.01) && f32(bx[i].b[0] - bx[i].a[0]) >= f32(0.15));
  const lo = minBy(cand, (i) => bx[i].a[1]);
  if (lo == null || bx[lo].a[0] > f32(mx1 + 0.1) || !cand.some((i) => bx[i].a[1] >= f32(bx[lo].b[1] - 0.01))) return [];
  return cand.filter((i) => bx[i].b[1] <= f32(bx[lo].b[1] + 0.01) && bx[i].a[0] <= f32(mx1 + 0.1));
}

/** Young and grown birds: the head (boxes from the neck up, found at eye height) and the lower beak as parts of their own.
 *  BirdLook.withHead. Parts are { n, piv, rz, boxes }. */
export function withHead(id, parts) {
  if (!(id.startsWith('young.') || id.startsWith('adult.')) || parts.some((p) => p.n === 'head')) return parts;
  const bi = parts.findIndex((p) => p.n === 'body'); if (bi < 0) return parts;
  const bx = parts[bi].boxes, eyes = bx.filter((b) => b.eye);
  if (!eyes.length) return parts;
  const ey0 = Math.min(...eyes.map((b) => b.a[1])), ey1 = Math.max(...eyes.map((b) => b.b[1]));
  const over = bx.filter((b) => !b.eye && b.a[1] < ey1 && b.b[1] > ey0);
  if (!over.length) return parts;
  const neck = Math.min(...over.map((b) => b.a[1])), y0 = Math.min(...bx.map((b) => b.a[1])), y1 = Math.max(...bx.map((b) => b.b[1]));
  if (f32(y1 - y0) <= f32(0.5)) return parts;
  const fr = f32(f32(neck - y0) / f32(y1 - y0));
  if (fr < f32(0.3) || fr > f32(0.85)) return parts;
  const isHead = bx.map((b) => b.eye || b.a[1] >= f32(neck - 0.01) || f32(f32(b.a[1] + b.b[1]) / 2) >= neck);
  const rest = bx.map((_, i) => i).filter((i) => !isHead[i]);
  if (!rest.length || rest.length === bx.length) return parts;
  const big = Math.max(...rest.map((i) => vol(bx[i])));
  const fronts = rest.filter((i) => vol(bx[i]) >= f32(big * 0.1)).map((i) => bx[i].b[0]), front = fronts.length ? Math.max(...fronts) : 0;
  const reach = f32(f32(y1 - y0) * 0.15);
  for (const i of rest) if (vol(bx[i]) < f32(big * 0.1) && bx[i].a[0] >= f32(front - 0.01) && bx[i].b[1] >= f32(neck - reach)) isHead[i] = true;
  let head = bx.filter((_, i) => isHead[i]);
  const torso = bx.filter((_, i) => !isHead[i]);
  if (!torso.length) return parts;
  const ne = head.filter((b) => !b.eye);
  const main = maxBy(ne, vol);
  if (!main || ne.reduce((t, b) => t + vol(b), 0) >= torso.reduce((t, b) => t + vol(b), 0) * 3) return parts;
  const piv = [f32(f32(main.a[0] + main.b[0]) / 2), neck, 0];
  const under = torso.filter((b) => b.b[1] >= f32(neck - 0.01) && b.a[1] < neck);
  if (under.length) {
    const nx0 = f32(Math.max(main.a[0], Math.min(...under.map((b) => b.a[0]))) + 0.05), nx1 = f32(Math.min(main.b[0], Math.max(...under.map((b) => b.b[0]))) - 0.05);
    const nz0 = f32(Math.max(main.a[2], Math.min(...under.map((b) => b.a[2]))) + 0.05), nz1 = f32(Math.min(main.b[2], Math.max(...under.map((b) => b.b[2]))) - 0.05);
    const depth = Math.min(f32(f32(y1 - y0) * 0.14), f32(f32(neck - y0) - 0.1));
    if (nx1 > nx0 && nz1 > nz0 && depth > f32(0.1)) head.unshift({ a: [nx0, f32(neck - depth), nz0], b: [nx1, f32(neck + 0.02), nz1], color: main.color, level: 1, alt: '', eye: false });
  }
  const mx1 = main.b[0], jaw = jawOf(head, mx1), jawBoxes = jaw.map((i) => head[i]);
  if (jaw.length) head = head.filter((_, i) => !jaw.includes(i));
  const out = parts.slice();
  out[bi] = { ...parts[bi], boxes: torso };
  out.push({ n: 'head', piv, rz: 0, boxes: head });
  if (jawBoxes.length) out.push({ n: 'jaw', piv: [mx1, Math.max(...jawBoxes.map((b) => b.b[1])), 0], rz: 0, boxes: jawBoxes });
  return out;
}

/** A closed beak from the boxes holding the upper beak (head) and the lower beak's (jaw), or null (a narrow gap, …).
 *  BirdLook.rebuildBeak. */
function rebuildBeak(head, jawB, mx1, kin, small) {
  const front = (b) => !b.eye && b.a[0] >= f32(mx1 - 0.01) && f32(b.b[0] - b.a[0]) >= f32(0.15);
  // small (a stubby's or the guide's beak inside the body): a gap of one block will do, and a beak as dark as ink is a beak
  const inkBeak = small && !head.some((b) => front(b) && b.color !== 'ink');
  const isUp = (b) => front(b) && (inkBeak || b.color !== 'ink');
  const lj = maxBy(jawB.filter((b) => inkBeak || b.color !== 'ink'), vol), u = maxBy(head.filter(isUp), vol);
  if (!lj || !u) return null;
  const same = (b) => isUp(b) && b.color === u.color;   // another colour (a parrot's cere, a crest) stays
  const up = head.filter(same);
  const gap = f32(Math.min(...up.map((b) => b.a[1])) - lj.b[1]);
  if (gap < f32(small ? 0.15 : 0.3)) return null;
  const ulen = f32(Math.max(...up.map((b) => b.b[0])) - mx1), jlen = f32(lj.b[0] - mx1);
  const len = f32(Math.max(ulen, f32(f32(ulen + jlen) / 2)) + 0.06);
  const top = u.b[1], bot = lj.a[1], seam = f32(lj.b[1] + f32(gap * 0.45));
  const cz = f32(f32(u.a[2] + u.b[2]) / 2), zh = f32(f32(f32(u.b[2] - u.a[2]) + f32(lj.b[2] - lj.a[2])) / 4);
  const hu = f32(top - seam), hl = f32(seam - bot);
  // segments: [tip x share, top, bottom, width share]; heights as shares from the seam (upper beak up, lower beak down)
  const [upper, lower, lowerLen] = kin === 'duck' ? [[[1, 0.7, 0, 0.9]], [[1, 0.65, 0, 0.9]], 0.94]
    : ['parrot', 'kakapo', 'raptor', 'vulture', 'owl'].includes(kin) ? [[[1, 0.55, -0.3, 0.6]], [[1, 0.55, 0, 0.7]], 0.6]
    : [[[1, 0.4, 0, 0.55]], [[1, 0.4, 0, 0.55]], 0.86];
  const seg = (x0, x1, b0, b1, bw, t0, t1, tw, color, level, alt) =>
    ({ a: [x0, b0, f32(cz - bw)], b: [x1, b1, f32(cz + bw)], color, level, alt, eye: false, tip: [t0, t1, f32(cz - tw), f32(cz + tw)] });
  const newHead = head.filter((b) => !same(b) && !(b.color === 'ink' && !b.eye && b.a[0] >= f32(mx1 - 0.01)));
  const newJaw = jawB.filter((b) => b.color !== 'ink' && b !== lj);
  const F = (...v) => v.reduce((x, y) => f32(x * y));   // products in 32-bit
  let px = f32(mx1 - 0.01), ph = 1, pl = 0, pw = 1, pf = 0;
  for (const [x, h, l, w] of upper) {
    const nx = f32(mx1 + F(len, x));
    newHead.push(seg(px, nx, f32(seam + F(hu, pl)), f32(seam + F(hu, ph)), F(zh, pw), f32(seam + F(hu, l)), f32(seam + F(hu, h)), F(zh, w), u.color, u.level, u.alt));
    // the line of the mouth, to the lower beak's tip: a dark band standing out a hair so it shows from the side
    if (pl === 0 && pf < lowerLen) {
      const ex = Math.min(x, lowerLen), k = f32(f32(ex - pf) / f32(x - pf)), ew = f32(pw + F(f32(w - pw), k));
      newHead.push(seg(px, f32(mx1 + F(len, ex)), f32(seam - 0.05), f32(seam + 0.04), f32(F(zh, pw) + 0.015), f32(seam - 0.05), f32(seam + 0.04), f32(F(zh, ew) + 0.015), 'ink', 1, ''));
    }
    px = nx; ph = h; pl = l; pw = w; pf = x;
  }
  px = f32(mx1 - 0.01); ph = 1; pw = 0.96;
  for (const [x, h, , w] of lower) {
    const nx = f32(mx1 + F(len, lowerLen, x));
    newJaw.push(seg(px, nx, f32(seam - F(hl, ph)), seam, F(zh, pw), f32(seam - F(hl, h)), seam, F(zh, w, 0.96), lj.color, lj.level, lj.alt));
    px = nx; ph = h; pw = F(w, 0.96);
  }
  return { head: newHead, jaw: newJaw, front: mx1, seam };
}

/** Every stage with a beak (stubby, young, grown, the guide magpie): the closed beak, in the head and jaw parts when the head is
 *  its own part, otherwise inside the body. Hatchlings' and chicks' yellow gape stays. BirdLook.shapeBeak. */
export function shapeBeak(id, parts) {
  const dot = id.indexOf('.');
  if (dot < 0 || ['egg', 'hatch', 'chick'].includes(id.slice(0, dot))) return parts;
  const sp = id.slice(dot + 1), kin = BEAK_KIN[sp] || 'other', grown = ['young', 'adult'].includes(id.slice(0, dot));
  // a young or grown bird's special beak stays as drawn; a stubby's is the same old open beak for every species (but the hornbill's casque)
  if ((grown && (KEEP_KIN.has(kin) || KEEP_SP.has(sp))) || sp === 'hornbill') return parts;
  const out = parts.slice(), hi = parts.findIndex((p) => p.n === 'head');
  if (hi >= 0) {
    const ji = parts.findIndex((p) => p.n === 'jaw'), main = maxBy(parts[hi].boxes.filter((b) => !b.eye), vol);
    const r = ji >= 0 && main && rebuildBeak(parts[hi].boxes, parts[ji].boxes, main.b[0], kin, false);
    if (!r) return parts;
    out[hi] = { ...parts[hi], boxes: r.head };
    out[ji] = { ...parts[ji], piv: [r.front, r.seam, 0], boxes: r.jaw };
    return out;
  }
  const bi = parts.findIndex((p) => p.n === 'body'); if (bi < 0) return parts;
  // the head box the beak sits on: the biggest box at eye height (a stubby's whole body, the guide magpie's head)
  const bx = parts[bi].boxes, eyes = bx.filter((b) => b.eye);
  const ey0 = eyes.length ? Math.min(...eyes.map((b) => b.a[1])) : 0, ey1 = eyes.length ? Math.max(...eyes.map((b) => b.b[1])) : 0;
  const main = maxBy(bx.filter((b) => !b.eye && (!eyes.length || (b.a[1] < ey1 && b.b[1] > ey0))), vol); if (!main) return parts;
  const jaw = jawOf(bx, main.b[0]); if (!jaw.length) return parts;
  const r = rebuildBeak(bx.filter((_, i) => !jaw.includes(i)), jaw.map((i) => bx[i]), main.b[0], kin, true); if (!r) return parts;
  // the lower beak's boxes are marked, so a page that opens the beak (the adoption screen's guide) can find them
  out[bi] = { ...parts[bi], boxes: [...r.head, ...r.jaw.map((b) => ({ ...b, jaw: true }))] };
  return out;
}

/** A model's parts as the app holds them after loading (head split off, beak rebuilt): { n, piv, rz, boxes }. */
export function birdParts(ch, eyeAt = 9) {
  const id = ch.id || '';
  const parts = ch.parts.map((p) => ({ n: p.n, piv: (p.piv || [0, 0, 0]).map(f32), rz: p.rz || 0, boxes: p.b.map((b) => boxOf(b, eyeAt)) }));
  return /^(egg|hatch|chick)\./.test(id) ? parts : shapeBeak(id, withHead(id, parts));
}
// [beak:end]

const SHARED = { ink: '#1d1b22', white: '#ffffff', glow: '#fff6c8' };   // colours every model shares (birds.json leaves them out)
const SC = 0.11;   // model units to island blocks: an adult magpie is about one block tall
function buildBird(THREE, M, id, mats) {
  const ch = M.chars[id]; if (!ch) return null;
  const eyeAt = M.eyeAt ?? 9;   // birds.json keeps the eye flag at index 9 (the mockup's file had it at 7)
  const pal = (k) => parseInt((M.pal[k] || SHARED[k] || '#ff00ff').slice(1), 16);
  const root = new THREE.Group(), pose = new THREE.Group(), inner = new THREE.Group();
  root.add(pose); pose.add(inner);
  let y1 = 0, x0 = 0, x1 = 0, rad = 0, reach = 0;
  const wing = { x: 0, z: 0, l: 0, th: 0 }, tail = { lo: Infinity, hi: 0 };   // the wing hangs from its shoulder; how high the tail sits
  for (const p of ch.parts) for (const b of p.b) {
    y1 = Math.max(y1, b[4]); x0 = Math.min(x0, b[0]); x1 = Math.max(x1, b[3]);
    // how far the bird reaches out from the point it stands on, whichever way it faces: the body (head, beak, wings,
    // legs) and, with the tail, the whole bird. The island keeps every block that far from it (우 12-18 "구조물에 낑겨있는 새")
    const far = Math.hypot(Math.max(-b[0], b[3]), Math.max(-b[2], b[5]));
    reach = Math.max(reach, far); if (p.n !== 'tail') rad = Math.max(rad, far);
    if (p.n === 'wingL') { wing.z = Math.abs(p.piv[2]); wing.l = Math.max(wing.l, p.piv[1] - b[1]); wing.th = Math.max(wing.th, Math.max(Math.abs(b[2]), Math.abs(b[5])) - wing.z); wing.x = Math.max(wing.x, -b[0], b[3]); }
    if (p.n === 'tail') { tail.lo = Math.min(tail.lo, b[1]); tail.hi = Math.max(tail.hi, b[4]); }
  }
  const hc = y1 * 0.5; pose.position.y = hc; inner.position.y = -hc;
  const parts = {}, probes = [];
  // the parts as the app draws them: head split off and the beak closed (shapeBeak, 우 12-22). The sizes above stay those of
  // birds.json's boxes, so how much room a bird takes on the island doesn't change.
  const shaped = birdParts(ch, eyeAt);
  // every box of the bird in model space, in the model's order (glints right after their eye)
  const all = shaped.map((p) => {
    const bx = [];
    for (const b of p.boxes) {
      let [a0, a1, a2] = b.a, [a3, a4, a5] = b.b; const eye = b.eye;
      // eyes sit nearly flush with the head and the glint lies right on the eye (우 12-17 "눈이 너무 돌출 … 반짝이는 눈에 붙어있어야")
      const out = (a2 + a5) / 2 > 0 ? 1 : -1;
      if (eye) { if (out > 0) a5 = Math.min(a5, a2 + 0.1); else a2 = Math.max(a2, a5 - 0.1); }
      bx.push([a0, a1, a2, a3, a4, a5, pal(b.color), b.tip]);
      if (eye) { // a small white glint on the outer face
        const zf = out > 0 ? a5 : a2, gw = (a3 - a0) * 0.42, gh = (a4 - a1) * 0.5;
        bx.push([a3 - gw - 0.05, a4 - gh - 0.02, out > 0 ? zf : zf - 0.04, a3 - 0.05, a4 - 0.02, out > 0 ? zf + 0.04 : zf, 0xffffff]);
      }
    }
    return bx;
  });
  liftCoplanar(all.flat());
  shaped.forEach((p, k) => {
    const g = new THREE.Group(); g.position.set(...p.piv); inner.add(g);
    const bx = all[k].map((b) => [b[0] - p.piv[0], b[1] - p.piv[1], b[2] - p.piv[2], b[3] - p.piv[0], b[4] - p.piv[1], b[5] - p.piv[2], b[6],
      b[7] && [b[7][0] - p.piv[1], b[7][1] - p.piv[1], b[7][2] - p.piv[2], b[7][3] - p.piv[2]]]);
    // birds neither cast into nor take the island's shadow map (우 12-17 "지직거리는 저런 이슈 없도록", "버벅거리는 느낌"):
    // a bird is a few shadow-map texels across, so shadows on its own body came out as speckled, crawling patches, and
    // redrawing the whole island's shadows 15 times a second just to move the birds' made the frames uneven. The map is
    // now drawn only when the light changes, and each bird has a soft shadow of its own under it (blobs, in the world).
    const m = new THREE.Mesh(boxGeo(THREE, bx, 1.06, 0.86), mats.bird); m.castShadow = false; m.receiveShadow = false;
    g.add(m); parts[p.n] = g;
    // the corners of the part, to keep it out of the island's blocks as it moves (우 12-18 "구조물에 낑겨있는 새")
    m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox;
    for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) probes.push([m, new THREE.Vector3(x, y, z)]);
  });
  root.scale.setScalar(SC);
  return { root, pose, parts, probes, h: y1 * SC, hc, len: (x1 - x0) * SC, rad: rad * SC, reach: reach * SC, fly: ch.fly,
    wing: wing.l ? { x: wing.x * SC, z: wing.z * SC, l: wing.l * SC, th: wing.th * SC } : null, tail: tail.hi ? { lo: tail.lo * SC, hi: tail.hi * SC } : null };
}

// ---------------- the world ----------------
export function createWorld(THREE, M, opts = {}) {
  const stage = opts.stage || 3, R = rng(opts.seed || 7 + stage), pick = (a) => a[Math.floor(R() * a.length)];
  if (Array.isArray(M.chars)) M = { ...M, chars: Object.fromEntries(M.chars.map((c) => [c.id, c])) };   // birds.json lists models
  ORDER = Object.fromEntries((M.species || []).map((s) => [s.id, s.order]));
  KO = Object.fromEntries((M.species || []).map((s) => [s.id, String(s.name || '').replace(/\s*\(.*\)\s*$/, '')]));
  LANG = opts.lang === 'ko' ? 'ko' : 'en';
  const ko = LANG === 'ko';
  // eggs and hatchlings need a nest each; count them before the island is built so it has room for all of them
  const nestedIds = [...(opts.pop || []), ...(opts.mine ? [opts.mine] : [])].filter(id => /^(egg|hatch)\./.test(id));
  // where each egg sat last time (우 12-21 "알이 아직 날지도 못하고 걷지도 못하는데 위치가 바뀔 수 있지?"): an egg can't
  // move, so it goes back to the same nest and slot every time the island opens, even when another egg has left. Kept
  // in the page's storage: {n: the nest count the island was built for, seats: [{sp, born, tag, name, nest, slot}]}.
  // The island keeps that many nests while any of those eggs is still here, so a nest doesn't vanish under one.
  const today = Math.floor(Date.now() / 86400000);
  const seatStore = opts.seats !== undefined ? opts.seats : (() => { try { return globalThis.localStorage || null; } catch { return null; } })();
  const seatsWas = (() => { try { const v = JSON.parse(seatStore?.getItem(SEATS_KEY) || 'null'); return v && Array.isArray(v.seats) ? v : null; } catch { return null; } })();
  const bornOf = (f) => Number.isFinite(f?.days) ? today - f.days : null;
  const seatFits = (st, sp, f) => st.sp === sp && (st.tag || '') === (f?.tag || '') && (st.name || '') === (f?.name || '')
    && (st.born == null || bornOf(f) == null || Math.abs(st.born - bornOf(f)) <= 1);
  const stillHere = seatsWas && (opts.pop || []).some((id, n0) => /^(egg|hatch)\./.test(id) && seatsWas.seats.some((st) => seatFits(st, id.split('.')[1], opts.info?.[n0])));
  const nestWant = Math.max(nestedIds.length, stillHere ? seatsWas.n | 0 : 0);
  const I = makeIsland(stage, nestWant), { IW, ID, vox, top } = I;
  const scene = new THREE.Scene();
  const mats = {
    solid: new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 }),
    water: new THREE.MeshStandardMaterial({ roughness: 0.2, metalness: 0, transparent: true, opacity: 0.86 }),
    fall: new THREE.MeshStandardMaterial({ roughness: 0.3, transparent: true, opacity: 0.82, emissive: 0x335566, emissiveIntensity: 0.15 }),
    fall2: new THREE.MeshStandardMaterial({ roughness: 0.3, transparent: true, opacity: 0.38 }),
    bird: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 }),
    cloud: new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0.18, transparent: true }),
    glow: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0.35 }),
    mark: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: 0xffb020, emissiveIntensity: 0.45 }),
    fly: new THREE.MeshBasicMaterial({ color: 0xfff3a0 }),
  };
  // lights
  const hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1), amb = new THREE.AmbientLight(0xffffff, 0.2), sun = new THREE.DirectionalLight(0xffffff, 2);
  const cx = IW / 2, cz = ID / 2, reach = Math.max(IW, ID) * 0.85 + 8;
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 300 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  scene.add(hemi, amb, sun, sun.target); sun.target.position.set(cx, 0, cz);
  let night = 0, wx = WEATHER.clear, wxName = 'clear', lit = null;
  const cA = new THREE.Color(), cB = new THREE.Color(), cG = new THREE.Color();
  const greyed = (c, g) => { const l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11; cG.setRGB(l, l, l); return c.lerp(cG, g); };
  // Mix two keyframes (k from 0 to 1); weather greys and dims the result.
  function applyLight(A, B, k) {
    const mix = (a, b) => lerp(a, b, k), col = (a, b) => cA.setHex(a).lerp(cB.setHex(b), k);
    const g = wx.gray, dim = 1 - wx.dim;
    hemi.color.copy(greyed(col(A.hemiSky, B.hemiSky), g)); hemi.groundColor.copy(greyed(col(A.hemiGround, B.hemiGround), g * 0.6));
    hemi.intensity = mix(A.hemi, B.hemi) * (1 - wx.dim * 0.4);
    amb.intensity = amb._base = mix(A.amb, B.amb) * (1 + g * 0.6);
    sun.color.copy(greyed(col(A.sun, B.sun), g)); sun.intensity = mix(A.sunI, B.sunI) * dim * (1 - g * 0.5);
    sun.position.set(cx + mix(A.dir[0], B.dir[0]) * 80, mix(A.dir[1], B.dir[1]) * 80, cz + mix(A.dir[2], B.dir[2]) * 80);
    night = mix(A.night, B.night);
    mats.cloud.emissiveIntensity = (night > 0.5 ? 0.02 : 0.18) * (1 - g * 0.6);
    mats.cloud.color.setHex(0xffffff).lerp(cB.setHex(0x8a909c), g * 0.8);
    const sky = [0, 1].map((i) => '#' + greyed(cA.set(A.sky[i]).lerp(cB.set(B.sky[i]), k), g * 0.85).multiplyScalar(1 - wx.dim * 0.8).getHexString());
    world.sky = sky; world.night = night;
  }
  function setLight(name) {
    const L = LIGHTS[name] || LIGHTS.day;
    lit = { name }; applyLight(L, L, 0); world.light = name;
  }
  // The sky hour (0–24) picks a place between keyframes, so light changes smoothly through the day.
  function setHour(h) {
    h = ((h % 24) + 24) % 24;
    let i = 0; while (i < DAY.length - 2 && DAY[i + 1][0] <= h) i++;
    const [h0, a] = DAY[i], [h1, b] = DAY[i + 1], k = h1 > h0 ? (h - h0) / (h1 - h0) : 0;
    lit = { hour: h }; applyLight(LIGHTS[a], LIGHTS[b], k);
    world.light = k < 0.5 ? a : b; world.hour = h;
  }
  function relight() { if (!lit) return; if (lit.hour != null) setHour(lit.hour); else setLight(lit.name); }
  // island boxes
  const box = new THREE.BoxGeometry(1, 1, 1);
  function addSet(list, mat, shadow = true) {
    const m = new THREE.InstancedMesh(box, mat, Math.max(1, list.length)); m.count = list.length;
    const o = new THREE.Object3D(), col = new THREE.Color();
    list.forEach((v, i) => {
      const s = v.s ?? 1, sy = v.sy ?? s;
      if (v.kind) { o.position.set(v.x + 0.5, (v.sy ? v.y + v.sy / 2 : v.y + 0.5) - (v.lower || 0), v.z + 0.5); o.scale.set(1, v.sy ?? 1, 1); }
      else { o.position.set(v.x, v.y + sy / 2, v.z); o.scale.set(s, sy, s); }
      o.updateMatrix(); m.setMatrixAt(i, o.matrix); col.setHex(v.c); m.setColorAt(i, col);
    });
    m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m;
  }
  const see = (n) => !n || n.kind === 'water' || n.kind === 'fall' || n.kind === 'leaf' || n.kind === 'nest' || (n.sy ?? 1) < 1;
  const exposed = (v) => [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(([a, b, c]) => see(I.get(v.x + a, v.y + b, v.z + c)));
  const all = [...vox.values()].filter(exposed);
  const solidMesh = addSet(all.filter(v => v.kind !== 'water' && v.kind !== 'fall'), mats.solid);
  addSet(all.filter(v => v.kind === 'water'), mats.water, false);
  addSet(all.filter(v => v.kind === 'fall' && (v.alpha ?? 1) > 0.5), mats.fall, false);
  addSet(all.filter(v => v.kind === 'fall' && (v.alpha ?? 1) <= 0.5 && (v.alpha ?? 1) > 0.05), mats.fall2, false);
  const decoMesh = addSet(I.deco, mats.solid);

  // voxel clouds drifting by
  const clouds = [];
  const span = [-IW * 0.9, IW * 1.9];
  for (let i = 0; i < 5 + stage; i++) {
    const cells = new Map(), n = 2 + Math.floor(R() * 3), size = 1.2 + stage * 0.25;
    for (let k = 0; k < n; k++) {
      const bx = k * 2.6 * size + (R() - 0.5) * 2, by = (R() - 0.3) * 1.2, bz = (R() - 0.5) * 2.5, rx = (1.6 + R() * 1.6) * size, ry = (1 + R() * 0.8) * size * 0.8;
      for (let x = Math.floor(bx - rx); x <= bx + rx; x++) for (let y = 0; y <= Math.ceil(by + ry); y++) for (let z = Math.floor(bz - rx * 0.7); z <= bz + rx * 0.7; z++) {
        const dx = (x - bx) / rx, dy = (y - by) / ry, dz = (z - bz) / (rx * 0.7);
        if (dx * dx + dy * dy + dz * dz < 1) cells.set(x + ',' + y + ',' + z, [x, y, z]);
      }
    }
    const list = [...cells.values()];
    const m = new THREE.InstancedMesh(box, mats.cloud, list.length);
    const o = new THREE.Object3D(), col = new THREE.Color();
    list.forEach(([x, y, z], j) => { o.position.set(x, y, z); o.updateMatrix(); m.setMatrixAt(j, o.matrix); col.setHex(cells.has(x + ',' + (y + 1) + ',' + z) ? (y === 0 ? 0xdbe4f0 : 0xeef3fa) : 0xffffff); m.setColorAt(j, col); });
    m.castShadow = false; m.receiveShadow = false;
    const low = i % 4 === 3;
    const g = new THREE.Group(); g.add(m);
    g.position.set(lerp(span[0], span[1], R()), low ? -8 - R() * 10 : I.treeTop + 2 + R() * (6 + stage * 2), lerp(-ID * 0.6, ID * 1.3, R()));
    scene.add(g); clouds.push({ g, v: 0.35 + R() * 0.5 });
  }

  // fireflies at night around the big tree
  const flies = [];
  if (stage >= 2) for (let i = 0; i < 10 + stage * 4; i++) {
    const m = new THREE.Mesh(box, mats.fly); m.scale.setScalar(0.12); m.visible = false; scene.add(m);
    flies.push({ m, a: R() * TAU, r: 2 + R() * (STAGES[stage].tree.r + 4), y: I.trunkC[1] + R() * STAGES[stage].tree.h, s: 0.2 + R() * 0.5, ph: R() * TAU });
  }

  // ---- particles ----
  const geos = {
    note: [boxGeo(THREE, [[0, 0, -0.04, 0.14, 0.1, 0.04, 0xffffff], [0.1, 0.08, -0.03, 0.14, 0.36, 0.03, 0xffffff], [0.1, 0.3, -0.03, 0.24, 0.36, 0.03, 0xffffff]])],
    heart: [boxGeo(THREE, pixels(['01010', '11111', '11111', '01110', '00100'], 0.07, 0xff6b9a))],
    feather: [boxGeo(THREE, [[-0.08, 0, -0.03, 0.08, 0.025, 0.03, 0xf4f4f4]]), boxGeo(THREE, [[-0.08, 0, -0.03, 0.08, 0.025, 0.03, 0x555566]])],
    drop: [boxGeo(THREE, [[-0.05, -0.05, -0.05, 0.05, 0.05, 0.05, 0xd9f1ff]])],
    dust: [boxGeo(THREE, [[-0.05, -0.05, -0.05, 0.05, 0.05, 0.05, 0xd9c4a0]])],
    zz: [boxGeo(THREE, pixels(['1111', '0010', '0100', '1111'], 0.06, 0xbfd3ff))],   // a Z (111·010·111 read as an I, #569)
    spark: [boxGeo(THREE, pixels(['010', '111', '010'], 0.05, 0xffe27a))],
  };
  const noteCols = [0xff8fb8, 0x8fc9ff, 0xffd36b, 0xb79cff];
  // Every particle of a kind is one instance of one mesh (a draw call per kind, not per particle; nothing is added to
  // or taken from the scene while it runs). Notes get their colour per instance.
  const noteMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0x553366, emissiveIntensity: 0.25 });
  mats.note = noteMat;
  const POOL = 96, pools = new Map(), particles = [], white = new THREE.Color(1, 1, 1), pc = new THREE.Color(), po = new THREE.Object3D();
  function pool(kind, variant) {
    const key = kind + variant; let m = pools.get(key);
    if (m) return m;
    const mat = kind === 'note' ? noteMat : (kind === 'feather' || kind === 'dust' || kind === 'drop' ? mats.bird : mats.glow);
    m = new THREE.InstancedMesh(geos[kind][variant], mat, POOL);
    m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < POOL; i++) m.setColorAt(i, white);
    m.live = 0; scene.add(m); pools.set(key, m);
    return m;
  }
  function spawn(kind, p, o = {}) {
    if (particles.length > 260) return;
    const m = pool(kind, o.variant || 0);
    if (m.live >= POOL) return;
    m.live++;
    particles.push({ m, kind, p: p.clone(), v: o.v || new THREE.Vector3(0, 0.5, 0), g: o.g ?? 0, life: 0, max: o.max || 1.6, spin: o.spin || 0, ry: 0, rz: 0,
      color: kind === 'note' ? (o.color ?? pick(noteCols)) : null, s0: o.scale || 1, wob: o.wob || 0 });
  }
  function tickParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const q = particles[i]; q.life += dt;
      if (q.life > q.max) { q.m.live--; particles.splice(i, 1); continue; }
      q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt);
      if (q.wob) q.p.x += Math.sin(q.life * 6) * q.wob * dt;
      q.ry += q.spin * dt; q.rz += q.spin * 0.6 * dt;
    }
    for (const m of pools.values()) m.count = 0;
    for (const q of particles) {
      const m = q.m, k = q.life / q.max;
      po.position.copy(q.p);
      if (q.kind === 'heart' || q.kind === 'note' || q.kind === 'zz') po.quaternion.copy(world.cam.quaternion); else po.rotation.set(0, q.ry, q.rz);
      po.scale.setScalar(Math.max(1e-4, q.s0 * (k > 0.7 ? (1 - k) / 0.3 : Math.min(1, q.life * 6))));
      po.updateMatrix(); m.setMatrixAt(m.count, po.matrix);
      if (q.color != null) m.setColorAt(m.count, pc.setHex(q.color));
      m.count++;
    }
    for (const m of pools.values()) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }

  // ---- my-bird marker: a small gold arrow that floats above the head ----
  const markGeo = boxGeo(THREE, [...pixels(['11111', '01110', '00100'], 0.09, 0xffc93c, 0), ...pixels(['11111', '01110', '00100'], 0.09, 0xffc93c, 0.09), ...pixels(['01110'], 0.09, 0xffe9a6, 0.045).map(b => [b[0], b[1] + 0.27, b[2], b[3], b[4] + 0.27, b[5], b[6]])], 1.0, 0.9);
  const marker = new THREE.Mesh(markGeo, mats.mark); marker.castShadow = false; scene.add(marker);
  // ---- the bird being watched (not mine, 우 12-17 "다른새를 관찰할 때도 … 인디케이터", then "머리위에 … 내 인디케이터랑 비슷한데
  // 다른 색"): the same arrow above its head, light blue instead of gold ----
  const arrowGeo = (c, hi) => boxGeo(THREE, [...pixels(['11111', '01110', '00100'], 0.09, c, 0), ...pixels(['11111', '01110', '00100'], 0.09, c, 0.09), ...pixels(['01110'], 0.09, hi, 0.045).map(b => [b[0], b[1] + 0.27, b[2], b[3], b[4] + 0.27, b[5], b[6]])], 1.0, 0.9);
  mats.watch = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: 0x4fb8ff, emissiveIntensity: 0.45 });
  const watchMark = new THREE.Mesh(arrowGeo(0x8fd8ff, 0xd6f1ff), mats.watch); watchMark.visible = false; watchMark.castShadow = false; scene.add(watchMark);

  // ---- birds ----
  const surf = (x, z) => { const t = top[Math.floor(x) + ',' + Math.floor(z)]; if (!t) return null; return t.water ? 0.62 : t.h + 1; };
  const walkable = (x, z) => I.walkSet.has(Math.floor(x) + ',' + Math.floor(z));
  const swimmable = (x, z) => I.waterSet.has(Math.floor(x) + ',' + Math.floor(z));
  const birds = [];

  // ---- room for a bird's body (우 12-18 "둥지섬에서 이렇게 구조물에 낑겨있는 새가 보이네. 이러면 안되는거아니야?") ----
  // Birds used to be points: a spot was fine when the block right on that ground cell was empty, so a bird stood with its
  // body in the next cell's rock, trunk, bush or higher ground, landed half inside a crown, and a bird resting in a tree
  // slid down through it to the grass. Now every bird is a round body (a.rb across, a.hb tall) and it only stands, walks,
  // swims or lands where no block and no solid decoration (mushroom, hanging vine, stream rock) is inside that body.
  // It stands on the highest ground under its feet, so walking onto a step lifts it up the step instead of into it.
  const blockers = new Map();   // decorations big enough to bump into, by ground cell
  for (const d of I.deco) {
    const s = d.s ?? 1, sy = d.sy ?? s;
    if (s < 0.34 || sy < 0.18) continue;   // flowers, grass, reeds, moss and lily pads are walked through
    const b = { x0: d.x - s / 2, x1: d.x + s / 2, z0: d.z - s / 2, z1: d.z + s / 2, y0: d.y, y1: d.y + sy };
    for (let i = Math.floor(b.x0); i <= Math.floor(b.x1); i++) for (let j = Math.floor(b.z0); j <= Math.floor(b.z1); j++) {
      const k = i + ',' + j; if (!blockers.has(k)) blockers.set(k, []); blockers.get(k).push(b);
    }
  }
  // the solid blocks (not water, not a waterfall) in a flat grid: how tall each is, 0 for none. Looked up many times a frame
  const G = { x0: Infinity, y0: Infinity, z0: Infinity, x1: -Infinity, y1: -Infinity, z1: -Infinity };
  for (const v of I.vox.values()) { G.x0 = Math.min(G.x0, v.x); G.x1 = Math.max(G.x1, v.x); G.y0 = Math.min(G.y0, v.y); G.y1 = Math.max(G.y1, v.y); G.z0 = Math.min(G.z0, v.z); G.z1 = Math.max(G.z1, v.z); }
  G.nx = G.x1 - G.x0 + 1; G.ny = G.y1 - G.y0 + 1; G.nz = G.z1 - G.z0 + 1;
  const solid = new Float32Array(Math.max(0, G.nx * G.ny * G.nz));
  for (const v of I.vox.values()) if (v.kind !== 'water' && v.kind !== 'fall') solid[((v.x - G.x0) * G.ny + (v.y - G.y0)) * G.nz + (v.z - G.z0)] = v.sy ?? 1;
  const wetG = new Uint8Array(Math.max(0, G.nx * G.nz));
  for (const k in top) if (top[k].water) { const [x, z] = k.split(',').map(Number); if (x >= G.x0 && x <= G.x1 && z >= G.z0 && z <= G.z1) wetG[(x - G.x0) * G.nz + (z - G.z0)] = 1; }
  const wetAt = (i, j) => i >= G.x0 && i <= G.x1 && j >= G.z0 && j <= G.z1 && wetG[(i - G.x0) * G.nz + (j - G.z0)] === 1;
  const blockH = (i, k, j) => (i < G.x0 || i > G.x1 || k < G.y0 || k > G.y1 || j < G.z0 || j > G.z1) ? 0 : solid[((i - G.x0) * G.ny + (k - G.y0)) * G.nz + (j - G.z0)];
  // nothing solid inside the upright round body r across around (x, z), from y0 up to y1
  function fits(x, y0, z, r, y1) {
    const a0 = y0 + 0.02, a1 = y1 - 0.02;
    for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++) for (let j = Math.floor(z - r); j <= Math.floor(z + r); j++) {
      const ex = x - clamp(x, i, i + 1), ez = z - clamp(z, j, j + 1);
      if (ex * ex + ez * ez >= r * r) continue;
      const wet = wetAt(i, j);
      for (let k = Math.floor(a0); k <= Math.floor(a1); k++) {
        if (wet && k < 0) continue;   // the pond's floor, under the water
        const sy = blockH(i, k, j); if (!sy) continue;
        if (k + sy > a0 && k < a1) return false;
      }
      const bs = blockers.get(i + ',' + j);
      if (bs) for (const b of bs) {
        if (b.y1 <= a0 || b.y0 >= a1) continue;
        const fx = x - clamp(x, b.x0, b.x1), fz = z - clamp(z, b.z0, b.z1);
        if (fx * fx + fz * fz < r * r) return false;
      }
    }
    return true;
  }
  // is the point inside a block or a decoration it would bump into
  function solidAt(x, y, z) {
    const i = Math.floor(x), k = Math.floor(y), j = Math.floor(z);
    if (!(k < 0 && wetAt(i, j))) { const sy = blockH(i, k, j); if (sy && y < k + sy) return true; }
    const bs = blockers.get(i + ',' + j);
    if (bs) for (const b of bs) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && y > b.y0 && y < b.y1) return true;
    return false;
  }
  // a long tail sticks out behind, past the round body: facing h, is the space behind clear for it
  function tailOk(a, h, px = a.pos.x, py = a.pos.y, pz = a.pos.z) {
    const tl = a.m.tail, far = a.m.reach + 0.12;   // and a little more as it sways
    if (!tl || far <= a.rb) return true;
    for (const dh of [0, 0.15, -0.15]) {
      const cx = Math.cos(h + dh), cz = Math.sin(h + dh);
      for (let d = a.rb, last = false; !last; d += 0.2) {
        if (d >= far) { d = far; last = true; }
        for (const y of [tl.lo - 0.3, tl.lo, (tl.lo + tl.hi) / 2, tl.hi, tl.hi + 0.25, tl.hi + 0.45])   // dipped as it leans up to sing, cocked up to dance or run
          if (solidAt(px - cx * d, py + y, pz - cz * d)) return false;
      }
    }
    return true;
  }
  // how far out a wing reaches, raised by w and stretched by s
  const wingOut = (a, w, s) => { const g = a.m.wing; return g ? Math.hypot(g.x * (s > 1 ? 1 + (s - 1) * 0.35 : 1), g.z + g.th + g.l * s * Math.sin(Math.min(Math.abs(w), Math.PI / 2))) : 0; };
  // the room around a bird where it stands, as wide as the clear circle around its body (up to a full wingspan)
  function roomAt(a) {
    const key = Math.round(a.pos.x * 20) + ',' + Math.round(a.pos.y * 20) + ',' + Math.round(a.pos.z * 20);
    if (a.roomKey === key) return a.room;
    const x = a.pos.x, y = a.pos.y + 0.05, z = a.pos.z, y1 = a.pos.y + a.hb;
    let lo = a.m.rad, hi = a.full;
    if (fits(x, y, z, hi, y1)) lo = hi;
    else if (!fits(x, y, z, lo, y1)) lo = 0;
    else for (let n = 0; n < 6; n++) { const m = (lo + hi) / 2; if (fits(x, y, z, m, y1)) lo = m; else hi = m; }
    a.roomKey = key; a.room = lo;
    return lo;
  }
  // a bird on its feet in a tight spot keeps its wings in and its feathers down, and turns its tail away from what's behind it
  function mind(a, dt) {
    if (a.on === 'air' || a.state === 'fly' || a.state === 'circle') return;
    const an = a.an, room = roomAt(a) - 0.06 - (a.lunge || 0);
    if (wingOut(a, an.wing, an.span) > room) {
      an.span = 1;
      const g = a.m.wing;
      if (g && wingOut(a, an.wing, an.span) > room) an.wing = Math.sign(an.wing || 1) * Math.asin(clamp((Math.sqrt(Math.max(0, room * room - g.x * g.x)) - g.z - g.th) / g.l, 0, 1));
    }
    if (a.m.rad * (an.puff || 1) > room) an.puff = Math.max(1, room / a.m.rad);
    // leaning (pecking, singing, waddling) swings the head out: only as far as there's room
    const lean = room > a.m.rad ? Math.asin(clamp((room - a.m.rad) / (a.m.h * 0.5), 0, 1)) : 0;
    an.pitch = clamp(an.pitch || 0, -lean, lean); an.roll = clamp(an.roll || 0, -lean, lean);
    if (!tailOk(a, a.head)) {
      if (a.on === 'ground') an.tail = Math.max(an.tail || 0, 0.8);   // tail up, over the step it's coming down
      for (let n = 1; n <= 12; n++) for (const sg of [1, -1]) {
        const h = a.head + sg * n * Math.PI / 12;
        if (tailOk(a, h)) { a.head += angDiff(a.head, h) * Math.min(1, dt * 8); return; }
      }
    }
  }
  // the last word, after posing: if any corner of the bird is inside a block above its feet, it calms the move down
  // (tail, then wings and feathers, then leaning and hopping) until it's clear
  const cv = new THREE.Vector3();
  function clipped(a) {
    a.m.root.updateMatrixWorld(true);
    const foot = a.pos.y + 0.04;
    for (const [o, q] of a.m.probes) { cv.copy(q).applyMatrix4(o.matrixWorld); if (cv.y > foot && solidAt(cv.x, cv.y, cv.z)) return true; }
    return false;
  }
  const CALM = [(an) => { an.tail = 0; an.wag = 0; }, (an) => { an.wing = 0; an.span = 1; an.puff = 1; }, (an, a) => { an.pitch = 0; an.roll = 0; an.look = 0; an.bob = Math.min(an.bob, 0); a.lunge = 0; }];
  function unclip(a) {
    if (a.nested || a.on === 'air' || a.state === 'fly' || a.state === 'circle' || roomAt(a) >= a.full || !clipped(a)) return;   // in the open nothing can reach a block
    for (const f of CALM) { f(a.an, a); pose(a); if (!clipped(a)) return; }
    // still in: its tail is (a long tail, a pheasant's, over a bank while it bathes) — turn it clear at once, not over a few frames
    const h0 = a.head;
    for (let n = 1; n <= 12; n++) for (const sg of [1, -1]) {
      const h = h0 + sg * n * Math.PI / 12;
      if (tailOk(a, h)) { a.head = h; pose(a); if (!clipped(a)) return; }
    }
    a.head = h0; pose(a);
  }
  // the ground cells under a round body
  function under(x, z, r, f) {
    for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++) for (let j = Math.floor(z - r); j <= Math.floor(z + r); j++) {
      const ex = x - clamp(x, i, i + 1), ez = z - clamp(z, j, j + 1);
      if (ex * ex + ez * ez < r * r) f(i, j);
    }
  }
  // the highest ground (or water) under a body r across: where its feet are
  function floorAt(x, z, r) {
    let y = null;
    under(x, z, r, (i, j) => { const c = top[i + ',' + j]; if (c) y = Math.max(y ?? -9, c.water ? 0.62 : c.h + 1); });
    return y;
  }
  const AFLOAT = 0.63;   // feet at or below this are on the water, and the body sits a third of its height low in it
  // where bird a can stand at (x, z) on the island's ground (and, with wet, on the water): the height of its feet, or null
  function footY(a, x, z, wet) {
    const c = top[Math.floor(x) + ',' + Math.floor(z)];
    if (!c || (c.water ? !(wet && c.r < 0.9) : !walkable(x, z))) return null;
    const y = floorAt(x, z, a.rb); if (y == null) return null;
    return fits(x, y <= AFLOAT ? y - a.m.h * 0.35 : y, z, a.rb, y + a.hb) ? y : null;
  }
  // where bird a can sit on top of something (a crown, a rock, a log, a nest's rim) at (x, z), with its feet between ylo
  // and yhi: the height of its feet, or null. The point right under it has to hold it up.
  function perchY(a, x, z, ylo, yhi) {
    let y = null, held = false;
    const ci = Math.floor(x), cj = Math.floor(z);
    under(x, z, a.rb, (i, j) => {
      for (let k = Math.floor(yhi); k >= Math.floor(ylo) - 1; k--) {
        const sy = blockH(i, k, j); if (!sy) continue;
        const t = k + sy;
        if (t >= ylo && t <= yhi) { y = Math.max(y ?? -99, t); if (i === ci && j === cj) held = true; }
        break;
      }
    });
    if (!held || y == null || !fits(x, y, z, a.rb, y + a.hb)) return null;
    return y;
  }
  // another bird (not flying) already standing there
  const crowded = (a, x, y, z) => birds.some((b) => b !== a && b.on !== 'air' && !b.leaving && Math.abs(b.pos.y - y) < 1.2 && Math.hypot(b.pos.x - x, b.pos.z - z) < (a.rb + b.rb) * 0.85);
  // ---- room between birds (우 12-21 "둥지섬에서 새끼리 뛰놀다가 겹쳐지는 버그 있어"): every bird on its feet or on the
  // water keeps the others out of its body. Birds busy with each other (a fight, courting, a game of tag) may come closer,
  // beak to beak, but still not into each other.
  const together = (a, b) => (a.d && a.d.who === b) || (b.d && b.d.who === a);
  const gapOf = (a, b) => (a.m.rad + b.m.rad) * (together(a, b) ? 0.52 : 0.72);
  // a bird the others have to keep clear of: standing, walking, swimming or sitting, an egg in the grass too (not in the air)
  const solidBird = (b) => !b.gone && b.leaving == null && b.on !== 'air' && b.state !== 'fly' && b.state !== 'circle';
  const sameLevel = (a, b) => Math.abs(b.pos.y - a.pos.y) < Math.max(a.m.h, b.m.h) * 0.9;   // a step up or down still counts
  // can bird a stand at (x, z) without walking into another one (moving away from one it is already too close to is fine)
  function roomFor(a, x, z) {
    for (const b of birds) {
      if (b === a || !solidBird(b) || !sameLevel(a, b)) continue;
      const g = gapOf(a, b), d = Math.hypot(b.pos.x - x, b.pos.z - z);
      if (d < g && d < Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z) - 1e-4) return false;
    }
    return true;
  }
  const shuffled = (list) => { const s = list.slice(); for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; } return s; };
  // the last word each frame: two birds that still ended up in each other (one landed, one grew, a game of tag ran wide)
  // shuffle apart, a little each frame, the one on the move more than the one standing. Eggs and hatchlings don't move.
  const MOVING = new Set(['walk', 'run', 'chase', 'follow', 'approach', 'swim', 'land']);
  const give = (b) => b.nested || b.state === 'egg' ? 0 : MOVING.has(b.state) ? 1 : 0.6;
  // a nudge by (dx, dz), or as near that way as there's room for (the ground, a wall, its tail): false if none
  function shove(a, dx, dz) {
    if (!dx && !dz) return true;
    for (const s0 of [0, 0.6, -0.6, 1.2, -1.2]) {
      const c = Math.cos(s0), s1 = Math.sin(s0);
      if (nudge(a, dx * c - dz * s1, dx * s1 + dz * c)) return true;
    }
    return false;
  }
  function nudge(a, dx, dz) {
    const nx = a.pos.x + dx, nz = a.pos.z + dz;
    let y;
    if (a.on === 'perch') { y = perchY(a, nx, nz, a.pos.y - 0.3, a.pos.y + 0.3); if (y == null) return false; }
    else if (a.on === 'water') { y = footY(a, nx, nz, true); if (y == null || y > AFLOAT) return false; y = a.pos.y; }
    else { y = footY(a, nx, nz, false); if (y == null || y - a.pos.y > 1.1) return false; }
    if (!tailOk(a, a.head, nx, y, nz) && tailOk(a, a.head)) return false;   // not into a tree tail first (one already caught may still get out)
    a.pos.set(nx, y, nz); a.moved = true;
    return true;
  }
  function spread(dt) {
    const list = birds.filter(solidBird), most = dt * 1.6;
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (!sameLevel(a, b)) continue;
      let dx = a.pos.x - b.pos.x, dz = a.pos.z - b.pos.z, d = Math.hypot(dx, dz);
      const g = gapOf(a, b); if (d >= g) continue;
      if (d < 1e-3) { const u = (a.i * 2.39996) % TAU; dx = Math.cos(u); dz = Math.sin(u); d = 1; } else { dx /= d; dz /= d; }   // right on top: apart any way, the same way every time
      const wa = give(a), wb = give(b); if (!wa && !wb) continue;
      const push = Math.min(g - Math.min(d, g), most * 2), ka = wa / (wa + wb), kb = 1 - ka;
      const pa = Math.min(push * ka, most), pb = Math.min(push * kb, most);
      const ma = !!wa && shove(a, dx * pa, dz * pa), mb = !!wb && shove(b, -dx * pb, -dz * pb);
      // one that can't move (an egg, a wall behind it) leaves the rest to the other
      if (!ma && mb) { const r = Math.min(push - pb, most); if (r > 0) shove(b, -dx * r, -dz * r); }
      else if (ma && !mb) { const r = Math.min(push - pa, most); if (r > 0) shove(a, dx * r, dz * r); }
    }
  }
  // a free spot on the grass for bird a, near (cx, cz) when given: [x, y, z], or null
  function groundSpot(a, cx, cz, r) {
    let spare = null;
    for (const [gx, gz] of shuffled(cx == null ? I.walk : I.walk.filter(([x, z]) => Math.hypot(x - cx, z - cz) < r))) {
      for (const [ox, oz] of [[0, 0], [(R() - 0.5) * 0.6, (R() - 0.5) * 0.6]]) {
        const x = gx + ox, z = gz + oz, y = footY(a, x, z, false);
        if (y == null) continue;
        const ok = tailOk(a, Math.atan2(z - a.pos.z, x - a.pos.x), x, y, z);   // its tail clear, the way it walks or flies in
        if (ok && !crowded(a, x, y, z)) return [x, y, z];
        if (ok || !spare) spare = [x, y, z];
      }
    }
    return spare;
  }
  // a free spot on open water for bird a: [x, y, z], or null
  function waterSpot(a, near) {
    let list = I.water;
    if (near) list = list.slice().sort((p, q) => Math.hypot(p[0] - near.x, p[1] - near.z) - Math.hypot(q[0] - near.x, q[1] - near.z)).slice(0, 12);
    for (const [x, z] of shuffled(list)) { const y = footY(a, x, z, true); if (y != null && y <= AFLOAT && !crowded(a, x, y, z)) return [x, y, z]; }
    return null;
  }
  // a spot on top of perch p (a crown, a tree, a rock, a log, an islet) where bird a fits: {x, y, z, perch}, or null
  function perchSpot(a, p) {
    const offs = [];
    for (let dx = -1.5; dx <= 1.5; dx += 0.5) for (let dz = -1.5; dz <= 1.5; dz += 0.5) if (dx * dx + dz * dz <= 2.4) offs.push([dx, dz]);
    for (const [dx, dz] of shuffled(offs)) {
      const x = p.x + dx, z = p.z + dz, y = perchY(a, x, z, p.y - 0.6, p.y + 0.6);
      if (y != null && !crowded(a, x, y, z) && tailOk(a, Math.atan2(z - a.pos.z, x - a.pos.x), x, y, z)) return { x, y, z, perch: p.kind };   // lands facing the way it flew in
    }
    return null;
  }
  // a spot by nest n, on its rim or the bough beside it, clear of the eggs in it
  function nestSpot(a, n) {
    const reachN = n.s / 2 + 1.5, eggs = birds.filter((b) => b.slot && b.slot.n === n);
    for (let k = 0; k < 40; k++) {
      const ang = R() * TAU, d = R() * reachN, x = n.x + Math.cos(ang) * d, z = n.z + Math.sin(ang) * d;
      if (eggs.some((e) => Math.hypot(e.pos.x - x, e.pos.z - z) < a.rb + e.rb + 0.1)) continue;
      const y = perchY(a, x, z, n.y - 1.4, n.y + 0.5);
      if (y != null && !crowded(a, x, y, z) && tailOk(a, Math.atan2(z - a.pos.z, x - a.pos.x), x, y, z)) return { x, y, z, perch: 'nest' };
    }
    return null;
  }
  // Who lives here: opts.pop is a list of 'kind.species' ids (kind egg, hatch, chick, stubby, young or adult);
  // opts.mine is my bird's id, or null when I have none. Without them the mockup's sample flock shows.
  const pop = opts.pop ? opts.pop.slice() : population(stage);
  let mine = opts.mine;
  if (mine === undefined) mine = (opts.my || (stage <= 2 ? 'chick' : stage === 3 ? 'young' : 'adult')) + '.magpie';
  // opts.known lines up with opts.pop: false where the owner hasn't found out the species, so nobody else hears it either (우 12-17)
  const knownOf = opts.known ? opts.known.slice() : null;
  // opts.info lines up with opts.pop too (우 12-17 "포커싱 된 새의 이름…몇일 된 새인지…이미 주인이 알게 된 새의 종류"):
  // {name?, tag?, anon?, days?, group?} as the owner shows them; group is the kind the owner has found out, in the app's language
  const infoOf = opts.info ? opts.info.slice() : null;
  if (mine) { pop.unshift(mine); if (knownOf) knownOf.unshift(true); if (infoOf) infoOf.unshift(opts.mineInfo || null); }
  // every egg and hatchling gets a slot of its own. Mine takes the front of the nest that faces the viewer most
  // (the first one); the rest fill the nests in order. Only if every slot is taken does one wait in the grass.
  const slots = [];
  I.nests.forEach((n, ni) => n.slots.forEach(([ox, oz], si) => slots.push({ n, ni, si, x: n.x + ox, z: n.z + oz })));
  const toCam = (q) => q.x * Math.sin(0.66) + q.z * Math.cos(0.66);
  const front = I.nests.length ? slots.filter(q => q.n === I.nests[0]).sort((p, q) => toCam(q) - toCam(p))[0] : null;
  let nid = 0;
  // one bird or egg onto the island; o.near puts a non-nested one close to that point (a bird that just grew, in place)
  function addBird(id, isMe, o = {}) {
    const [kind, sp] = id.split('.'), mdl = buildBird(THREE, M, id, mats);
    if (!mdl) return null;   // a species this build has no model for
    const i = nid++;
    const a = { i, id, kind, sp, m: mdl, pos: new THREE.Vector3(), head: R() * TAU, state: 'idle', t: 0, dur: 1 + R() * 2, an: {}, me: !!isMe, q: [], cool: {}, mood: R(), on: 'ground', sc0: mdl.root.scale.x, grow: 1 };
    a.known = a.me ? opts.mineKnown !== false : o.known !== false;
    a.info = (a.me ? opts.mineInfo : o.info) || null;
    a.born = o.born ?? bornOf(a.info);
    a.nested = kind === 'egg' || kind === 'hatch';
    a.canFly = mdl.fly && (kind === 'adult' || kind === 'young');
    a.swimmer = SWIM.has(sp) && (kind === 'adult' || kind === 'young');
    // its round body: wide enough for the head, beak and wings whichever way it turns, and a little of a long tail;
    // tall enough for a hop or a little dance
    a.rb = mdl.rad * 1.14 + Math.min(0.2, mdl.reach - mdl.rad) + 0.04; a.hb = mdl.h + 0.3;   // 1.14: puffed up for a fight
    a.full = Math.max(mdl.reach + 0.12, wingOut(a, Math.PI / 2, 1.6), mdl.rad * 1.14) + 0.06;   // everything it can stretch out on its feet
    // a spot on the grass, near a point when given; only if the whole island is full does it take any walkable cell
    const onGround = (cx, cz, r) => {
      const g = (cx != null && groundSpot(a, cx, cz, r)) || groundSpot(a);
      if (g) a.pos.set(g[0], g[1], g[2]); else { const [x, z] = pick(I.walk); a.pos.set(x, surf(x, z), z); }
      a.on = 'ground';
    };
    let p;
    if (a.nested) {
      const q = o.slot && !o.slot.a ? o.slot : (a.me && front && !front.a && front) || slots.find(q => !q.a);
      if (q) { const n = q.n; q.a = a; a.slot = q; if (!n.egg) n.egg = a; a.pos.set(q.x, n.y, q.z); n.eggs++; a.on = 'nest'; }
      else onGround();
      a.state = 'egg';
    } else if (o.near) {
      onGround(o.near.x, o.near.z, 3.5);
    } else if (a.swimmer && I.water.length && R() > 0.3 && (p = waterSpot(a))) {
      a.pos.set(p[0], p[1], p[2]); a.on = 'water'; a.state = 'swim';
    } else if (a.canFly && kind === 'adult' && R() > 0.5 && (p = shuffled(I.perches).slice(0, 6).map((q) => perchSpot(a, q)).find(Boolean))) {
      a.pos.set(p.x, p.y, p.z); a.on = 'perch';
    } else {
      const n = I.nests[i % Math.max(1, I.nests.length)];
      onGround(n?.x, n?.z, kind === 'chick' ? 5 : 9);
    }
    if (!a.nested && !tailOk(a, a.head)) {   // facing so its tail is clear: the way the spot was picked for, or any way that is
      const h0 = Math.atan2(a.pos.z, a.pos.x);
      for (let n = 0; n < 24; n++) { const h = h0 + n * TAU / 24; if (tailOk(a, h)) { a.head = h; break; } }
    }
    scene.add(mdl.root); birds.push(a);
    if (birdOf) birdOf.set(mdl.root, a);
    return a;
  }
  let birdOf = null;
  const rank = (k) => ['egg', 'hatch', 'chick', 'stubby', 'young', 'adult'].indexOf(k);
  // the eggs and hatchlings go into the nests in an order that stays the same every time the island opens: oldest first
  // (more days on the island), then by stage, then eggs without a name before named ones (by name tag), then species
  // (우 12-21: 허니콤보 sat alone in its nest and the three unnamed eggs together). The server sends the birds in a new random
  // order each time, and filling the nests in that order moved eggs from nest to nest between visits (우 12-21 "알이
  // 아직 날지도 못하고 걷지도 못하는데 위치가 바뀔 수 있지?"). A new egg is the youngest, so it takes a free slot and the others stay.
  const nestKey = (n0) => {
    const id = pop[n0], f = infoOf ? infoOf[n0] : null;
    return [-(f?.days ?? 0), -rank(id.split('.')[0]), f?.tag || '', id, f?.name || ''];
  };
  const byKey = (p, q) => { const a = nestKey(p), b = nestKey(q); for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return a[k] < b[k] ? -1 : 1; return p - q; };
  const order = pop.map((_, n0) => n0);
  const nestedAt = (n0) => /^(egg|hatch)\./.test(pop[n0]) && !(mine && n0 === 0);
  const nestedOrder = order.filter(nestedAt).sort(byKey);
  // the seat each one had last time, if its nest and slot are still there
  const seatOf = new Map(), taken = new Set();
  if (seatsWas) for (const n0 of nestedOrder) {
    const f = infoOf ? infoOf[n0] : null, sp = pop[n0].split('.')[1];
    const k = seatsWas.seats.findIndex((st, k) => !taken.has(k) && seatFits(st, sp, f));
    if (k < 0) continue;
    taken.add(k);
    const q = slots.find((q) => q.ni === seatsWas.seats[k].nest && q.si === seatsWas.seats[k].slot);
    if (q) seatOf.set(n0, q);
  }
  // mine keeps the front of the first nest; the eggs go back to their seats, and the new ones take free slots in that order.
  // The slots are settled first, then the birds come on in the order they were listed
  const mineNested = !!mine && /^(egg|hatch)\./.test(mine) && front;
  const used = new Set(seatOf.values());
  if (mineNested) { for (const [n0, q] of seatOf) if (q === front) seatOf.delete(n0); used.add(front); }
  for (const n0 of nestedOrder) {
    if (seatOf.has(n0)) continue;
    const q = slots.find((q) => !used.has(q));
    if (!q) break;
    used.add(q); seatOf.set(n0, q);
  }
  for (const n0 of order) addBird(pop[n0], !!mine && n0 === 0, { known: knownOf ? knownOf[n0] : true, info: infoOf ? infoOf[n0] : null, slot: seatOf.get(n0) });
  // remember the seats for next time
  function keepSeats() {
    if (!seatStore) return;
    const seats = birds.filter((b) => b.nested && !b.me && !b.leaving && !b.gone && b.slot)
      .map((b) => ({ sp: b.sp, born: b.born, tag: b.info?.tag || '', name: b.info?.name || '', nest: b.slot.ni, slot: b.slot.si }));
    try { seatStore.setItem(SEATS_KEY, JSON.stringify({ n: nestWant, seats })); } catch { /* storage full or off: next time they fill in order */ }
  }
  keepSeats();
  let me = birds.find((b) => b.me) || null;
  marker.visible = !!me;
  birdOf = new Map(birds.map((b) => [b.m.root, b]));

  // ---- the birds' own soft shadows: a dark round patch on whatever is under each bird, smaller the higher it flies ----
  let blobs = null;
  if (typeof document !== 'undefined') {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const g2 = cv.getContext('2d'), gr = g2.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,0.42)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.26)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g2.fillStyle = gr; g2.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    mats.blob = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const pg = new THREE.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2);
    blobs = new THREE.InstancedMesh(pg, mats.blob, Math.max(64, birds.length + 40));   // room for birds that arrive later
    blobs.frustumCulled = false; blobs.castShadow = false; blobs.receiveShadow = false; blobs.renderOrder = 1; scene.add(blobs);
  }
  const bo = new THREE.Object3D();
  function placeBlobs() {
    if (!blobs) return;
    let n = 0;
    for (const a of birds) {
      const air = a.on === 'air', g = air ? surf(a.pos.x, a.pos.z) : a.pos.y;
      if (g == null || a.m.root.visible === false || n >= blobs.instanceMatrix.count) continue;
      const up = Math.max(0, a.m.root.position.y - g), s = Math.max(0.22, a.m.len * 0.75) * Math.max(0.3, 1 - up / 14) * Math.max(0.01, a.grow);
      bo.position.set(a.m.root.position.x, g + 0.03, a.m.root.position.z); bo.scale.set(s, 1, s); bo.updateMatrix();
      blobs.setMatrixAt(n++, bo.matrix);
    }
    blobs.count = n; blobs.instanceMatrix.needsUpdate = true;
  }

  // ---- events (in the app's language, anonymous) ----
  const events = []; let lastEvent = -9;
  const an_ = (w) => (/^[aeiouAEIOU]/.test(w) ? 'an ' : 'a ') + w;
  const label = (a, cap) => {
    // a bird keeps its species to itself until its owner has found out what it is: mine, and everyone else's (우 12-17);
    // once it's known it's said, mine too (우 12-19 "종을 안다면 까치도 나오는거고 종도 모르면 안나오고")
    const n = nameOf(a.sp), known = a.known, k = a.kind, young = k === 'chick' || k === 'stubby';
    if (ko) {
      // 새는 주인이 종을 알기 전엔 종 이름을 말하지 않는다(내 새도 남의 새도)
      const kk = !known ? (k === 'egg' ? '알' : k === 'hatch' ? '갓 깬 새' : young ? '아기 새' : k === 'young' ? '어린 새' : '새')
        : k === 'egg' ? n + ' 알' : k === 'hatch' ? '갓 깬 ' + n : young ? (DUCK.has(a.sp) ? '새끼 ' + n : '아기 ' + n) : k === 'young' ? '어린 ' + n : n;
      return a.me ? '내 ' + kk : kk;
    }
    const bare = !known ? (k === 'egg' ? 'egg' : k === 'hatch' ? 'hatchling' : young ? 'chick' : k === 'young' ? 'young bird' : 'bird')
      : k === 'egg' ? n + ' egg' : k === 'hatch' ? n + ' hatchling' : young ? (DUCK.has(a.sp) ? 'duckling' : n + ' chick') : k === 'young' ? 'young ' + n : n;
    const s = a.me ? 'your ' + bare : k === 'young' ? 'a ' + bare : an_(bare);
    return cap ? s[0].toUpperCase() + s.slice(1) : s;
  };
  // the bird's own name, as its owner shows it, in the island's lines (우 12-19 "아기 까치가 아니고 아기 까치 아치가 이렇게"):
  // "아기 까치 아치가 …", "아기 새 아치가 …" while its species is unknown, "Archie the magpie chick …". Only a name the owner
  // lets others see (info.name; nothing when it's hidden or the bird has none), without the #tag, and never on an egg.
  const ownName = (a) => (a.kind !== 'egg' && a.info && !a.info.anon && typeof a.info.name === 'string' && a.info.name.replace(NAME_MARK, '').trim()) || '';
  const who = (a, cap) => {
    const s = label(a, cap), n0 = ownName(a);
    if (!n0) return s;
    const nm = markName(n0, a.me);
    if (ko || a.me) return s + ' ' + nm;   // 아기 까치 아치, 내 아기 새 아치, Your magpie chick Archie
    return nm + ' the ' + s.replace(/^an? /i, '');   // Archie the magpie chick
  };
  const L = (a) => who(a, true), tr = (en, k) => ko ? k : en;
  // a bird's name as its owner shows it (우 12-17): the name alone (no #tag on the island, 우 12-20), 익명의 새 when the owner hides it, 이름 없는 새 before it has one.
  // Pages without info (the mockup) say what it is instead.
  const nameLine = (a) => {
    const i = a.info;
    if (!i) return label(a, !ko);
    if (i.name) return i.name;
    return i.anon ? tr('Anonymous bird', '익명의 새') : tr('Unnamed bird', '이름 없는 새');
  };
  const aboutLine = (a) => {
    const i = a.info || {}, k = a.kind;
    const what = !a.known || !nameOf(a.sp) ? (k === 'egg' ? tr('Egg', '알') : k === 'hatch' ? tr('Hatchling', '갓 깬 새') : k === 'chick' || k === 'stubby' ? tr('Chick', '아기 새') : k === 'young' ? tr('Young bird', '어린 새') : tr('Grown bird', '다 자란 새'))
      : (ko ? label({ ...a, me: false }) : label({ ...a, me: false }, true).replace(/^an? /i, '').replace(/^./, (c) => c.toUpperCase()));
    const parts = [what];
    if (Number.isFinite(i.days)) parts.push(tr('Day ' + (i.days + 1), (i.days + 1) + '일째'));
    if (i.group && !a.known) parts.push(i.group);
    return parts.join(' · ');
  };
  function quiet(text) { if (world.time - lastEvent > 3.5 && R() > 0.3) say(text); }
  // an event: its plain text, and the same text in pieces where a bird's own name is its own piece ({t, name: true, me})
  const pieces = (text) => text.split(/(\u0001[^\u0002]*\u0002)/).filter(Boolean).map((t) => t[0] === '\u0001'
    ? { t: t.replace(NAME_MARK, ''), name: true, me: t[1] === '\u0003' } : { t });
  function say(text, force) {
    if (!force && world.time - lastEvent < 1.4) return; lastEvent = world.time;
    events.unshift({ text: text.replace(NAME_MARK, ''), parts: pieces(text), at: world.time }); if (events.length > 6) events.pop();
  }

  // ---- behaviour ----
  const near = (a, f, d = 6) => birds.filter(b => b !== a && f(b) && b.pos.distanceTo(a.pos) < d).sort((x, y) => x.pos.distanceTo(a.pos) - y.pos.distanceTo(a.pos));
  const free = (b) => ['idle', 'walk', 'peck', 'preen', 'look'].includes(b.state) && b.on !== 'air';
  // a point on the grass within r where the bird fits all the way there (no step up of more than a block): [x, z, y]
  const groundTarget = (a, r) => {
    for (let k = 0; k < 24; k++) {
      const x = a.pos.x + (R() - 0.5) * 2 * r, z = a.pos.z + (R() - 0.5) * 2 * r;
      const y = footY(a, x, z, false); if (y == null) continue;
      let ok = true, was = a.pos.y;
      for (let s = 1; s < 8 && ok; s++) { const ys = footY(a, lerp(a.pos.x, x, s / 8), lerp(a.pos.z, z, s / 8), false); if (ys == null || ys - was > 1.1) ok = false; else was = ys; }
      if (ok && !crowded(a, x, y, z)) return [x, z, y];
    }
    return null;
  };
  function go(a, state, dur, data = {}) { a.state = state; a.t = 0; a.dur = dur; a.d = data; a.wait = 0; }
  function next(a) {
    if (a.q.length) { const [s, d, data] = a.q.shift(); go(a, s, d, data); return; }
    const k = a.kind, dark = night > 0.5;
    if (a.nested) return go(a, 'egg', 2 + R() * 5);
    if (a.on === 'water') {
      const w = [['swim', 4], ['dabble', 1.2], ['paddle', 1], ['shore', 0.6], ['fly', a.canFly ? 0.5 : 0]];
      return choose(a, w);
    }
    const W = k === 'adult' ? [['idle', 2], ['walk', 2.2], ['peck', 1.4], ['preen', 1], ['look', 1], ['rest', dark ? 14 : 0.7], ['fly', a.canFly ? 3.2 : 0], ['loop', a.canFly ? (RAPTOR.has(a.sp) ? 2.4 : 0.9) : 0], ['sing', dark ? 0.1 : 1.3], ['dance', dark ? 0 : 0.6], ['court', dark ? 0 : 0.9], ['fight', dark ? 0 : (SCRAPPY.has(a.sp) ? 0.9 : 0.35)], ['nestvisit', 0.6], ['run', 0.6], ['water', a.swimmer ? 2.5 : 0.3]]
      : k === 'young' ? [['idle', 2], ['walk', 2], ['run', 1.2], ['peck', 1.4], ['preen', 0.6], ['rest', dark ? 12 : 0.6], ['flutter', a.canFly ? 1.5 : 0], ['play', dark ? 0 : 1.4], ['sing', dark ? 0 : 0.5], ['fight', dark ? 0 : 0.25], ['water', a.swimmer ? 1.5 : 0]]
      : [['idle', 2], ['walk', 3], ['peck', 1.5], ['flap', 1], ['sit', dark ? 14 : 1.2], ['tumble', 0.35], ['follow', 1.3], ['play', dark ? 0 : 1], ['peep', 0.9], ['hop', k === 'stubby' ? 1 : 0.3]];
    // in rain or snow most birds stay low and huddle; ducks and penguins don't mind
    if (wx.wet && !a.swimmer) for (const w of W) w[1] *= WET[w[0]] ?? 1;
    choose(a, W);
  }
  const WET = { fly: 0.35, loop: 0.15, dance: 0.2, court: 0.3, play: 0.4, sing: 0.5, run: 0.5, rest: 2.5, sit: 2, preen: 1.8 };
  function choose(a, W) {
    let tot = W.reduce((s, [, w]) => s + w, 0), r = R() * tot;
    for (const [s, w] of W) { r -= w; if (r <= 0) { if (start(a, s)) return; break; } }
    go(a, 'idle', 1 + R() * 2);
  }
  function start(a, s) {
    switch (s) {
      case 'idle': go(a, 'idle', 1 + R() * 2.5); return true;
      case 'look': go(a, 'look', 2 + R() * 2); return true;
      case 'peck': go(a, 'peck', 1.2 + R() * 1.5); quiet(tr(L(a) + ' pecks for seeds in the grass', ga(L(a)) + ' 풀밭에서 씨앗을 쪼아요')); return true;
      case 'preen': go(a, 'preen', 1.5 + R() * 2); quiet(tr(L(a) + ' preens its feathers', ga(L(a)) + ' 깃털을 다듬어요')); return true;
      case 'rest': case 'sit': go(a, 'rest', (night > 0.5 ? 10 : 3) + R() * 5); if (a.me && R() > 0.5) say(night > 0.5 ? tr(L(a) + ' is fast asleep', ga(L(a)) + ' 곤히 자요') : tr(L(a) + ' takes a little rest', ga(L(a)) + ' 잠깐 쉬어요')); return true;
      case 'walk': case 'run': case 'hop': {
        if (a.on === 'perch') return start(a, a.canFly ? 'fly' : 'idle');
        const r = a.kind === 'chick' ? 2.5 : a.kind === 'stubby' ? 3.5 : s === 'run' ? 7 : 4.5;
        const t = groundTarget(a, r); if (!t) return false;
        go(a, s === 'run' ? 'run' : 'walk', 0, { to: t, hop: s === 'hop' || (HOP.has(a.sp) && a.kind !== 'chick') });
        if (s === 'run' && R() > 0.6) say(tr(L(a) + ' dashes across the grass', ga(L(a)) + ' 풀밭을 쏜살같이 달려요'));
        else if (a.kind === 'chick' || a.kind === 'stubby') quiet(tr(L(a) + ' waddles through the grass', ga(L(a)) + ' 뒤뚱뒤뚱 풀밭을 걸어요'));
        return true;
      }
      case 'fly': { const L_ = pickLanding(a); const ok = flyTo(a, L_); if (ok) quiet(L_ && L_.kind === 'crown' ? tr(L(a) + ' flies up to the big tree', ga(L(a)) + ' 큰 나무 위로 날아올라요') : tr(L(a) + ' flies off to another spot', ga(L(a)) + ' 다른 곳으로 날아가요')); return ok; }
      case 'loop': {
        if (!a.canFly) return false;
        const H = I.treeTop + 3 + R() * 4, rx = IW * (0.5 + R() * 0.2), rz = ID * (0.5 + R() * 0.2), dir = R() > 0.5 ? 1 : -1, a0 = R() * TAU;
        const entry = new THREE.Vector3(cx + Math.cos(a0) * rx, H, cz + Math.sin(a0) * rz);
        flyTo(a, { x: entry.x, y: entry.y, z: entry.z, air: true });
        a.q.push(['circle', 7 + R() * 7, { H, rx, rz, dir, a0 }]);
        a.q.push(['flyto', 0, { land: pickLanding(a) }]);
        say(RAPTOR.has(a.sp) ? tr(L(a) + ' soars high over the island', ga(L(a)) + ' 섬 위를 높이 맴돌아요') : tr(L(a) + ' takes a lap around the island', ga(L(a)) + ' 섬을 한 바퀴 날아요'));
        return true;
      }
      case 'flutter': { const t = groundTarget(a, 5); if (!t) return false; return flyTo(a, { x: t[0], y: t[2], z: t[1] }, true); }
      case 'flap': go(a, 'flap', 1 + R()); quiet(tr(L(a) + ' practises flapping', ga(L(a)) + ' 날갯짓을 연습해요')); return true;
      case 'tumble': go(a, 'tumble', 1.6); if (R() > 0.5) say(tr(L(a) + ' trips over and gets back up', ga(L(a)) + ' 넘어졌다가 다시 일어나요')); return true;
      case 'peep': go(a, 'peep', 2 + R()); quiet(tr(L(a) + ' peeps for attention', ga(L(a)) + ' 봐 달라고 삐약거려요')); return true;
      case 'sing': go(a, 'sing', 3 + R() * 2.5); say(a.on === 'perch' ? tr(L(a) + ' sings from a branch', ga(L(a)) + ' 나뭇가지에서 노래해요') : tr(L(a) + ' starts to sing', ga(L(a)) + ' 노래를 시작해요')); return true;
      case 'dance': go(a, 'dance', 3.5 + R() * 2); say(tr(L(a) + ' breaks into a little dance', ga(L(a)) + ' 작은 춤을 춰요')); return true;
      case 'follow': {
        const p = near(a, b => (b.kind === 'adult' || b.kind === 'young') && b.on === 'ground' && (b.sp === a.sp || R() > 0.5), 9)[0];
        if (!p) return false; go(a, 'follow', 6 + R() * 4, { who: p }); say(tr(L(a) + ' toddles after ' + who(p), ga(L(a)) + ' 아장아장 ' + eul(who(p)) + ' 따라가요')); return true;
      }
      case 'play': {
        const p = near(a, b => (b.kind === 'chick' || b.kind === 'stubby' || b.kind === 'young') && free(b) && b.on === 'ground', 6)[0];
        if (!p) return false;
        const c = { x: (a.pos.x + p.pos.x) / 2, z: (a.pos.z + p.pos.z) / 2 }, r = Math.max(clamp(a.pos.distanceTo(p.pos) / 2, 0.6, 1.4), gapOf(a, p) * 0.75);   // a ring wide enough for both
        if (footY(a, c.x, c.z, false) == null) return false;
        const d = 5 + R() * 3, a0 = Math.atan2(a.pos.z - c.z, a.pos.x - c.x);
        go(a, 'chase', d, { c, r, a0, lead: true, who: p }); go(p, 'chase', d, { c, r, a0: a0 + Math.PI, lead: false, who: a });   // across the ring from each other
        say(tr(L(a) + ' and ' + who(p) + ' play tag', wa(L(a)) + ' ' + ga(who(p)) + ' 술래잡기를 해요')); return true;
      }
      case 'court': {
        const p = near(a, b => b.sp === a.sp && b.kind === 'adult' && free(b) && b.on === a.on && (a.on !== 'perch' || b.pos.distanceTo(a.pos) < (a.m.len + b.m.len) * 0.6), 10)[0];
        if (!p) return false;
        go(a, 'approach', 4, { who: p, then: ['court', 5, { who: p, role: 'lead' }] }); go(p, 'wait', 6, { who: a });
        say(a.known && p.known ? tr('Two ' + nameOf(a.sp) + 's are courting', nameOf(a.sp) + ' 두 마리가 서로 구애해요') : tr('Two birds are courting', '새 두 마리가 서로 구애해요')); return true;
      }
      case 'fight': {
        const p = near(a, b => (b.kind === 'adult' || b.kind === 'young') && free(b) && b.on === 'ground' && a.on === 'ground', 8)[0];
        if (!p) return false;
        go(a, 'approach', 4, { who: p, then: ['fight', 3 + R() * 1.5, { who: p, role: 'a' }] }); go(p, 'wait', 6, { who: a, fight: true });
        say(p.sp === a.sp ? (a.known && p.known ? tr('Two ' + nameOf(a.sp) + 's squabble', nameOf(a.sp) + ' 두 마리가 티격태격해요') : tr('Two birds squabble', '새 두 마리가 티격태격해요')) : tr(L(a) + ' picks a fight with ' + who(p), ga(L(a)) + ' ' + who(p) + '에게 싸움을 걸어요')); return true;
      }
      case 'nestvisit': {
        const n = I.nests.filter(n => n.egg).sort(() => R() - 0.5)[0];
        if (!n || !a.canFly) return false;
        const at = nestSpot(a, n); if (!at) return false;
        flyTo(a, at);
        a.q.push(['guard', 3 + R() * 2, { n }]);
        say(tr(L(a) + ' checks on ' + who(n.egg), ga(L(a)) + ' ' + eul(who(n.egg)) + ' 살펴봐요')); return true;
      }
      case 'water': {
        if (!I.water.length) return false;
        const w = waterSpot(a, a.pos); if (!w) return false;
        if (a.canFly && (a.on === 'perch' || Math.hypot(w[0] - a.pos.x, w[2] - a.pos.z) > 6)) { flyTo(a, { x: w[0], y: w[1], z: w[2], water: true }); }
        else if (a.on === 'perch') return false;
        else go(a, 'walk', 0, { to: [w[0], w[2]], into: true });
        if (a.swimmer) say(tr(L(a) + ' heads for the water', ga(L(a)) + ' 물로 향해요')); else say(tr(L(a) + ' stops by the water for a bath', ga(L(a)) + ' 물가에 들러 목욕해요'));
        if (!a.swimmer) a.q.push(['bathe', 2.5, {}]);
        return true;
      }
      case 'shore': { const t = groundSpot(a, a.pos.x, a.pos.z, 4) || groundSpot(a); if (!t) return false; go(a, 'walk', 0, { to: [t[0], t[2]], out: true }); return true; }
      case 'swim': { const w = waterSpot(a); if (!w) return false; go(a, 'swim', 0, { to: [w[0], w[2]] }); return true; }
      case 'dabble': go(a, 'dabble', 1.8); return true;
      case 'paddle': go(a, 'paddle', 2 + R() * 2); return true;
    }
    return false;
  }
  // where a flight ends: on top of a perch, on open water or on the grass, always somewhere the bird fits
  function pickLanding(a) {
    const r = R();
    if (r < 0.45 && I.perches.length) { const p = shuffled(I.perches).slice(0, 6).map((q) => perchSpot(a, q)).find(Boolean); if (p) return p; }
    if (r < 0.55 && a.swimmer && I.water.length) { const w = waterSpot(a); if (w) return { x: w[0], y: w[1], z: w[2], water: true }; }
    const g = groundSpot(a); return g ? { x: g[0], y: g[1], z: g[2] } : null;
  }
  function flyTo(a, to, low = false) {
    if (!a.canFly || !to) return false;
    const P0 = a.pos.clone(), P3 = new THREE.Vector3(to.x, to.y, to.z);
    const d = Math.hypot(P3.x - P0.x, P3.z - P0.z);
    const clear = low ? Math.max(P0.y, P3.y) + 0.8 + d * 0.15 : Math.max(P0.y, P3.y, d > 6 ? I.treeTop * 0.7 : 0) + 2 + d * 0.22;
    const dir = new THREE.Vector3(P3.x - P0.x, 0, P3.z - P0.z).normalize();
    const P1 = P0.clone().addScaledVector(dir, d * 0.25); P1.y = to.air ? lerp(P0.y, P3.y, 0.4) + 1 : clear;
    const P2 = P3.clone().addScaledVector(dir, -d * 0.25); P2.y = to.air ? P3.y : clear * 0.7 + P3.y * 0.3 + 0.6;
    const speed = (low ? 2.6 : RAPTOR.has(a.sp) ? 5 : 4.2) * (a.kind === 'young' ? 0.85 : 1);
    const len = d + Math.abs(P1.y - P0.y) + Math.abs(P2.y - P3.y);
    go(a, 'fly', clamp(len / speed, low ? 0.9 : 1.6, 9), { P: [P0, P1, P2, P3], to, low, last: P0.clone(), lastHead: a.head });
    a.on = 'air';
    return true;
  }
  const bez = (P, s, out) => { const u = 1 - s; return out.set(0, 0, 0).addScaledVector(P[0], u * u * u).addScaledVector(P[1], 3 * u * u * s).addScaledVector(P[2], 3 * u * s * s).addScaledVector(P[3], s * s * s); };
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();

  function face(a, x, z, dt, rate = 8) {
    const h = Math.atan2(z - a.pos.z, x - a.pos.x), nh = a.head + angDiff(a.head, h) * Math.min(1, dt * rate);
    if (a.on !== 'air' && !tailOk(a, nh)) return;   // not if that swings its tail into a tree or a rock
    a.head = nh;
  }
  // one step toward (x, z), only to where the bird's body fits: on the grass ('ground'), on open water ('water'), or
  // either, as on the way into or out of the pond ('any'). A step up of more than a block, or into a block, stops it:
  // that returns 'stuck', and the bird does something else.
  // Another bird in the way: it steps around it (a little to the side, then more), and if there's no way past right now
  // it waits where it is (a.wait counts how long; false, not done yet).
  const SIDE = [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35];
  function stepTo(a, x, z, speed, dt, on = a.on === 'water' ? 'water' : 'ground') {
    const dx = x - a.pos.x, dz = z - a.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.05) { a.wait = 0; return true; }
    const st = Math.min(d, speed * dt), h0 = Math.atan2(dz, dx);
    // straight on if no bird is in the way, else a little to one side or the other, then more
    let way = null;
    for (const s0 of SIDE) {
      const h = h0 + s0, cx = Math.cos(h), cz = Math.sin(h), ahead = Math.max(st, Math.min(d, 0.3));
      if (!roomFor(a, a.pos.x + cx * ahead, a.pos.z + cz * ahead)) continue;
      if (s0 && footY(a, a.pos.x + cx * st, a.pos.z + cz * st, on !== 'ground') == null) continue;
      way = h; break;
    }
    if (way == null) { a.wait = (a.wait || 0) + dt; face(a, x, z, dt, 4); return false; }
    a.wait = 0;
    if (way === h0) face(a, x, z, dt, 10); else face(a, a.pos.x + Math.cos(way), a.pos.z + Math.sin(way), dt, 10);
    const nx = a.pos.x + Math.cos(way) * st, nz = a.pos.z + Math.sin(way) * st;
    const y = footY(a, nx, nz, on !== 'ground');
    if (y == null || (on === 'water' && y > AFLOAT) || (y > AFLOAT && y - a.pos.y > 1.1)) return 'stuck';
    const ox = a.pos.x, oz = a.pos.z, level = Math.abs(y - a.pos.y) < 0.05;
    a.pos.x = nx; a.pos.z = nz;
    if (level && !tailOk(a, a.head)) { a.pos.x = ox; a.pos.z = oz; return 'stuck'; }   // on the level, its tail would back into something
    if (y <= AFLOAT) { a.on = 'water'; a.pos.y = y; } else if (a.on === 'water') { a.on = 'ground'; a.pos.y = y; }
    return d - st < 0.05;
  }
  // a bird on the grass stands on the highest ground under it: up a step at once, down one gently
  function groundY(a, dt) {
    if (a.on !== 'ground') return;
    const y = floorAt(a.pos.x, a.pos.z, a.rb); if (y == null) return;
    a.pos.y = y > a.pos.y ? y : a.pos.y + (y - a.pos.y) * Math.min(1, dt * 14);
  }

  // per-frame posing (all in model units except pos)
  function resetAn(a) { Object.assign(a.an, { pitch: 0, roll: 0, bob: 0, leg: 0, legsUp: 0, wing: 0, span: 1, tail: 0, wag: 0, puff: 1, look: 0, sink: 0 }); }
  const walkAnim = (a, ph, kind) => {
    const an = a.an;
    if (kind === 'waddle') { an.roll = Math.sin(ph) * 0.22; an.bob = Math.abs(Math.sin(ph)) * 0.35; an.leg = Math.sin(ph) * 0.5; an.wing = 0.15 + Math.abs(Math.sin(ph)) * 0.2; }
    else if (kind === 'hop') { const h = Math.abs(Math.sin(ph)); an.bob = h * 2.2; an.pitch = -0.08 + h * 0.15; an.leg = h > 0.3 ? 0.35 : 0; an.tail = h * 0.3; }
    else { an.leg = Math.sin(ph) * 0.55; an.bob = Math.abs(Math.cos(ph)) * 0.3; an.pitch = -0.05 + Math.sin(ph * 2) * 0.05; an.roll = Math.sin(ph) * 0.05; an.wag = Math.sin(ph) * 0.15; }
  };
  const gait = (a) => (a.kind === 'chick' || a.kind === 'stubby' || SWIM.has(a.sp)) ? 'waddle' : HOP.has(a.sp) ? 'hop' : 'walk';
  const speedOf = (a) => a.kind === 'chick' ? 0.45 : a.kind === 'stubby' ? 0.6 : a.kind === 'young' ? 0.9 : 1.05;

  function tick(a, dt) {
    a.t += dt; resetAn(a);
    const an = a.an, t = a.t, d = a.d || {};
    switch (a.state) {
      case 'egg': {
        const ph = (world.time + a.i * 1.7) % 6;
        if (ph < 0.8) an.roll = Math.sin(ph * 22) * 0.2 * (1 - ph / 0.8);
        else if (ph > 4 && ph < 4.5 && a.i % 3 === 0) { an.bob = Math.sin((ph - 4) * Math.PI / 0.5) * 0.6; }
        if (a.t > a.dur) a.t = 0;
        return false;
      }
      case 'idle': if (a.on === 'water') an.bob = Math.sin(world.time * 2 + a.i) * 0.15; an.look = Math.sin(t * 1.3 + a.i) * 0.25; an.tail = Math.sin(t * 2) * 0.05; if (a.on !== 'air') groundY(a, dt); break;
      case 'look': { const k = Math.floor(t / 0.7) % 4; an.look = [0.6, -0.5, 0.2, -0.7][k]; an.pitch = k === 2 ? 0.25 : 0; break; }
      case 'peck': { const k = (t * 3) % 1; an.pitch = k < 0.35 ? -0.7 * Math.sin(k / 0.35 * Math.PI) : 0; an.tail = -an.pitch * 0.3; if (k < 0.05 && R() > 0.7) spawn('dust', tmp.copy(a.pos).add(tmp2.set(Math.cos(a.head) * 0.25, 0.05, Math.sin(a.head) * 0.25)), { v: new THREE.Vector3((R() - 0.5) * 0.6, 0.8, (R() - 0.5) * 0.6), g: 3, max: 0.5, scale: 0.8 }); break; }
      case 'preen': an.roll = 0.25 * Math.sin(t * 1.5); an.pitch = -0.3; an.wing = 0.3 + 0.2 * Math.sin(t * 7); an.look = 0.9; break;
      case 'rest': an.bob = -a.m.h / SC * 0.18; an.legsUp = 1; an.pitch = -0.08; an.wing = 0; if (night > 0.5 && (t % 2.2) < dt) spawn('zz', tmp.copy(a.pos).add(tmp2.set(0, a.m.h * 0.9, 0)), { v: new THREE.Vector3(0.1, 0.35, 0), max: 2, scale: 1 }); break;
      case 'walk': case 'run': {
        const run = a.state === 'run', g = d.hop ? 'hop' : gait(a), sp = speedOf(a) * (run ? 2.3 : 1) * (g === 'hop' ? 1.2 : 1);
        a.ph = (a.ph || 0) + dt * (g === 'hop' ? 9 : run ? 16 : g === 'waddle' ? 9 : 10);
        walkAnim(a, a.ph, g); if (run) { an.pitch -= 0.2; an.wing = 0.5 + Math.abs(Math.sin(a.ph)) * 0.3; an.leg *= 1.3; }
        const wasOn = a.on, done = stepTo(a, d.to[0], d.to[1], sp, dt, d.into || d.out || a.on === 'water' ? 'any' : 'ground');
        if (d.into && a.on === 'water') { if (wasOn !== 'water') spawn('drop', a.pos.clone(), { v: new THREE.Vector3(0, 1.2, 0), g: 4, max: 0.6 }); return true; }
        groundY(a, dt);
        if (done || t > 12 || a.wait > 1.5) return true;   // there, or another bird has stood in the way a while: something else
        break;
      }
      case 'follow': {
        const p = d.who; if (!p || p.on !== 'ground') return true;
        const back = tmp.set(p.pos.x - Math.cos(p.head) * 0.7, 0, p.pos.z - Math.sin(p.head) * 0.7);
        const dist = Math.hypot(back.x - a.pos.x, back.z - a.pos.z);
        if (dist > 0.15) stepTo(a, back.x, back.z, speedOf(a) * 1.6, dt);
        if (dist > 0.15 && !a.wait) { a.ph = (a.ph || 0) + dt * 11; walkAnim(a, a.ph, 'waddle'); }   // stands and looks while another bird is in the way
        else { face(a, p.pos.x, p.pos.z, dt); an.look = Math.sin(t * 2) * 0.3; }
        groundY(a, dt); break;
      }
      case 'chase': {
        const sp = d.lead ? 1.5 : 1.75; d.a0 += dt * sp / d.r;
        // the one that's it runs faster, but never into the other: it stays a body's length behind (and the leader ahead)
        const o = d.who && d.who.state === 'chase' && d.who.d.who === a ? d.who.d : null;
        if (o && !d.lead) {
          const need = 2 * Math.asin(Math.min(1, gapOf(a, d.who) * 1.15 / (2 * d.r))), fwd = ((o.a0 - d.a0) % TAU + TAU) % TAU;
          if (fwd < need) d.a0 = o.a0 - need; else if (TAU - fwd < need) d.a0 = o.a0 + need;
        }
        const x = d.c.x + Math.cos(d.a0) * d.r, z = d.c.z + Math.sin(d.a0) * d.r;
        a.ph = (a.ph || 0) + dt * 14; walkAnim(a, a.ph, gait(a)); an.wing = 0.4 + Math.abs(Math.sin(a.ph)) * 0.4;
        stepTo(a, x, z, 3, dt);
        groundY(a, dt);
        if ((t % 1.1) < dt && R() > 0.5) spawn('spark', tmp.copy(a.pos).setY(a.pos.y + a.m.h), { v: new THREE.Vector3(0, 0.6, 0), max: 0.8 });
        break;
      }
      case 'flap': { an.wing = 1.2 + Math.sin(t * 32) * 0.7; an.span = 1.2; an.bob = Math.abs(Math.sin(t * 8)) * 0.8; an.pitch = 0.15; groundY(a, dt); break; }
      case 'hop': break;
      case 'tumble': { const k = t / a.dur; an.pitch = k < 0.3 ? -1.4 * (k / 0.3) : k < 0.7 ? -1.4 : -1.4 * (1 - (k - 0.7) / 0.3); an.roll = k > 0.3 && k < 0.7 ? Math.sin(t * 12) * 0.15 : 0; an.wing = k > 0.3 && k < 0.75 ? 0.8 + Math.sin(t * 30) * 0.5 : 0; groundY(a, dt); break; }
      case 'peep': { an.pitch = 0.3 + Math.sin(t * 9) * 0.1; an.bob = Math.abs(Math.sin(t * 6)) * 0.4; if ((t % 0.7) < dt) spawn('note', tmp.copy(a.pos).add(tmp2.set(Math.cos(a.head) * 0.2, a.m.h + 0.1, Math.sin(a.head) * 0.2)), { v: new THREE.Vector3(0, 0.5, 0), max: 1.2, scale: 0.6, wob: 0.4 }); groundY(a, dt); break; }
      case 'sing': { an.pitch = 0.35 + Math.sin(t * 5) * 0.08; an.tail = 0.2; an.wag = Math.sin(t * 5) * 0.2; an.puff = 1.05; if ((t % 0.55) < dt) spawn('note', tmp.copy(a.pos).add(tmp2.set(Math.cos(a.head) * 0.4, a.m.h * 0.95 + 0.15, Math.sin(a.head) * 0.4)), { v: new THREE.Vector3((R() - 0.5) * 0.3, 0.7, (R() - 0.5) * 0.3), max: 1.8, wob: 0.6 }); if (a.on !== 'perch') groundY(a, dt); break; }
      case 'dance': {
        const beat = t * 4; an.bob = Math.abs(Math.sin(beat * Math.PI / 2)) * 2.2; an.wing = 0.4 + Math.abs(Math.sin(beat * Math.PI)) * 1.1; an.span = 1.25; an.tail = 0.4;
        an.roll = Math.sin(beat * Math.PI / 2) * 0.18; if (Math.floor(beat) % 4 === 3 && tailOk(a, a.head + dt * 7)) a.head += dt * 7;   // a twirl, where its tail has room
        if ((t % 0.6) < dt) spawn('spark', tmp.copy(a.pos).add(tmp2.set((R() - 0.5) * 0.6, a.m.h + 0.2, (R() - 0.5) * 0.6)), { v: new THREE.Vector3(0, 0.5, 0), max: 0.9 });
        if (a.on !== 'perch') groundY(a, dt); break;
      }
      case 'approach': {
        const p = d.who; if (!p || p.on === 'air') return true;
        const dist = Math.hypot(p.pos.x - a.pos.x, p.pos.z - a.pos.z), stop = Math.max((a.m.len + p.m.len) * 0.42, (a.m.rad + p.m.rad) * 0.52 + 0.06);   // beak to beak, not into each other
        if (dist > stop) { a.ph = (a.ph || 0) + dt * 10; walkAnim(a, a.ph, gait(a)); if (a.on === 'perch') { a.q.unshift(d.then); return true; } if (stepTo(a, p.pos.x, p.pos.z, a.on === 'water' ? 0.9 : speedOf(a) * 1.3, dt) === 'stuck') { if (p.state === 'wait') p.t = p.dur; return true; } }
        else { a.q.unshift(d.then); return true; }
        if (a.on === 'ground') groundY(a, dt);
        if (t > 4) { if (p.state === 'wait') p.t = p.dur; return true; }
        break;
      }
      case 'wait': { const p = d.who; if (p) face(a, p.pos.x, p.pos.z, dt); if (d.fight) { an.puff = 1.08; an.wing = 0.3; } else { an.look = Math.sin(t * 2) * 0.2; } if (a.on === 'ground') groundY(a, dt); if (a.on === 'water') an.bob = Math.sin(world.time * 2 + a.i) * 0.15; break; }
      case 'court': {
        const p = d.who; if (!p) return true;
        face(a, p.pos.x, p.pos.z, dt);
        const k = t * 2.2; an.pitch = -0.55 * Math.max(0, Math.sin(k)); an.wing = 0.9 + Math.sin(k * 2) * 0.3; an.span = 1.3; an.tail = 0.6; an.puff = 1.12;
        if (p.state === 'wait') { p.t = 0; p.state = 'courted'; p.d = { who: a }; p.dur = a.dur + 3.5; }
        if ((t % 0.7) < dt) spawn('heart', tmp.copy(a.pos).lerp(p.pos, 0.5).add(tmp2.set(0, Math.max(a.m.h, p.m.h) + 0.15, 0)), { v: new THREE.Vector3((R() - 0.5) * 0.2, 0.55, 0), max: 1.6, wob: 0.3 });
        if (t > a.dur) { a.q.unshift(['rest', 4, {}]); return true; }
        if (a.on === 'ground') groundY(a, dt);
        break;
      }
      case 'courted': { const p = d.who; if (p) face(a, p.pos.x, p.pos.z, dt); an.bob = Math.abs(Math.sin(t * 5)) * 0.8; an.pitch = 0.15; an.tail = 0.3; if (t > a.dur) { go(a, 'rest', 4); } if (a.on === 'ground') groundY(a, dt); break; }
      case 'fight': {
        const p = d.who; if (!p) return true;
        if (p.state === 'wait') { p.state = 'fightback'; p.t = 0; p.dur = a.dur; p.d = { who: a }; }
        face(a, p.pos.x, p.pos.z, dt, 14);
        const k = (t * 3.2) % 1; an.puff = 1.14; an.wing = 0.9 + (k < 0.4 ? 0.5 : 0); an.span = 1.25; an.tail = 0.5;
        an.pitch = k < 0.4 ? -0.5 * Math.sin(k / 0.4 * Math.PI) : 0.1; a.lunge = k < 0.4 ? Math.sin(k / 0.4 * Math.PI) * 0.16 : 0;
        if (k < dt * 3.2 && R() > 0.3) for (let j = 0; j < 2; j++) spawn('feather', tmp.copy(a.pos).lerp(p.pos, 0.5).setY(a.pos.y + a.m.h * 0.6), { variant: R() > 0.5 ? 1 : 0, v: new THREE.Vector3((R() - 0.5) * 1.2, 0.9, (R() - 0.5) * 1.2), g: 1.2, max: 1.8, spin: 6 });
        if (a.on === 'ground') groundY(a, dt);
        if (t > a.dur) {
          a.lunge = 0;
          const loser = R() > 0.5 ? p : a, winner = loser === a ? p : a;
          if (loser.canFly) { const to = pickLanding(loser); if (to) { flyTo(loser, to); } } else { const g2 = groundTarget(loser, 6); if (g2) go(loser, 'run', 0, { to: g2 }); }
          go(winner, 'sing', 2.5); say(loser.canFly ? tr(L(loser) + ' flies off in a huff', ga(L(loser)) + ' 토라져서 날아가 버려요') : tr(L(loser) + ' runs away', ga(L(loser)) + ' 달아나요'));
          return 'keep';
        }
        break;
      }
      case 'fightback': { const p = d.who; if (p) face(a, p.pos.x, p.pos.z, dt, 14); const k = (t * 3.2 + 0.5) % 1; an.puff = 1.12; an.wing = 0.8 + (k < 0.4 ? 0.5 : 0); an.span = 1.2; an.pitch = k < 0.4 ? -0.45 * Math.sin(k / 0.4 * Math.PI) : 0.1; a.lunge = k < 0.4 ? Math.sin(k / 0.4 * Math.PI) * 0.14 : 0; if (a.on === 'ground') groundY(a, dt); if (t > a.dur + 0.5) { a.lunge = 0; return true; } break; }
      case 'guard': { const n = d.n; if (n) face(a, n.x, n.z, dt); an.pitch = -0.35 + Math.sin(t * 2) * 0.1; an.look = Math.sin(t * 1.5) * 0.3; if (n && n.egg && (t % 1.5) < dt) { n.egg.an.roll = 0.2; } break; }
      case 'bathe': { an.bob = -0.8 + Math.abs(Math.sin(t * 10)) * 0.6; an.wing = 1 + Math.sin(t * 26) * 0.8; an.span = 1.2; an.pitch = -0.2; if ((t % 0.2) < dt) spawn('drop', tmp.copy(a.pos).add(tmp2.set(0, 0.2, 0)), { v: new THREE.Vector3((R() - 0.5) * 1.6, 1.6, (R() - 0.5) * 1.6), g: 5, max: 0.6 }); break; }
      case 'swim': case 'paddle': {
        an.bob = Math.sin(world.time * 2 + a.i) * 0.15; an.sink = 1; an.tail = 0.15;
        if (a.state === 'swim') { const done = stepTo(a, d.to[0], d.to[1], 0.55, dt, 'water'); if (done || t > 14 || a.wait > 1.5) return true; }
        else { const h = a.head + Math.sin(t) * dt * 0.6; if (tailOk(a, h)) a.head = h; }
        a.pos.y = 0.62;
        if ((t % 0.5) < dt) for (let j = 0; j < 4; j++) { const ang = a.head + Math.PI + (j - 1.5) * 0.5; spawn('drop', tmp.set(a.pos.x - Math.cos(a.head) * a.m.len * 0.4, 0.8, a.pos.z - Math.sin(a.head) * a.m.len * 0.4), { v: new THREE.Vector3(Math.cos(ang) * 0.4, 0, Math.sin(ang) * 0.4), max: 0.9, scale: 0.7 }); }
        break;
      }
      case 'dabble': { const k = t / a.dur; an.pitch = -1.4 * Math.sin(Math.min(1, k * 1.4) * Math.PI); an.sink = 1; an.tail = 0.6; a.pos.y = 0.62; if (k < 0.1 && (t % 0.1) < dt) spawn('drop', a.pos.clone().setY(0.9), { v: new THREE.Vector3((R() - 0.5) * 1, 1.4, (R() - 0.5) * 1), g: 5, max: 0.5 }); break; }
      case 'fly': {
        const P = d.P, s = clamp(t / a.dur, 0, 1), e = s < 0.5 ? 2 * s * s * 0.5 + s * 0.5 : 1 - (2 * (1 - s) * (1 - s) * 0.5 + (1 - s) * 0.5);
        bez(P, e, a.pos);
        const dir = tmp.copy(a.pos).sub(d.last); d.last.copy(a.pos);
        const hd = Math.hypot(dir.x, dir.z);
        if (hd > 1e-4) { const h = Math.atan2(dir.z, dir.x); const turn = angDiff(a.head, h); a.head += turn * Math.min(1, dt * 9); a.bank = lerp(a.bank || 0, clamp(turn / Math.max(dt, 1e-3) * 0.08, -0.6, 0.6), Math.min(1, dt * 5)); }
        const climb = hd > 1e-4 ? Math.atan2(dir.y, hd) : 0;
        an.legsUp = s > 0.12 && s < 0.85 ? 1 : 0; an.span = 2.5;
        const raptor = RAPTOR.has(a.sp);
        if (s < 0.14) { an.wing = 1.5 + Math.sin(t * 34) * 0.95; an.pitch = 0.35; if (t < dt * 2) spawn('dust', a.pos.clone(), { v: new THREE.Vector3(0, 0.6, 0), g: 1, max: 0.5, scale: 1.2 }); }
        else if (s > 0.86) { an.wing = 2.1 + Math.sin(t * 22) * 0.4; an.pitch = 0.55; an.tail = 0.6; }
        else { const cyc = (t * (raptor ? 0.6 : 1.1)) % 1, flap = d.low ? true : cyc < 0.62; an.wing = flap ? 1.55 + Math.sin(t * (d.low ? 30 : 20)) * 0.85 : 1.5 + Math.sin(t * 3) * 0.06; an.pitch = clamp(climb * 0.8, -0.5, 0.55); an.roll = a.bank || 0; an.tail = 0.2; }
        if (d.low) an.roll += Math.sin(t * 9) * 0.12;
        // coming in to land and another bird has taken the spot since: it picks another one and lands there instead
        if (s > 0.6 && !d.looked && !d.to.air) {
          d.looked = true;
          if (birds.some((b) => b !== a && solidBird(b) && Math.abs(b.pos.y - d.to.y) < Math.max(a.m.h, b.m.h) * 0.9 && Math.hypot(b.pos.x - d.to.x, b.pos.z - d.to.z) < gapOf(a, b) * 1.1)) {
            const guard = d.to.perch === 'nest' && a.q.find((e) => e[0] === 'guard')?.[2]?.n;   // on its way to look at an egg: another spot by that nest
            const w = d.to.water && waterSpot(a, d.to), to = w ? { x: w[0], y: w[1], z: w[2], water: true } : (guard && nestSpot(a, guard)) || pickLanding(a);
            if (to && flyTo(a, to, d.low)) { a.d.looked = true; return false; }
          }
        }
        if (s >= 1) {
          a.bank = 0;
          if (d.to.air) { a.on = 'air'; return true; }
          a.on = d.to.water ? 'water' : d.to.perch ? 'perch' : 'ground';
          if (d.to.water) spawn('drop', a.pos.clone(), { v: new THREE.Vector3(0, 1.4, 0), g: 4, max: 0.6 });
          else spawn('dust', a.pos.clone(), { v: new THREE.Vector3(0, 0.4, 0), g: 1, max: 0.4 });
          a.q.unshift(['land', 0.35, {}]);
          return true;
        }
        break;
      }
      case 'land': { const k = t / a.dur; an.wing = 1.8 * (1 - k); an.span = 1 + 0.6 * (1 - k); an.bob = -Math.sin(k * Math.PI) * 0.6; break; }
      case 'circle': {
        a.on = 'air';
        const ang = d.a0 + d.dir * t * (RAPTOR.has(a.sp) ? 0.32 : 0.5) * (12 / Math.max(IW, 12));
        const x = cx + Math.cos(ang) * d.rx, z = cz + Math.sin(ang) * d.rz, y = d.H + Math.sin(t * 0.8) * 0.8;
        const nh = Math.atan2(z - a.pos.z, x - a.pos.x), turn = angDiff(a.head, nh);
        a.head += turn * Math.min(1, dt * 6); a.pos.set(x, y, z);
        const raptor = RAPTOR.has(a.sp), cyc = (t * (raptor ? 0.4 : 0.9)) % 1, flap = raptor ? cyc < 0.18 : cyc < 0.55;
        an.legsUp = 1; an.span = 2.5; an.wing = flap ? 1.55 + Math.sin(t * 20) * 0.85 : 1.5 + Math.sin(t * 2) * 0.05; an.roll = -d.dir * 0.35; an.tail = 0.25;
        break;
      }
      case 'flyto': { if (!flyTo(a, d.land || pickLanding(a))) return true; return 'keep'; }
    }
    if (a.state !== 'fly' && a.state !== 'circle' && a.t > a.dur && a.dur > 0) return true;
    return false;
  }

  function pose(a) {
    const m = a.m, an = a.an, P = m.parts;
    m.root.position.copy(a.pos);
    if (a.lunge) m.root.position.add(tmp.set(Math.cos(a.head) * a.lunge, 0, Math.sin(a.head) * a.lunge));
    if (an.sink) m.root.position.y -= m.h * 0.35;
    m.root.rotation.set(0, -(a.head + an.look * 0.4), 0);
    m.pose.rotation.set(an.roll, 0, an.pitch);
    m.pose.position.y = m.hc + an.bob;
    m.pose.scale.setScalar(an.puff);
    if (P.legA) { const up = an.legsUp; P.legA.rotation.z = up ? -1.45 : an.leg; P.legB.rotation.z = up ? -1.45 : -an.leg; const ls = an.sink ? 0.01 : up ? 0.7 : 1; P.legA.scale.y = ls; P.legB.scale.y = ls; }
    if (P.wingL) { P.wingL.rotation.x = -an.wing; P.wingR.rotation.x = an.wing; P.wingL.scale.y = P.wingR.scale.y = an.span; P.wingL.scale.x = P.wingR.scale.x = an.span > 1 ? 1 + (an.span - 1) * 0.35 : 1; }
    if (P.tail) { P.tail.rotation.z = -an.tail; P.tail.rotation.y = an.wag; }
  }

  // ---- weather: rain streaks or snowflakes over the island, a grey sky, lightning in a storm ----
  const fallN = 260 + stage * 140, fall = { mesh: null, kind: null, p: [] };
  const lo = { x: -IW * 0.25, z: -ID * 0.25 }, hi = { x: IW * 1.25, z: ID * 1.25 }, roof = I.treeTop + 10;
  function setWeather(name, quiet) {
    const W = WEATHER[name] || WEATHER.clear;
    wx = W; wxName = WEATHER[name] ? name : 'clear'; world.weather = wxName;
    if (fall.kind !== W.fall) {
      if (fall.mesh) { scene.remove(fall.mesh); fall.mesh.geometry.dispose(); fall.mesh.material.dispose(); fall.mesh = null; }
      fall.kind = W.fall; fall.p = [];
      if (W.fall) {
        const g = W.fall === 'rain' ? new THREE.BoxGeometry(0.09, 1.1, 0.09) : new THREE.BoxGeometry(0.16, 0.16, 0.16);
        const m = new THREE.MeshBasicMaterial({ color: W.fall === 'rain' ? 0xc9dcf2 : 0xffffff, transparent: true, opacity: W.fall === 'rain' ? 0.6 : 0.95 });
        fall.mesh = new THREE.InstancedMesh(g, m, fallN); fall.mesh.frustumCulled = false; scene.add(fall.mesh);
        for (let i = 0; i < fallN; i++) fall.p.push([lerp(lo.x, hi.x, R()), -14 + R() * (roof + 14), lerp(lo.z, hi.z, R()), R() * TAU]);
      }
    }
    scene.fog = W.fog ? new THREE.Fog(0xd6dbe2, 150, 230) : null;
    relight();
    if (!quiet && W.wet) say(W.fall === 'snow' ? tr('Snow starts to fall on the island', '섬에 눈이 내리기 시작해요') : tr('Rain patters on the leaves', '나뭇잎에 빗방울이 톡톡 떨어져요'));
  }
  const fo = new THREE.Object3D();
  function tickWeather(dt) {
    if (fall.mesh) {
      const rain = fall.kind === 'rain', v = rain ? (wxName === 'storm' ? 26 : 20) : 1.6;
      fall.p.forEach((q, i) => {
        q[1] -= v * dt; q[3] += dt;
        if (!rain) { q[0] += Math.sin(q[3] * 0.9 + i) * 0.4 * dt; q[2] += Math.cos(q[3] * 0.7 + i) * 0.3 * dt; }
        else if (wxName === 'storm') q[0] += 3 * dt;
        if (q[1] < -14) { q[0] = lerp(lo.x, hi.x, R()); q[1] = roof + R() * 4; q[2] = lerp(lo.z, hi.z, R()); }
        fo.position.set(q[0], q[1], q[2]); fo.rotation.set(0, 0, rain && wxName === 'storm' ? -0.15 : 0); fo.updateMatrix(); fall.mesh.setMatrixAt(i, fo.matrix);
      });
      fall.mesh.instanceMatrix.needsUpdate = true;
    }
    // lightning: a bright double flicker now and then
    if (wx.flash) {
      if (world.flash <= 0 && R() < dt / 7) { world.flash = 1; world._fl = 0; }
      if (world.flash > 0) { world._fl += dt; world.flash = world._fl < 0.08 ? 1 : world._fl < 0.16 ? 0.25 : world._fl < 0.24 ? 0.9 : Math.max(0, 1 - (world._fl - 0.24) * 3); }
    } else world.flash = 0;
    amb.intensity = amb._base + world.flash * 1.6;
  }

  // ---- camera: the same three-quarter view as the app, fitted to the island ----
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 800);
  // view.target: the bird the camera follows (mine or one picked at random), or null for the whole island
  // view.goal: where a drag, a key or the wheel wants the camera; place() eases az, el and zoom toward it every frame, so
  // the camera glides even when frames come unevenly (우 12-17 "카메라나 이런거 반응이 좀 버벅거리는 느낌")
  const view = { az: 0.66, el: 0.6, zoom: 1, target: null, W: opts.W || 1600, H: opts.H || 1000, goal: { az: 0.66, el: 0.6, zoom: 1 } };
  const fitBox = (() => {
    const pts = [];
    // only the top and the bottom block of each column can be an edge of the island in any view, so the rest are dropped,
    // and of those only the ones that are an edge in some view kept (the fit runs every frame while the camera turns)
    const col = new Map();
    for (const v of vox.values()) {
      if (v.kind === 'fall' || v.y <= -4) continue;
      const k = v.x + ',' + v.z, c = col.get(k);
      if (!c) col.set(k, [v, v]); else { if (v.y > c[0].y) c[0] = v; if (v.y < c[1].y) c[1] = v; }
    }
    for (const [hi, lo] of col.values()) { pts.push([hi.x + 0.5, hi.y + 0.5, hi.z + 0.5]); if (lo !== hi) pts.push([lo.x + 0.5, lo.y + 0.5, lo.z + 0.5]); }
    const keep = new Set(), c0 = new THREE.PerspectiveCamera();
    for (let i = 0; i < 48; i++) for (let j = 0; j <= 6; j++) {
      const az = i / 48 * TAU, el = 0.2 + j / 6 * 0.95;
      c0.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); c0.up.set(0, 1, 0); c0.lookAt(0, 0, 0); c0.updateMatrixWorld();
      const e = c0.matrixWorldInverse.elements;
      for (const r of [0, 1]) {
        let mi = 0, ma = 0, vmi = 1e9, vma = -1e9;
        pts.forEach((q, k) => { const d = e[r] * q[0] + e[r + 4] * q[1] + e[r + 8] * q[2]; if (d < vmi) { vmi = d; mi = k; } if (d > vma) { vma = d; ma = k; } });
        keep.add(mi); keep.add(ma);
      }
    }
    return [...keep].map((k) => pts[k]);
  })();
  const focus = new THREE.Vector3(cx, 2, cz);
  let base = null;
  function fit() {
    const dist = 200, { az, el } = view;
    cam.position.set(cx + Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist + 2, cz + Math.cos(az) * Math.cos(el) * dist);
    cam.up.set(0, 1, 0); cam.lookAt(cx, 2, cz); cam.updateMatrixWorld();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const p = new THREE.Vector3();
    for (const q of fitBox) { p.set(...q).applyMatrix4(cam.matrixWorldInverse); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    const fw = STAGES[stage].fw, A = view.W / view.H;
    const hw = Math.max((x1 - x0) / fw / 2, (y1 - y0) / 0.86 / 2 * A);
    base = { hw, mx: (x0 + x1) / 2, my: (y0 + y1) / 2 }; view._faz = az; view._fel = el;
  }
  // ---- keeping the watched bird in sight (우 12-17 "f, r로 특정새를 관찰할 때는 나무나 이런데 안가려지게 그 새가 보이는 방향으로
  // 카메라워킹도 자동으로 잡아주면 좋겠는데 스무스하게"): following a bird, a few lines go from it toward the camera through the
  // island's blocks (water, waterfalls, nests and thin slabs let them through). When the trunk or the leaves stop them, the nearest
  // turn and tilt that sees the bird clear becomes the aim, and the goal glides there slowly (place() then eases the camera to the
  // goal as for a drag). A drag or an arrow key leaves the camera to the hand for a few seconds (world.turned, from the page).
  const occ = (() => {
    const blocks = (v) => v.kind !== 'water' && v.kind !== 'fall' && v.kind !== 'nest' && (v.sy ?? 1) >= 0.5 && v.y > -4;
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (const v of vox.values()) if (blocks(v)) { x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); }
    if (x1 < x0) return null;
    const nx = x1 - x0 + 1, ny = y1 - y0 + 1, nz = z1 - z0 + 1, g = new Uint8Array(nx * ny * nz);
    for (const v of vox.values()) if (blocks(v)) g[(v.x - x0) + nx * ((v.y - y0) + ny * (v.z - z0))] = 1;
    return { g, x0, y0, z0, nx, ny, nz };
  })();
  // does a line from (px, py, pz) toward the camera at (az, el) get out of the island without hitting a block? The camera always
  // looks down (el > 0), so the line only climbs, and once it leaves the blocks' box sideways or over the top it is out for good.
  function clearLine(px, py, pz, dx, dy, dz) {
    if (!occ) return true;
    const { g, x0, y0, z0, nx, ny, nz } = occ;
    for (let t = 0.45; t < 120; t += 0.2) {
      const x = Math.floor(px + dx * t) - x0, y = Math.floor(py + dy * t) - y0, z = Math.floor(pz + dz * t) - z0;
      if (y >= ny || x < 0 || z < 0 || x >= nx || z >= nz) return true;
      if (y >= 0 && g[x + nx * (y + ny * z)]) return false;
    }
    return true;
  }
  // how many of the bird's three points (low, middle, head) are hidden from (az, el): 0 is a clear view
  // (counting stops at `stop`: a search only needs to know whether an angle beats the best one so far)
  function hidden(b, az, el, stop = 3) {
    const dx = Math.sin(az) * Math.cos(el), dy = Math.sin(el), dz = Math.cos(az) * Math.cos(el), y = b.m.root.position.y, h = Math.max(b.m.h, 0.3);
    let n = 0;
    for (const f of [0.5, 0.85, 0.2]) if (!clearLine(b.pos.x, y + h * f, b.pos.z, dx, dy, dz) && ++n >= stop) break;
    return n;
  }
  const aim = { clock: 0, hand: -1e9, next: 0, of: null, bad: 0, az: null, el: null, rest: 0 };
  const HAND = 4, EL0 = 0.25, EL1 = 1.1;
  function findAim(b, az0, el0) {
    let best = null;
    const cand = [];
    for (const el of [el0, 0.55, 0.8, 1.05, 0.38]) {
      const e = clamp(el, EL0, EL1);
      for (let i = 0; i <= 16; i++) for (const sg of i ? [1, -1] : [1]) { const da = sg * i * Math.PI / 16; cand.push([da, e, Math.abs(da) + Math.abs(e - el0) * 1.2]); }
    }
    cand.sort((p, q) => p[2] - q[2]);
    for (const [da, e, cost] of cand) {
      const n = hidden(b, az0 + da, e, best ? best.n : 3);
      if (n === 0) return { az: az0 + da, el: e, n: 0 };
      if (!best || n < best.n) best = { az: az0 + da, el: e, n };
    }
    return best;
  }
  function keepInSight(dt) {
    aim.clock += dt;
    const T = view.target, G = view.goal;
    if (!T || T.leaving != null) { aim.of = null; aim.az = null; return; }
    const handy = aim.clock - aim.hand < HAND;
    if (T !== aim.of) { aim.of = T; aim.az = aim.el = null; aim.bad = 0; aim.rest = 0; aim.first = true; aim.next = 0; }
    if (!handy && aim.clock >= aim.next) {
      aim.next = aim.clock + 0.25;
      // where the camera is heading: the aim if it is gliding to one, or the goal
      const n = hidden(T, aim.az ?? G.az, aim.el ?? G.el);
      aim.bad = n ? aim.bad + 1 : 0;
      // look for a better angle when it has stayed hidden for half a second (a bird walking past a trunk doesn't swing the camera),
      // or right away for a bird just picked; after a search that found no clear view, wait a few seconds before the next
      if (n > 0 && (aim.bad >= 2 || aim.first) && aim.clock >= aim.rest) {
        const f = findAim(T, G.az, G.el);
        if (f && f.n < n) { aim.az = f.az; aim.el = f.el; }
        if (!f || f.n > 0) aim.rest = aim.clock + 3;
        aim.bad = 0;
      }
      aim.first = false;
    }
    if (aim.az != null && !handy) {
      const k = 1 - Math.exp(-dt * 1.6);
      G.az += clamp((aim.az - G.az) * k, -1.3 * dt, 1.3 * dt);
      G.el += clamp((aim.el - G.el) * k, -0.7 * dt, 0.7 * dt);
      if (Math.abs(aim.az - G.az) < 0.004 && Math.abs(aim.el - G.el) < 0.004) aim.az = aim.el = null;
    }
  }
  // ---- see-through (우 12-18 "카메라와 새 사이 오브젝트들을 투명하게 해서 새가 가려져있어도 보이도록"): while the camera follows
  // a bird (F, R, my egg), the island's blocks and decorations between it and the camera turn to faint glass, and go back
  // when the way is clear. A block that fades leaves the island's mesh (its matrix set to nothing) for a small pool of
  // see-through copies with a fade per copy, so the island itself stays one opaque mesh and nothing new is made per frame.
  // The rays run ten times a second from the bird's middle and edges toward the camera through a lookup of the island's
  // cells; the copies cast the same shadow, so a light change while they show leaves the shadows as they were.
  const GHOSTS = 700, GLASS = 0.28;
  const ghostMat = mats.solid.clone();
  ghostMat.transparent = true; ghostMat.depthWrite = false;
  ghostMat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute float fade;\nvarying float vFade;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vFade = fade;');
    sh.fragmentShader = 'varying float vFade;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.a *= vFade;');
  };
  mats.ghost = ghostMat;
  const ghostGeo = box.clone(), fadeOf = new THREE.InstancedBufferAttribute(new Float32Array(GHOSTS).fill(1), 1);
  fadeOf.setUsage(THREE.DynamicDrawUsage); ghostGeo.setAttribute('fade', fadeOf);
  const ghost = new THREE.InstancedMesh(ghostGeo, ghostMat, GHOSTS);
  ghost.count = 0; ghost.castShadow = true; ghost.receiveShadow = true; ghost.frustumCulled = false;
  ghost.setColorAt(0, new THREE.Color()); ghost.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(ghost);
  // which instances of the two opaque meshes sit in each cell of the island
  const srcs = [solidMesh, decoMesh], cellKey = (x, y, z) => ((x + 300) * 600 + (y + 300)) * 600 + (z + 300);
  const inCell = new Map(), bounds = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  const lay = (m, i, x, y, z) => {
    const k = cellKey(Math.floor(x), Math.floor(y), Math.floor(z));
    let l = inCell.get(k); if (!l) inCell.set(k, l = []); l.push(m * 1e6 + i);
    bounds[0] = Math.min(bounds[0], x); bounds[1] = Math.min(bounds[1], y); bounds[2] = Math.min(bounds[2], z);
    bounds[3] = Math.max(bounds[3], x); bounds[4] = Math.max(bounds[4], y); bounds[5] = Math.max(bounds[5], z);
  };
  all.filter(v => v.kind !== 'water' && v.kind !== 'fall').forEach((v, i) => lay(0, i, v.x, v.y, v.z));
  I.deco.forEach((d, i) => lay(1, i, d.x, d.y + (d.sy ?? d.s ?? 1) / 2, d.z));
  const slot = { id: new Float64Array(GHOSTS), f: new Float32Array(GHOSTS), to: new Float32Array(GHOSTS), at: new Map() };
  const keep = Array.from({ length: GHOSTS }, () => new THREE.Matrix4()), none = new THREE.Matrix4().makeScale(0, 0, 0);
  const gm = new THREE.Matrix4(), gc = new THREE.Color(), want = new Set();
  const seer = { next: 0, of: null }, sDir = new THREE.Vector3(), sRight = new THREE.Vector3(), sUp = new THREE.Vector3(), sP = new THREE.Vector3();
  function lookThrough(T) {
    want.clear();
    sDir.copy(cam.position).sub(focus).normalize();
    sRight.set(-sDir.z, 0, sDir.x).normalize(); sUp.crossVectors(sRight, sDir).normalize();
    const y0 = T.m.root.position.y, h = Math.max(T.m.h, 0.3), w = clamp(Math.max(T.m.len || 0, h) * 0.55 + 0.12, 0.3, 1.1);
    const [x0, yb, z0, x1, yt, z1] = bounds;
    for (const [ox, oy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) {
      sP.set(T.pos.x, y0 + h * 0.5, T.pos.z).addScaledVector(sRight, ox * w).addScaledVector(sUp, oy * Math.max(w, h * 0.55));
      if (sP.y < y0 + 0.05) sP.y = y0 + 0.05;   // never through what it stands on
      for (let t = 0.3; t < 160; t += 0.3) {
        const x = sP.x + sDir.x * t, y = sP.y + sDir.y * t, z = sP.z + sDir.z * t;
        if (y > yt + 1 || x < x0 - 1 || x > x1 + 1 || z < z0 - 1 || z > z1 + 1) break;
        const l = inCell.get(cellKey(Math.floor(x), Math.floor(y), Math.floor(z)));
        if (l) for (const id of l) want.add(id);
      }
    }
  }
  function letGo(s) {
    const id = slot.id[s], m = srcs[Math.floor(id / 1e6)];
    m.setMatrixAt(id % 1e6, keep[s]); m.instanceMatrix.needsUpdate = true;
    slot.at.delete(id);
    const last = --ghost.count;
    if (s !== last) {   // the last copy takes this place
      const lid = slot.id[last];
      slot.id[s] = lid; slot.f[s] = slot.f[last]; slot.to[s] = slot.to[last]; keep[s].copy(keep[last]); slot.at.set(lid, s);
      ghost.getMatrixAt(last, gm); ghost.setMatrixAt(s, gm); ghost.getColorAt(last, gc); ghost.setColorAt(s, gc);
    }
  }
  function seeThrough(dt) {
    const T = view.target && !view.target.gone ? view.target : null;
    seer.next -= dt;
    if (T !== seer.of || seer.next <= 0) {
      seer.next = 0.1; seer.of = T;
      if (T) lookThrough(T); else want.clear();
      for (const id of want) {
        if (slot.at.has(id) || ghost.count >= GHOSTS) continue;
        const s = ghost.count++, m = srcs[Math.floor(id / 1e6)], i = id % 1e6;
        m.getMatrixAt(i, keep[s]); m.getColorAt(i, gc);
        ghost.setMatrixAt(s, keep[s]); ghost.setColorAt(s, gc);
        m.setMatrixAt(i, none); m.instanceMatrix.needsUpdate = true;
        slot.id[s] = id; slot.f[s] = 1; slot.at.set(id, s);
        ghost.instanceMatrix.needsUpdate = true; ghost.instanceColor.needsUpdate = true;
      }
      for (let s = 0; s < ghost.count; s++) slot.to[s] = want.has(slot.id[s]) ? GLASS : 1;
    }
    if (!ghost.count) return;
    let moved = false;
    for (let s = ghost.count - 1; s >= 0; s--) {
      const f = slot.f[s], to = slot.to[s];
      if (f === to && to < 1) continue;
      slot.f[s] = to < f ? Math.max(to, f - dt * 3.6) : Math.min(to, f + dt * 2.4);
      moved = true;
      if (slot.f[s] >= 1 && to >= 1) { letGo(s); ghost.instanceMatrix.needsUpdate = true; ghost.instanceColor.needsUpdate = true; }
    }
    if (moved) { fadeOf.array.set(slot.f.subarray(0, ghost.count)); fadeOf.needsUpdate = true; }
  }
  function place(dt) {
    keepInSight(dt);
    const G = view.goal, ek = 1 - Math.exp(-dt * 14), near = (a, b) => Math.abs(a - b) < 1e-4;
    view.az = near(view.az, G.az) ? G.az : view.az + (G.az - view.az) * ek;
    view.el = near(view.el, G.el) ? G.el : view.el + (G.el - view.el) * ek;
    view.zoom = near(view.zoom, G.zoom) ? G.zoom : view.zoom + (G.zoom - view.zoom) * ek;
    if (view.az !== view._faz || view.el !== view._fel) fit();
    const { az, el } = view, dist = 200;
    const T = view.target;
    const want = T ? tmp2.set(T.pos.x, T.m.root.position.y + T.m.h / 2, T.pos.z) : tmp2.set(cx, 2, cz);
    focus.lerp(want, Math.min(1, dt * 3));
    cam.position.set(focus.x + Math.sin(az) * Math.cos(el) * dist, focus.y + Math.sin(el) * dist, focus.z + Math.cos(az) * Math.cos(el) * dist);
    cam.lookAt(focus); cam.updateMatrixWorld();
    seeThrough(dt);
    // following: the bird fills about a sixth of the window's height, whatever its size (an egg is tiny)
    const close = T ? Math.min(base.hw, Math.max(T.m.h, 0.35) * 3 * view.W / view.H) / view.zoom : base.hw / view.zoom;
    view._hw = view._hw ? lerp(view._hw, close, Math.min(1, dt * 3)) : close;
    const hw = view._hw, hh = hw * view.H / view.W;
    // keep the island where the fit put it when not following
    const k = T ? 0 : 1;
    const ox = base.mx * k, oy = base.my * k;
    cam.left = ox - hw; cam.right = ox + hw; cam.top = oy + hh; cam.bottom = oy - hh;
    cam.updateProjectionMatrix();
  }
  function resize(W, H) { view.W = W; view.H = H; fit(); place(1); placeBlobs(); }

  // ---- a click on a bird or an egg: it answers with a wobble or two hops and a heart ----
  const POKE = 1.4;
  function poked(a) {
    const an = a.an, k = 1 - Math.max(0, a.poke) / POKE, fade = 1 - k;
    if (a.kind === 'egg' || a.state === 'egg') {
      an.roll += Math.sin(k * 34) * 0.38 * fade;
      an.bob += Math.abs(Math.sin(k * Math.PI * 3)) * 0.9 * fade;
    } else {
      an.bob += (k < 0.7 ? Math.abs(Math.sin(k / 0.7 * Math.PI * 2)) * 2.4 : 0);
      an.wing = Math.max(an.wing, k < 0.7 ? 0.5 + Math.abs(Math.sin(k * 40)) * 0.6 : 0);
      an.pitch += k < 0.7 ? 0.15 : 0;
    }
  }
  function poke(a) {
    if (!a) return;
    a.poke = POKE;
    for (let i = 0; i < 3; i++) spawn('heart', tmp.copy(a.pos).add(tmp2.set((i - 1) * 0.18, a.m.h + 0.15 + i * 0.12, 0)), { v: new THREE.Vector3((i - 1) * 0.12, 0.6 + i * 0.1, 0), max: 1.4, wob: 0.3 });
    if (a.me) say(a.kind === 'egg' ? tr('Your egg wobbles at your touch', '내 알이 흔들흔들해요') : a.kind === 'hatch' ? tr('Your hatchling peeks out at you', '갓 깬 내 새가 빼꼼 내다봐요') : tr(L(a) + ' hops to see you', ga(L(a)) + ' 깡충 뛰며 반겨요'), true);
  }
  // which bird is under a point of the window (x, y in CSS pixels): the nearest one hit, or one close by on the screen
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), pv = new THREE.Vector3();
  function birdAt(x, y) {
    ndc.set(x / view.W * 2 - 1, -(y / view.H) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    const hit = new Set();
    for (const h of ray.intersectObjects(birds.map(b => b.m.root), true)) { let o = h.object; while (o) { const b = birdOf.get(o); if (b) { hit.add(b); break; } o = o.parent; } }
    // the bird whose middle is nearest the point, for its size: a small egg in front of a big bird still wins
    let best = null, bs = 1e9;
    const px = view.W / (cam.right - cam.left);   // pixels per world unit
    for (const b of birds) {
      pv.set(b.pos.x, b.m.root.position.y + b.m.h / 2, b.pos.z).project(cam);
      const d = Math.hypot((pv.x + 1) / 2 * view.W - x, (1 - pv.y) / 2 * view.H - y);
      const sc = d / Math.max(14, b.m.h * px * 0.6);
      if ((sc < 1.3 || hit.has(b)) && sc < bs) { bs = sc; best = b; }
    }
    return best;
  }

  // ---- what the camera watches: my bird, another bird picked at random, or the whole island ----
  // Another bird: each press shows one that has not been shown yet, in a shuffled round, so the same few don't repeat.
  let bag = [];
  function watch(b) { view.target = b || null; view.goal.zoom = 1; }
  function watchOther() {
    const others = birds.filter((b) => !b.me);
    if (!others.length) return null;
    bag = bag.filter((b) => others.includes(b) && b !== view.target);
    if (!bag.length) {
      bag = others.filter((b) => b !== view.target);
      if (!bag.length) bag = others.slice();
      for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    }
    const b = bag.shift(); watch(b); return b;
  }

  // ---- a window left open keeps up with the flock (우 12-17 "이미 틀어놓은 둥지섬에는 반영이 안되나보네? 즉 리프레시가 안되나보네?"):
  // the page asks the app again now and then and hands the new list here. Birds that came pop in with sparkles, birds
  // that left shrink away, and one that grew (same species, next stage) changes in place. ----
  const GROW = 0.7, SHRINK = 0.55;
  function sparkle(a, n = 7) {
    for (let k = 0; k < n; k++) { const u = k / n * TAU; spawn('spark', tmp.copy(a.pos).add(tmp2.set(Math.cos(u) * 0.35, a.m.h * (0.3 + R() * 0.8), Math.sin(u) * 0.35)), { v: new THREE.Vector3(Math.cos(u) * 0.5, 0.7 + R() * 0.5, Math.sin(u) * 0.5), max: 0.9 }); }
  }
  function arrive(a) { resetAn(a); a.grow = 0; a.dur = 0.3 + R(); if (a.state !== 'egg' && a.state !== 'swim') a.state = 'idle'; if (a.state === 'swim') a.d = { to: [a.pos.x, a.pos.z] }; else a.d = {}; sparkle(a); }
  function drop(a, now) {
    if (a.slot) { const q = a.slot, n = q.n; q.a = null; n.eggs = Math.max(0, n.eggs - 1); if (n.egg === a) n.egg = slots.find(s2 => s2.n === n && s2.a)?.a || null; a.slot = null; }
    for (const b of birds) { if (b.d && b.d.who === a) b.d.who = null; b.q = b.q.filter((e) => e[2]?.who !== a); }
    if (view.target === a) view.target = null;
    if (now) { a.gone = true; scene.remove(a.m.root); birdOf.delete(a.m.root); const k = birds.indexOf(a); if (k >= 0) birds.splice(k, 1); }
    else { a.leaving = SHRINK; sparkle(a, 5); }
  }
  function sync(popIds, mineId, mineKnown, knownIds, infos, mineInfo) {
    const out = { came: 0, left: 0, grew: 0, me: false };
    if (mineKnown != null) { opts.mineKnown = mineKnown; if (me) me.known = mineKnown !== false; }
    if (mineInfo !== undefined) { opts.mineInfo = mineInfo; if (me) me.info = mineInfo || null; }
    // my bird: came, left, or grew
    const myNow = me && !me.leaving ? me.id : null;
    if ((mineId || null) !== myNow) {
      const old = me && !me.leaving ? me : null, at = old && old.pos.clone(), slot = old && old.slot, followed = old && view.target === old;
      if (old) drop(old, true);
      const a = mineId ? addBird(mineId, true, old ? { near: at, slot } : {}) : null;
      me = a; marker.visible = !!me;
      if (a) { arrive(a); if (followed) view.target = a; }
      if (a && old) say(a.kind === 'hatch' ? tr('Your egg hatched!', '내 알이 깨어났어요!') : tr(L(a) + ' grew up a little', ga(L(a)) + ' 조금 자랐어요'), true);
      out.me = true;
    }
    // the others: keep the ones still listed, match a gone one to a new one of the same species that is a later stage (grew)
    // knownIds lines up with popIds: false where that bird's owner hasn't found out its species (#423), so its name stays hidden
    const live = birds.filter((b) => !b.me && !b.leaving);
    // infos lines up too; a named bird keeps its own name tag (name and number), so the same bird keeps its name across refreshes
    const want = popIds.map((id, n) => ({ id, known: !knownIds || knownIds[n] !== false, info: infos ? infos[n] || null : undefined }));
    const same = (x, y) => !!x && !!y && (x.tag ? x.tag === y.tag && x.name === y.name : !y.tag && !!x.anon === !!y.anon && x.days === y.days && x.group === y.group);
    const gone = [];
    for (const b of live) {
      let j = want.findIndex((w) => w.id === b.id && w.known === b.known && same(w.info, b.info));
      if (j < 0) j = want.findIndex((w) => w.id === b.id && w.known === b.known && !w.info?.tag && !b.info?.tag);
      if (j < 0) j = want.findIndex((w) => w.id === b.id);
      if (j >= 0) { b.known = want[j].known; if (want[j].info !== undefined) b.info = want[j].info; want.splice(j, 1); } else gone.push(b);
    }
    const lines = [];
    for (const { id, known, info } of want) {
      const [kind, sp] = id.split('.');
      const j = gone.findIndex((b) => b.sp === sp && rank(b.kind) < rank(kind));
      if (j >= 0) {
        const old = gone.splice(j, 1)[0], keepSlot = old.slot, followed = view.target === old;
        drop(old, true);
        const a = addBird(id, false, { near: old.pos, slot: keepSlot, known, info, born: old.born }); if (!a) continue;
        arrive(a); out.grew++; if (followed) view.target = a;
        if (lines.length < 2) lines.push(old.kind === 'egg' ? tr(L(old) + ' hatched', ga(who(old)) + ' 깨어났어요') : tr(L(a) + ' grew up a little', ga(who(a)) + ' 조금 자랐어요'));
      } else {
        const a = addBird(id, false, { known, info }); if (!a) continue;
        arrive(a); out.came++;
        if (lines.length < 2) lines.push(a.kind === 'egg' ? (a.known ? tr('A new egg arrived: ' + L(a), '새 알이 왔어요: ' + who(a)) : tr('A new egg arrived', '새 알이 하나 왔어요')) : tr(L(a) + ' flew in to the island', ga(who(a)) + ' 섬에 날아왔어요'));
      }
    }
    for (const b of gone) { drop(b, false); out.left++; }
    if (out.left && lines.length < 2) lines.push(tr(out.left === 1 ? 'A bird left the island' : out.left + ' birds left the island', out.left === 1 ? '새 한 마리가 섬을 떠났어요' : '새 ' + out.left + '마리가 섬을 떠났어요'));
    for (const t of lines.reverse()) say(t, true);
    world.count = birds.filter((b) => !b.leaving).length;
    keepSeats();
    return out;
  }
  function tickGrow(a, dt) {
    if (a.leaving != null) {
      a.leaving -= dt; const k = Math.max(0, a.leaving / SHRINK);
      a.m.root.scale.setScalar(a.sc0 * k * k);
      if (a.leaving <= 0) { a.leaving = null; drop(a, true); }
      return;
    }
    if (a.grow < 1) {
      a.grow = Math.min(1, a.grow + dt / GROW);
      const g = a.grow, e = 1 + 2.2 * Math.pow(g - 1, 3) + 1.2 * Math.pow(g - 1, 2);   // ease out with a small overshoot
      a.m.root.scale.setScalar(a.sc0 * Math.max(0.01, e));
    }
  }

  // ---- name tags over the birds whose owners named them (우 12-18 "이름 있는 새마다 머리 위에"): the page draws them as
  // small labels with the name only, no #tag (우 12-20); here only where each one goes on the screen. A bird with no name (or whose owner hides it) gets none.
  // A tag sits over the bird's arrow when it has one (mine, the watched one), dims when the island hides the bird,
  // and fades in and out with it (arriving, leaving). Hidden checks run a few birds a frame, not all of them every frame.
  const tagAt = new THREE.Vector3();
  let occAt = 0;
  function tags() {
    const out = [];
    const named = birds.filter((b) => !b.gone && b.info && b.info.name);
    if (named.length) {
      const k = Math.max(1, Math.ceil(named.length / 8));   // every bird looked at about every half second
      for (let n = 0; n < k; n++) { const b = named[(occAt++) % named.length]; b._occ = hidden(b, view.az, view.el, 1) > 0; }
    }
    for (const b of named) {
      const arrow = (b === me && marker.visible) || (b === view.target && watchMark.visible);
      const y = b.m.root.position.y + b.m.h * (b.an && b.an.bob ? 1.05 : 1) + (arrow ? 0.85 : 0.18);
      tagAt.set(b.pos.x, y, b.pos.z).project(cam);
      if (tagAt.x < -1.1 || tagAt.x > 1.1 || tagAt.y < -1.1 || tagAt.y > 1.2) continue;
      const fade = b.leaving != null ? 0 : Math.min(1, Math.max(0, (b.grow ?? 1) * 1.2 - 0.2));
      if (fade <= 0.02) continue;
      out.push({ bird: b, text: b.info.name, me: !!b.me, watched: b === view.target,
        x: (tagAt.x + 1) / 2 * view.W, y: (1 - tagAt.y) / 2 * view.H, depth: tagAt.z, hidden: !!b._occ && b !== view.target, fade });
    }
    return out;
  }

  const world = {
    pick: birdAt, poke, watch, watchOther, sync, tags,
    // a drag or an arrow key turned the camera: the hand has it for a few seconds, and an angle the camera was gliding to is dropped
    turned() { aim.hand = aim.clock; aim.az = aim.el = null; },
    // the followed bird's name as others see it (이름·익명의 새·이름 없는 새). No 'now watching …' line any more (우 12-21 #564)
    nameLine,
    // the line under it: what it is (species only if its owner knows), how many days old, and the kind its owner has found out
    aboutLine: (b) => !b ? '' : aboutLine(b),
    setMineInfo: (i) => { opts.mineInfo = i || null; if (me) me.info = i || null; },
    get me() { return me; },
    scene, cam, birds, events, stage, view, time: 0, light: 'day', island: I, setLight, setHour, setWeather, resize,
    sky: LIGHTS.day.sky, night: 0, hour: null, weather: 'clear', flash: 0, lang: LANG,
    count: birds.length,
    update(dt) {
      dt = Math.min(dt, 0.05); world.time += dt;
      for (const a of birds.slice()) {
        if (a.leaving != null || a.grow < 1) tickGrow(a, dt);
        if (a.gone) continue;
        if (a.leaving != null) { pose(a); continue; }   // shrinking away where it stands
        const r = tick(a, dt);
        if (r === true) next(a);
        if (a.poke > 0) { a.poke -= dt; poked(a); }
        mind(a, dt);
        pose(a); unclip(a);
      }
      spread(dt);   // after everyone moved: any two still in each other shuffle apart
      for (const a of birds) if (a.moved) { a.moved = false; pose(a); unclip(a); }
      // marker above my bird
      if (me) {
        const bob = Math.sin(world.time * 3) * 0.06;
        marker.position.set(me.pos.x, me.m.root.position.y + me.m.h * (me.an.bob ? 1.05 : 1) + 0.28 + bob, me.pos.z);
        marker.rotation.y += dt * 1.6;
      }
      // light blue arrow above the bird being watched, when it isn't mine
      const W = view.target && !view.target.me ? view.target : null;
      watchMark.visible = !!W;
      if (W) {
        const bob = Math.sin(world.time * 3 + 1) * 0.06;
        watchMark.position.set(W.pos.x, W.m.root.position.y + W.m.h * (W.an.bob ? 1.05 : 1) + 0.28 + bob, W.pos.z);
        watchMark.rotation.y += dt * 1.6;
      }
      placeBlobs();
      tickWeather(dt);
      for (const c of clouds) { c.g.position.x += c.v * dt; if (c.g.position.x > span[1]) c.g.position.x = span[0]; }
      // following a bird (often in a nest high in the tree) the clouds fade so none drifts in front of it
      mats.cloud.opacity = Math.max(0, Math.min(1, mats.cloud.opacity + (view.target ? -dt : dt) * 2)); mats.cloud.visible = mats.cloud.opacity > 0.02;
      for (const f of flies) { f.m.visible = night > 0.2; if (!f.m.visible) continue; f.a += f.s * dt; f.m.position.set(I.trunkC[0] + Math.cos(f.a) * f.r, f.y + Math.sin(world.time * 1.3 + f.ph) * 0.6, I.trunkC[2] + Math.sin(f.a) * f.r); f.m.scale.setScalar(0.1 * (0.5 + 0.5 * Math.max(0, Math.sin(world.time * 2.5 + f.ph)))); }
      for (const fl of I.falls) if (R() < dt * 14) spawn('drop', tmp.set(fl.x + (R() - 0.5) * 1.6, fl.y - 1 - R() * 3, fl.z + (R() - 0.5) * 0.4), { v: new THREE.Vector3(fl.dx * 0.4, -3 - R() * 2, fl.dz * 0.4), max: 1.2, scale: 1.4 });
      tickParticles(dt);
      place(dt);
    },
    dispose() { scene.traverse(o => { if (o.geometry && o.geometry !== box) o.geometry.dispose(); }); box.dispose(); for (const k in mats) { mats[k].map?.dispose(); mats[k].dispose(); } },
  };
  for (const a of birds) { resetAn(a); if (a.state !== 'egg' && a.state !== 'swim') a.state = 'idle'; if (a.state === 'swim') { a.d = { to: [a.pos.x, a.pos.z] }; } a.dur = 0.5 + R() * 2; }
  if (opts.weather) setWeather(opts.weather, true);
  if (opts.hour != null) setHour(opts.hour); else setLight(opts.light || 'day');
  fit(); place(1);
  // the feed says what the birds do; how many live here is at the top of the page (우 12-23). Only a word from the page (it could not reach the birds) opens it
  if (opts.welcome) say(opts.welcome, true);
  return world;
}

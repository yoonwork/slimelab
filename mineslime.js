// 내가 만든 슬라임을 손으로 만지는 3D 슬라임 (2026-12-19).
// 한 장의 촘촘한 그물을 손가락 붓으로 직접 빚어요: 누르면 손가락마다 동그란 자국, 끌면 살덩이째 쭉. 모양은 그대로 남아요.
import * as T from './three.module.min.js';
import { unlock as waxAudio, crackle, dipSound } from './waxcrack-sound.js?v=dip1219';
import { crunchPieces, FILLS, CLAYS, CORES, TOPS } from './crunch-pieces.js?v=1221a';
import { SHAPES, GELS, OWN, HUE, fruit, lean, leaves } from './slang-fruits.js?v=1221d';
function hypot(x, y, z = 0) { return Math.sqrt(x * x + y * y + z * z); } // Math.hypot은 폰에서 아주 느려요(점 수만 개를 매번 재서 렉의 큰 몫이었어요, 12/20)
const query = new URLSearchParams(location.search), SLANG = query.get('toy') === 'slang', CRUNCH = SLANG || query.get('toy') === 'crunch', NOTE = SLANG ? 'slang-fill' : 'crunch-fill'; // 크런치볼: 같은 주무르기에 속 알갱이를 채워요 (12/20 사용자 '크런치볼에도 이 앱 코드를')

let recipe = { colors: ['#4f9df5'], colorStrength: 80, parts: [], finish: 'milky' };
try { const side = new URLSearchParams(location.search).has('side') && sessionStorage.getItem('mineslime-side'), r = JSON.parse(side || localStorage.getItem('clear-slime-draft')); if (r && Array.isArray(r.parts)) recipe = r; } catch {}
let MINE = []; if (CRUNCH) try { const r = JSON.parse(localStorage.getItem('crunch-mine')); if (Array.isArray(r)) MINE = r.filter(f => f && f.id && Array.isArray(f.mix) && f.mix.length && Array.isArray(f.colors) && f.colors.length && Array.isArray(f.icon)); } catch {} // 내가 만든 크런치볼
const FORMS = SLANG ? SHAPES.map(s => s[0]) : ['ball', 'heart', 'star', 'cloud', 'donut', 'pad', 'sheet'], form0 = (() => { let s = query.get('shape'); if (SLANG && !s) try { s = localStorage.getItem('slang-shape'); } catch {} return FORMS.includes(s) ? s : FORMS[0]; })();
let fill = null; if (CRUNCH) { let id = query.get('fill'); try { id ||= localStorage.getItem(NOTE); } catch {} fill = SLANG && (GELS.find(f => f.id === id) || (!id || id === 'own') && OWN(form0)) || MINE.find(f => f.id === id) || FILLS.find(f => f.id === id) || FILLS.find(f => f.id === 'taba'); recipe = { colors: fill.colors, colorStrength: 80, parts: [] }; }
const PIGMENT = ['#ef4561', '#ff963c', '#f5d842', '#56bd79', '#46a7ee', '#6663ce', '#b579e3', '#ffb3c6', '#ffcba4', '#c9b6f0', '#b5ecd4', '#fff1b8', '#bfe3ff'];
// 질감 (12/19 사용자 '버추얼보다 더 멋지게, 더 슬라임처럼'): 저장한 레시피에서 정해요
const FEELS = {
  ours:    { rich: 0.7, swirl: 1, rough: .16, coat: 1, coatRough: .05, wet: .9, sss: .12, ours: 1 }, // 원래 우리 2D 슬라임 그대로의 모습 (12/19 사용자 '원래 우리 스타일도 거기서 바꿀수 있게')
  clear:   { rich: 0.5, swirl: .62, glass: true, wet: 1 },
  milk:    { rich: 2, swirl: 0, rough: .27, coat: 1, wet: .22, sss: .2, more: 4, silk: 1 }, // 12/21 사용자 '밀크인데도 덜 진한거같아': 흰기를 더 빼고, 색소를 많이 넣을수록 더 진하게(more)
  butter:  { rich: 0.7, swirl: .26, rough: .5, coat: .35, coatRough: .45, wet: .16, sss: .26, deep: 1.25, mix: ['#fff6d8', .1] },
  cloud:   { rich: 0.5, rough: .96, coat: .02, coatRough: 1, wet: 0, sss: .3, foam: 1, deep: 1.12, mix: ['#ffffff', .3] },
  glitter: { rich: 0.6, swirl: .5, glass: true, wet: 1, glit: 1 },
  metal:   { rich: 0.7, swirl: .5, rough: .17, coat: 1, metal: .84, env: 3.1, wet: .7, sss: .09, mix: ['#ffffff', .28] },
  holo:    { rich: 0.6, swirl: .5, rough: .22, coat: 1, metal: .35, wet: .9, sss: .05, holo: 1 },
  chrome:  { rich: .2, swirl: 0, rough: .20, coat: 1, coatRough: .05, metal: .92, env: 2.3, wet: .30, sss: 0, chrome: 1 }, // 액체메탈(12/22 사용자 영상): 어두운 은색 + 빛 둘레로 번지는 무지개 띠 + 고운 별가루
  gold:    { rich: .2, swirl: 0, rough: .20, coat: 1, coatRough: .05, metal: .92, env: 2.3, wet: .30, sss: 0, chrome: 2 }, // 액체 금
  glow:    { rich: 0.8, swirl: .45, rough: .4, coat: .9, wet: .35, sss: .2, glow: 1 },
  crunch:  { rich: .5, swirl: 0, rough: .26, coat: 1, wet: .25, sss: .22 }, // 크런치볼 속살
  jelly:   { rich: .9, swirl: .3, glass: true, wet: 1, hold: 1 }, // 슬랑이 속 슬라임
  clay:    { rich: .6, swirl: 0, rough: .62, coat: .12, coatRough: .6, wet: .05, sss: .3, deep: 1.1 }, // 슬랑이 속 클레이
  aqua:    { rich: .7, swirl: 0, glass: true, wet: .7, mica: 1 }, // 슬랑이 속 물: 펄 가루가 빙글빙글
  sand:    { rich: .6, swirl: 0, rough: .5, coat: .5, wet: .1, sss: .12, glit: 1, foam: 1 },
};
// 12/21 사용자 '모래 슬라임은 없애줘, 원래 슬라임으로만': 구름·크런치 결은 안 쓰고 맑음/밀크 그대로
const knownFeel = id => Object.prototype.hasOwnProperty.call(FEELS, id);
const textures = { butter: 'butter', icing: 'butter', glitter: 'glitter' };
let feel = knownFeel(recipe.mine) && recipe.mine !== 'cloud' && recipe.mine !== 'sand' ? recipe.mine
  : recipe.look === 'glow' ? 'glow' : ['metal', 'chrome', 'gold'].includes(recipe.look) ? recipe.look
  : (Object.prototype.hasOwnProperty.call(textures, recipe.texture) && textures[recipe.texture]) || (recipe.finish === 'clear' ? 'clear' : 'milk');
if (fill) feel = knownFeel(fill.feel) ? fill.feel : 'crunch'; else if (['chrome', 'gold'].includes(query.get('feel'))) feel = query.get('feel');
let clear = !!FEELS[feel].glass;
// 파츠 그림: 앱에 있는 파츠 전부(한 장 그림에서 잘라 쓰는 기본 파츠, 칸 그림, 따로 된 그림 파일)를 비율 그대로 한 장에 모아요
async function loadArt(ids) {
  let CELL = 128; const STARTER = ['shell', 'pearl', 'star', 'glitter', 'starfish'], EXTRA = ['gem', 'cube', 'heart', 'moon', 'bead', 'lime'];
  let catalog; try { catalog = window.parent.CRAFT_PARTS; } catch {}
  if (!catalog && ids.length) await new Promise(ok => { const s = document.createElement('script'); s.src = 'craft-catalog.js'; s.onload = s.onerror = ok; document.head.append(s); });
  const items = new Map((catalog || window.CRAFT_PARTS || []).map(p => [p.id, p]));
  const unique = [...new Set(ids)].filter(id => items.has(id) || STARTER.includes(id) || EXTRA.includes(id)).slice(0, 256);
  const load = src => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
  // 기본 파츠는 칸 둘레에 빈 여백이 커서, 그림이 있는 곳만 잘라 써요
  const trim = (im, x, y, w, h) => {
    const S = 160, c = document.createElement('canvas'); c.width = c.height = S; const t = c.getContext('2d', { willReadFrequently: true }); t.drawImage(im, x, y, w, h, 0, 0, S, S);
    const d = t.getImageData(0, 0, S, S).data; let a = S, b = S, e = -1, f = -1;
    for (let i = 0; i < S * S; i++) if (d[4 * i + 3] > 60) { const u = i % S, v = i / S | 0; a = Math.min(a, u); e = Math.max(e, u); b = Math.min(b, v); f = Math.max(f, v); }
    return e < 0 ? [x, y, w, h] : [x + a / S * w, y + b / S * h, (e - a + 1) / S * w, (f - b + 1) / S * h];
  };
  const sheets = {}, sheet = src => sheets[src] ||= load(src);
  if (unique.length <= 16 && unique.some(id => /^spiky_/.test(id))) CELL = 256; /* 큰 파츠는 두 배 또렷하게 */ const columns = Math.max(1, Math.ceil(Math.sqrt(unique.length))), atlas = document.createElement('canvas'); atlas.width = atlas.height = columns * CELL;
  const g = atlas.getContext('2d'), slotOf = new Map(); g.imageSmoothingQuality = 'high';
  for (let i = 0; i < unique.length; i += 12) await Promise.all(unique.slice(i, i + 12).map(async (id, j) => {
    const slot = i + j, it = items.get(id); let im, sx = 0, sy = 0, sw, sh;
    if (it) { im = await load(it.cell === undefined ? 'parts/' + it.filename : 'cells/' + it.cell + '.webp'); if (!im) return; sw = im.naturalWidth; sh = im.naturalHeight; }
    else if (STARTER.includes(id)) { im = await sheet('slime-parts.png'); if (!im) return; sw = im.naturalWidth / 5; sh = im.naturalHeight; sx = STARTER.indexOf(id) * sw; }
    else { im = await sheet('new-slime-parts.png'); if (!im) return; const k = EXTRA.indexOf(id); sw = im.naturalWidth / 3; sh = im.naturalHeight / 2; sx = k % 3 * sw; sy = Math.floor(k / 3) * sh; }
    if (!it) [sx, sy, sw, sh] = trim(im, sx, sy, sw, sh);
    const q = (CELL - 4) / Math.max(sw, sh), w = sw * q, h = sh * q;
    g.drawImage(im, sx, sy, sw, sh, slot % columns * CELL + (CELL - w) / 2, Math.floor(slot / columns) * CELL + (CELL - h) / 2, w, h); slotOf.set(id, slot);
  }));
  return { atlas, columns, slots: ids.filter(id => slotOf.has(id)).map(id => slotOf.get(id)), fine: new Set([...slotOf].filter(([id]) => /^mini_/.test(id)).map(([, slot]) => slot)), sharp: new Map([...slotOf].filter(([id]) => /^spiky_/.test(id)).map(([id, slot]) => [slot, /_fly_/.test(id) ? .80 : /_shard_/.test(id) ? .74 : 1])), glass: new Set([...slotOf].filter(([id]) => /gem|jewel|chrome|space_|resin|pearl|gold3/.test(id)).map(([, slot]) => slot)), missing: [...new Set(ids)].filter(id => !slotOf.has(id)) };
}
const art = await loadArt(recipe.parts || []).catch(() => ({ atlas: document.createElement('canvas'), columns: 1, slots: [], missing: [] }));

const canvas = document.getElementById('stage');
const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
renderer.setClearColor(0, 0);
renderer.toneMapping = T.NeutralToneMapping;
// 12/23 갤럭시 탭 A7: 만든 투명 슬라임이 1초 1~2장, 크런치볼이 3~4장 → 안드로이드에서만 가볍게
const LITE = /Android/i.test(navigator.userAgent);
if (LITE) {
  const C = T.ShaderChunk; // 그림자 테두리에서만 부드럽게 섞고, 완전히 안이거나 밖인 곳(화면 대부분)은 네 번만 읽어요
  C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace(/(#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \)\s*vec2 texelSize = vec2\( 1\.0 \) \/ shadowMapSize;)/, `$1
    vec2 wide=2.6*texelSize;float probe=texture2DCompare(shadowMap,shadowCoord.xy+wide*vec2(-1.,-1.),shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy+wide*vec2(1.,-1.),shadowCoord.z)
      +texture2DCompare(shadowMap,shadowCoord.xy+wide*vec2(-1.,1.),shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy+wide,shadowCoord.z);
    if(probe<.5)return mix(1.,0.,shadowIntensity);if(probe>3.5)return 1.;`);
  // 반사 그림엔 밉맵이 없어 textureLod 0과 같은 값인데, 이 칩은 textureGrad가 아주 느려요
  // 은은한 주변빛은 반사 그림(아래 env)에서 뽑아 맞춘 식으로 바로 계산해요(차이 평균 2%). env 그림을 바꾸면 이 숫자도 다시 맞춰야 해요
  C.envmap_physical_pars_fragment = C.envmap_physical_pars_fragment.replace(/vec3 getIBLIrradiance\( const in vec3 normal \) \{/, `$&
    vec3 q=inverseTransformDirection(normal,viewMatrix);return PI*envMapIntensity*max(vec3(0.),vec3(.2743,.2434,.2631)+vec3(-.0034,-.0037,-.0035)*q.x+vec3(.1503,.1485,.15)*q.y-vec3(.0175,.0184,.0179)*q.z-vec3(.0114,.0121,.0116)*q.x*q.y-vec3(.0338,.0356,.0344)*q.y*q.z-vec3(.0067,.0072,.007)*q.x*q.z-vec3(.0338,.0347,.0338)*(q.x*q.x-q.y*q.y));`);
  C.lights_fragment_begin = C.lights_fragment_begin.replace(/(#pragma unroll_loop_start\n\s*for \( int i = 0; i < NUM_DIR_LIGHTS[\s\S]*?)RE_Direct\(/, '$1if(directLight.color.r>0.)RE_Direct(');
  C.cube_uv_reflection_fragment = C.cube_uv_reflection_fragment.replace('texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) )', 'textureLod( envMap, uv, 0. )')
    .replace(/float mipF = fract\( mip \);/, 'float nearMip=floor(mip+.5);return vec4(bilinearCubeUV(envMap,sampleDir,nearMip),1.);float mipF = fract( mip );');
}
const scene = new T.Scene(), camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 30);
camera.position.z = 12;
{
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 256); sky.addColorStop(0, '#b4acb1'); sky.addColorStop(.5, '#837a80'); sky.addColorStop(1, '#5f555b');
  g.fillStyle = sky; g.fillRect(0, 0, 512, 256);
  g.filter = 'blur(3px)'; g.fillStyle = '#fff'; g.fillRect(408, 44, 62, 34); g.fillRect(318, 62, 12, 46); g.fillRect(90, 40, 80, 50);
  const env = new T.CanvasTexture(c); env.colorSpace = T.SRGBColorSpace; env.mapping = T.EquirectangularReflectionMapping;
  const p = new T.PMREMGenerator(renderer); scene.environment = p.fromEquirectangular(env).texture; p.dispose(); env.dispose();
  scene.environmentIntensity = 1.25;
}
const sky = new T.HemisphereLight(0xffffff, 0xffe6ee, 1.15); sky.layers.enable(1); scene.add(sky); // 투명한 속에 비치는 알갱이도 같은 빛을 받아요
const key = new T.DirectionalLight(0xfffaf4, 2.3);
key.position.set(-4.5, 6, 5.5); key.castShadow = false; /* 12/21: 탁자 그림자는 drop 빛이 만들어요 */
Object.assign(key.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: .1, far: 20 });
key.shadow.mapSize.set(512, 512); key.shadow.bias = -.0012; key.shadow.normalBias = .11; key.shadow.radius = 5; key.layers.enable(1);
scene.add(key);

// ── 색: 고른 색이 물결로 섞여요
const strength = T.MathUtils.clamp((recipe.colorStrength ?? 75) / 100, 0, 1), white = new T.Color('#fff');
const colors = (Array.isArray(recipe.colors) ? recipe.colors : []).map(c => PIGMENT[c] || c).filter(c => /^#[a-f\d]{6}$/i.test(c))
  .map(c => new T.Color(c).lerp(white, Math.max(0, .7 - strength) * .7));
if (!colors.length) colors.push(new T.Color(clear ? '#cfeaf7' : '#fff6f3'));
const behind = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: CRUNCH ? 4 : 0 }), glassU = { back: { value: behind.texture }, res: { value: new T.Vector2(1, 1) }, bend: { value: .1 } };
let molded = new Float32Array(0), H0 = molded, snug = molded, shaped = false; const tugged = [0, 0, 0], MID = 24; // molded = 늘려 놓은 모양, H0 = 처음 모양의 방향
const coreU = { sunk: { value: 0 }, firm: { value: 0 }, thin: { value: 0 }, hollow: { value: 0 }, cut: { value: 99 } };
const feelU = { wet: { value: 1 }, sss: { value: 0 }, foam: { value: 0 }, glit: { value: 0 }, holo: { value: 0 }, chrome: { value: 0 }, tone: { value: 0 }, glow: { value: 0 }, swirl: { value: 0 }, ours: { value: 0 }, rich: { value: 0 }, mica: { value: 0 }, hold: { value: 0 }, silk: { value: 0 } }, tideU = { tide: { value: 0 } }, towU = { pulled: { value: 0 }, taut: { value: 1 }, across: { value: new T.Vector3(0, 1, 0) }, fibre: { value: null } }; // pulled: 두 손으로 늘여 둔 정도(0이면 결 계산을 통째로 건너뛰어요), taut: 팽팽한 정도, across: 결을 가로지르는 방향, fibre: 결 무늬
{ // 결 무늬는 켤 때 한 번만 구워 둬요(화면 점마다 다시 계산하지 않아 폰이 편해요). 초록 = 밝고 어두운 결, 파랑 = 옆으로 기운 정도. 가로 2.4 × 세로 4만큼마다 이어져요
  const W = 512, H = 64, tall = new Float32Array(W * H), px = new Uint8Array(4 * W * H), wrap = (x, n) => (x % n + n) % n;
  const cell = (x, y, X, Y, q) => { const s = Math.sin((wrap(x, X) * 127.1 + wrap(y, Y) * 311.7 + q * 74.7)) * 43758.5453; return s - Math.floor(s); };
  const soft = (x, y, X, Y, q) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, e = u * u * (3 - 2 * u), f = v * v * (3 - 2 * v); return (cell(i, j, X, Y, q) * (1 - e) + cell(i + 1, j, X, Y, q) * e) * (1 - f) + (cell(i, j + 1, X, Y, q) * (1 - e) + cell(i + 1, j + 1, X, Y, q) * e) * f; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = x / W, v = y / H, w = soft(5 * u, 6 * v, 5, 6, 1), w2 = soft(9 * u + .8 * w, 7 * v, 9, 7, 6), a = soft(16 * u + 1.9 * w + 1.1 * w2, 7 * v, 16, 7, 2), b = soft(34 * u + 2.6 * w + 1.6 * w2, 11 * v, 34, 11, 3), o = y * W + x, on = soft(10 * u + 1.7 * w, 13 * v, 10, 13, 5), lit = .10 + 1.08 * on * on * (3 - 2 * on); tall[o] = (.054 * a + .0085 * b) * lit; px[4 * o + 1] = 255 * (.5 + (.76 * a + .24 * b - .5) * (.35 + .75 * on)); } /* 12/25 뮤즈 '긴 줄무늬': 간격은 들쭉날쭉, 줄은 중간중간 살 속으로 사라져요 */
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = y * W; px[4 * (o + x) + 2] = Math.max(0, Math.min(255, 127.5 + 255 / 2.4 * (tall[o + (x + 1) % W] - tall[o + (x + W - 1) % W]) * W / 4.8)); px[4 * (o + x) + 3] = 255; }
  const t = towU.fibre.value = new T.DataTexture(px, W, H); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
}
// 원래 우리 2D 슬라임의 물결(12/19 사용자 '원래 우리 슬라임이랑 살짝 믹싱'): 같은 젤 그림을 겉면에 붙여 색이 결을 따라 섞이고 물기가 번쩍여요. 늘리면 결도 같이 늘어나요
const inkMap = new T.DataTexture(new Uint8Array(256 * 4), 256, 1), gelMap = new T.DataTexture(new Uint8Array([184, 184, 184, 255]), 1, 1), mixU = { ink: { value: inkMap }, gel: { value: gelMap }, lay: { value: .3 }, blended: { value: new T.DataTexture(new Uint8Array(256 * 4), 256, 1) } };
{ const m = mixU.blended.value; m.colorSpace = T.SRGBColorSpace; m.minFilter = m.magFilter = T.LinearFilter; }
inkMap.colorSpace = T.SRGBColorSpace; inkMap.minFilter = inkMap.magFilter = T.LinearFilter; gelMap.needsUpdate = true;
new T.TextureLoader().load('gel-surface-v2.jpg', t => { t.wrapS = t.wrapT = T.MirroredRepeatWrapping; t.anisotropy = 4; mixU.gel.value = t; dirty = true; wake(); });
const NOISE = `
  vec3 deepen(vec3 c,float g){float mx=max(c.r,max(c.g,c.b)),mn=max(.0001,min(c.r,min(c.g,c.b)));mx=max(mx,mn);return clamp(mx-(mx-c)*(mx-pow(mn,g))/max(mx-mn,.001),0.,1.2);} // 색조는 그대로, 흰기만 빼서 진하게(파랑이 보라로 틀어지지 않아요)
  vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
  float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(h3(i).x,h3(i+vec3(1,0,0)).x,f.x),mix(h3(i+vec3(0,1,0)).x,h3(i+vec3(1,1,0)).x,f.x),f.y),mix(mix(h3(i+vec3(0,0,1)).x,h3(i+vec3(1,0,1)).x,f.x),mix(h3(i+vec3(0,1,1)).x,h3(i+vec3(1,1,1)).x,f.x),f.y),f.z);}`;
// 안드로이드: 결 무늬(vn)를 점마다 새로 계산하지 않고, 같은 값을 32칸 표에 미리 적어 두고 읽어요(약 8배 싸요)
const vnMap = { value: null };
if (LITE) {
  const S = 32, D8 = new Uint8Array(S * S * S), fr = v => v - Math.floor(v);
  for (let z = 0; z < S; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const at = v => v < 16 ? v : v - 32; let a = fr(at(x) * .1031), b = fr(at(y) * .1030), c = fr(at(z) * .0973); const d = a * (b + 33.33) + b * (a + 33.33) + c * (c + 33.33); a += d; b += d; c += d; D8[(z * S + y) * S + x] = Math.round(255 * fr((a + b) * c));
  }
  const t = new T.Data3DTexture(D8, S, S, S); t.format = T.RedFormat; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; vnMap.value = t;
}
function lighter(sh, glass) {
  if (!LITE) return; sh.uniforms.vnMap = vnMap; let f = sh.fragmentShader, i = f.indexOf('float vn(vec3 p){'), j = f.indexOf('f.z);}', i);
  if (i >= 0 && j > 0) f = f.slice(0, i) + 'uniform sampler3D vnMap;float vn(vec3 p){vec3 i=floor(p),f=p-i;return textureLod(vnMap,(i+f*f*(3.-2.*f)+.5)/32.,0.).r;}' + f.slice(j + 6);
  // 그림자를 만드는 빛(drop)은 밝기가 0이라 겉면에는 안 보여요 → 겉면에서는 그림자 읽기를 빼요
  f = '#undef USE_SHADOWMAP\n' + f;
  if (glass) f = f.replace('#include <lights_fragment_maps>', 'radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness);clearcoatRadiance+=radiance;iblIrradiance+=vec3(.8);'); // 거칠기가 거의 같은 두 겹 반사는 한 번만
  else if (feelU.silk.value || feelU.glow.value || feelU.chrome.value) f = f.replace('#include <lights_fragment_maps>', 'iblIrradiance+=getIBLIrradiance(geometryNormal);radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness);clearcoatRadiance+=radiance;'); // 빛을 거의 직접 칠하는 느낌들
  f = f.replace(/float fur=[^;]*;/, 'float fur=0.;'); // 밀크 털결은 밝기 1~2%라 안 보여요
  sh.fragmentShader = f;
}
// 비즈: 겉면에 안 보이는 그림자 읽기를 빼고, 코팅이 있으면 아래 겹 반사(아주 옅어요)는 코팅 반사를 같이 써요
const lightened = new WeakSet();
function lightGrain(m) {
  if (!LITE || lightened.has(m) || !m.isMeshStandardMaterial) return m; lightened.add(m);
  const was = m.onBeforeCompile, key = m.customProgramCacheKey.call(m), once = m.clearcoat > .3 && !(m.metalness > .1);
  m.onBeforeCompile = function (sh, r) {
    was.call(this, sh, r);
    if (once) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_maps>', 'iblIrradiance+=getIBLIrradiance(geometryNormal);clearcoatRadiance+=getIBLRadiance(geometryViewDir,geometryClearcoatNormal,material.clearcoatRoughness);radiance+=clearcoatRadiance;');
    sh.fragmentShader = '#undef USE_SHADOWMAP\n' + sh.fragmentShader;
  };
  m.customProgramCacheKey = () => key + '|가볍게' + once; m.needsUpdate = true; return m;
}
// 지금 느낌에서 0인 효과는 상수로 바꿔서 계산식에서 통째로 빠지게 해요(안드로이드만)
const offFeels = () => LITE ? Object.keys(feelU).filter(k => k !== 'wet' && !feelU[k].value) : [];
// 12/24 사용자 '최고로 슬라임 만지는 거 ㄹㅇ 진짜같이': 진짜 슬라임 영상에서 본 빛. 작고 또렷한 하얀 창문이 겉면을 따라 휘고, 굴곡마다 하나씩 다시 비쳐요
const LAMPS = `
  float haze=0.,fine=1.; // 늘어난 살 위에서는 빛 가장자리를 세모마다 다르게 번지게 하지 않아요 → 빛줄기가 바느질 자국처럼 끊기지 않고 매끈하게 이어져요
  float lamp(vec3 r,vec3 w,vec3 u,vec3 v,vec2 h,float soft){float d=dot(r,w);vec2 q=vec2(dot(r,u),dot(r,v))/max(d,.1);float c=min(.085,.92*min(h.x,h.y));vec2 k=abs(q)-h+c;
    float s=length(max(k,0.))+min(max(k.x,k.y),0.)-c,e=max(soft+haze,fine*.8*fwidth(s));return d>.1?1.-smoothstep(-e,e,s):0.;}
  float lamps(vec3 n,float open){vec3 r=vec3(2.*n.z*n.xy,2.*n.z*n.z-1.);
    return .92*lamp(r,vec3(-.501,.622,.602),vec3(.705,-.109,.701),vec3(.501,.776,-.384),vec2(.245,.140),.050)
      +.26*open*open*open*lamp(r,vec3(.741,.200,.641),vec3(.636,.098,-.766),vec3(-.216,.975,-.055),vec2(.05,.28),.07)
      +.46*lamp(r,vec3(-.105,.700,.706),vec3(.989,.0,.147),vec3(-.103,.714,-.692),vec2(.055,.105),.05)
      +.10*lamp(r,vec3(-.199,-.777,.597),vec3(.932,.038,.360),vec3(-.302,.629,.717),vec2(.60,.06),.22);}`;
// 12/25 사용자 사진 '좀 이상하다': 살이 접힌 모서리에서 빛이 구긴 비닐처럼 조각났어요. 진짜 슬라임은 겉이 스스로 당겨서 접힌 모서리도 도톰하고 둥글어요.
// 겉면 방향을 작은 그림(CALM 줄)으로 찍어 번지게 하고, 방향이 제각각인 자리에서만 그걸로 빛을 비춰요. 매끈한 자리는 하나도 안 바뀌어요
const CALM = LITE ? 300 : 480, calmTo = [0, 1, 2].map(i => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: !i })), calmU = { calm: { value: calmTo[2].texture }, calmOn: { value: 0 } };
const wayMat = new T.ShaderMaterial({ vertexShader: 'varying vec3 way;void main(){way=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 way;void main(){gl_FragColor=vec4(normalize(way),1.);}' });
const calmMat = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { from: { value: null }, go: { value: new T.Vector2() } }, vertexShader: 'varying vec2 at;void main(){at=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: 'varying vec2 at;uniform sampler2D from;uniform vec2 go;void main(){vec4 sum=vec4(0.);float all=0.;for(int i=-5;i<=5;i++){float t=float(i)/5.,w=exp(-t*t*3.1);sum+=w*texture2D(from,at+go*t);all+=w;}gl_FragColor=sum/all;}' });
const calmScene = new T.Scene(), calmQuad = new T.Mesh(new T.PlaneGeometry(2, 2), calmMat); calmQuad.frustumCulled = false; calmScene.add(calmQuad);
let calmOk; // 이 그림을 못 찍는 옛 기기에서는 쓰지 않아요
function castCalm() {
  calmOk ??= renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  const can = calmOk && !!mesh && !wax && !gum && shape !== 'sheet', on = can && (bent || dirty || calmU.calmOn.value > 0), film = can && filmDue && seats.length > 0; calmU.calmOn.value = on ? 1 : 0; if (!can) filmU.filmOn.value = 0; if (!on && !film) return; filmDue = false; filmU.filmOn.value = 1;
  mesh.layers.enable(4); camera.layers.set(4); scene.overrideMaterial = wayMat; renderer.setRenderTarget(calmTo[0]); renderer.clear(); renderer.render(scene, camera); scene.overrideMaterial = null; camera.layers.set(0);
  for (let i = 0; i < 2; i++) { calmMat.uniforms.from.value = calmTo[i].texture; calmMat.uniforms.go.value.set(i ? 0 : CALM_R / (2 * halfW), i ? CALM_R / (2 * halfH) : 0); renderer.setRenderTarget(calmTo[i + 1]); renderer.render(calmScene, camera); }
  renderer.setRenderTarget(null);
}
const CALM_R = .085; // 번지는 반지름(살 크기 기준)
function dressSkin(m, glass) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, feelU, tideU, towU, coreU, mixU, calmU, glass ? glassU : {});
    sh.vertexShader = 'uniform float sunk,firm,thin;attribute vec3 rest;attribute vec3 home;attribute float grow,stir;attribute vec4 lane;varying vec3 vHome;varying float vGrow,vStir;varying vec4 vLane;varying vec2 vAt;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvAt=gl_Position.xy/gl_Position.w*.5+.5;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHome=home;vGrow=grow;vStir=stir;vLane=lane;transformed-=mix(objectNormal,rest,firm)*(sunk/mix(1.,pow(max(1.,grow),2.),thin))*mix(clamp(1.-3.*(1.-color.y),.1,1.),1.,firm);');
    sh.fragmentShader = 'uniform float cut,hollow,pulled,taut;uniform vec3 across;uniform sampler2D fibre;varying vec3 vHome;varying float vGrow,vStir;varying vec4 vLane;varying vec2 vAt;uniform sampler2D calm;uniform float calmOn;uniform sampler2D blended;uniform float wet,sss,foam,glit,holo,chrome,tone,glow,swirl,ours,rich,lay,mica,hold,silk,tide;uniform sampler2D ink,gel;\n' + (glass ? 'uniform sampler2D back;uniform vec2 res;uniform float bend;\n' : '') + NOISE + LAMPS + '\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `
        if(hollow>.5||vHome.y>cut)discard;
        vec2 fold=vHome.xy*(1.45-.35*vHome.z)*lay+vec2(.5,.47);float pinch=smoothstep(.0035,.012,max(length(dFdx(fold)),length(dFdy(fold)))),strand=mix(texture2D(gel,fold,.6).g,.74,pinch),soft=texture2D(gel,fold,3.5).g;
        float dyePhase=.5+.5*sin(2.9*vHome.y+1.5*vHome.x+1.6*sin(1.6*vHome.z+1.3*vHome.x)+2.4*(vn(vHome*1.5+3.)-.5)+3.6*(soft-.74)+1.1*(strand-.74)+1.5*vStir*(vn(vHome*3.1+7.)-.5));
        vec3 dye=texture2D(ink,vec2(dyePhase*.992+.004,.5)).rgb;
        // 주무른 만큼 두 색이 섞여요. 물감처럼 새 색이 돌지만 결 사이사이에 원래 색이 남아요 (12/20 사용자 '섞이기도 해?' → 반쯤만)
        {vec3 q=vHome*vec3(2.1,4.6,2.1);q+=1.3*vn(vHome*2.3+1.7);float vein=smoothstep(.30,.66,vn(q)*.72+.28*strand);dye=mix(dye,texture2D(blended,vec2(dyePhase*.992+.004,.5)).rgb,min(1.,1.25*vStir)*mix(.22,.94,vein));}
        dye=deepen(dye,1.+.45*rich)*(1.-.06*min(rich,1.)); // 색이 뿌옇지 않고 진하게 (12/20 사용자 '우리껀 색이 연한가')
        dye=${glass ? 'pow(max(dye,vec3(.02)),vec3(vColor.x))' : 'deepen(dye,vColor.x)*(1.-.3*(vColor.x-1.))'}*vColor.y;dye+=(1.-dye)*vColor.z*(1.-.85*silk);
        dye*=1.+swirl*(.9*min(0.,strand-.70)+.25*(soft-.74));
        if(ours>.5){dye=mix(vec3(dot(dye,vec3(.3,.5,.2))),dye,1.22);dye=max(dye,vec3(.02))*(.66+.56*smoothstep(.45,.84,strand));}
        // 12/25 사용자 '비누같이 늘어지네, 진짜 클레이 늘어지는 거 배워서': 당긴 쪽으로 실처럼 결이 서고(살에 붙어 같이 길어져요), 얇아진 데는 빛이 비쳐요
        float pullA=0.,web=0.,fib=.5,ribV=0.;
        if(pulled>.001){pullA=taut*smoothstep(.06,1.45,vLane.z);web=mix(.35,1.,taut)*smoothstep(.22,2.5,vLane.z)*(1.-.8*smoothstep(.50,.98,vLane.w));
          vec2 fb=texture2D(fibre,vLane.xy*vec2(.41667,.25)+.5).gb;fib=fb.x;ribV=pullA*mix(1.,2.1,smoothstep(0.,2.6,vLane.z))*1.7*(fb.y-.498); // 옆으로 오므라든 만큼 결도 가팔라져요
          dye*=1.+.20*pullA*(fib-.5);float hi=max(dye.r,max(dye.g,dye.b)),lo=min(dye.r,min(dye.g,dye.b)),e1=1.-.38*web*smoothstep(.03,.30,hi);vec3 hue=(dye-lo)/max(.001,hi-lo);hi=pow(max(hi,.02),e1);lo=pow(max(lo,.02),e1);dye=lo+hue*(hi-lo);} // 얇은 막은 빛이 덜 걸러져서 같은 빛깔 그대로 환해져요(뿌옇게 X, 보랏빛 X)
        diffuseColor.rgb*=dye;`)
      .replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
        if(calmOn>.5){vec4 sm=texture2D(calm,vAt);float sl=length(sm.xyz);if(sl>.02)normal=normalize(mix(normal,sm.xyz/sl,max(smoothstep(.035,.14,1.-sl/max(sm.a,1e-4)),smoothstep(1.12,1.7,vGrow)*(1.-taut))));} // 접혀서 방향이 제각각인 자리만
        if(normal.z<.16)normal=normalize(vec3(normal.xy,.16));clearcoatNormal=normal; // 테두리에서 뒤로 넘어간 기울기 때문에 생기는 자글거림 없애기
        if(ribV!=0.){normal=normalize(normal-ribV*(across-normal*dot(normal,across)));if(normal.z<.12)normal=normalize(vec3(normal.xy,.12));clearcoatNormal=normal;} // 결의 오르내림(세모마다 끊기지 않게 살의 자리로 바로 재요)
        // 늘어난 자리는 매끈하게(12/19 사용자 '폴리곤이 깨지는 느낌'). 구름은 포슬포슬한 거품 결
        float rough=0.;
        
        if(foam>.5)rough+=(.0032*vn(vHome*26.)+.0012*vn(vHome*61.))*(1.-smoothstep(1.15,1.9,vGrow));/* 12/21 사용자 '이 모래 같은 슬라임은 뭐니': 구름 결을 아주 곱고 보송하게(오돌토돌 모래 X) */
        if(rough>0.){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
          normal=normalize(abs(det)*normal-sign(det)*(dFdx(rough)*r1+dFdy(rough)*r2));clearcoatNormal=normalize(mix(clearcoatNormal,normal,.7));}`)
      .replace('#include <opaque_fragment>', `
        vec3 nv=normalize(normal);float edgeG=1.-clamp(nv.z,0.,1.);` + (glass ? `
        vec2 guv=gl_FragCoord.xy/res,push=-nv.xy*bend*(.4+.75*edgeG)*vec2(res.y/res.x,1.);
        vec3 seen=vec3(texture2D(back,clamp(guv+push*.96,.002,.998)).r,texture2D(back,clamp(guv+push,.002,.998)).g,texture2D(back,clamp(guv+push*1.04,.002,.998)).b);
        vec3 shine=totalSpecular+(clearcoatSpecularDirect+clearcoatSpecularIndirect)*material.clearcoat;
        float bare=1.;vec3 veil=dye;if(mica>.5||hold>.5){bare=smoothstep(.50,.86,min(seen.r,min(seen.g,seen.b)));veil=mix(mix(vec3(1.),dye,.16)*1.1,dye,bare);} // 속에 든 알갱이는 제 색이 보이게
        outgoingLight=seen*veil+shine*1.2+totalDiffuse*.07;
        if(mica>.5){ // 물속 펄 가루: 비단결처럼 휘도는 빛줄기
          vec3 q=vec3(gl_FragCoord.xy/res.y*5.4,tide*.22);vec2 curl=vec2(vn(q+3.),vn(q+vec3(7.,2.,1.)))-.5;q.xy+=2.3*curl+.5*vec2(sin(tide*.31),cos(tide*.27));vec2 curl2=vec2(vn(q*1.9+5.),vn(q*1.9+11.))-.5;
          float silk=vn(vec3(q.xy*vec2(1.6,5.2)+3.*curl2,tide*.3)),band=smoothstep(.42,.86,silk),dust=smoothstep(.80,.98,h3(floor(vec3(gl_FragCoord.xy*.5,tide*3.))).x)*band;
          float clean=mix(.22,1.,bare);outgoingLight=mix(outgoingLight,dye*.80+.16,(.12+.30*edgeG)*clean);outgoingLight+=clean*(mix(dye,vec3(1.),.45)*.30*band+.20*dust)*(1.-.5*edgeG);}` : `
        if(ours>.5){float lit=clamp(dot(outgoingLight,vec3(.333))/max(.02,dot(dye,vec3(.333))),0.,1.4);outgoingLight=dye*(.34+.68*lit)+max(vec3(0.),outgoingLight-dye)*.35;outgoingLight+=dye*edgeG*edgeG*.35;}
        else if(silk>.5){ // 비단결: 접힌 데는 속까지 진하고, 솟은 데는 하얘지지 않고 같은 색으로 환하게 빛나요. 경계에는 보송한 결 (12/21 사용자 초록 슬라임 사진)
          dye=mix(vec3(dot(dye,vec3(.4,.4,.2))),dye,smoothstep(.07,.16,max(dye.r,max(dye.g,dye.b)))); // 검정은 남색이 아니라 검정
          float top=max(dye.r,max(dye.g,dye.b)),sat=(top-min(dye.r,min(dye.g,dye.b)))/max(.05,top);
          float wrap=.5+.5*dot(nv,normalize(vec3(-.42,.58,.70))),face=max(0.,dot(normalize(vec3(nv.xy*1.35,nv.z)),normalize(vec3(-.50,.52,.69)))),l=.42*wrap*wrap+.58*face*sqrt(face);l=mix(l,.36+.64*l,web); // 속까지 스민 넓은 빛 + 겉면에 닿은 빛. 얇은 막은 뒤에서 빛이 비쳐요
          vec3 low=deepen(dye,1.75)*mix(.80,.55,sat),high=dye*1.17+.10*top*sat*(1.-dye);
          vec3 c=mix(low,dye,smoothstep(.0,.55,l));c=mix(c,high,smoothstep(.52,.98,l));
          c+=dye*.42*pow(edgeG,1.4)*(.5+.5*dot(normalize(nv.xy+vec2(1e-4)),vec2(.59,-.807))); // 속을 지나온 빛이 반대쪽 끝에서 새어 나와요
          c=mix(c,vec3(top)*mix(vec3(1.),dye/top,.45),.26*pow(edgeG,3.)*smoothstep(-.1,.8,nv.y)); // 비스듬한 물기
          outgoingLight=c;}
        else if(sss>.1){float lit=dot(outgoingLight,vec3(.333))/max(.02,dot(dye,vec3(.333)));outgoingLight=mix(deepen(dye,1.7)*.70,outgoingLight,smoothstep(.30,.95,lit));} // 그늘은 회색이 아니라 같은 색이 진해져요
        if(silk<.5)outgoingLight+=dye*sss*(.32+.9*edgeG*edgeG); // 속으로 빛이 스며요
        if(holo>.5){vec3 bow=.5+.5*cos(6.283*(dot(nv,vec3(.55,.8,.35))*1.25+vn(vHome*2.1)*.55+vec3(0.,.33,.67)));outgoingLight=outgoingLight*.62+mix(vec3(dot(bow,vec3(.333))),bow,.8)*mix(vec3(1.),dye,.35)*.52;}
        if(chrome>.5){ // 액체메탈: 별가루(회절 가루)는 빛이 되비치는 자리에서 벗어난 각도만큼 색이 갈라져요 → 하얀 빛, 파랑, 초록, 노랑, 빨강, 어두운 은색
          vec3 tint=dye/max(.25,max(dye.r,max(dye.g,dye.b))),steel=mix(chrome>1.5?vec3(1.12,.76,.28):vec3(.90,.885,.875),tint*(chrome>1.5?vec3(1.05,.88,.62):vec3(1.)),tone);float e=dot(outgoingLight,vec3(.333));
          vec3 rf=vec3(2.*nv.z*nv.xy,2.*nv.z*nv.z-1.);float run=vn(vHome*vec3(3.2,1.3,3.2)+2.),sheen=.5+.5*sin(6.5*rf.y+2.4*rf.x+3.4*run);
          float m=.10+.40*smoothstep(-.30,1.05,rf.y*.62+rf.z*.55)+.20*smoothstep(.40,.95,sheen)-.10*edgeG;
          vec3 cell=floor(vHome*150.),g1=h3(cell),g2=h3(floor(vHome*64.)+5.);vec3 bow=vec3(0.);float core=0.;
          for(int q=0;q<3;q++){vec3 L=q==0?vec3(-.40,.50,.77):q==1?vec3(.56,-.30,.77):vec3(.38,.74,.55);float w0=q==0?1.:q==1?.55:.45;
            vec2 o=nv.xy-normalize(L).xy,ld=q==0?vec2(.80,.60):q==1?vec2(.62,.78):vec2(.94,-.34);float d=1.22*length(vec2(dot(o,ld)*.40,dot(o,vec2(-ld.y,ld.x))))+.26*(run-.5)*smoothstep(.02,.3,length(o))+.035*(g1.x-.5)+2.*step(nv.z,.02);/* 길쭉한 조명이 비친 자리 → 무지개가 띠로 흘러요 */core+=w0*exp(-d*d/.016);
            float u=(d-.17)/.30;if(u>0.&&u<1.){float h=.72*(1.-pow(u,.82));vec3 c=.5+.5*cos(6.283*(h+vec3(0.,.67,.33)));c=pow(c,vec3(1.25))*vec3(1.22,.86,1.20);bow+=w0*c*pow(sin(3.1416*u),.7);}
            float v2=(d-.66)/.22;if(v2>0.&&v2<1.){vec3 c=.5+.5*cos(6.283*(.72*(1.-v2)+vec3(0.,.67,.33)));bow+=.16*w0*c*vec3(1.1,.8,1.1)*sin(3.1416*v2);}} // 아주 옅은 둘째 띠
          float grain=.62+.76*g1.y;if(chrome>1.5){float gm=m+.26*min(e,1.3);steel=mix(vec3(.50,.23,.035),vec3(1.30,.86,.26),smoothstep(.10,.62,gm));steel=mix(steel,steel*(.55+.9*tint),tone);m=m*1.15+.16;bow*=.62;} // 금: 그늘은 밤색, 밝은 데는 진한 노랑
          outgoingLight=steel*(m+.30*min(e,1.3))*(1.-.45*min(1.,max(bow.r,max(bow.g,bow.b))))+bow*(chrome>1.5?vec3(.80,.38,.26):vec3(.78))*grain+(chrome>1.5?vec3(1.,.90,.62):vec3(1.,.99,.97))*min(1.,core)*.62*(.8+.4*g1.z);
          float star=step(.955,g2.x)*pow(max(0.,dot(normalize(nv+(g2-.5)*1.3),normalize(vec3(-.35,.5,.8)))),22.);outgoingLight+=mix(vec3(1.),bow,.4)*star*1.5;}
        if(glow>.5)outgoingLight=pow(dye,vec3(1.2))*(.80+.28*(1.-edgeG))+dye*edgeG*edgeG*.7+outgoingLight*.2;`) + `
        if(glit>.5){ // 반짝이 두 겹: 큰 조각은 드문드문, 작은 가루는 촘촘히. 기울기가 바뀌면 다른 조각이 반짝여요
          for(int q=0;q<2;q++){float f=q==0?17.:34.;vec3 p=vHome*f+float(q)*9.,c=floor(p),r=h3(c),o=fract(p)-.25-.5*h3(c+7.);float d=length(o);
            float on=step(q==0?.52:.45,r.x)*(1.-smoothstep(.20,.27,d));vec3 face=normalize(nv+(h3(c+3.)-.5)*1.5);float flash=pow(max(0.,dot(face,normalize(vec3(-.35,.5,.8)))),q==0?18.:10.);
            vec3 bow=.62+.38*cos(6.283*(r.y+vec3(0.,.33,.67)));outgoingLight=mix(outgoingLight,bow*(.5+2.2*flash),on*(.35+.6*flash));}}
        // 젖은 듯 또렷한 창문 빛: 겉면이 휘면 같이 휘어요
        vec2 w=nv.xy-vec2(-.43,.50);w=vec2(w.x*.82+w.y*.57,w.y*.82-w.x*.57);
        float pane=(1.-smoothstep(.15,.21,abs(w.x)))*(1.-smoothstep(.055,.10,abs(w.y))),lowR=dot(nv.xy,vec2(.55,-.835)),cres=smoothstep(.70,.86,lowR)*(1.-smoothstep(.88,.97,lowR));
        ${glass ? '' : 'if(silk<.5)outgoingLight+=wet*(pane*.72+cres*.20);'}
        ${glass ? '' : 'if(silk>.5)'}{vec3 at=vHome*2.4;vec2 wave=vec2(vn(at+11.),vn(at+27.))-.5;float dent=${glass ? 'smoothstep(.80,.97,vColor.y)' : '1.-smoothstep(1.03,1.30,vColor.x)'}; // 오목한 데는 빛이 거의 안 닿아요
          wave+=.22*(vec2(vn(at*2.7+3.),vn(at*2.7+41.))-.5);vec3 sn=normalize(vec3(nv.xy+(.055+.16*vStir)*wave,nv.z)),sr=vec3(2.*sn.z*sn.xy,2.*sn.z*sn.z-1.);
          {float k=pulled>.001?smoothstep(.01,.25,vLane.z):0.;haze=.05*k;fine=1.-k;}float s=min(1.,lamps(sn,dent*(1.-.45*smoothstep(.1,.6,pulled))*(1.-.9*smoothstep(.01,.30,pulled>.001?vLane.z:0.)))*mix(.22,1.,dent)),halo=pow(max(0.,dot(sr,vec3(-.501,.622,.602))),9.)*.20+pow(max(0.,dot(sr,vec3(.741,.200,.641))),14.)*.09;
          outgoingLight+=(vec3(1.02)-outgoingLight)*halo*mix(.5,1.,dent);outgoingLight=mix(outgoingLight,vec3(1.03+.72*s*s),s);} // 살결이 아주 조금 울렁여서 빛이 반듯하지 않아요
        if(ours>.5)outgoingLight=mix(outgoingLight,vec3(1.05),smoothstep(.80,.97,strand)*(1.-.5*edgeG)*smoothstep(.55,.95,vColor.y));
        else outgoingLight=mix(outgoingLight,vec3(1.04),swirl*(.8*smoothstep(.84,1.,strand)+.2*smoothstep(.76,.88,strand))*(1.-.55*edgeG)*smoothstep(.62,.98,vColor.y)); // 물기가 결을 따라 번쩍
        #include <opaque_fragment>`);
    lighter(sh, glass); const off = offFeels(); if (off.length) sh.fragmentShader = sh.fragmentShader.replace(/uniform float wet,[a-z,]+;/, d => 'uniform float ' + d.slice(14, -1).split(',').filter(k => !off.includes(k)).join(',') + ';const float ' + off.map(k => k + '=0.').join(',') + ';');
  };
  m.customProgramCacheKey = () => (glass ? 'mine-glass' : 'mine-body') + offFeels().join(); return m;
}
const milkSkin = dressSkin(new T.MeshPhysicalMaterial({ vertexColors: true }), false);
// 투명: 뒤에 있는 것(바닥 무늬·뒤쪽 파츠)을 따로 한 장 그려 두고, 슬라임 겉면의 기울기만큼 휘어서 비춰요
const glassSkin = dressSkin(new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .08, clearcoat: 1, clearcoatRoughness: .03 }), true);
function dressFeel() {
  const f = FEELS[feel]; clear = !!f.glass; for (const k in feelU) feelU[k].value = f[k] || 0; feelU.tone.value = f.chrome && Array.isArray(recipe.colors) && recipe.colors.length ? (f.chrome > 1 ? .28 : .5) : 0; if (f.more) feelU.rich.value += f.more * Math.max(0, strength - .7);
  if (!clear) { milkSkin.roughness = f.rough; milkSkin.clearcoat = f.coat; milkSkin.clearcoatRoughness = f.coatRough ?? .1; milkSkin.metalness = f.metal || 0; scene.environmentIntensity = f.env || 1.25; }
  if (LITE) for (const m of [glassSkin, milkSkin]) { const k = offFeels().join(); if (m.userData.off !== k) { m.userData.off = k; m.needsUpdate = true; } }
  const main = canvas.parentElement; main.style.background = f.glow ? `radial-gradient(circle at 50% 46%, #${colors[0].getHexString()}66 0%, #2b1d47 46%, #170f2b 100%)` : '';
}
let skin = clear ? glassSkin : milkSkin;

// ── 왁스 코팅 (12/19 사용자 '왁뿌볼이랑 말랑볼이랑 합치고 싶어'): 슬라임 겉에 얇은 왁스가 한 겹. 누른 자리부터 조각나고, 당기면 조각 사이가 벌어져 속 슬라임이 보여요
// W 깨진 정도, G 늘어난 정도. 조각 무늬는 처음 모양(base) 자리로 정해서 슬라임을 따라다녀요
let wax = false, W, G, L0, waxMesh = null;
const waxSkin = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .46, clearcoat: .45, clearcoatRoughness: .3, transparent: true });
const pourU = { pour: { value: -99 } };
waxSkin.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, pourU);
  sh.vertexShader = 'varying vec3 vAt;attribute vec3 home;attribute vec3 dye;attribute float crack;attribute float grow;varying vec3 vHome,vDye;varying float vCrack,vGrow;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position+normal*.12;vAt=position;vHome=home;vDye=dye;vCrack=crack;vGrow=grow;');
  sh.fragmentShader = `varying vec3 vAt;uniform float pour;varying vec3 vHome,vDye;varying float vCrack,vGrow;
    vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
    // x 가장자리까지 거리, y 조각 번호
    vec2 plate(vec3 p){vec3 i=floor(p),f=fract(p),a=vec3(0.),b=vec3(0.);float m=9.,n=9.,id=0.;
      for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 c=vec3(x,y,z),o=h3(i+c+17.),r=c+o-f;float d=dot(r,r);
        if(d<m){n=m;b=a;m=d;a=r;id=o.x+o.y*7.;}else if(d<n){n=d;b=r;}}
      return vec2((n-m)/(2.*max(length(b-a),.001)),fract(id*13.7));}
  ` + sh.fragmentShader.replace('#include <color_fragment>', `
    if(pour>-90.&&vAt.y<pour-.34*pow(.5+.5*sin(vAt.x*9.+2.*sin(vAt.x*4.)),3.)-.10*sin(vAt.x*3.1+1.))discard; // 위에서 주르륵
    // 12/22 사용자 '왁스는 살짝 파라핀처럼 불투명한데 속 색이 비쳐 보이게': 우윳빛 파라핀에 속 슬라임 색이 은은하게 비쳐요(가장자리는 더 뿌옇게)
    vec3 cream=mix(vec3(.98,.96,.92),vDye,.27);float edge=1.,lean=0.,shell=1.,ragged=sin(vHome.x*19.+vHome.y*11.)*sin(vHome.y*17.-vHome.z*13.);
    diffuseColor.rgb=cream*(1.+.012*ragged);
    float opened=max(0.,1.-1./max(vGrow,1.));
    if(vCrack>.02||opened>.06){
      vec2 big=plate(vHome*2.5+.035*ragged),small=plate(vHome*5.2+.04*ragged+5.);
      float c=clamp(vCrack,0.,1.6),g1=.03*smoothstep(.3,1.,c)+.40*smoothstep(.06,1.,opened),g2=.05*smoothstep(.78,1.2,c)+.36*smoothstep(.2,1.,opened)*smoothstep(.2,.6,c);
      float e1=g1>.001?(big.x-g1)/2.5:9.,e2=g2>.001?(small.x-g2)/5.2:9.;
      if(small.y<(c-1.15)*.8)e2=-.1; // 여러 번 누르면 작은 조각은 떨어져요
      edge=min(e1,e2);float gap=e1<e2?g1/2.5:g2/5.2,wall=min(.030,.42*gap);lean=(e1<e2?big.y:small.y)-.5;
      if(edge<0.&&edge>-wall)diffuseColor.rgb*=mix(.62,.86,smoothstep(-wall,0.,edge)); // 깨진 왁스의 도톰한 단면
      else if(edge<0.){ // 틈: 속 슬라임이 그대로 보이고, 조각 바로 옆만 같은 색으로 살짝 진해요
        float near=1.-smoothstep(wall,wall+.022,-edge);if(near<.02||edge<-.08)discard;diffuseColor.rgb=vDye*vDye*.8;diffuseColor.a=.42*near;shell=0.;}
      else diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.985,.955),.30*(1.-smoothstep(0.,.020,edge))*smoothstep(.004,.03,gap))*(1.+.05*lean*smoothstep(.1,.6,c));
    }`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    if(edge<.9&&edge>0.){vec2 slope=vec2(dFdx(edge),dFdy(edge));float l=length(slope);if(l>1e-6)normal=normalize(normal-vec3(slope/l,0.)*.6*(1.-smoothstep(0.,.02,edge)));
      normal=normalize(normal+vec3(lean,fract(lean*7.3)-.5,0.)*.16*smoothstep(.3,1.,vCrack));}`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*.24;').replace('#include <dithering_fragment>','#include <dithering_fragment>\n    if(shell>.5){float fr=max(1.-abs(dot(normalize(vViewPosition),normal)),.40*(1.-smoothstep(.0,.05,edge)));gl_FragColor.a=mix(.80,1.,smoothstep(.12,.52,fr));}');
};
function coat(fresh) {
  if (waxMesh) { const g = waxMesh.geometry; scene.remove(waxMesh); for (const n of ['position', 'normal', 'home', 'grow']) g.deleteAttribute(n); g.setIndex(null); g.dispose(); // 슬라임과 같이 쓰는 것은 남겨 둬요(지우면 속 슬라임 그림이 멈춰요)
    waxMesh = null; }
  if (fresh) W.fill(0); document.getElementById('wax').setAttribute('aria-pressed', wax); if (!wax) return;
  const g = new T.BufferGeometry(); g.setAttribute('position', geo.attributes.position); g.setAttribute('normal', geo.attributes.normal); g.setIndex(geo.index);
  g.setAttribute('home', geo.attributes.home); g.setAttribute('dye', new T.BufferAttribute(full.pigment, 3)); g.setDrawRange(0, tri.length);
  g.setAttribute('crack', new T.BufferAttribute(full.W, 1).setUsage(T.DynamicDrawUsage)); g.setAttribute('grow', geo.attributes.grow);
  waxMesh = new T.Mesh(g, waxSkin); waxMesh.receiveShadow = true; waxMesh.frustumCulled = false; waxMesh.renderOrder = 3; scene.add(waxMesh);
}
const around = (A, i) => { let m = 0; const k = 3 * i; for (let j = start[i]; j < start[i + 1]; j++) { const q = 3 * nbr[j]; m += hypot(A[q] - A[k], A[q + 1] - A[k + 1], A[q + 2] - A[k + 2]); } return m / (start[i + 1] - start[i] || 1); };
function dressWax() { if (waxMesh) touch(waxMesh.geometry.attributes.crack); }
// 새로 깨지면 바삭 소리
function snap(x, y, reach, power, mid) {
  let fresh = 0;
  for (let i = 0, k = 0; i < count; i++, k += 3) {
    if (P[k + 2] < mid) continue; const r = hypot(P[k] - x, P[k + 1] - y); if (r > reach) continue;
    const w = 1 - r / reach, a = Math.min(1.6, Math.max(W[i], power * Math.sqrt(w)) + .22 * power * w); fresh += Math.max(0, Math.min(1, a) - Math.min(1, W[i])); W[i] = a;
  }
  return fresh;
}

// ── 그물 (P 자리, N 방향, D 파인 만큼 어둡게)
let P, B, N, D, base, tri, nbr, start, rest, count = 0, shape = form0, geo, mesh, halfW = 1.25, halfH = 2.6;
const tint = new T.Color();
function weld(g) {
  const p = g.attributes.position, map = new Map(), pts = [], index = new Uint32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const k = Math.round(p.getX(i) * 1e4) + ',' + Math.round(p.getY(i) * 1e4) + ',' + Math.round(p.getZ(i) * 1e4);
    let j = map.get(k); if (j === undefined) { j = pts.length / 3; map.set(k, j); pts.push(p.getX(i), p.getY(i), p.getZ(i)); }
    index[i] = j;
  }
  return { pts: new Float32Array(pts), index };
}
// 지난번에 느렸던 안드로이드 기기는 점을 조금 덜 써요(1만5천 → 9천6백). 빠른 기기는 그대로
let slowPad = false; if (LITE) try { slowPad = +localStorage.mineMoveRatio <= 1.3; } catch {}
const sphere = weld(new T.IcosahedronGeometry(1, slowPad ? 30 : 38));
function heart(pts) {
  // 공의 앞뒤를 하트 테두리에 맞춰 통통하게
  const out = new Float32Array(pts.length), rim = [];
  for (let i = 0; i < 721; i++) {
    const t = i / 720 * 2 * Math.PI, x = 16 * Math.sin(t) ** 3 / 15.2, y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 1.6) / 15.2;
    rim.push([Math.atan2(y, x), hypot(x, y)]);
  }
  rim.sort((a, b) => a[0] - b[0]);
  for (let pass = 0; pass < 26; pass++) { const q = rim.map(a => a[1]); for (let i = 0; i < q.length; i++) { let m = 0; for (let j = -4; j <= 4; j++) m += q[(i + j + q.length) % q.length]; rim[i][1] = m / 9; } }
  const radius = a => { let lo = 0, hi = rim.length - 1; while (lo < hi) { const m = lo + hi >> 1; rim[m][0] < a ? lo = m + 1 : hi = m; } const r = rim[lo][1], b = Math.abs(a + Math.PI / 2); return b < .5 ? r - .12 * (1 - b / .5) ** 2 : r; };
  for (let i = 0; i < pts.length; i += 3) {
    const x = pts[i], y = pts[i + 1], z = pts[i + 2], s = hypot(x, y), r = radius(Math.atan2(y, x)), q = Math.pow(s, .86);
    out[i] = s ? x / s * q * r : 0; out[i + 1] = s ? y / s * q * r : 0; out[i + 2] = z * .56;
  }
  return out;
}
const donut = weld(new T.TorusGeometry(.73, .40, 72, 190).toNonIndexed());
function star(pts) {
  const out = new Float32Array(pts.length);
  for (let i = 0; i < pts.length; i += 3) {
    const x = pts[i], y = pts[i + 1], s = hypot(x, y), k = .5 + .5 * Math.cos(5 * (Math.atan2(y, x) - Math.PI / 2)), r = .60 + .55 * Math.pow(k, 1.25), q = Math.pow(s, .9), far = 1 + (r - 1) * Math.min(1, s * 1.15);
    out[i] = s ? x / s * q * far : 0; out[i + 1] = (s ? y / s * q * far : 0) - .05; out[i + 2] = pts[i + 2] * (.60 - .10 * s * k);
  }
  return out;
}
// sheet만 행 순서·삼각형이 고정된다. y가 움직인 최대 거리까지 검색 구간을 넓힌다.
let sheetCols = 0, sheetDrift = 0, sheetFirst = Infinity, sheetEnd = 0;
let sheetN = new Float32Array(0);
function sheetRows(y, radius) {
  const pad = radius + sheetDrift + 1e-6;
  let from = 0, to = count;
  while (from < count && base[from * 3 + 1] < y - pad) from += sheetCols;
  while (to && base[(to - sheetCols) * 3 + 1] > y + pad) to -= sheetCols;
  return [from, to];
}
function markSheet(first, end) {
  if (first >= end) return;
  sheetFirst = Math.min(sheetFirst, first); sheetEnd = Math.max(sheetEnd, end);
}
function sheet() {
  // 보이는 곳은 촘촘하게, 화면 밖은 성글게(점을 아껴서 보이는 데에 써요)
  const line = (half, out, cell, far) => { const a = [], n = Math.ceil(half / cell), m = Math.ceil((out - half) / far); for (let i = -n - m; i <= n + m; i++) { const s = Math.sign(i), q = Math.abs(i); a.push(s * (q <= n ? q / n * half : half + (out - half) * ((q - n) / m))); } return a; };
  const cell = Math.sqrt(4 * halfW * halfH / 38000), X = line(halfW * 1.06, halfW * 2.6, cell, cell * 9), Y = line(halfH * 1.04, halfH * 2.3, cell, cell * 11), nx = X.length - 1, ny = Y.length - 1; rest = cell * 1.14;
  sheetCols = nx + 1; sheetDrift = 0;
  const pts = new Float32Array((nx + 1) * (ny + 1) * 3), index = new Uint32Array(nx * ny * 6);
  let k = 0;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const x = X[i], y = Y[j];
    pts[k++] = x; pts[k++] = y; pts[k++] = .035 * Math.sin(1.7 * x + 1.1 * y) + .03 * Math.sin(2.3 * y - x);
  }
  k = 0;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; index.set([a, b, d, a, d, c], k); k += 6; }
  return { pts, index };
}
// 그물은 넉넉한 자리(full)를 잡아 두고 앞에서부터 쓰는 만큼만 봐요. 길게 늘어나면 그 자리에만 점을 더 채워서 각지지 않아요
let full, count0 = 0, tris0 = null, parent = null;
const PER = { P: 3, V: 3, B: 3, H: 3, N: 3, base: 3, pigment: 3, D: 1, W: 1, G: 1, L0: 1, K: 1, Q: 1, M: 1, RX: 1, RY: 1, X: 1, U: 1, Z: 1, Y: 1, C: 3, F: 1, S: 4 }; let X, K, Q, H, M, V, RX, RY; // RX·RY 늘어났다가 제자리로 돌아오는 살이 밀리던 방향(제자리에 오면 멈춰요) // V 화면에 보이는 겉면(몸통 P에 손가락 골을 판 것), M 방금 만져서 아직 말랑한 정도, H 제 모양일 때 겉면 방향, K 평평한 모양에서 골이 파인 정도, Q 골 둘레가 도톰한 정도
function view(T3) {
  P = full.P.subarray(0, 3 * count); B = full.B.subarray(0, 3 * count); N = full.N.subarray(0, 3 * count); H = full.H.subarray(0, 3 * count); V = full.V.subarray(0, 3 * count); base = full.base.subarray(0, 3 * count); pigment = full.pigment.subarray(0, 3 * count);
  D = full.D.subarray(0, count); W = full.W.subarray(0, count); G = full.G.subarray(0, count); L0 = full.L0.subarray(0, count); K = full.K.subarray(0, count); Q = full.Q.subarray(0, count); M = full.M.subarray(0, count); RX = full.RX.subarray(0, count); RY = full.RY.subarray(0, count); X = full.X.subarray(0, count); tri = full.tri.subarray(0, T3);
}
function touch(a) { if (!a) return; a.clearUpdateRanges(); a.addUpdateRange(0, count * a.itemSize); a.needsUpdate = true; }
function link(oldCount = 0) { // 이웃 목록
  if (!full.offsets) {
    full.offsets = new Uint32Array(full.D.length + 1);
    full.cursor = new Uint32Array(full.D.length + 1);
    full.relinked = new Uint8Array(full.D.length);
    full.links = new Uint32Array(full.tri.length);
    if (shape !== 'sheet') full.edgeAt = new Uint32Array(full.tri.length);
  }
  start = full.offsets.subarray(0, count + 1); start.fill(0);
  for (let i = 0; i < tri.length; i++) start[tri[i] + 1]++;
  for (let i = 0; i < count; i++) start[i + 1] += start[i];
  nbr = full.links.subarray(0, start[count]);
  const at = full.cursor, edgeAt = full.edgeAt; at.set(start);
  for (let i = 0; i < tri.length; i += 3) {
    const a = tri[i], b = tri[i + 1], c = tri[i + 2], u = at[a]++, v = at[b]++, w = at[c]++;
    nbr[u] = b; nbr[v] = c; nbr[w] = a;
    if (edgeAt) { edgeAt[u] = i; edgeAt[v] = i + 1; edgeAt[w] = i + 2; }
  }
  // 나뉜 세모에 닿지 않은 점은 base와 이웃의 합산 순서가 모두 그대로다.
  const changed = full.relinked;
  for (let i = 0; i < count; i++) if (i >= oldCount || changed[i]) L0[i] = around(base, i) || 1;
}
function regrid(previous = 0) {
  for (const g of [geo, waxMesh && waxMesh.geometry]) if (g) {
    for (const name of ['home', 'dye']) if (g.attributes[name]) touchSpan(g.attributes[name], previous, count);
    touch(g.attributes.crack); touch(g.attributes.grow);
    g.index.clearUpdateRanges(); g.index.addUpdateRange(0, tri.length); g.index.needsUpdate = true;
    g.setDrawRange(0, tri.length);
  }
  stirDirty = laneDirty = dirty = true;
}
let laneDirty = false, edgeMid = new Int32Array(0), beforeCut = new Uint32Array(0);
function reserveCuts() {
  if (edgeMid.length < full.tri.length) edgeMid = new Int32Array(full.tri.length);
  if (beforeCut.length < full.tri.length) beforeCut = new Uint32Array(full.tri.length);
}
let hillOf = new Float32Array(0); // 주름 높이(두 손으로 모을 때)
function split() {
  // 화면 가득 모양은 고정 격자이고, 비즈의 굳은 모양은 현재 점 번호에 결합돼 있다.
  if (shape === 'sheet' || shaped || count >= full.D.length) return false;
  reserveCuts();
  const mid = edgeMid; mid.fill(-1, 0, nbr.length);
  // 안 보이는 뒤쪽·화면 밖은 빼고, 길어진 곳과 급하게 꺾인 곳에 점을 더 채워요
  const room = full.D.length, full1 = (count - count0) / (room - count0), save = (1 + (towed ? .22 * full1 : 0) + 1.1 * full1 * full1) * (1 + .2 * lite), L2 = (1.45 * rest * save) ** 2, S2 = (.62 * rest * save) ** 2, wide = halfW * 1.05, tall = halfH * 1.04, live = [...fingers.values(), ...trail].map(f => f.dent).filter(Boolean), was = count, cap = full.D.length, p = full.P, n = full.N;
  const splitFields = [full.B, full.H, full.base, full.pigment, full.P, full.N, full.C];
  if (full.original) splitFields.push(full.original);
  const splitValues = [full.D, full.W, full.G, full.M, full.K, full.Q, full.RX, full.RY, full.X, full.U, full.Z, full.Y, full.F];
  if (hillOf.length === full.D.length) splitValues.push(hillOf); // 새 점도 주름 높이를 물려받아야 골 가장자리가 오톨도톨하지 않아요
  // 닫힌 그물에서 각 변은 반대 방향으로 한 번 더 나온다. 양쪽 세모에 같은 중점을 기록한다.
  for (let edge = 0; edge < tri.length && count < cap; edge++) {
    const a = tri[edge], b = tri[edge % 3 === 2 ? edge - 2 : edge + 1];
    if (a >= b) continue;
    const A = 3 * a, E = 3 * b, x = p[E] - p[A], y = p[E + 1] - p[A + 1], z = p[E + 2] - p[A + 2], l = x * x + y * y + z * z, seen = x * x + y * y + .1 * z * z; if (seen < S2 || n[A + 2] < -.15 && n[E + 2] < -.15) continue; const flat = n[A] * n[E] + n[A + 1] * n[E + 1] + n[A + 2] * n[E + 2]; if (flat > .9 && seen < L2 * (towed && flat > .97 ? 1 + 1.6 * ss(.97, .997, flat) : 1)) continue; // 평평한 데는 듬성듬성해도 매끈해요 → 점이 적어 가벼워요
    if (Math.abs(p[A]) > wide && Math.abs(p[E]) > wide || Math.abs(p[A + 1]) > tall && Math.abs(p[E + 1]) > tall) continue;
    let reverse = -1;
    for (let j = start[b]; j < start[b + 1]; j++) if (nbr[j] === a) { reverse = full.edgeAt[j]; break; }
    if (reverse < 0) continue;
    const v = count++, k = 3 * v; mid[edge] = mid[reverse] = v; parent[v] = a;
    for (let t = 0; t < splitFields.length; t++) {
      const F = splitFields[t];
      F[k] = (F[A] + F[E]) / 2; F[k + 1] = (F[A + 1] + F[E + 1]) / 2; F[k + 2] = (F[A + 2] + F[E + 2]) / 2;
    }
    for (let t = 0; t < splitValues.length; t++) {
      const F = splitValues[t]; F[v] = (F[a] + F[b]) / 2;
    }
    { const S = full.S; for (let c = 0; c < 4; c++) S[4 * v + c] = (S[4 * a + c] + S[4 * b + c]) / 2; }
    if (again.of === full) { const q = again.dugAt[b] > again.dugAt[a] ? b : a, o = again.seenAt[b] > again.seenAt[a] ? b : a; again.was[v] = (again.was[a] + again.was[b]) / 2; for (const h of [again.seenBy, again.seenAt, again.stroke]) h[v] = h[o]; for (const h of [again.dugBy, again.dugAt]) h[v] = h[q]; } // 새로 생긴 점도 방금 파인 골인지 알아야 골 벽이 우글거리지 않아요
    for (const d of live) { const i = d.at.get(a), j = d.at.get(b); if (i === undefined && j === undefined) continue; d.at.set(v, d.ids.length); d.ids.push(v); for (const A of [d.amount, d.sideX, d.sideY]) A.push(((A[i] || 0) + (A[j] || 0)) / 2); d.dark.push(((d.dark[i] || 0) + (d.dark[j] || 0)) / 2); }
    // 곧은 가운데가 아니라 겉면이 휜 만큼 살짝 나와요 → 둥글게 이어져요
    const da = x * n[A] + y * n[A + 1] + z * n[A + 2], db = -(x * n[E] + y * n[E + 1] + z * n[E + 2]), most = .2 * Math.sqrt(l); let ox = -(da * n[A] + db * n[E]) / 8, oy = -(da * n[A + 1] + db * n[E + 1]) / 8, oz = -(da * n[A + 2] + db * n[E + 2]) / 8; const h = hypot(ox, oy, oz), w = (h > most ? most / h : 1) * (1 - ss(.02, .20, Math.max(full.K[a], full.K[b], full.Q[a], full.Q[b]))); // 골은 그릴 때 따로 파이니까, 골 안의 새 점은 그냥 가운데에 놓아야 벽이 오톨도톨하지 않아요
    p[k] += ox * w; p[k + 1] += oy * w; p[k + 2] += oz * w;
    { const B0 = full.B, C0 = full.C, H0 = full.H, O0 = full.original, x1 = B0[E] - C0[E] - B0[A] + C0[A], y1 = B0[E + 1] - C0[E + 1] - B0[A + 1] + C0[A + 1], z1 = B0[E + 2] - C0[E + 2] - B0[A + 2] + C0[A + 2], d0 = x1 * H0[A] + y1 * H0[A + 1] + z1 * H0[A + 2], d1 = -(x1 * H0[E] + y1 * H0[E + 1] + z1 * H0[E + 2]);
      let qx = -(d0 * H0[A] + d1 * H0[E]) / 8, qy = -(d0 * H0[A + 1] + d1 * H0[E + 1]) / 8, qz = -(d0 * H0[A + 2] + d1 * H0[E + 2]) / 8; const far0 = hypot(qx, qy, qz), most0 = .2 * Math.sqrt(x1 * x1 + y1 * y1 + z1 * z1), c0 = far0 > most0 ? most0 / far0 : 1, tall1 = B0[k + 2] - C0[k + 2], flat0 = Math.abs(tall1) > .1 ? Math.max(.12, Math.min(1.2, B0[k + 2] / tall1)) : 1; qx *= c0; qy *= c0; qz *= c0;
      B0[k] += qx; B0[k + 1] += qy; B0[k + 2] += qz * flat0; C0[k + 2] += qz * (flat0 - 1); if (O0) { O0[k] += qx; O0[k + 1] += qy; O0[k + 2] += qz; } }
  }
  const out = full.tri; let t = 0; const put = (a, b, c) => { out[t++] = a; out[t++] = b; out[t++] = c; }, far = (a, b) => (p[3 * a] - p[3 * b]) ** 2 + (p[3 * a + 1] - p[3 * b + 1]) ** 2 + (p[3 * a + 2] - p[3 * b + 2]) ** 2;
  if (count === was) return false;
  const from = beforeCut, len = tri.length, changed = full.relinked;
  from.set(tri); changed.fill(0, 0, was);
  for (let i = 0; i < len; i += 3) {
    let a = from[i], b = from[i + 1], c = from[i + 2], x = mid[i], y = mid[i + 1], z = mid[i + 2]; const many = (x >= 0) + (y >= 0) + (z >= 0);
    if (!many) { out[t++] = a; out[t++] = b; out[t++] = c; continue; } changed[a] = changed[b] = changed[c] = 1;
    if (many === 3) { put(a, x, z); put(x, b, y); put(z, y, c); put(x, y, z); continue; }
    if (many === 1) { while (x < 0) { [a, b, c, x, y, z] = [b, c, a, y, z, x]; } put(a, x, c); put(x, b, c); continue; }
    while (z >= 0) { [a, b, c, x, y, z] = [b, c, a, y, z, x]; } put(x, b, y); if (far(a, y) < far(x, c)) { put(a, x, y); put(a, y, c); } else { put(a, x, c); put(x, y, c); }
  }
  const known = reliefOf === B;
  view(t);
  // 이전 B의 좌표는 손대지 않고 맨 뒤에 중점만 붙였다.
  if (known) extendRelief(was);
  link(was); regrid(was); return true;
}
function unsplit() { // 처음 모양으로 돌아오면 더 채운 점을 치워요
  if (count === count0) return; const home = v => { while (v >= count0) v = parent[v]; return v; }; seats.forEach(s => { s.v = home(s.v); if (s.home !== undefined) s.home = home(s.home); }); grainSeats.forEach(s => { s.v = home(s.v); s.w = home(s.w); if (s.w === s.v) s.w = -1; });
  count = count0; full.tri.set(tris0); view(tris0.length); link(); regrid(); grainSeats.forEach(s => { if (s.w < 0) s.w = nbr[start[s.v]]; });
}
// 12/25: 늘리느라 더 채운 점은 다시 다 모으면 치워요 → 가운데만 빽빽해져 오톨도톨하거나 무거워지지 않아요
let stuffed = false, tidyBeat = 0;
function tidy() {
  if (!canTow() || melt || count < count0 * 1.12) return; const some = (1.45 * rest) ** 2, most = (2.7 * rest) ** 2; let wide = 0;
  for (let t = 0; t < tris0.length; t++) { const a = tris0[t], b = tris0[t % 3 === 2 ? t - 2 : t + 1]; if (a >= b) continue; const A = 3 * a, E = 3 * b, l = (P[E] - P[A]) ** 2 + (P[E + 1] - P[A + 1]) ** 2 + (P[E + 2] - P[A + 2]) ** 2; if (l > most || l > some && ++wide > .17 * count0) return; } // 아직 늘어나 있으면 그대로
  const home = v => { while (v >= count0) v = parent[v]; return v; };
  for (const f of [...fingers.values(), ...trail]) { const d = f.dent; if (!d) continue; let j = d.ids.length; while (j && d.ids[j - 1] >= count0) j--; if (d.at) for (let q = j; q < d.ids.length; q++) d.at.delete(d.ids[q]); for (const A of [d.ids, d.amount, d.dark, d.sideX, d.sideY]) if (A && A.length > j) A.length = j; if (d.slides) for (const q of d.slides) { q[1] = home(q[1]); if (q[2] !== undefined) q[2] = home(q[2]); } }
  for (const m of mends) { m.ids = m.ids.filter(i => i < count0); m.had = count0; }
  unsplit(); reliefOf = null; stuffed = false; split(); // 꼭 필요한 데만 다시 채워요
}
function look() {
  dressFeel(); skin = clear ? glassSkin : milkSkin; dressTable(); glassU.bend.value = feel === 'aqua' ? .020 : feel === 'jelly' ? .030 : shape === 'sheet' ? .05 : .062; mixU.lay.value = feel === 'ours' ? (shape === 'sheet' ? .15 : .33) : shape === 'sheet' ? .125 : .28; { const g = !!FEELS[feel].glow; underMat.opacity = g ? .2 : clear ? .13 : .34; underMat.color.set(g ? 0xfff2fa : 0x402030); underMat.blending = g ? T.AdditiveBlending : T.NormalBlending; charmMat.color.setScalar(g ? 1.35 : 1); haloed = g ? 2.1 : 1.28; }
}
function paint() {
  const blend = FEELS[feel].mix ? new T.Color(FEELS[feel].mix[0]) : null;
  for (let i = 0; i < 256; i++) {
    const b = i / 255 * (colors.length - 1), k = Math.min(colors.length - 1, Math.floor(b)); tint.copy(colors[k]).lerp(colors[Math.min(k + 1, colors.length - 1)], T.MathUtils.smoothstep(b - k, .08, .92)); if (blend) tint.lerp(blend, FEELS[feel].mix[1]);
    tint.convertLinearToSRGB(); inkMap.image.data.set([255 * tint.r, 255 * tint.g, 255 * tint.b, 255], 4 * i);
  }
  inkMap.needsUpdate = true;
  // 섞인 색: 물감처럼 곱해서 섞어요(분홍+파랑=보라, 노랑+파랑=초록). 색이 셋 이상이면 옆에 있는 색끼리만 → 갈색으로 칙칙해지지 않아요
  const pure = colors.map(c => { tint.copy(c); if (blend) tint.lerp(blend, FEELS[feel].mix[1]); tint.convertLinearToSRGB(); return [tint.r, tint.g, tint.b].map(v => Math.log(Math.max(.05, v))); }), mash = mixU.blended.value;
  for (let i = 0; i < 256; i++) { const b = i / 255 * (pure.length - 1), m = [0, 0, 0]; let sum = 0; pure.forEach((c, j) => { const w = pure.length < 3 ? 1 : Math.max(0, 1.25 - Math.abs(b - j)); sum += w; c.forEach((v, q) => m[q] += v * w); }); mash.image.data.set([...m.map(v => 255 * Math.exp(v / sum)), 255], 4 * i); }
  mash.needsUpdate = true;
  for (let i = 0; i < count; i++) {
    const x = base[3 * i], y = base[3 * i + 1], z = base[3 * i + 2];
    const wave = .5 + .5 * Math.sin(2.9 * y + 1.5 * x + 1.6 * Math.sin(1.6 * z + 1.3 * x)), b = wave * (colors.length - 1), k = Math.min(colors.length - 1, Math.floor(b));
    tint.copy(colors[k]).lerp(colors[Math.min(k + 1, colors.length - 1)], T.MathUtils.smoothstep(b - k, .2, .8)); if (blend) tint.lerp(blend, FEELS[feel].mix[1]); if (fill && fill.own && HUE[shape]) tint.setHex(HUE[shape](...lean(shape, [x, y, z], -1), .3)).multiplyScalar(.84); tint.toArray(pigment, 3 * i);
  }
}
// 구름: 크고 작은 덩이 일곱 개가 한 덩어리로 이어진 통통한 모양, 아래는 납작하게
let cloudPts = null;
function cloud(pts) {
  if (cloudPts) return cloudPts;
  const puffs = [[.06, .34, 0, .56], [-.50, .14, 0, .43], [.60, .10, 0, .41], [-.86, -.24, 0, .31], [.90, -.24, 0, .30], [-.34, -.20, .02, .42], [.32, -.20, .02, .42]];
  const far = (x, y, z) => { let m = 0; for (const [a, b, c, r] of puffs) m += Math.exp(-34 * (hypot(x - a, y - b, z - c) - r)); return -Math.log(m) / 34 + .2 * (1 - ss(-.66, -.44, y)); };
  const out = new Float32Array(pts.length);
  for (let i = 0; i < pts.length; i += 3) {
    const x = pts[i], y = pts[i + 1], z = pts[i + 2]; let t = 1.5; for (let n = 0; n < 70; n++) { const d = far(x * t, y * t, z * t); if (d < .0015) break; t = Math.max(.1, t - Math.min(.05, d * .8)); }
    t *= .92; out[i] = x * t; out[i + 1] = y * t - .06; out[i + 2] = z * t;
  }
  return cloudPts = out;
}
// 12/21 사용자 '바닥으로 미는 부분(버추얼 Flat) 그런가 봐봐, 하지만 360도 돌아가고': 탁자에 넓게 펴진 두툼한 슬라임 판.
// 공의 점을 넓이 비율대로 윗면·둥근 테두리·밑면에 고르게 나눠 펴요(윗면이 듬성듬성하지 않게) → 꾹 밀면 깊은 골, 바깥을 끌면 빙글 돌아가요
function pad(pts) {
  const A = 1.13, C = .27, F = A - C, face = Math.PI * F * F, rim = Math.PI * C * (Math.PI * F + 2 * C), sf = face / (face + rim), out = new Float32Array(pts.length);
  for (let i = 0; i < pts.length; i += 3) {
    const x = pts[i], y = pts[i + 1], z = pts[i + 2], l = Math.hypot(x, y, z) || 1, up = z >= 0 ? 1 : -1, s = 1 - Math.abs(z) / l, az = Math.atan2(y, x);
    let r, h; if (s < sf) { r = F * Math.sqrt(s / sf); h = C; } else { const t = (s - sf) / (1 - sf) * Math.PI / 2; r = F + C * Math.sin(t); h = C * Math.cos(t); }
    out[i] = r * Math.cos(az); out[i + 1] = r * Math.sin(az); out[i + 2] = up * h;
  }
  return out;
}
// 12/25: 점을 겉면을 따라 고르게 펴고 잔물결만 다려요 → 하트·구름 가장자리가 우둘투둘하지 않아요. 하트 가운데 칼자국 같은 줄도 둥글게
function comb(rounds) {
  const F = new Float32Array(3 * count), O = new Float32Array(3 * count), seam = shape === 'heart';
  for (let r = 0; r < rounds; r++) {
    if (r % 3 === 0) { face(P, false, F); for (let k = 0; k < 3 * count; k += 3) { const l = 1 / (hypot(F[k], F[k + 1], F[k + 2]) || 1); F[k] *= l; F[k + 1] *= l; F[k + 2] *= l; } }
    O.set(P.subarray(0, 3 * count)); const lean1 = r % 2 ? -.47 : .5;
    for (let i = 0, k = 0; i < count; i++, k += 3) {
      const a = start[i], b = start[i + 1], c = 1 / (b - a); let x = 0, y = 0, z = 0; for (let j = a; j < b; j++) { const q = 3 * nbr[j]; x += O[q]; y += O[q + 1]; z += O[q + 2]; } x = x * c - O[k]; y = y * c - O[k + 1]; z = z * c - O[k + 2];
      const d = x * F[k] + y * F[k + 1] + z * F[k + 2], line = seam ? .5 * (1 - ss(.02, .30, Math.abs(O[k]))) * (1 - ss(.34, .62, O[k + 1])) : .5 * (1 - ss(-.62, -.34, O[k + 1])), h = (line + (1 - line) * lean1 - .5) * d;
      P[k] += .5 * x + h * F[k]; P[k + 1] += .5 * y + h * F[k + 1]; P[k + 2] += .5 * z + h * F[k + 2];
    }
  }
  B.set(P); base.set(P); link();
}
function build() {
  sheetFirst = Infinity; sheetEnd = 0;
  resetMotion(); shaped = false; snug = new Float32Array(0);
  look();
  const s = shape === 'sheet' ? sheet() : shape === 'donut' ? donut : { pts: shape === 'heart' ? heart(sphere.pts) : shape === 'star' ? star(sphere.pts) : shape === 'cloud' ? cloud(sphere.pts) : shape === 'pad' ? pad(sphere.pts) : SLANG && fruit(shape, sphere.pts) || sphere.pts, index: sphere.index };
  count = count0 = s.pts.length / 3; tris0 = s.index; const cap = Math.round(count * (shape === 'sheet' ? 1.01 : 3.1)); parent = new Uint32Array(cap);
  full = { tri: new Uint32Array(cap * 6 + 12) }; for (const k in PER) full[k] = new Float32Array(cap * PER[k]); full.tri.set(tris0); for (const k of ['P', 'B', 'base']) full[k].set(s.pts); full.G.fill(1);
  const lump0 = [.9, -.6, 0, 2.4, 1].map(v => v + 1.6 * (Math.random() - .5)); view(tris0.length); if (shape === 'ball' && !SLANG && !CRUNCH) for (let k = 0; k < 3 * count; k += 3) { const x = P[k], y = P[k + 1], a = Math.atan2(y, x), r1 = Math.min(1, hypot(x, y)), m = 1 + .030 * Math.cos(2 * a - lump0[0]) + .021 * Math.cos(3 * a + lump0[1]) + .009 * Math.sin(5 * a + lump0[2]); P[k] = B[k] = base[k] = x * m; P[k + 1] = B[k + 1] = base[k + 1] = y * m; if (P[k + 2] > 0) P[k + 2] = B[k + 2] = base[k + 2] = P[k + 2] * (1 + .075 * r1 * Math.cos(a - lump0[3]) + .035 * r1 * r1 * Math.cos(2 * a + lump0[4])); } link(); // 손으로 뭉친 것처럼 완벽한 원에서 1~2%만 벗어나게
  if (shape === 'heart') { // 아래 뾰족한 끝이 톱니처럼 들쭉날쭉하지 않게
    for (let round = 0; round < 8; round++) { const O = P.slice(); for (let i = 0, k = 0; i < count; i++, k += 3) { const w = .6 * (1 - ss(-.92, -.62, O[k + 1])); if (w < .01) continue; const c = w / (start[i + 1] - start[i]); for (let q = 0; q < 3; q++) { let m = 0; for (let j = start[i]; j < start[i + 1]; j++) m += O[3 * nbr[j] + q] - O[k + q]; P[k + q] += m * c; } } }
    B.set(P); base.set(P); link();
  }
  if (shape === 'cloud') { // 덩이 사이 점을 고르게 펴서 매끈하게
    for (let round = 0; round < 8; round++) { const O = P.slice(), g = round % 2 ? -.44 : .5; for (let i = 0, k = 0; i < count; i++, k += 3) { const c = g / (start[i + 1] - start[i]); for (let q = 0; q < 3; q++) { let m = 0; for (let j = start[i]; j < start[i + 1]; j++) m += O[3 * nbr[j] + q] - O[k + q]; P[k + q] += m * c; } } }
    B.set(P); base.set(P); link();
  }
  if (shape === 'heart' || shape === 'cloud') comb(shape === 'heart' ? 20 : 22);
  if (shape !== 'sheet') { let sum = 0; for (let i = 0; i < tri.length; i += 3) sum += hypot(P[3 * tri[i]] - P[3 * tri[i + 1]], P[3 * tri[i] + 1] - P[3 * tri[i + 1] + 1], P[3 * tri[i] + 2] - P[3 * tri[i + 1] + 2]);
  rest = sum / (tri.length / 3); }
  if (mesh) { scene.remove(mesh); geo.dispose(); }
  geo = new T.BufferGeometry(); const live = (a, n) => new T.BufferAttribute(a, n).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', live(full.V, 3)); geo.setAttribute('normal', live(full.N, 3)); geo.setAttribute('color', live(new Float32Array(cap * 3), 3)); geo.setAttribute('home', live(full.base, 3)); geo.setAttribute('grow', live(full.G, 1)); geo.setAttribute('stir', live(full.X, 1)); geo.setAttribute('rest', live(full.H, 3)); geo.setAttribute('lane', live(full.S, 4));
  geo.setIndex(live(full.tri, 1)); geo.setDrawRange(0, tri.length); paint();
  mesh = new T.Mesh(geo, skin); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
  { let a = 9, b = -9; for (let k = 2; k < 3 * count; k += 3) { if (B[k] < a) a = B[k]; if (B[k] > b) b = B[k]; } tall0 = b - a; }
  bulk = shape === 'sheet' ? 0 : volume(B); // 눌러서 B가 바뀌어도 처음의 양은 고정
  stirDirty = laneDirty = true;
  shade(); H.set(N); coat(false); placeCharms(); growLeaf(); dirty = true;
}
// 딸기 꼭지 잎: 꼭지 둘레 살을 네 무리로 나눠 그 가운데를 따라다녀요(돌려도, 늘려도 같이)
let leafMesh = null, stalk = null; const lf = [0, 1, 2, 3].map(() => new T.Vector3()), leafMat = new T.MeshPhysicalMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .5, clearcoat: .35, clearcoatRoughness: .4, envMapIntensity: .7 });
function growLeaf() {
  if (leafMesh) { scene.remove(leafMesh); leafMesh.geometry.dispose(); leafMesh = null; } const g = SLANG && leaves(T, shape); if (!g) return;
  let top = -9; const L = []; for (let i = 0; i < count0; i++) { const p = lean(shape, [base[3 * i], base[3 * i + 1], base[3 * i + 2]], -1); L.push(p); if (p[1] > top) top = p[1]; }
  stalk = [[], [], [], []]; L.forEach(([x, y, z], i) => { const r = hypot(x, z); if (y < top - .5 || r < .16 || r > .42 || y < 0) return; stalk[Math.abs(x) > Math.abs(z) ? x > 0 ? 0 : 1 : z > 0 ? 2 : 3].push(i); });
  leafMesh = new T.Mesh(g, leafMat); leafMesh.castShadow = leafMesh.receiveShadow = true; leafMesh.frustumCulled = false; leafMesh.matrixAutoUpdate = false; scene.add(leafMesh);
}
function dressLeaf() {
  if (!leafMesh) return; stalk.forEach((ids, q) => { let x = 0, y = 0, z = 0; for (const i of ids) { x += V[3 * i]; y += V[3 * i + 1]; z += V[3 * i + 2]; } lf[q].set(x, y, z).divideScalar(ids.length || 1); });
  const X0 = lf[0].clone().sub(lf[1]).normalize(), Z0 = lf[2].clone().sub(lf[3]), Y0 = new T.Vector3().crossVectors(Z0, X0).normalize(); Z0.crossVectors(X0, Y0); const at = lf[0].add(lf[1]).add(lf[2]).add(lf[3]).multiplyScalar(.25).addScaledVector(Y0, (wax ? .06 : gum ? gumU.thick.value * .8 : 0) - .03);
  leafMesh.matrix.makeBasis(X0, Y0, Z0).setPosition(at); leafMesh.matrix.premultiply(gm.makeScale(mesh.scale.x, mesh.scale.y, mesh.scale.z)).premultiply(gm.makeTranslation(mesh.position)); leafMesh.matrixWorldNeedsUpdate = true;
}
let pigment, dirty = true; const CARVE = .46, BIT = .085; /* 12/21 버추얼 영상: 골이 손가락만큼 넓고 깊게, 옆으로 밀린 살이 볼록 */ let pit = new Float32Array(0), pit2 = pit;
let lowerSkin = new Float32Array(0), upperSkin = new Float32Array(0);
// pit의 각 yz 행에 필요한 x 구간 [왼쪽, 오른쪽)을 기록한다. 실수 4개가 한 칸이다.
let slabA = new Int32Array(0), slabB = slabA, slabC = slabA;
function spreadRows(src, dst, rows, stride, pad) {
  for (let j = 0; j < rows; j++) {
    let a = src[j], b = src[j + rows];
    for (let d = -pad; d <= pad; d++) {
      const p = j + stride * d;
      if (p >= 0 && p < rows) { a = Math.min(a, src[p]); b = Math.max(b, src[p + rows]); }
    }
    dst[j] = a; dst[j + rows] = b;
  }
}
function blurRows(src, dst, bounds, rows, width, d) {
  // 가로 세로 가장자리도 원본의 1차원 인덱스 그대로 읽는다. 필요한 구간만 덮어쓴다.
  const end = rows * width - d;
  for (let j = 0, row = 0; j < rows; j++, row += width) {
    let o = row + bounds[j];
    const stop = row + bounds[rows + j], middle = Math.min(end, stop);
    for (; o < d && o < stop; o++) dst[o] = src[o] * .5 + src[o + d] * .25;
    for (; o < middle; o++) dst[o] = src[o] * .5 + (src[o - d] + src[o + d]) * .25;
    for (; o < stop; o++) dst[o] = src[o] * .5 + src[o - d] * .25;
  }
}
function reservePit(size, area, rows) {
  if (pit.length < size) { pit = new Float32Array(Math.ceil(size * 1.3)); pit2 = new Float32Array(pit.length); }
  if (lowerSkin.length < area) { lowerSkin = new Float32Array(2 * area); upperSkin = new Float32Array(lowerSkin.length); }
  if (slabA.length < rows * 2) {
    slabA = new Int32Array(rows * 3); slabB = new Int32Array(slabA.length); slabC = new Int32Array(slabA.length);
  }
}
let skinTmp = new Float32Array(0);
function easeSkin(A, X, Y) { // 빈 칸(점 없는 자리)은 빼고 이웃과 1:2:1로 섞어요
  const T = skinTmp.length < X * Y ? skinTmp = new Float32Array(2 * X * Y) : skinTmp, big = 1e6;
  for (let v = 0, o = 0; v < Y; v++) for (let u = 0; u < X; u++, o++) {
    let m = 0, w = 0; const b = A[o]; if (b < big && b > -big) { m = 2 * b; w = 2; }
    if (u) { const a = A[o - 1]; if (a < big && a > -big) { m += a; w++; } } if (u < X - 1) { const c = A[o + 1]; if (c < big && c > -big) { m += c; w++; } } T[o] = w ? m / w : b;
  }
  for (let v = 0, o = 0; v < Y; v++) for (let u = 0; u < X; u++, o++) {
    let m = 0, w = 0; const b = T[o]; if (b < big && b > -big) { m = 2 * b; w = 2; }
    if (v) { const a = T[o - X]; if (a < big && a > -big) { m += a; w++; } } if (v < Y - 1) { const c = T[o + X]; if (c < big && c > -big) { m += c; w++; } } A[o] = w ? m / w : b;
  }
}
function addPit(A, o, g, h, x, y, z, l) {
  const e = h * g;
  A[o] += x * e; A[o + 1] += y * e; A[o + 2] += z * e; A[o + 3] += l * g;
}
// 골은 점마다가 아니라 자리마다 파요: 가까운 살끼리 깊이를 평균 내서, 살이 잔뜩 몰린 곳도 삐죽하지 않고 매끈해요
function dig(air = 0) {
  relief(); const crumb = full.Z;
  let x0 = 9, y0 = 9, z0 = 9, x1 = -9, y1 = -9, z1 = -9;
  for (let i = 0, k = 0; i < count; i++, k += 3) if (air || K[i] > .01 || Q[i] > .01) { const x = P[k], y = P[k + 1], z = P[k + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  x0 -= 3 * BIT; y0 -= 3 * BIT; z0 -= 3 * BIT; const X = Math.ceil((x1 - x0) / BIT) + 5, Y = Math.ceil((y1 - y0) / BIT) + 5, Z = Math.ceil((z1 - z0) / BIT) + 5, size = 4 * X * Y * Z;
  const s1 = 4 * X, s2 = s1 * Y, rows = Y * Z, q0 = 1 / BIT;
  reservePit(size, X * Y, rows);
  const A = pit, band = slabA;
  A.fill(0, 0, size); band.fill(s1, 0, rows); band.fill(0, rows, rows * 2);
  // 늘어난 팔에서도 실제 앞뒤를 쓴다. 골 밖에서 같은 xy에 들어오는 점도 모두 포함한다.
  if (!air) {
    lowerSkin.fill(Infinity, 0, X * Y); upperSkin.fill(-Infinity, 0, X * Y);
  }
  for (let i = 0, k = 0; i < count; i++, k += 3) {
    const u = (P[k] - x0) * q0, v = (P[k + 1] - y0) * q0, w = (P[k + 2] - z0) * q0;
    if (u < 0 || v < 0 || u >= X - 1 || v >= Y - 1) continue;
    if (!air) {
      const j = (u | 0) + (v | 0) * X, z = P[k + 2];
      if (z < lowerSkin[j]) lowerSkin[j] = z;
      if (z > upperSkin[j]) upperSkin[j] = z;
    }
    if (w < 0 || w >= Z - 1) continue;
    let n0 = rawNormals[k], n1 = rawNormals[k + 1], n2 = rawNormals[k + 2]; const l = Math.sqrt(n0 * n0 + n1 * n1 + n2 * n2), c = K[i], flatSkin = c < .01 && Q[i] < .01 && !air; let h = 0;
    if (!flatSkin) { // 얇은 곳(별 팔·늘어난 끝)은 얕게, 이미 꾹 눌린 자리는 더 파지 않아요 → 가운데가 그릇처럼 꺼지지 않아요
      const sag = air * crumb[i], th = thicknessAt(P[k], P[k + 1]), room = Math.max(.62, Math.min(1, th / 1.5)) * (1 - .75 * Math.min(1, Math.max(0, D[i]) / .5)); // 늘어난 데까지 골이 끊기지 않고 이어져요 (12/21 사용자 '손으로 쭈욱하는거')
      h = (.2 * Q[i] * (1 - ss(0, .55, c)) - CARVE * c) * room - sag * (1 - .8 * Math.min(1, Math.max(0, D[i]) / .4 + c));
      if (!air && n2 > .1 * l) { const flat1 = 1 - .72 * ss(.10, .40, n2 / l); n0 *= flat1; n1 *= flat1; } }
    const ia = u | 0, ib = v | 0, ic = w | 0, fu = u - ia, fv = v - ib, fw = w - ic, at = ia * 4 + ib * s1 + ic * s2;
    const g0 = (1 - fu) * (1 - fv), g1 = fu * (1 - fv), g2 = (1 - fu) * fv, g3 = fu * fv;
    const b = at + s1, c1 = at + s2, d = b + s2;
    if (h) {
      // 8개 모서리에 뿌린 뒤 각 축으로 한 칸 번진다. 골의 가장 바깥에도 BIT 세 칸의 여백이 있다.
      const row = ib + ic * Y;
      if (4 * (ia - 3) < band[row]) band[row] = 4 * (ia - 3);
      if (4 * (ia + 5) > band[row + rows]) band[row + rows] = 4 * (ia + 5);
      addPit(A, at, g0 * (1 - fw), h, n0, n1, n2, l); addPit(A, at + 4, g1 * (1 - fw), h, n0, n1, n2, l);
      addPit(A, b, g2 * (1 - fw), h, n0, n1, n2, l); addPit(A, b + 4, g3 * (1 - fw), h, n0, n1, n2, l);
      addPit(A, c1, g0 * fw, h, n0, n1, n2, l); addPit(A, c1 + 4, g1 * fw, h, n0, n1, n2, l);
      addPit(A, d, g2 * fw, h, n0, n1, n2, l); addPit(A, d + 4, g3 * fw, h, n0, n1, n2, l);
    } else {
      // 골이 없어도 법선의 길이는 분모에 들어간다.
      A[at + 3] += l * (g0 * (1 - fw)); A[at + 7] += l * (g1 * (1 - fw));
      A[b + 3] += l * (g2 * (1 - fw)); A[b + 7] += l * (g3 * (1 - fw));
      A[c1 + 3] += l * (g0 * fw); A[c1 + 7] += l * (g1 * fw);
      A[d + 3] += l * (g2 * fw); A[d + 7] += l * (g3 * fw);
    }
  }
  // xy 칸의 최솟값·최댓값을 네 모서리에 공유한다. 역순이면 아직 덮지 않은 왼쪽/윗칸을 읽는다.
  if (!air) {
    for (let j = X * Y - 1; j >= 0; j--) {
      let a = lowerSkin[j], b = upperSkin[j];
      if (j % X) {
        a = Math.min(a, lowerSkin[j - 1]); b = Math.max(b, upperSkin[j - 1]);
        if (j > X) { a = Math.min(a, lowerSkin[j - X - 1]); b = Math.max(b, upperSkin[j - X - 1]); }
      }
      if (j >= X) { a = Math.min(a, lowerSkin[j - X]); b = Math.max(b, upperSkin[j - X]); }
      lowerSkin[j] = a; upperSkin[j] = b;
    }
  }
  if (!air) { easeSkin(lowerSkin, X, Y); easeSkin(upperSkin, X, Y); }
  // 최종 xyz가 0일 수밖에 없는 칸은 생략한다. 보간 시 맞닿는 8칸의 질량까지 덮도록 한 칸 더 넓힌다.
  // 질량은 구간 밖에도 있으므로 z→y→x 역순으로 필요한 입력을 한 칸 더 확보한다.
  spreadRows(band, slabB, rows, 1, 4); spreadRows(slabB, band, rows, Y, 4);
  spreadRows(band, slabB, rows, Y, 1); spreadRows(slabB, slabC, rows, 1, 1);
  blurRows(A, pit2, slabC, rows, s1, 4);
  blurRows(pit2, A, slabB, rows, s1, s1);
  // 여덟 칸 중 일부만 경계에 걸치는 보간도 있으므로 누락한 구간의 이전 값을 지운다.
  pit2.fill(0, 0, size);
  blurRows(A, pit2, band, rows, s1, s2);
  pit = pit2; pit2 = A;
  for (let k = 0; k < 3 * count; k += 3) {
    const u = (P[k] - x0) * q0, v = (P[k + 1] - y0) * q0, w = (P[k + 2] - z0) * q0; if (u < 1 || v < 1 || w < 1 || u >= X - 2 || v >= Y - 2 || w >= Z - 2) continue;
    // 칸 경계에서 꺾이지 않게 가장 가까운 칸과 양옆을 매끈한 곡선 무게로 섞어 읽는다(12/25 사용자 '좀 이상하다': 바둑판 줄무늬·톱니 빛)
    const ia = u + .5 | 0, ib = v + .5 | 0, ic = w + .5 | 0, row = ib + ic * Y;
    if (ia * 4 < band[row] || ia * 4 >= band[row + rows]) continue;
    const fu = u - ia, fv = v - ib, fw = w - ic, u0 = .5 * (.5 - fu) * (.5 - fu), u1 = .75 - fu * fu, u2 = .5 * (.5 + fu) * (.5 + fu), v0 = .5 * (.5 - fv) * (.5 - fv), v1 = .75 - fv * fv, v2 = .5 * (.5 + fv) * (.5 + fv);
    let x = 0, y = 0, z = 0, m = 0;
    for (let c = -1; c < 2; c++) { const wc = c ? .5 * (.5 + c * fw) * (.5 + c * fw) : .75 - fw * fw;
      for (let b = -1; b < 2; b++) { const g = wc * (b ? b < 0 ? v0 : v2 : v1), g0 = g * u0, g1 = g * u1, g2 = g * u2, o = (ia - 1) * 4 + (ib + b) * s1 + (ic + c) * s2;
        if (air) { x += pit[o] * g0 + pit[o + 4] * g1 + pit[o + 8] * g2; y += pit[o + 1] * g0 + pit[o + 5] * g1 + pit[o + 9] * g2; } z += pit[o + 2] * g0 + pit[o + 6] * g1 + pit[o + 10] * g2; m += pit[o + 3] * g0 + pit[o + 7] * g1 + pit[o + 11] * g2; } }
    if (m < 1e-9 || !(x || y || z)) continue;
    let dz = z / m; if (!air && dz < 0) dz *= 1.05; // 매끈하게 읽느라 얕아진 만큼 보태요
    if (!air && dz * rawNormals[k + 2] < 0) {
      const j = ia + ib * X, A = dz < 0 ? lowerSkin : upperSkin;
      const other = (A[j - X - 1] * u0 + A[j - X] * u1 + A[j - X + 1] * u2) * v0 + (A[j - 1] * u0 + A[j] * u1 + A[j + 1] * u2) * v1 + (A[j + X - 1] * u0 + A[j + X] * u1 + A[j + X + 1] * u2) * v2;
      const limit = .68 * (other - P[k + 2]), r = dz / limit; // 얇은 데서는 점점 덜 파이다 멈춰요(딱 끊기면 꺾인 줄이 생겨요)
      if (!(r > 0)) dz = 0; else if (r > .6) dz = limit * (.6 + .4 * (1 - Math.exp((.6 - r) * 2.5)));
    }
    // 골은 바로 아래로만 파요. 벽을 옆으로도 밀면 골이 겹친 자리가 톱니처럼 물결쳐요(12/25)
    if (air) { V[k] += x / m; V[k + 1] += y / m; }
    V[k + 2] += dz;
  }
}
let rawNormals = new Float32Array(0);
function repairFaceP(previous) {
  // P의 높이 보정이 없을 때만 쓴다. 나뉜 세모에 닿은 점의 면을 tri의 원래 순서로 재합산한다.
  const edges = full.edgeAt, mask = full.relinked, out = rawNormals;
  for (let i = 0; i < count; i++) if (i >= previous || mask[i]) {
    const k = i * 3;
    out[k] = out[k + 1] = out[k + 2] = 0;
    for (let j = start[i]; j < start[i + 1]; j++) {
      const t = edges[j] - edges[j] % 3, a = 3 * tri[t], b = 3 * tri[t + 1], c = 3 * tri[t + 2];
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
      const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      out[k] += uy * vz - uz * vy; out[k + 1] += uz * vx - ux * vz; out[k + 2] += ux * vy - uy * vx;
    }
  }
}
function face(A, correct = false, out = N, from = 0, to = tri.length) { // 겉면 방향
  if (out !== sheetN) out.fill(0); let sixV = 0;
  for (let i = from; i < to; i += 3) {
    const a = 3 * tri[i], b = 3 * tri[i + 1], c = 3 * tri[i + 2];
    const ux = A[b] - A[a], uy = A[b + 1] - A[a + 1], uz = A[b + 2] - A[a + 2], vx = A[c] - A[a], vy = A[c + 1] - A[a + 1], vz = A[c + 2] - A[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    if (correct) sixV += A[a] * x + A[a + 1] * y + A[a + 2] * z;
    out[a] += x; out[a + 1] += y; out[a + 2] += z; out[b] += x; out[b + 1] += y; out[b + 2] += z; out[c] += x; out[c + 1] += y; out[c + 2] += z;
  }
  if (correct) {
    // z축만 g배 하면 각 세모의 외적은 (gx, gy, z)가 된다.
    const g = refill(A, floorZ, sixV / 6);
    if (g !== 1) for (let k = 0; k < N.length; k += 3) { out[k] *= g; out[k + 1] *= g; }
  }
}
// 공기를 빼면 동그란 공이 아니라 알갱이 뭉치 모양으로 쭈그러들어요 (12/20 사용자 '공기 빼면 알갱이 모양대로 쭈그러드는 거 아니', 유튜브 스톤 말랑이 공기 빼기)
let crumpledOf = null;
function crumple() {
  crumpledOf = geo; const Z = full.Z, r = k => { const x = Math.sin(k * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); }, round = shape === 'ball', pack = grains ? Math.min(.2, Math.max(.07, sets[0].g.size)) : .12, gapped = (round ? 2.9 : 2.3) * pack + .16, knobs = [];
  for (let t = 0, miss = 0; miss < 260 && knobs.length < 160; t++) { const k = 3 * Math.floor(r(t) * count0), x = base[k], y = base[k + 1], z = base[k + 2]; if (knobs.some(q => (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2 < gapped * gapped)) { miss++; continue; } miss = 0; knobs.push([x, y, z, r(t + .37)]); }
  const amp = (round ? 1 : .55) * (grains ? 1 : .6); for (let i = 0, k = 0; i < count; i++, k += 3) { let a = 9, b = 9, h = 0; for (const q of knobs) { const d = (q[0] - base[k]) ** 2 + (q[1] - base[k + 1]) ** 2 + (q[2] - base[k + 2]) ** 2; if (d < a) { b = a; a = d; h = q[3]; } else if (d < b) b = d; }
    a = Math.sqrt(a); b = Math.sqrt(b); const seam = Math.min(1, (b - a) / (gapped * .75)), low = .5 + .5 * Math.sin(2.7 * base[k] + 1.3) * Math.sin(2.3 * base[k + 1] - .7) * Math.cos(2.1 * base[k + 2] + .4); Z[i] = 1.55 * amp * (.06 * low + (.035 * h + .055 * (1 - seam) ** 1.5 * (1 - .5 * h)) * gapped / .45 + .02 * seam * h); }
  const O = Z.slice(0, count); for (let pass = 0; pass < 3; pass++) { if (pass) O.set(Z.subarray(0, count)); for (let i = 0; i < count; i++) { let m = 0; for (let j = start[i]; j < start[i + 1]; j++) m += O[nbr[j]]; Z[i] = .4 * O[i] + .6 * m / (start[i + 1] - start[i]); } }
}
function touchSpan(a, first, end) {
  if (!first && end === count) { touch(a); return; }
  // 같은 프레임의 앞선 갱신 범위와 합쳐 전송한다.
  let from = first * a.itemSize, to = end * a.itemSize;
  for (const r of a.updateRanges) { from = Math.min(from, r.start); to = Math.max(to, r.start + r.count); }
  a.clearUpdateRanges(); a.addUpdateRange(from, to - from); a.needsUpdate = true;
}
function shadeSheetBand() {
  // 움직인 정점의 양옆 행까지 법선·G가 바뀐다. 그 바깥 한 줄의 세모도 원래 순서로 합산한다.
  const w = sheetCols, stride = 6 * (w - 1);
  const row = Math.max(0, Math.floor(sheetFirst / w) - 1), endRow = Math.min(count / w, Math.ceil(sheetEnd / w) + 1);
  const first = row * w, end = endRow * w;
  sheetFirst = Infinity; sheetEnd = 0;
  if (sheetN.length < P.length) sheetN = new Float32Array(P.length);
  V.set(P.subarray(3 * first, 3 * end), 3 * first);
  sheetN.fill(0, 3 * first, 3 * end);
  face(V, false, sheetN, Math.max(0, row - 1) * stride, Math.min(tri.length, endRow * stride));
  N.set(sheetN.subarray(3 * first, 3 * end), 3 * first);
  for (let i = first; i < end; i++) G[i] = around(P, i) / L0[i];
  finishShade(first, end);
}
let blendIds = new Uint32Array(0), stirDirty = true;
function normalizeSurface() { // 법선 길이는 처음과 끝에만 맞춰요(중간엔 거의 1이라 다시 재지 않아도 같아요)
  if (blendIds.length < count) blendIds = new Uint32Array(full.D.length);
  const ids = blendIds, long1 = lite ? 1.3 : 1.12, near = !lite && !LITE, unseen = moving && !clear ? -.35 : -2; let size = 0; // 움직이는 동안 안 보이는 뒤쪽은 나중에(멈추면 다 다듬어요)
  for (let i = 0, k = 0; i < count; i++, k += 3) {
    const x = N[k], y = N[k + 1], z = N[k + 2], l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); N[k] = x * l; N[k + 1] = y * l; N[k + 2] = z * l;
    if (z * l < unseen) continue; if (G[i] > long1 || K[i] > .02 || Q[i] > .02 || D[i] > .006 || D[i] < -.006 || near && Math.abs(P[k] - B[k]) + Math.abs(P[k + 1] - B[k + 1]) + Math.abs(P[k + 2] - B[k + 2]) > .003) ids[size++] = i;
  }
  for (let round = lite || LITE ? 2 : 3; round > 0; round--) for (let t = 0; t < size; t++) {
    const i = ids[t], k = i * 3, a = start[i], b = start[i + 1], w = .8 / (b - a); let x = 0, y = 0, z = 0;
    for (let j = a; j < b; j++) { const q = nbr[j] * 3; x += N[q]; y += N[q + 1]; z += N[q + 2]; }
    N[k] = N[k] * .2 + x * w; N[k + 1] = N[k + 1] * .2 + y * w; N[k + 2] = N[k + 2] * .2 + z * w;
  }
  for (let t = 0; t < size; t++) { const k = ids[t] * 3, x = N[k], y = N[k + 1], z = N[k + 2], l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); N[k] = x * l; N[k + 1] = y * l; N[k + 2] = z * l; }
}
function shade(intermediate = false, previous = 0) {
  if (shape === 'sheet' && sheetEnd) return shadeSheetBand();
  // 그물 분할과 오므리기, 손을 뗀 뒤의 흐름까지 반영해 부피를 맞춰요.
  const conserve = bulk > 0 && !sacky() && !watery() && !gumU.vac.value;
  if (shape !== 'sheet') floorZ = bottomOf(P);
  const resized = conserve && refill(P, floorZ) !== 1;
  const localCut = previous && !resized && count - previous < count * .04;
  if (localCut) {
    const mask = full.relinked;
    for (let i = 0; i < count; i++) if (i >= previous || mask[i]) G[i] = around(P, i) / L0[i];
  } else {
    for (let i = 0; i < count; i++) G[i] = around(P, i) / L0[i];
  }
  let dug = false; if (shape !== 'sheet') for (let i = 0; i < count; i++) if (K[i] > .01 || Q[i] > .01) { dug = true; break; }
  V.set(P);
  const air = wax || shape === 'sheet' ? 0 : gumU.vac.value; if (air) { if (crumpledOf !== geo) crumple(); dug = true; }
  if (dug) { // 골은 겉면에만 파요 → 몸통이 둥글게 뭉쳐도 손가락 길은 또렷하게 남아요
    if (rawNormals.length < full.P.length) rawNormals = new Float32Array(full.P.length);
    if (localCut) repairFaceP(previous);
    else face(P, false, rawNormals);
    dig(air);
    floorZ = bottomOf(V);
  }
  if (shape !== 'sheet') floor.position.z = mesh.position.z + floorZ * mesh.scale.z - .004;
  face(V, dug && conserve);
  // 길게 늘어난 살은 세모가 길쭉해져서 자글거려요: 이웃과 섞어 매끈하게
  if (shape !== 'sheet') normalizeSurface();
  if (!intermediate) finishShade();
}
// 12/24 '진짜같이': 오목한 데는 같은 색이 깊어지고 봉긋한 데는 환해져요. 이웃 점들이 겉면보다 위에 있으면 오목(+), 아래면 볼록(-)
let hollow = new Float32Array(0), seenIds = new Uint32Array(0), tall0 = 1, hollowOf = 0, hollowBeat = 0, moving = false;
function readHollow() {
  if (hollow.length < full.D.length) hollow = new Float32Array(full.D.length); if (seenIds.length < count) seenIds = new Uint32Array(full.D.length);
  const A = hollow, ids = seenIds, unseen = moving && !clear ? -.25 : -2; let size = 0; // 움직이는 동안 안 보이는 뒤쪽은 나중에
  for (let i = 0, k = 0; i < count; i++, k += 3) {
    const nz = N[k + 2]; if (nz < unseen) continue; ids[size++] = i;
    const a = start[i], b = start[i + 1], x = V[k], y = V[k + 1], z = V[k + 2], nx = N[k], ny = N[k + 1], far = L0[i] * G[i]; let m = 0;
    for (let j = a; j < b; j++) { const q = 3 * nbr[j]; m += (V[q] - x) * nx + (V[q + 1] - y) * ny + (V[q + 2] - z) * nz; }
    const c = 3.2 * m / ((b - a || 1) * (far * far + 6e-4)) * (tow.loose > .01 ? 1 - .85 * Math.min(1, tow.loose / .4) * ss(1.1, 1.6, G[i]) : 1); A[i] = c > 9 ? 9 : c < -9 ? -9 : c;
  }
  for (let round = LITE || lite ? 2 : 3; round > 0; round--) for (let t = 0; t < size; t++) { // 둘레까지 번지게
    const i = ids[t], a = start[i], b = start[i + 1]; let m = 0; for (let j = a; j < b; j++) m += A[nbr[j]]; A[i] = .25 * A[i] + .75 * m / (b - a || 1);
  }
}
function finishShade(first = 0, end = count) {
  const cave = shape !== 'sheet';
  if (cave) { if (moving && hollowOf && count >= hollowOf && (hollowBeat ^= 1)) for (let v = hollowOf; v < count; v++) hollow[v] = hollow[parent[v]]; else readHollow(); hollowOf = count; } // 움직이는 동안 오목한 그늘은 두 장에 한 번만 다시 읽어요
  touchSpan(geo.attributes.grow, first, end);
  if (stirDirty) { touchSpan(geo.attributes.stir, first, end); stirDirty = false; }
  if (laneDirty) { touchSpan(geo.attributes.lane, first, end); laneDirty = false; }
  const silky = !!feelU.silk.value, tall = 1 / Math.max(.2, tall0), C = geo.attributes.color.array; // 색은 그릴 때 물결에서 가져오고, 여기에는 [진하기, 그늘, 하얘짐]만 적어 둬요
  for (let i = first, k = 3 * first; i < end; i++, k += 3) {
    if (shape === 'sheet') {
      const l = 1 / (hypot(N[k], N[k + 1], N[k + 2]) || 1); N[k] *= l; N[k + 1] *= l; N[k + 2] *= l;
    }
    const h = cave ? hollow[i] + 1 : 0, dip1 = h > 0 ? Math.min(.75, .15 * h) : Math.max(-.30, .07 * h);
    if (cave && silky) { // 밀크: 그늘은 눌린 깊이보다 '얼마나 오목한지'를 따라가요 → 벽은 부드럽고 바닥은 환해요
      const d = Math.min(1, Math.max(0, .34 * D[i] + .36 * K[i] + Math.max(0, dip1)));
      const slim = 1 - ss(.16, .74, (V[k + 2] - floorZ) * tall); C[k] = 1 + .55 * d; C[k + 1] = (1 - .34 * d - .5 * Math.min(0, dip1)) * (1 + (.17 * slim + .09 * ss(1.35, 2.5, G[i])) * (1 - d)); C[k + 2] = .2 * (1 - 1 / Math.max(1, .3 + .7 * G[i])); continue;
    }
    const d = Math.min(1, Math.max(0, shape === 'sheet' ? D[i] : (clear ? .8 : .9) * D[i] + (clear ? 1.0 : .45) * K[i] + .5 * Math.max(0, dip1))), m = 1 - .5 * d; // 12/21 사용자 '손가락으로 눌러도 자국이 안 나': 맑은 슬라임은 골이 진한 색으로 또렷하게
    if (clear) { // 맑은 슬라임: 가운데는 물처럼 옅고, 두꺼워 보이는 가장자리만 색이 진해요
      const thin = 1 / Math.max(1, .35 + .65 * G[i]), e = 1 - Math.max(0, N[k + 2]), g = shape === 'sheet' ? thin * (.34 + .9 * e) + .85 * d : thin ** 1.25 * (.62 + .85 * e * e) + .85 * d;
      C[k] = g; C[k + 1] = 1 - .2 * d; C[k + 2] = 0; continue;
    }
    // 깊은 곳은 검어지지 않고 같은 색이 진해져요. 길게 늘어난 곳은 얇아져서 살짝 옅어요
    const thin = .2 * (1 - 1 / Math.max(1, .3 + .7 * G[i]));
    C[k] = 1 + .5 * d; C[k + 1] = m; C[k + 2] = thin;
  }
  for (let i = first; i < end; i++) if (D[i] < -.02) { const l = Math.min(.5, -D[i]) * (clear ? .8 : .7); C[3 * i + 2] += (1 - C[3 * i + 2]) * l; }
  for (const n of ['position', 'normal', 'color', ...(coreU.firm.value ? ['rest'] : [])]) touchSpan(geo.attributes[n], first, end);
}

// ── 파츠: 크기는 그대로, 살에 붙어 따라다녀요
let charms = null, seats = [], haloed = 1.28, prickly = 0;
const charmTex = new T.CanvasTexture(art.atlas); charmTex.colorSpace = T.SRGBColorSpace;
const charmMat = new T.MeshBasicMaterial({ map: charmTex, alphaTest: .4, vertexColors: true, side: T.DoubleSide, transparent: true });
const innerMat = new T.MeshBasicMaterial({ map: charmTex, alphaTest: .12, vertexColors: true, side: T.DoubleSide, transparent: true, opacity: .5, depthTest: false, depthWrite: false });
// 12/25 '파츠가 스티커 같아요': 진짜는 파츠 위에도 얇은 슬라임 막이 덮여요 → 겉면 방향(CALM 그림)을 읽어서 같은 하얀 창문 빛이 파츠 위로도 지나가고, 그늘진 쪽 파츠는 같이 어두워져요
const filmU = { film: { value: 1 }, filmOn: { value: 0 } }; let filmDue = true;
for (const [m, deep] of [[charmMat, false], [innerMat, true]]) {
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, calmU, filmU);
    sh.vertexShader = 'varying vec2 vAt;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvAt=gl_Position.xy/gl_Position.w*.5+.5;');
    sh.fragmentShader = 'varying vec2 vAt;uniform sampler2D calm;uniform float filmOn,film;\n' + LAMPS + '\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      if(filmOn>.5){vec4 sm=texture2D(calm,vAt);float sl=length(sm.xyz);if(sl>.02){vec3 nv=sm.xyz/sl;nv=normalize(vec3(nv.xy,max(nv.z,.12)));
        float wrap=.5+.5*dot(nv,normalize(vec3(-.42,.58,.70)));outgoingLight*=mix(.70,1.04,smoothstep(.22,.92,wrap));
        ${deep ? '' : `if(film>0.){vec3 sr=vec3(2.*nv.z*nv.xy,2.*nv.z*nv.z-1.);float s=min(1.,lamps(nv,1.))*film,halo=pow(max(0.,dot(sr,vec3(-.501,.622,.602))),9.)*.16*film;outgoingLight+=(vec3(1.02)-outgoingLight)*halo;outgoingLight=mix(outgoingLight,vec3(1.03+.40*s*s),s*.60);}`}}}
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => deep ? 'charm-in' : 'charm-top';
}
const dotCanvas = document.createElement('canvas'); dotCanvas.width = dotCanvas.height = 64;
{ const g = dotCanvas.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, '#fff'); r.addColorStop(.45, '#fffa'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
const dotTex = new T.CanvasTexture(dotCanvas);
const underMat = new T.MeshBasicMaterial({ map: dotTex, color: 0x402030, transparent: true, opacity: .34, depthWrite: false });
let sparkMat = null; const sparkLook = () => sparkMat ||= new T.MeshBasicMaterial({ map: dotTex, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
function rnd(i) { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }
function quads(n, material) {
  const g = new T.BufferGeometry(), idx = new Uint32Array(n * 6), uv = new Float32Array(n * 8);
  for (let i = 0; i < n; i++) idx.set([4 * i, 4 * i + 1, 4 * i + 2, 4 * i, 4 * i + 2, 4 * i + 3], 6 * i);
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 12), 3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 12).fill(1), 3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(idx, 1));
  const m = new T.Mesh(g, material); m.frustumCulled = false; scene.add(m); return m;
}
function placeCharms() {
  placeGrains();
  if (charms) { for (const m of charms) { scene.remove(m); m.geometry.dispose(); } charms = null; }
  seats = []; prickly = 0; const slots = art.slots; if (!slots.length) return; const sharp = art.sharp || new Map(); prickly = slots.filter(q => sharp.has(q)).length / slots.length;
  const few = shape === 'sheet' ? 250 : 210, want = Math.round(few * (1 + Math.min(1, Math.max(0, slots.length - 60) / 140)) * (1 - .06 * prickly)), gap = (shape === 'sheet' ? .165 : .150) * Math.sqrt(few / want) * 1, grid = new Map(), near = (x, y, z, far) => { const a = Math.floor(x / .16), b = Math.floor(y / .16), c = Math.floor(z / .16); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let l = -1; l < 2; l++) { const q = grid.get(key3(a + i, b + j, c + l)); if (q) for (const v of q) if (hypot(P[3 * v] - x, P[3 * v + 1] - y, P[3 * v + 2] - z) < far) return true; } return false; }, seat = (v, x, y, z) => { const k = key3(Math.floor(x / .16), Math.floor(y / .16), Math.floor(z / .16)), q = grid.get(k); q ? q.push(v) : grid.set(k, [v]); }; /* 12/21 사용자 '파츠 더 많이': 60개 위로는 넣을수록 빽빽하게(200개면 두 배) */
  /* 12/25 '다른 파츠도 확인해 봤니': 점이 촘촘한 꼭대기에만 파츠가 줄줄이 겹쳤어요 → 겉넓이만큼 고르게 앉혀요 */
  const wide = new Float64Array(count); for (let q = 0; q < tri.length; q += 3) { const a = 3 * tri[q], b = 3 * tri[q + 1], c = 3 * tri[q + 2], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2], e = hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx); wide[a / 3] += e; wide[b / 3] += e; wide[c / 3] += e; }
  for (let i = 1; i < count; i++) wide[i] += wide[i - 1]; const pick = r => { r *= wide[count - 1]; let a = 0, b = count - 1; while (a < b) { const m = a + b >> 1; if (wide[m] < r) a = m + 1; else b = m; } return a; }, dense = (few / want) ** .5;
  for (let t = 0; t < want * 14 && seats.length < want; t++) {
    let v = 0, far = -1; for (let c = 0; c < 4; c++) { const w = 3 * pick(rnd(4 * t + c + 1)); let d = 9; for (const q of seats) { const u = 3 * q.v, i = P[u] - P[w], j = P[u + 1] - P[w + 1], l = P[u + 2] - P[w + 2], e = i * i + j * j + l * l; if (e < d) d = e; } if (d > far) { far = d; v = w / 3; } } /* 네 자리 가운데 가장 빈 곳에 → 몰린 곳 없이 */
    const x = P[3 * v], y = P[3 * v + 1], z = P[3 * v + 2];
    const slot = slots[seats.length % slots.length], kind = sharp.get(slot), big = kind ? Math.max(0, 1 - seats.length / (.26 * want)) : 0, star1 = kind && prick(t, kind, big); if (kind ? seats.some(q => { const u = 3 * q.v; return hypot(P[u] - x, P[u + 1] - y, P[u + 2] - z) < .84 * (q.size + star1.size); }) : near(x, y, z, gap)) continue; seat(v, x, y, z); /* 별은 큰 것부터 앉히고, 작은 별이 사이를 채워요. 서로 안 겹치게 */
    seats.push({ v, turn: rnd(t + 500) * 6.283, glass: art.glass && art.glass.has(slot), tx: (rnd(t + 1300) - .5) * .9, ty: (rnd(t + 1700) - .5) * .9, size: (.059 + .056 * rnd(t + 900) ** 1.4) * (want > few ? dense : 1) * (art.fine && art.fine.has(slot) ? 1.45 : 1) /* 병·음료처럼 속이 자잘한 파츠는 크게 */, slot });
    if (kind) Object.assign(seats.at(-1), star1);
  }
  if (prickly) for (let t = 0, shown = seats.length; t < shown * prickly * .9; t++) { const v = pick(rnd(t + 7001)), slot = slots[(3 * t + 1) % slots.length], kind = sharp.get(slot); if (kind) seats.push(Object.assign({ v, turn: rnd(t + 7500) * 6.283, slot, deep: 1.10 + .5 * rnd(t + 7900) }, prick(t + 7000, kind * .86, 0))); }
  const under = quads(seats.length, underMat), top = quads(seats.length, charmMat), inner = quads(seats.length, innerMat); under.renderOrder = 1; top.renderOrder = 2; inner.renderOrder = .5; charms = [under, top, inner]; filmU.film.value = prickly > .5 ? 0 : 1; charmMat.alphaTest = prickly > .5 ? .2 : .4; innerMat.opacity = prickly > .5 ? .66 : .62; if (shine) { scene.remove(shine); shine.geometry.dispose(); shine = null; } sparks = 0; if (prickly) { shine = quads(SPARKS, sparkLook()); shine.renderOrder = 3; shine.visible = false; { const a = shine.geometry.attributes.uv.array; for (let i = 0; i < SPARKS; i++) a.set([0, 0, 1, 0, 1, 1, 0, 1], 8 * i); } }
  seats.forEach((s, i) => {
    const c = art.columns, u = s.slot % c, w = Math.floor(s.slot / c), a = top.geometry.attributes.uv.array, b = under.geometry.attributes.uv.array;
    const z = inner.geometry.attributes.uv.array;
    [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([x, y], j) => { a[8 * i + 2 * j] = (u + .02 + .96 * x) / c; a[8 * i + 2 * j + 1] = 1 - (w + .98 - .96 * y) / c; z[8 * i + 2 * j] = a[8 * i + 2 * j]; z[8 * i + 2 * j + 1] = a[8 * i + 2 * j + 1]; b[8 * i + 2 * j] = x; b[8 * i + 2 * j + 1] = y; });
  });
}
// ── 크런치 알갱이: 겉면 점에 하나씩 박혀서 살을 그대로 따라다녀요. 크기는 그대로, 놓인 방향도 살과 같이 돌아가요
let floats = null, sets = [], grains = 0, grainSeats = [], stock = null, reach0 = .04, pour = null;
const SCOOPS = 6; // 만들기: 여섯 숟가락이면 가득
const key3 = (a, b, c) => a + ',' + b + ',' + c;
function placeGrains() {
  for (const o of sets) { scene.remove(o.mesh); o.mesh.geometry.dispose(); o.mesh.material.dispose(); o.mesh.dispose(); } sets = []; grains = 0; grainSeats = []; floats = null; reach0 = .04; full.U.fill(0); coreU.firm.value = 0; coreU.soft = 0; gumU.peak.value = 0; coreU.hollow.value = 0; coreU.thin.value = 0; coreU.sunk.value = 0; coreU.cut.value = fill && fill.loose ? -99 : 99;
  const whole = fill && !fill.mix, items = fill ? fill.mix || (fill.piece ? [fill.piece] : []) : [];
  if (!items.length) return;
  // 이전 버전의 저장물은 원본을 보존하고, 현재 그릴 수 있는 알갱이만 펼친다.
  stock ||= crunchPieces(T, renderer);
  const names = [], list = [], skipped = new Set();
  for (const item of items) {
    const p = typeof item === 'string' ? [item] : item;
    if (!Array.isArray(p) || !p.length || typeof p[0] !== 'string' || p[0] in Object.prototype) continue;
    const name = p.join();
    if (skipped.has(name)) continue;
    if (!names.includes(name)) {
      const g = stock(...p);
      if (!g) { skipped.add(name); continue; }
      names.push(name);
      sets.push({ g, gap: g.gap * (shape === 'sheet' ? .9 : 1), seats: [] });
    }
    list.push(p);
  }
  if (!list.length) { coreU.cut.value = 99; return; }
  const CUT = Math.max(...sets.map(o => o.g.size * o.gap)) * 1.02, cells = new Map(), put = (v, row) => { const at = key3(Math.floor(P[3 * v] / CUT), Math.floor(P[3 * v + 1] / CUT), Math.floor(P[3 * v + 2] / CUT)); cells.has(at) || cells.set(at, []); cells.get(at).push(row); };
  let skinArea = 0; if (!whole) for (let i = 0; i < tri.length; i += 3) { const a = 3 * tri[i], b = 3 * tri[i + 1], c = 3 * tri[i + 2], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; skinArea += .5 * hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx); }
  let t = 0, used = 0, top = 0;
  if (fill.core === 'water' && shape !== 'sheet') return fillWater(list, names);
  const syrup = fill.core === 'slime'; const loose = !!fill.loose, part = loose && making ? list.length : SCOOPS; coreU.soft = loose ? 0 : .42 * Math.min(.15, sets[0].g.size); coreU.firm.value = +(loose && shape !== 'sheet'); coreU.hollow.value = fill.goo ? 0 : coreU.firm.value; /* 12/20 사용자 '왜 내부에 다른게 보이지': 비즈만 든 공은 속 덩어리를 아예 안 그려요. 틈으로는 안쪽 비즈만 보여요 */ if (fill.goo) coreU.firm.value = 0; coreU.thin.value = fill.goo ? 1 : 0; coreU.sunk.value = fill.goo ? .27 : loose ? shape === 'ball' ? Math.max(.30, 2.7 * Math.max(...sets.map(o => o.g.size))) : .22 : coreU.soft * gumU.vac.value; if (!loose || part >= SCOOPS) coreU.cut.value = 99;
  const sow = (o, scoop, tight, deep, tries, quota) => { // 빈 데 없이 골고루
    const g = o.g, most = g.most || 1300;
    for (let miss = 0; miss < tries && o.seats.length < most && used < quota; t++) {
      const v = Math.floor(rnd(t * 1.37 + 5000) * count), x = P[3 * v], y = P[3 * v + 1], z = P[3 * v + 2]; if (shape === 'sheet' && (Math.abs(x) > halfW * 1.15 || Math.abs(y) > halfH * 1.1)) continue;
      const a = Math.floor(x / CUT), b = Math.floor(y / CUT), c = Math.floor(z / CUT), size = g.size * (g.vary ? 1 - g.vary * rnd(t + 71) : .93 + .14 * rnd(t + 71)), room = .5 * o.gap * size; let free = true;
      for (let i = -1; i < 2 && free; i++) for (let j = -1; j < 2 && free; j++) for (let k = -1; k < 2 && free; k++) for (const q of cells.get(key3(a + i, b + j, c + k)) || []) if (hypot(q[0] - x, q[1] - y, q[2] - z) < tight * (room + q[3])) { free = false; break; }
      if (!free) { miss++; continue; } miss = 0; put(v, [x, y, z, room]); used += Math.PI * room * room;
      const e = new T.Euler(), r = k => rnd(t * 3.1 + k) - .5; if (g.lay === 'free') e.set(r(1) * 6.2, r(2) * 6.2, r(3) * 6.2); else if (g.lay === 'side') e.set(Math.PI / 2 + r(1) * .25, r(2) * .25, r(3) * 6.2, 'ZYX'); else e.set(r(1) * 2 * g.tilt, r(2) * 2 * g.tilt, r(3) * 6.2);
      const q = { v, w: nbr[start[v]], o, i: o.seats.length, scoop, wait: .55 * rnd(t + 33), room, size, sink: g.sink * size + (g.lay === 'free' ? .22 * size * rnd(t + 17) : 0) + deep * size * .55, turn: new T.Quaternion().setFromEuler(e), cut: g.cuts ? Math.floor(rnd(t + 7) * g.cuts) : 0 }; o.seats.push(q); grainSeats.push(q);
    } };
  const of = p => sets[names.indexOf(p.join())], PACK = [[1, 0, 500], [.88, 0, 500], [.78, 0, 900], [.74, 1, 900]], under = () => { top = grainSeats.length; cells.clear(); used = 0; for (const q of grainSeats) put(q.v, [P[3 * q.v], P[3 * q.v + 1], P[3 * q.v + 2], q.room * .62]); };
  // 반죽 없이 비즈만 (12/20 사용자 '완전히 비즈들만 있는 거, 고무공에 넣어서'): 고무 바로 밑에 한 겹, 그 안에 또 한 겹. 만드는 동안은 바닥부터 차오르고 맨 위는 수북해요
  const pack = () => {
    let lo = 9, hi = -9; for (let i = 0; i < count; i++) { const y = P[3 * i + 1]; if (y < lo) lo = y; if (y > hi) hi = y; }
    const level = k => { if (k <= 0) return lo - 1; if (k >= SCOOPS) return hi + 1; let a = -1, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; (2 + 3 * m - m ** 3) / 4 < k / SCOOPS ? a = m : b = m; } return lo + (hi - lo) * (a + 1) / 2; };
    const add = (o, v, scoop, sink, size, row) => { const up = o.g.face || (o.g.cuts ? 1.1 : 0), e = up ? new T.Euler(up * (rnd(t + 1) - .5), up * (rnd(t + 2) - .5), 6.2 * rnd(t + 3)) : new T.Euler(6.2 * rnd(t + 1), 6.2 * rnd(t + 2), 6.2 * rnd(t + 3)), q = { v, w: nbr[start[v]], o, i: o.seats.length, scoop, wait: .55 * rnd(t + 33), room: row[3], size, sink, turn: new T.Quaternion().setFromEuler(e), cut: o.g.cuts ? Math.floor(rnd(t + 7) * o.g.cuts) : 0 }; o.seats.push(q); grainSeats.push(q); };
    const lay = (from, to, scoop, choose, deep) => { const pool = []; for (let i = 0; i < count; i++) if (P[3 * i + 1] >= from && P[3 * i + 1] < to && (shape !== 'sheet' || Math.abs(P[3 * i]) < halfW * 1.15 && Math.abs(P[3 * i + 1]) < halfH * 1.1)) pool.push(i); if (!pool.length) return;
      for (const tight of sets.every(o => o.g.firm) ? [1, .95, .9] : [1, .86, .72]) for (let miss = 0; miss < 420 && grainSeats.length < 5200; t++) { const v = pool[Math.floor(rnd(t * 1.37 + 5000) * pool.length)], o = choose(t), g = o.g, x = P[3 * v], y = P[3 * v + 1], z = P[3 * v + 2], size = g.size * (g.vary ? 1 - g.vary * rnd(t + 71) : .93 + .14 * rnd(t + 71)), room = .5 * o.gap * size; if (hit(x, y, z, room, tight)) { miss++; continue; } miss = 0; const row = [x, y, z, room]; put(v, row); add(o, v, scoop, (deep === 2 ? 1.1 : deep ? 1.9 : .72) * size * (g.lay === 'flat' && !deep ? (g.high ?? 1) : 1) + .2 * size * rnd(t + 17), size, row); } };
    const hit = (x, y, z, room, tight) => { const a = Math.floor(x / CUT), b = Math.floor(y / CUT), c = Math.floor(z / CUT); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) for (const q of cells.get(key3(a + i, b + j, c + k)) || []) if (hypot(q[0] - x, q[1] - y, q[2] - z) < tight * (room + q[3])) return true; return false; };
    const thin = g => g.lay === 'flat' && (g.high ?? 1) < .2; // 별처럼 얇은 건 틈이 많아서 사이에 한 겹 더
    if (!making || !list.length) { const any = k => of(list[Math.floor(rnd(k + 91) * list.length)]); lay(-99, 99, 0, any, 0); top = grainSeats.length; cells.clear(); lay(-99, 99, 0, any, 1); const flat = sets.filter(o => thin(o.g)); if (flat.length && flat.length * 2 >= sets.length) { cells.clear(); lay(-99, 99, 0, k => flat[Math.floor(rnd(k + 57) * flat.length)], 2); } return; }
    for (const deep of [0, 1, 2]) { cells.clear(); list.forEach((p, i) => { if (deep === 2 && !thin(of(p).g)) return; t = 4000 * (2 * i + deep); lay(level(i), level(i + 1), i, () => of(p), deep); }); if (!deep) top = grainSeats.length; }
    list.forEach((p, i) => { if (i + 1 >= SCOOPS) return; const y0 = level(i + 1), R = Math.sqrt(Math.max(0, 1 - y0 * y0)) * .95, o = of(p), seen = []; if (R < 1e-5) return; t = 4000 * (40 + i); for (let miss = 0; miss < 160 && seen.length < 420; t++) { const r = R * Math.sqrt(rnd(t * 1.7 + 9)), a = 6.283 * rnd(t * 2.3 + 4), x = r * Math.cos(a), z = r * Math.sin(a), size = o.g.size * (.93 + .14 * rnd(t + 71)), room = .5 * o.gap * size; if (seen.some(q => hypot(q[0] - x, q[1] - z) < .8 * (room + q[2]))) { miss++; continue; } miss = 0; seen.push([x, z, room]);
      const y = y0 + .17 * (1 - (r / R) ** 2) - size * .3, l = hypot(x, y, z) || 1; let v = 0, best = -9; for (let j = 0; j < count0; j++) { const dot = P[3 * j] * x + P[3 * j + 1] * y + P[3 * j + 2] * z; if (dot > best) { best = dot; v = j; } } add(o, v, i, Math.max(0, best / l - l), size, [P[3 * v], P[3 * v + 1], P[3 * v + 2], room]); grainSeats[grainSeats.length - 1].heap = 1; } });
    coreU.cut.value = part < SCOOPS ? level(part) - .05 : 99; if (pour) { pour.cut = coreU.cut.value; coreU.cut.value = level(part - 1) - .05; }
  };
  if (loose) pack(); else
  if (whole) for (const [tight, deep, tries] of sets[0].g.pack || PACK) { if (deep) under(); sow(sets[0], 0, tight, deep, tries, Infinity); }
  else if (syrup) { const foil = p => { const g = of(p).g; return g.lay === 'flat' && (g.high ?? 1) < .2; }; // 슬라임 속: 알갱이가 드문드문, 깊이도 제각각 떠 있어요
    list.forEach((p, i) => sow(of(p), i, 1.12, 0, 260, (i + 1) / SCOOPS * skinArea * (foil(p) ? .40 : .14))); under(); cells.clear(); list.forEach((p, i) => sow(of(p), i, foil(p) ? .9 : 1.3, 0, 160, used + skinArea * (foil(p) ? .05 : .02))); const deepest = shape === 'ball' ? .62 : shape === 'sheet' ? .05 : .26; grainSeats.forEach((q, i) => q.sink = q.size * (q.o.g.lay === 'flat' ? .5 : 1) + .015 + (i < top ? .16 * rnd(i + 41) : .2 + rnd(i + 43) * .8) * deepest); }
  else if (fill.core === 'clay') list.forEach((p, i) => { for (const tight of [1.25, 1.12, 1.02]) sow(of(p), i, tight, 0, 420, (i + 1) / SCOOPS * skinArea * .80); }); // 클레이 속: 알갱이끼리 겹쳐 잘려 보이지 않게 한 겹만, 띄엄띄엄
  else { list.forEach((p, i) => { for (const tight of [1, .88, .78, .7]) sow(of(p), i, tight, 0, fill.own ? 900 : 260, (i + 1) / SCOOPS * skinArea * (fill.own ? 1.25 : .86)); }); if (list.length >= SCOOPS) { under(); list.forEach((p, i) => sow(of(p), i, .74, 1, 200, (i + 1) / SCOOPS * skinArea * .5)); } }
  // 공기를 빼면 고무가 달라붙을 높이를 점마다 적어 둬요
  if (!syrup && shape !== 'sheet') tuckIn(); const U = full.U; reach0 = 0; for (const q of grainSeats.slice(0, top || grainSeats.length)) reach0 = Math.max(reach0, q.size * (q.o.g.high ?? 1) - q.sink);
  for (const q of grainSeats) q.poke = q.size * .34 * (rnd(q.v * .73 + q.size * 900) - .42); // 알마다 튀어나온 정도가 달라요
  const low = -(loose ? .75 : .5) * Math.min(.15, sets[0].g.size); cells.clear(); for (const q of grainSeats) if (!q.heap) put(q.v, [P[3 * q.v], P[3 * q.v + 1], P[3 * q.v + 2], q.size, q.sink - q.poke, q.o.g.high ?? 1]);
  for (let i = 0, k = 0; i < count; i++, k += 3) { const a = Math.floor(P[k] / CUT), b = Math.floor(P[k + 1] / CUT), c = Math.floor(P[k + 2] / CUT); let h = low; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const q of cells.get(key3(a + x, b + y, c + z)) || []) { const d2 = (q[0] - P[k]) ** 2 + (q[1] - P[k + 1]) ** 2 + (q[2] - P[k + 2]) ** 2, r2 = q[3] * q[3] * 1.1; if (d2 < r2) h = Math.max(h, q[5] * Math.sqrt(r2 - d2) - q[4]); } U[i] = h; }
  { const O = U.slice(0, count), A = new Float32Array(count); const taut = Math.max(3, Math.min(14, Math.round(sets[0].g.size * 62))); for (let pass = 0; pass < taut; pass++) { A.set(U.subarray(0, count)); for (let i = 0; i < count; i++) { let m = 0; for (let j = start[i]; j < start[i + 1]; j++) m += A[nbr[j]]; U[i] = Math.max(O[i] * (O[i] > 0 ? .97 : 1), .35 * A[i] + .65 * m / (start[i + 1] - start[i])); } } } gumU.peak.value = reach0; for (const q of grainSeats) if (q.tip !== undefined) reach0 = Math.max(reach0, q.tip);
  sets = sets.filter(o => { if (o.seats.length) return true; o.g.geo.dispose(); o.g.mat.dispose(); return false; }); grains = grainSeats.length;
  meshGrains();
}
// 알갱이 끝이 고무를 뚫지 않게: 돌려 놓은 모양 그대로 바깥으로 얼마나 튀어나오는지 재서, 넘치는 만큼 속으로 더 앉혀요 (12/20 사용자 '뚫고 나오는건 별로')
const tipsOf = new Map(), tipAt = new T.Vector3();
const gp2 = new T.Vector3(); function tuckIn() {
  const bow = shape === 'ball' ? .55 : shape === 'donut' ? .9 : 1.1, brim = shape === 'star' || shape === 'cloud' ? .058 : .085;
  for (const { g, seats } of sets) {
    let tips = tipsOf.get(g.geo.uuid); if (!tips) { const A = g.geo.attributes.position, step = Math.max(1, Math.floor(A.count / 160)); tips = []; for (let i = 0; i < A.count; i += step) tips.push(A.getX(i), A.getY(i), A.getZ(i)); if (tipsOf.size > 60) tipsOf.clear(); tipsOf.set(g.geo.uuid, tips); }
    for (const q of seats) { if (q.heap) continue; let out = -9; for (let i = 0; i < tips.length; i += 3) { tipAt.set(tips[i], tips[i + 1], tips[i + 2]).applyQuaternion(q.turn).multiplyScalar(q.size); out = Math.max(out, tipAt.z + bow * (tipAt.x ** 2 + tipAt.y ** 2)); }
      const over = out - q.sink - brim; q.over = Math.max(0, over); if (over > 0) q.sink += over; q.tip = out - q.sink; }
  }
}
function meshGrains() {
  for (const { g, seats: mine } of sets) {
    const rise = new T.InstancedBufferAttribute(new Float32Array(4 * mine.length), 4); rise.setUsage(T.DynamicDrawUsage); g.geo.setAttribute('rise', rise); const m = new T.InstancedMesh(g.geo, lightGrain(g.mat), mine.length); mine[0].o.mesh = m; m.userData.rise = rise; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = !g.mat.transparent; m.renderOrder = 1; if (inClear()) m.layers.set(1); // 투명한 속에서는 겉면을 통해서만 보여요(밖으로 삐져나와 보이지 않아요)
    if (fill && fill.loose && g.mat.transparent) { g.mat.transparent = false; g.mat.opacity = 1; g.mat.defines = { ...g.mat.defines, SOLID: '' }; g.mat.needsUpdate = true; m.receiveShadow = true; }
    const pose = g.cuts ? new T.Mesh(g.geo, g.mat) : null; mine.forEach((q, i) => { m.setColorAt(i, tint.setHex(g.tone(shape === 'sheet' ? n.set(Math.sin(2.3 * P[3 * q.v] + 1.1 * P[3 * q.v + 1]), Math.cos(1.9 * P[3 * q.v + 1] - .8 * P[3 * q.v]), Math.sin(1.4 * P[3 * q.v] - 2.1 * P[3 * q.v + 1])).normalize() : n.set(N[3 * q.v], N[3 * q.v + 1], N[3 * q.v + 2])))); if (g.mini && HUE[shape]) tint.setHex(HUE[shape](...lean(shape, [base[3 * q.v], base[3 * q.v + 1], base[3 * q.v + 2]], -1), rnd(q.v * .37 + 3))); tint.multiplyScalar(g.firm || g.mini ? .96 + .05 * rnd(i * 3.7 + 11) : .90 + .16 * rnd(i * 3.7 + 11)); q.tint = tint.clone(); if (pose) { pose.morphTargetInfluences.forEach((_, j, A) => A[j] = +(j + 1 === q.cut)); m.setMorphAt(i, pose); } });
    if (pose) m.morphTexture.needsUpdate = true; scene.add(m);
  }
}
const gm = new T.Matrix4(), gq = new T.Quaternion(), gs = new T.Vector3(), gp = new T.Vector3();
// 눌린 자국의 그림자: 자국 깊이를 작은 칸에 적어 두고, 비즈마다 둘레 벽이 얼마나 높은지 봐서 어둡게 해요(왼쪽 위에서 빛이 와요)
const DIM = 72, WIDE = 1.7, dimY = new Float32Array(DIM * DIM), dimN = new Float32Array(DIM * DIM), WAYS = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
function shadeMap() {
  const Y = full.Y, c = DIM / (2 * WIDE); let any = 0; for (let i = 0; i < count; i++) if (Y[i] > any) any = Y[i]; if (any < .01) return false; dimY.fill(0); dimN.fill(0);
  for (let i = 0, k = 0; i < count; i++, k += 3) { if (H[k + 2] < .05) continue; const a = Math.floor((P[k] + WIDE) * c), b = Math.floor((P[k + 1] + WIDE) * c); if (a < 0 || b < 0 || a >= DIM || b >= DIM) continue; dimY[b * DIM + a] += Y[i]; dimN[b * DIM + a]++; }
  for (let i = 0; i < dimY.length; i++) if (dimN[i]) dimY[i] /= dimN[i]; return true;
}
function wallAt(x, y) { const c = DIM / (2 * WIDE), u = (x + WIDE) * c - .5, v = (y + WIDE) * c - .5, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= DIM - 1 || j >= DIM - 1) return 0; const a = u - i, b = v - j, o = j * DIM + i; return (dimY[o] * (1 - a) + dimY[o + 1] * a) * (1 - b) + (dimY[o + DIM] * (1 - a) + dimY[o + DIM + 1] * a) * b; }
function gloom(k, v) {
  const front = ss(0, .3, H[k + 2]); if (!front) return 1; const x = P[k], y = P[k + 1], d = full.Y[v]; let around = 0, cast = 0;
  for (const [a, b] of WAYS) { let top = 0; for (const t of [.07, .15, .26]) top = Math.max(top, (d - wallAt(x + a * t, y + b * t)) / t); around += top / hypot(1, top); }
  for (const t of [.05, .10, .16, .23, .31]) cast = Math.max(cast, d - wallAt(x - .6 * t, y + .8 * t) - .55 * t); // 빛이 오는 쪽 벽에 가렸나
  const lit = (N[k] - H[k]) * -.45 + (N[k + 1] - H[k + 1]) * .62 + (N[k + 2] - H[k + 2]) * .30;
  return 1 + front * (Math.max(.50, Math.max(.5, Math.min(1.6, 1 + .8 * lit)) * (1 - .72 * around / 8) * (1 - .42 * ss(0, .08, cast))) - 1);
}
const inClear = () => clear && !!fill && (fill.core === 'slime' || fill.core === 'water') && shape !== 'sheet';
function dressGrains() {
  if (!grains) return; if (inClear()) for (const { mesh: m } of sets) pour ? m.layers.enable(0) : m.layers.set(1); if (floats) return dressFloats(); const deep = wax ? .045 : 0;
  const goo = !!(fill && fill.goo && !gum), dented = fill && fill.loose && !goo && !wax && shape !== 'sheet' && shadeMap();
  for (const q of grainSeats) {
    const k = 3 * q.v, w = 3 * q.w, m = q.o.mesh, i = q.i, C = m.instanceColor.array; n.set(N[k], N[k + 1], N[k + 2]); ax.set(V[w] - V[k], V[w + 1] - V[k + 1], V[w + 2] - V[k + 2]); ax.addScaledVector(n, -ax.dot(n)); if (ax.lengthSq() < 1e-12) ax.crossVectors(Math.abs(n.y) > .9 ? side : up, n); ax.normalize(); ay.crossVectors(n, ax);
    gm.makeBasis(ax, ay, n); gq.setFromRotationMatrix(gm).multiply(q.turn); const d = (fill && (fill.core === 'slime' || goo) ? q.sink / Math.max(1, full.G[q.v]) ** 2 : q.sink) - (wax ? 0 : q.poke * gumU.vac.value) + deep + (wax ? q.size * .55 : 0); const own = fill && (fill.loose && !goo || fill.core === 'slime') && !wax && shape !== 'sheet' ? H : N; const in1 = own === H && d > 0 && q.v < snug.length ? d * snug[q.v] : d; gp.set(V[k] - own[k] * in1, V[k + 1] - own[k + 1] * in1, V[k + 2] - own[k + 2] * in1); let size = q.size; // 비즈만: 눌려도 안쪽 비즈가 흩어지지 않게 제자리 방향으로 깊이를 잡아요
    if (gumU.vac.value > 0 && !wax && q.o.g.lay === 'flat') { // 공기를 빼면 막이 눌러서 납작한 알(별·조각)이 겉면에 착 누워요. 선 채로 막 밖에 삐죽 나오지 않아요
      if (!q.flat) { gs.set(0, 0, 1).applyQuaternion(q.turn); q.flat = new T.Quaternion().setFromUnitVectors(gs.clone(), gp2.set(0, 0, gs.z < 0 ? -1 : 1)).multiply(q.turn); }
      const u = gumU.vac.value * .94; gq.setFromRotationMatrix(gm).multiply(gt.copy(q.turn).slerp(q.flat, u)); const back = u * ((q.over || 0) * .8 - q.size * .04); gp.x += own[k] * back; gp.y += own[k + 1] * back; gp.z += own[k + 2] * back; }
    if (own === H && Math.abs(full.Y[q.v]) > .004) gq.multiply(gt.setFromAxisAngle(gs.set(q.wait, .55 - q.wait, .3).normalize(), 5 * Math.abs(full.Y[q.v]) * (q.i & 1 ? 1 : -1))); // 눌리거나 밀려난 비즈는 서로 밀치며 굴러요
    if (pour && pour.shake) { const u = Math.min(1, Math.max(0, pour.t / .75)), far = (1 - u) ** 2, a = q.wait * 91 + i; gp.lerp(gs.set(.75 * Math.sin(a * 1.3), .75 * Math.sin(a * 2.1 + 1), .75 * Math.sin(a * 3.7 + 2)), far * .9); gq.multiply(gt.setFromAxisAngle(gs.set(q.wait, .5, 1 - q.wait).normalize(), far * 9)); }
    else if (pour && fill.loose && q.scoop === pour.scoop) { const u = Math.min(1, Math.max(0, (pour.t - q.wait) / .45)), far = 1 - u * u; if (!u) size = 1e-5; else if (far > 0) { const in1 = Math.min(1, far * 1.6); gp.x *= 1 - .86 * in1; gp.z = gp.z * (1 - .86 * in1) + .02; gp.y += far * (1.7 + halfH * .55 - gp.y); gq.multiply(gt.setFromAxisAngle(gs.set(q.wait, .5, 1 - q.wait).normalize(), far * 5)); } }
    else if (pour && q.scoop === pour.scoop) { const u = Math.min(1, Math.max(0, (pour.t - q.wait) / .42)), far = 1 - u * u; if (!u) size = 1e-5; else if (far > 0) { gp.x += n.x * far * .9; gp.y += n.y * far * 1.3 + far * (1.5 + halfH * .5); gp.z += n.z * far * .9 + far * .5; gq.multiply(gt.setFromAxisAngle(gs.set(q.wait, .5, 1 - q.wait).normalize(), far * 5)); } }
    gm.compose(gp, gq, gs.setScalar(size)); gm.toArray(m.instanceMatrix.array, 16 * i); { const R = m.userData.rise.array, o = 4 * i; const to = goo ? N : H; R[o] = to[k]; R[o + 1] = to[k + 1]; R[o + 2] = to[k + 2]; R[o + 3] = wax || fill && fill.core === 'slime' ? 0 : fill && fill.loose ? 1 : .8; } // 알갱이 사이 그늘의 방향과 세기
    let l = 1 - .42 * Math.min(1, Math.max(0, D[q.v])); if (fill && fill.core === 'slime') l = .8 + .2 * ss(-.7, .6, gp.z); else if (own === H) l = (dented ? gloom(k, q.v) : 1) * (1 - .42 * ss(.05, .6, -H[k + 2])); const blush = q.o.g.firm ? .4 * (1 - l) : 0; C[3 * i] = q.tint.r * (l + blush); C[3 * i + 1] = q.tint.g * l; C[3 * i + 2] = q.tint.b * (l + .28 * blush);
  }
  for (const { mesh: m } of sets) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = m.userData.rise.needsUpdate = true;
}
const gt = new T.Quaternion();
function movePour(dt) { // 숟가락으로 쏟으면 알갱이가 우수수 날아와 반죽에 박혀요
  pour.t += dt; if (pour.shake) coreU.cut.value = pour.t > .7 ? 99 : -99; else if (pour.cut !== undefined && pour.t > .85) coreU.cut.value = pour.cut; if (pour.t > .36 && pour.t < 1 && performance.now() > pour.next) { pour.next = performance.now() + 75; grind(.5 + .4 * Math.random(), pour.hard = !pour.hard); if (fill.sound === 'sand') sound('sand_press', { strength: .7, db: -17, gap: 60 }); }
  if (pour.t > 1.02) { pour = null; wobble = Math.max(wobble, .6); sound('press_slime', { strength: .5, db: -19 }); } dressGrains(); return true;
}
// ── 투명 고무공 (12/20 사용자 '왁뿌볼을 고무에 넣어서 고무에서 만지기도, 넣을 수도 안 넣을 수도'): 슬라임 겉에 얇은 고무막이 한 겹. 위에서 쏙 씌우고, 벗기면 위로 쏙 빠져요
let gum = CRUNCH ? !!fill.gum : false, gumMesh = null, gumMove = null, gumBack = false, wobble = 0;
const gumU = { put: { value: 1 }, thick: { value: .06 }, tall: { value: 3 }, wob: { value: 0 }, vac: { value: 0 }, peak: { value: .04 } };
let vac = false; // 공기 빼기 (12/20 사용자 '공기 빼서도 하는데')
const gumSkin = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: gumU,
  vertexShader: `uniform float put,thick,tall,wob,vac,peak;attribute float cling;attribute vec3 clingN,home;varying vec3 nG,eG,bG,hG;varying float openG,dipG;
    void main(){hG=home;float q=1.-put;dipG=clamp((peak-cling)/max(.05,peak*1.6),0.,1.);vec3 p=position+normal*mix(thick,cling+.012,vac);bG=normalize(normalMatrix*mix(normal,clingN,vac));openG=p.y+1.15-q*1.5+.05*sin(p.x*7.)*q;p.xz*=1.+.34*smoothstep(0.,.25,q)+wob;p.y=p.y*(1.+.16*smoothstep(0.,.25,q)-wob*1.4)+tall*q;
      vec4 m=modelViewMatrix*vec4(p,1.);nG=normalize(normalMatrix*normal);eG=m.xyz;gl_Position=projectionMatrix*m;
      vec4 f=projectionMatrix*vec4(m.xy,m.z+.34*vac,1.);gl_Position.z=f.z/f.w*gl_Position.w;}` /* 12/20 사용자 사진: 공기를 빼면 돌이 막을 뚫고 나온 데만 까맣고 나머지는 뿌옇게 얼룩졌어요. 막을 늘 알갱이 앞에 그려 통째로 감싸요 */,
  fragmentShader: `uniform float put,vac;varying vec3 nG,eG,bG,hG;varying float openG,dipG;
${NOISE}
    float fold(vec3 p){float a=1.-abs(2.*vn(p*9.)-1.),b=1.-abs(2.*vn(p*17.+4.)-1.);return a*a*a*.7+b*b*b*.4;}
    float pane(vec2 w,vec2 s,float b){vec2 d=abs(w)-s;return 1.-smoothstep(-b,b,length(max(d,0.))+min(max(d.x,d.y),0.));}
    void main(){if(put<.97&&openG<0.)discard;vec3 nv=normalize(bG),ng=normalize(nG);if(vac>.02){float f=fold(hG);vec3 g=mat3(viewMatrix)*(vec3(fold(hG+vec3(.012,0.,0.)),fold(hG+vec3(0.,.012,0.)),fold(hG+vec3(0.,0.,.012)))-f)/.012;g-=nv*dot(g,nv);nv=normalize(nv-vac*(.2+.8*dipG)*.04*g/(1.+.10*length(g)));}float e=1.-clamp(ng.z,0.,1.),lip=put<.97?1.-smoothstep(0.,.05,openG):0.;
      vec2 w=nv.xy-vec2(-.47,.55);w=vec2(w.x*.80+w.y*.60,w.y*.80-w.x*.60);
      float win=pane(w,vec2(.20,.055),.02)+.55*pane(w+vec2(.01,.135),vec2(.15,.016),.012);
      float strip=pane(vec2(length(nv.xy)-.86,atan(nv.y,nv.x)+.12),vec2(.018,.50),.016)*.75,low=pane(vec2(length(nv.xy)-.90,atan(nv.y,nv.x)+2.2),vec2(.014,.34),.014)*.45;
      float slope=length(nv-ng),crease=smoothstep(.030,.085,length(fwidth(ng)));float shine=clamp(win+(strip+low)*(1.-.8*vac),0.,1.)*(1.-.85*crease);
      // 꽉 달라붙은 막: 알 꼭대기마다 반짝, 알 사이 팽팽한 막은 하얗게 비치는 골
      vec3 nl=normalize(mix(nv,ng,.45));float lit=.62*smoothstep(.90,1.,dot(nl,normalize(vec3(-.42,.52,.74))))+.22*smoothstep(.90,1.,dot(nl,normalize(vec3(.46,.30,.83))));
      float web=smoothstep(.22,.8,dipG);shine=mix(shine,max(shine*.5,min(1.,lit)),vac);float rim=smoothstep(.50,.93,e),line=smoothstep(.86,1.,e);
      vec3 c=mix(vec3(.93,.97,1.),vec3(.60,.66,.74),line);c=mix(c,vec3(1.),shine);c=mix(c,vec3(.82,.88,.95),lip);
      c=mix(c,mix(c,vec3(.95,.97,1.),.8),vac*web*(1.-shine));shine*=1.-.35*vac;float a=max(.045+mix(.30*rim+.28*line,.20*line+web*(.02+.10*smoothstep(.12,.7,slope)),vac),.94*shine);a=max(a,.62*lip);gl_FragColor=vec4(c,a);
      #include <colorspace_fragment>
    }` });
function dressGum() {
  const on = (gum || gumMove) && shape !== 'sheet'; const b = document.getElementById('gum'); b.setAttribute('aria-pressed', gum); b.hidden = !CRUNCH || shape === 'sheet' || watery();
  if (gumMesh && (gumMesh.userData.of !== geo || !on)) { scene.remove(gumMesh); const g = gumMesh.geometry; g.deleteAttribute('position'); g.deleteAttribute('normal'); g.deleteAttribute('home'); g.setIndex(null); g.dispose(); gumMesh = null; }
  if (on && !gumMesh) { const g = new T.BufferGeometry(); g.setAttribute('position', geo.attributes.position); g.setAttribute('normal', geo.attributes.normal); g.setIndex(geo.index); g.setAttribute('home', geo.attributes.home); g.setAttribute('cling', new T.BufferAttribute(full.U, 1).setUsage(T.DynamicDrawUsage)); g.setAttribute('clingN', new T.BufferAttribute(new Float32Array(full.D.length * 3), 3).setUsage(T.DynamicDrawUsage)); gumMesh = new T.Mesh(g, gumSkin); gumMesh.userData.of = geo; gumMesh.frustumCulled = false; gumMesh.renderOrder = 6; scene.add(gumMesh); }
  { const a = document.getElementById('air'); a.hidden = !gum || !sacky(); a.setAttribute('aria-pressed', vac); }
  gumU.thick.value = (wax ? .10 : .06) + (grains && !wax ? Math.max(0, reach0 - .035) : 0); gumU.tall.value = halfH + 1.7;
  if (gumMesh) { const g = gumMesh.geometry; g.setDrawRange(0, tri.length); if (gumU.vac.value > 0) cling(g); }
}
function cling(g) { // 달라붙은 고무의 기울기: 알갱이마다 볼록하게 번쩍여요
  const U = full.U, A = g.attributes.clingN.array, flat = wax || !grains; if (flat) { A.set(N); touch(g.attributes.clingN); if (wax) for (let i = 0; i < count; i++) U[i] = .055; touch(g.attributes.cling); return; }
  if (pits.length < 3 * count) pits = new Float32Array(full.P.length); for (let i = 0, k = 0; i < count; i++, k += 3) { const h = U[i]; pits[k] = V[k] + N[k] * h; pits[k + 1] = V[k + 1] + N[k + 1] * h; pits[k + 2] = V[k + 2] + N[k + 2] * h; } A.fill(0, 0, 3 * count);
  for (let i = 0; i < tri.length; i += 3) { const a = 3 * tri[i], b = 3 * tri[i + 1], c = 3 * tri[i + 2], ux = pits[b] - pits[a], uy = pits[b + 1] - pits[a + 1], uz = pits[b + 2] - pits[a + 2], vx = pits[c] - pits[a], vy = pits[c + 1] - pits[a + 1], vz = pits[c + 2] - pits[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const o of [a, b, c]) { A[o] += x; A[o + 1] += y; A[o + 2] += z; } }
  for (let k = 0; k < 3 * count; k += 3) { const l = 1 / (hypot(A[k], A[k + 1], A[k + 2]) || 1); A[k] *= l; A[k + 1] *= l; A[k + 2] *= l; } touch(g.attributes.clingN); touch(g.attributes.cling);
}
let pits = new Float32Array(0);
function suck(on) { vac = on; if (on) { sound('air', { strength: .9, db: -13, rate: 1.15 }); wobble = 0; } else sound('gum_snap', { strength: .5, db: -17 }); dirty = true; wake(); }
function moveAir(dt) { // 쉬익 빠지면서 꽉 조여요
  const goal = vac && gum ? 1 : 0, v = gumU.vac.value; if (v === goal) return false; const n1 = goal ? Math.min(1, v + dt * 1.9) : Math.max(0, v - dt * 4); gumU.vac.value = n1; tight0 = 1 - .075 * n1 * (2 - n1); if (fill && grains && !fill.loose) coreU.sunk.value = (coreU.soft || 0) * n1; if (!dip) body(0); dirty = true;
  if (n1 === 1) { sound('gum_press', { strength: .9, db: -15 }); grind(.9, true); } return true;
}
let tight0 = 1;
function wrap(on) { // 고무공에 쏙 / 쏙 빼기
  if (dip || shape === 'sheet') return;
  if (fill && fill.goo && gum !== on) {
    fingers.clear(); trail.length = squeezed.length = 0;
    unshape(); full.Y.fill(0); strayed1 = false;
    if (on && bent) freeze();
    puffy = false; soak = ooze = 0;
  }
  gum = on; if (!on || !sacky()) vac = false; gumMove = { t: 0, on, said: 0 }; sound('gum_rub', { strength: .4, db: -17 }); gumU.put.value = on ? 0 : 1; dirty = true; wake();
}
function moveGum(dt) {
  if (gumMove) {
    const m = gumMove; m.t += dt; const u = Math.min(1, m.t / (m.on ? .62 : .42));
    gumU.put.value = m.on ? 1 - (1 - u) ** 2.2 : 1 - u * u; if (u === 1) { gumU.put.value = m.on ? 1 : 0; gumMove = null; wobble = m.on ? 1 : .7; sound('gum_snap', { strength: .8, db: -13 }); if (m.on) dirty = true; else { gumU.put.value = 1; dirty = true; } }
  }
  if (wobble > 0) { wobble = Math.max(0, wobble - dt * 1.7); const q = wobble * wobble * .035 * Math.sin((1 - wobble) * 24); gumU.wob.value = 0; if (!dip) body(0, 1 + q, 1 - q * 1.4); if (!wobble) body(0); }
  return !!gumMove || wobble > 0;
}

const prick = (t, kind, big) => { const up = rnd(t + 1700); return { sharp: true, size: kind * (big > 0 ? .134 + .034 * rnd(t + 900) : .082 + .036 * rnd(t + 900)), lean: rnd(t + 1300) * 6.283, stand: up > .74 ? .42 + .34 * rnd(t + 1900) : .07 + .20 * up, rise: .045 * rnd(t + 2100) * (1 - .6 * big), hue: rnd(t + 2300) * 6.283 }; };
// 따끔한 조각 하나 그리기: 납작한 그림 한 장이지만 기울기·높이·그늘이 저마다 달라서 진짜 조각처럼 보여요
const LX = -.45, LY = .58, LZ = .68, SPARKS = 56; let shine = null, sparks = 0;
function spark(x, y, z, r, a) { // 전등에 딱 맞은 조각 위의 동그란 빛
  const q = shine.geometry.attributes.position.array, c = shine.geometry.attributes.color.array, o = 12 * sparks++; for (let j = 0; j < 4; j++) { q[o + 3 * j] = x + (j === 1 || j === 2 ? r : -r); q[o + 3 * j + 1] = y + (j > 1 ? r : -r); q[o + 3 * j + 2] = z; } c.fill(.50 * a, o, o + 12);
}
function dressSharp(s, i, U, A, C, I, IC) {
  const v = s.v, k = 3 * v, o = 12 * i, g = G[v] || 1, show = s.deep ? ss(s.deep, s.deep + .20, g) : 1; /* 속에 있던 별은 늘어날 때 톡 나와요(천천히 자라나 보이지 않게) */
  if (show < .03) { if (!s.off) { s.off = true; for (let j = 0; j < 12; j++) { A[o + j] = U[o + j] = j % 3 === 2 ? -20 : 0; I[o + j] = 0; } } return; } s.off = false;
  let x0 = N[k], y0 = N[k + 1], z0 = N[k + 2]; const face = z0, rim = z0 > -.2 ? Math.min(1, Math.max(0, 1 - z0 / .55)) : 0, rl = 1 / (Math.sqrt(x0 * x0 + y0 * y0) || 1), sz = s.size * (s.deep ? .62 + .38 * show : 1) * (1 - .15 * rim), pull = sz * .62 * rim, high = Math.max(0, z0), rise = s.rise * (g > 1 ? 1 / g : 1);
  const px = V[k] - x0 * rl * pull, py = V[k + 1] - y0 * rl * pull, pz = V[k + 2], lift = .012 + (.022 + rise) * high; let nx = x0, ny = y0, nz = z0;
  if (nz > -.2) { nz += .7; const l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz); nx *= l; ny *= l; nz *= l; }
  let l = 1 / (Math.sqrt(nx * nx + nz * nz) || 1), ax = nz * l, az = -nx * l, bx = ny * az, by = nz * ax - nx * az, bz = -ny * ax; // 옆(ax,0,az)과 위(b)
  const spin = s.turn + swing(s), cs = Math.cos(spin), sn = Math.sin(spin), tip = Math.min(1.05, s.stand * (g > 1 ? 1 / (1 + 1.8 * (g - 1)) : 1 + 1.6 * Math.min(1, (1 - g) * 2.2)) * 1.25), ct = Math.cos(tip), st = Math.sin(tip), hi = rise * high + .45 * sz * st;
  { const r = sz * 1.16, cx = px + x0 * .010 - LX * hi * 1.1, cy = py + y0 * .010 - LY * hi * 1.1 - .010, cz = pz + z0 * .010, a = r * (cs - sn), b = r * (sn + cs); // 그늘: 뜬 만큼 전등 반대쪽으로
    U[o] = cx - ax * a - bx * b; U[o + 1] = cy - by * b; U[o + 2] = cz - az * a - bz * b; U[o + 3] = cx + ax * b - bx * a; U[o + 4] = cy - by * a; U[o + 5] = cz + az * b - bz * a; U[o + 6] = cx + ax * a + bx * b; U[o + 7] = cy + by * b; U[o + 8] = cz + az * a + bz * b; U[o + 9] = cx - ax * b + bx * a; U[o + 10] = cy + by * a; U[o + 11] = cz - az * b + bz * a; }
  { const lx = Math.cos(s.lean) * st, ly = Math.sin(s.lean) * st; nx = nx * ct + ax * lx + bx * ly; ny = ny * ct + by * ly; nz = nz * ct + az * lx + bz * ly; l = 1 / (Math.sqrt(nx * nx + nz * nz) || 1); ax = nz * l; az = -nx * l; bx = ny * az; by = nz * ax - nx * az; bz = -ny * ax; }
  const cx = px + x0 * lift, cy = py + y0 * lift, cz = pz + z0 * lift, back = nz < 0 ? -1 : 1, lam = Math.max(0, back * (nx * LX + ny * LY + nz * LZ));
  const rx = 2 * nz * nx, ry = 2 * nz * ny, rz = 2 * nz * nz - 1, q1 = Math.max(0, -.42 * rx + .52 * ry + .744 * rz), q2 = Math.max(0, .62 * rx + .10 * ry + .778 * rz), glow = .42 * (q1 ** 26 + .55 * q2 ** 34), h = 6.283 * (nx * 1.3 + ny * .9) + s.hue; /* 큰 별은 통째로 하얘지지 않고 면만 밝아져요 */
  const m = 1 - (clear ? .12 : .38) * Math.min(1, Math.max(0, D[v])), base = m * (.72 + .44 * lam), r1 = m * glow * (1.5 + .8 * Math.cos(h)), g1 = m * glow * (1.5 + .8 * Math.cos(h - 2.09)), b1 = m * glow * (1.5 + .8 * Math.cos(h + 2.09));
  for (let j = 0; j < 4; j++) { const qx = j === 1 || j === 2 ? 1 : -1, qy = j > 1 ? 1 : -1, a = qx * cs - qy * sn, b = qx * sn + qy * cs, w = o + 3 * j, dx = ax * a + bx * b, dy = by * b, c = base * (1 + .17 * (dx * LX + dy * LY)); A[w] = cx + dx * sz; A[w + 1] = cy + dy * sz; A[w + 2] = cz + (az * a + bz * b) * sz; C[w] = c + r1; C[w + 1] = c + g1; C[w + 2] = c + b1; }
  if (clear && (i % 7 === 3 || face < -.05)) { const sunk = i % 7 === 3 ? .10 : .05; for (let j = 0; j < 12; j++) { const c = j % 3, w = o + j; I[w] = A[w] - (c < 2 ? N[k + c] * sunk : 0); IC[w] = Math.min(1.25, (.26 + 1.02 * pigment[k + c] * (.45 + .55 * pigment[k + c])) * (.86 + .4 * lam));  A[w] = U[w] = c === 2 ? -20 : A[o + c]; } s.in = true; } else { if (glow > .21 && face > .3 && sparks < SPARKS) spark(cx + nx * .02 + ax * sz * .22 * cs, cy + ny * .02 + sz * .22 * sn, cz + .04, sz * (.13 + .24 * Math.min(1, glow)), ss(.21, .44, glow)); /* 별 한가운데가 아니라 한쪽 면에서 반짝 */ } if (!(clear && (i % 7 === 3 || face < -.05)) && s.in !== false) { s.in = false; for (let j = 0; j < 12; j++) I[o + j] = 0; }
}
// 따끔한 조각: 살이 돌면 같이 돌고(크기는 그대로), 전등 쪽을 보는 순간만 번쩍해요
function swing(s) {
  const v = s.v; if (s.wv !== v) { const was = s.spin || 0; s.wv = v; s.w = nbr[start[v]]; s.th = NaN; s.keep = was; }
  const k = 3 * v, q = 3 * s.w, a = P[q] - P[k], b = P[q + 1] - P[k + 1]; if (a * a + b * b < 1e-7) return s.spin || 0; const th = Math.atan2(b, a); if (s.th !== s.th) s.th = th - s.keep;
  let d = th - s.th - (s.spin || 0); d -= 6.2832 * Math.round(d / 6.2832); return s.spin = (s.spin || 0) + d;
}
const tiny = e => e < .14 ? 0 : e; /* 테두리의 먼지 같은 조각은 안 그려요 */
const glint = n => { const rx = 2 * n.z * n.x, ry = 2 * n.z * n.y, rz = 2 * n.z * n.z - 1, a = Math.max(0, -.42 * rx + .52 * ry + .744 * rz), b = Math.max(0, .62 * rx + .10 * ry + .778 * rz); return a ** 26 + .55 * b ** 34; };
const n = new T.Vector3(), ax = new T.Vector3(), ay = new T.Vector3(), up = new T.Vector3(0, 1, 0), side = new T.Vector3(1, 0, 0);
function dressCharms() {
  try { floor.visible = shape !== 'sheet' && !dip; } catch (e) { floor.visible = shape !== 'sheet'; }
  dressGrains(); dressGum(); dressLeaf();
  if (!charms) return;
  const [under, top, inner] = charms, I = inner.geometry.attributes.position.array, IC = inner.geometry.attributes.color.array, U = under.geometry.attributes.position.array, A = top.geometry.attributes.position.array, C = top.geometry.attributes.color.array;
  const pricks = !wax && !(gum && !gumMove), lit0 = sparks; sparks = 0;
  seats.forEach((s, i) => {
    if (s.sharp && pricks && !s.slide) return dressSharp(s, i, U, A, C, I, IC); s.in = undefined; s.off = false;
    const go = s.slide ? 1 - s.slide.by.value : 0; if (s.slide && go < .01) s.slide = null; const k = 3 * s.v, at = s.slide ? s.slide.at : [0, 0, 0], x = V[k] + at[0] * go, y = V[k + 1] + at[1] * go, z = V[k + 2] + at[2] * go, spin = s.sharp ? swing(s) : 0, cs = Math.cos(s.turn + spin), sn = Math.sin(s.turn + spin); let glow = 0; const lam = wax || gum && !gumMove ? .8 : Math.max(0, N[k] * LX + N[k + 1] * LY + N[k + 2] * LZ); if (s.glass && N[k + 2] > .1) { n.set(N[k] + s.tx, N[k + 1] + s.ty, N[k + 2]).normalize(); glow = glint(n); }
    for (let pass = 0; pass < 2; pass++) {
      n.set(N[k], N[k + 1], N[k + 2]);
      const flat = wax || gum && !gumMove, lift = flat ? .008 : pass ? .012 + .04 * Math.max(0, n.z) : .012, out = pass ? A : U;
      /* 12/21 사용자 사진(하트 뾰족 끝에 사탕이 허공에 매달림): 테두리에 걸린 파츠는 몸 안쪽으로 당기고 조금 작게 → 그림이 슬라임 밖으로 안 삐져나와요 */
      const rim = n.z > -.2 ? Math.min(1, Math.max(0, 1 - n.z / .55)) : 0, rl = Math.hypot(n.x, n.y) || 1, sz = s.size * (1 - (s.sharp ? .18 : .4) * rim) * (s.sharp || flat ? 1 : tiny(ss(.03, .32, clear ? Math.abs(n.z) : n.z))), size = pass ? sz : sz * haloed, pull = s.sharp ? sz * .62 * rim : n.z > -.2 ? sz * 1.12 * Math.max(0, 1 - (n.z / .70) ** 2) : 0; /* 12/25: 별 모양 끝처럼 가는 곳에서도 파츠가 밖으로 안 나와요 */
      const px = x + n.x * lift - n.x / rl * pull, py = y + n.y * lift - n.y / rl * pull - (pass ? 0 : .014), pz = z + n.z * lift + (s.sharp || flat ? 0 : Math.min(.34, 5 * pull)); /* 안쪽으로 당긴 만큼 겉면 위로 올려서 잘린 조각으로 보이지 않게 */
      if (pass && !flat && n.z > -.2) { n.z += .7; n.normalize(); } // 옆에 있는 파츠도 납작해 보이지 않게 살짝 앞을 봐요
      ax.crossVectors(Math.abs(n.y) > .95 ? side : up, n).normalize(); ay.crossVectors(n, ax);
      if (s.sharp && pass && !flat) { // 늘어나면 눕고 모이면 서요
        const g = G[s.v] || 1, tip = s.stand * (g > 1 ? 1 / (1 + 2.2 * (g - 1)) : 1 + 1.6 * Math.min(1, (1 - g) * 2.2)) * 1.25, ct = Math.cos(tip), st = Math.sin(tip), lx = Math.cos(s.lean), ly = Math.sin(s.lean), dx = ax.x * lx + ay.x * ly, dy = ax.y * lx + ay.y * ly, dz = ax.z * lx + ay.z * ly;
        n.set(n.x * ct + dx * st, n.y * ct + dy * st, n.z * ct + dz * st); ax.crossVectors(Math.abs(n.y) > .95 ? side : up, n).normalize(); ay.crossVectors(n, ax); glow = glint(n);
      }
      for (let j = 0; j < 4; j++) {
        const qx = j === 1 || j === 2 ? 1 : -1, qy = j > 1 ? 1 : -1, a = (qx * cs - qy * sn) * size, b = (qx * sn + qy * cs) * size, o = 12 * i + 3 * j;
        out[o] = px + ax.x * a + ay.x * b; out[o + 1] = py + ax.y * a + ay.y * b; out[o + 2] = pz + ax.z * a + ay.z * b;
      }
    }
    const m = 1 - (clear ? .12 : .38) * Math.min(1, Math.max(0, D[s.v])), sunk = clear && i % 9 < 5, deep1 = sunk && i % 9 < 2, hid = clear && (sunk || N[k + 2] < -.05);
    if (s.sharp) { const o = 12 * i, a = glow, h = 6.283 * (n.x * 1.3 + n.y * .9 + .13 * (i % 7)); for (let j = 0; j < 4; j++) { C[o + 3 * j] = m * (.93 + a * (1.5 + .8 * Math.cos(h))); C[o + 3 * j + 1] = m * (.93 + a * (1.5 + .8 * Math.cos(h - 2.09))); C[o + 3 * j + 2] = m * (.93 + a * (1.5 + .8 * Math.cos(h + 2.09))); } } else if (glow > .02) { const o = 12 * i, b = m * (.80 + .24 * lam), a = m * .95 * glow; for (let j = 0; j < 12; j += 3) { C[o + j] = b + a; C[o + j + 1] = b + a * .97; C[o + j + 2] = b + a * 1.04; } } else C.fill(m * (.80 + .24 * lam), 12 * i, 12 * i + 12);
    // 속에 잠긴 파츠와 뒤쪽 파츠는 겉면 너머로 비쳐 보여요
    for (let j = 0; j < 12; j++) { const c = j % 3, o = 12 * i + j; if (hid) { I[o] = A[o] - (c < 2 ? N[k + c] * (deep1 ? .26 : sunk ? .13 : .06) : 0); IC[o] = deep1 ? .50 + .50 * pigment[k + c] : .74 + .28 * pigment[k + c]; A[o] = U[o] = c === 2 ? -20 : A[12 * i + c]; } else { I[o] = 0; } }
  });
  for (const m of charms) m.geometry.attributes.position.needsUpdate = m.geometry.attributes.color.needsUpdate = true;
  if (shine && (sparks || lit0)) { if (sparks < lit0) shine.geometry.attributes.position.array.fill(0, 12 * sparks, 12 * lit0); shine.visible = sparks > 0; shine.geometry.attributes.position.needsUpdate = shine.geometry.attributes.color.needsUpdate = true; }
}
// 뒤 배경: 무늬 없이 깨끗하게 (12/19 사용자: 그림자는 없어도 될 것 같아 → 바닥 그림자 없음)
const tableCanvas = document.createElement('canvas'); tableCanvas.width = 128; tableCanvas.height = 256;
{ const g = tableCanvas.getContext('2d'), soft = g.createRadialGradient(46, 60, 0, 46, 60, 230); soft.addColorStop(0, '#ffffff'); soft.addColorStop(.5, '#fdf7f9'); soft.addColorStop(1, '#f6e6ec'); g.fillStyle = soft; g.fillRect(0, 0, 128, 256); }
const tableTex = new T.CanvasTexture(tableCanvas); tableTex.colorSpace = T.SRGBColorSpace;
// 체크 배경 (12/19 사용자: 일반 배경·체크 배경 둘 다 → 버튼으로 바꿔요)
const checkCanvas = document.createElement('canvas'); checkCanvas.width = checkCanvas.height = 128;
{ const g = checkCanvas.getContext('2d'); g.fillStyle = '#fff6f9'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fbdfe8'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); }
const checkTex = new T.CanvasTexture(checkCanvas); checkTex.colorSpace = T.SRGBColorSpace; checkTex.wrapS = checkTex.wrapT = T.RepeatWrapping; checkTex.anisotropy = 4;
let check = false; try { check = localStorage.getItem('mineslime-check') === '1'; } catch {}
function dressTable() {
  table.material.map = check ? checkTex : tableTex; table.layers.set(1); if (check) table.layers.enable(0); table.visible = clear || check;
  const b = document.getElementById('check'); b.setAttribute('aria-pressed', check); b.hidden = shape === 'sheet' && !clear; // 화면을 다 덮는 밀크는 배경이 안 보여요
}
const table = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: tableTex, depthWrite: false, toneMapped: false })); table.position.z = -9; table.renderOrder = -2; table.layers.set(1); scene.add(table);

// 12/21 사용자 '공중에 있는 느낌 말고, 바닥에서 미는 느낌으로': 슬라임이 탁자 위에 놓여 있어요. 몸에 바짝 붙은 부드러운 그림자가 탁자에 져요
let floorZ = -1;
// 12/24 '진짜같이': 탁자 그림자는 슬라임 모습을 작게 찍어 두 겹으로 번지게 한 그림이에요. 닿은 데가 가장 진하고, 조금만 떨어지면 슬라임 색이 살짝 비친 채 스르르 사라져요
const SHADE = 224, stampTo = new T.WebGLRenderTarget(4, 4, { depthBuffer: false }), smudge = [0, 1].map(() => new T.WebGLRenderTarget(4, 4, { depthBuffer: false }));
const puffU = { puff: { value: 0 } }, stampMat = new T.ShaderMaterial({ side: T.DoubleSide, depthTest: false, depthWrite: false, uniforms: puffU, vertexShader: 'uniform float puff;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*puff,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' });
const smudgeMat = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { from: { value: null }, go: { value: new T.Vector2() } }, vertexShader: 'varying vec2 at;void main(){at=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 at;uniform sampler2D from;uniform vec2 go;
    void main(){vec2 sum=vec2(0.),all=vec2(0.);for(int i=-7;i<=7;i++){float t=float(i)/7.;vec2 w=vec2(exp(-t*t*4.5)),near=texture2D(from,at+go*t*.085).rg,far=texture2D(from,at+go*t*.36).rg;sum+=w*vec2(near.r,far.g);all+=w;}gl_FragColor=vec4(sum/all,0.,1.);}` });
const smudgeScene = new T.Scene(), smudgeQuad = new T.Mesh(new T.PlaneGeometry(2, 2), smudgeMat); smudgeQuad.frustumCulled = false; smudgeScene.add(smudgeQuad);
const floorU = { mark: { value: smudge[1].texture }, tint: { value: new T.Color(0x5a2846) }, view: { value: new T.Vector2(1, 1) }, lit: { value: 0 } };
const floor = new T.Mesh(new T.PlaneGeometry(12, 12), new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: floorU, vertexShader: 'varying vec2 at;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);at=gl_Position.xy/gl_Position.w*.5+.5;}',
  fragmentShader: `varying vec2 at;uniform sampler2D mark;uniform vec3 tint;uniform vec2 view;uniform float lit;
    void main(){float near=texture2D(mark,at-vec2(.018,-.026)/view).r,far=texture2D(mark,at-vec2(.075,-.105)/view).g;
      float a=.42*smoothstep(.0,1.,near)+.26*far*far*(1.6-.6*far);a*=1.-lit*smoothstep(.30,.92,texture2D(mark,at).r);a+=lit*.16*far*(1.-smoothstep(.1,.8,near));
      gl_FragColor=vec4(tint,a);
      #include <colorspace_fragment>
    }` })); floor.renderOrder = -1; floor.layers.enable(1); scene.add(floor);
function sizeShade() { const h = SHADE, w = Math.max(16, Math.round(h * halfW / halfH)); for (const t of [stampTo, ...smudge]) t.setSize(w, h); floorU.view.value.set(2 * halfW, 2 * halfH); }
const shadeDye = new T.Color();
function castShade() {
  if (!floor.visible || !mesh) return;
  for (const m of [mesh, leafMesh]) if (m) m.layers.enable(3);
  puffU.puff.value = gumMesh ? gumU.thick.value : 0; floorU.lit.value = clear ? 1 : 0; const dye0 = colors && colors[0]; floorU.tint.value.set(0x5a2846); if (dye0) floorU.tint.value.lerp(shadeDye.copy(dye0).multiplyScalar(clear ? .62 : .30), clear ? .72 : .30);
  camera.layers.set(3); scene.overrideMaterial = stampMat; renderer.setRenderTarget(stampTo); renderer.clear(); renderer.render(scene, camera); scene.overrideMaterial = null; camera.layers.set(0);
  for (let i = 0; i < 2; i++) { smudgeMat.uniforms.from.value = i ? smudge[0].texture : stampTo.texture; smudgeMat.uniforms.go.value.set(i ? 0 : 1 / (2 * halfW), i ? 1 / (2 * halfH) : 0); renderer.setRenderTarget(smudge[i]); renderer.render(smudgeScene, camera); }
  renderer.setRenderTarget(null);
}
// ── 손
const fingers = new Map();
function world(e) {
  const r = canvas.getBoundingClientRect();
  if (!(r.width > 0 && r.height > 0)) return null;
  const x = ((e.clientX - r.left) / r.width * 2 - 1) * halfW, y = (1 - (e.clientY - r.top) / r.height * 2) * halfH;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return [Math.max(-halfW - .3, Math.min(halfW + .3, x)), Math.max(-halfH - .3, Math.min(halfH + .3, y))];
}
function hit(x, y) {
  let best = -Infinity;
  let from = 0, to = tri.length;
  if (shape === 'sheet') {
    const [a,b] = sheetRows(y, 0), stride = (sheetCols - 1) * 6;
    from = Math.max(0, a / sheetCols - 1) * stride; to = Math.min(to, b / sheetCols * stride);
  }
  for (let i = from; i < to; i += 3) {
    const a = 3 * tri[i], b = 3 * tri[i + 1], c = 3 * tri[i + 2], x1 = P[a] - x, x2 = P[b] - x, x3 = P[c] - x;
    if ((x1 < 0 && x2 < 0 && x3 < 0) || (x1 > 0 && x2 > 0 && x3 > 0)) continue;
    const y1 = P[a + 1] - y, y2 = P[b + 1] - y, y3 = P[c + 1] - y;
    const u = x2 * y3 - x3 * y2, v = x3 * y1 - x1 * y3, w = x1 * y2 - x2 * y1;
    if (u < 0 || v < 0 || w < 0) continue; const s = u + v + w; if (s <= 0) continue;
    const z = (u * P[a + 2] + v * P[b + 2] + w * P[c + 2]) / s; if (z > best) best = z;
  }
  return best;
}
const ss = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
const PRESS = .25, RIM = .44, DEPTH = .3, GROOVE = .3;
// 12/24 '진짜같이': 손끝 모양 그대로 둥글고 넓은 자국. 벽은 완만하고, 밀려난 살은 둘레로 봉긋 올라오면서 옆으로도 밀려나요
const BOWL = .37, PALM = .31, DEEP = .33, SWELL = .046, SHOVE = .06, SPREAD = .075;
const groove = r => 1 - ss(.40, 1.03, r / GROOVE), lipOf = r => ss(GROOVE * .8, GROOVE * 1.14, r) * (1 - ss(GROOVE * 1.14, GROOVE * 1.85, r));
// 평평한 모양: 손가락이 지나간 정도(K·Q)에서 높이와 그늘을 바로 구해요 → 골이 겹쳐도 벽이 톱니 없이 이어져요
// sinks: 누르고 있는 동안만 살짝 더 들어가는 깊이 → 같은 자리를 몇 번을 눌러도 누를 때마다 쑥 들어가요. 떼면 그만큼만 올라오고 자국은 그대로 남아요 (12/20 사용자 '누른데 또 눌러바')
const sinks = []; let sunk = new Float32Array(0);
function mold(dt) {
  const e = 1 - Math.exp(-20 * dt); let far = 0;
  if (sinks.length) { if (sunk.length < count) sunk = new Float32Array(full.D.length); else sunk.fill(0);
    for (let j = sinks.length - 1; j >= 0; j--) { const s = sinks[j], to = fingers.get(s.f.id) === s.f && !s.f.pull ? 1 : 0, was = s.p; s.p += (to - s.p) * (1 - Math.exp(-(to ? 16 : 7) * dt)); if (Math.abs(s.p - to) < .01) s.p = to; if (s.p !== was) far = 1; if (!s.p && !to) { sinks.splice(j, 1); far = 1; continue; } for (let q = 0; q < s.ids.length; q++) { const v = s.g[q] * s.p; if (v > sunk[s.ids[q]]) sunk[s.ids[q]] = v; } } if (!sinks.length) sunk.fill(0); }
  const deep = sunk.length >= count;
  let first = count, end = 0;
  for (let i = 0, k = 2; i < count; i++, k += 3) {
    const c = K[i], l = Q[i]; if (!c && !l && !D[i] && P[k] === B[k]) continue; const lip = l * (1 - ss(0, .55, c)), x = deep ? sunk[i] : 0, dz = B[k] * (1 - c) - .26 * c - .13 * x + .085 * lip - P[k], dd = .55 * Math.min(1.15, c) + .08 * x - .5 * lip - D[i];
    if (dz || dd) { if (i < first) first = i; end = i + 1; }
    P[k] += dz * e; D[i] += dd * e; const q = Math.abs(dz) + Math.abs(dd); if (q > far) far = q;
  }
  markSheet(first, end);
  return far > .004;
}
// 이미 눌린 자리를 또 눌러도 또 눌려요: 손끝은 조금 더 깊이 들어가고, 밀려난 살이 둘레로 차올라 새 자국이 또렷해요 (12/20 사용자 '한번 눌린덴 안눌리니')
// was = 이번에 지나가기 전의 골, seen = 이번 손가락이 벌써 본 자리, dug = 방금 판 자리(뒤따라오는 테두리가 다시 메우지 않게). 손가락이 움직인 거리(odo)로 재서 멈췄다 가도 괜찮아요
const again = { was: null, seenBy: null, seenAt: null, dugBy: null, dugAt: null, live: new Float64Array(64), n: 0 };
function reserveHistory() {
  if (again.of === full) return;
  const n = full.D.length;
  if (!again.was || again.was.length < n) {
    again.was = new Float32Array(n); again.seenBy = new Uint8Array(n); again.seenAt = new Float64Array(n);
    again.dugBy = new Uint8Array(n); again.dugAt = new Float64Array(n); again.stroke = new Uint32Array(n);
  } else {
    again.was.fill(0, 0, n); again.seenBy.fill(0, 0, n); again.dugBy.fill(0, 0, n); again.stroke.fill(0, 0, n);
  }
  again.seenAt.fill(-1e6, 0, n); again.dugAt.fill(-1e6, 0, n); again.of = full;
}
function remember() {
  reserveHistory();
  again.live.fill(1e12);
  for (const q of fingers.values()) if (q.odo) again.live[q.no] = q.odo;
  for (const q of trail) if (q.odo) again.live[q.no] = q.odo;
}
const RISE = .85, deeper = (g, l, was) => Math.max(g * (1 + .2 * was), was * (1 - RISE * l));
// 손끝 둘레의 골 벽을 이웃과 살짝 고르게 → 새로 차오른 테두리가 톱니처럼 우글거리지 않아요
let calmIds = new Uint32Array(0), calmK = new Float32Array(0);
function sleekRim(x, y, rounds, size = 1) {
  if (calmIds.length < count) { calmIds = new Uint32Array(full.D.length); calmK = new Float32Array(full.D.length); } let m = 0; const far = GROOVE * 2.3 * size;
  const [from, to] = shape === 'sheet' ? sheetRows(y, far) : [0, count];
  for (let i = from, k = 3 * from; i < to; i++, k += 3) { if (shape !== 'sheet' && N[k + 2] < 0) continue; const dx = P[k] - x, dy = P[k + 1] - y; if (dx < far && dx > -far && dy < far && dy > -far && dx * dx + dy * dy < far * far) calmIds[m++] = i; }
  for (const A of [K, Q]) for (let round = 0; round < rounds; round++) {
    for (let j = 0; j < m; j++) { const i = calmIds[j], a = start[i], b = start[i + 1]; let s = 0; for (let q = a; q < b; q++) s += A[nbr[q]]; calmK[j] = s / (b - a); }
    for (let j = 0; j < m; j++) { const i = calmIds[j], r = hypot(P[3 * i] - x, P[3 * i + 1] - y) / (GROOVE * size); A[i] += (calmK[j] - A[i]) * .2 * ss(.3, .7, r) * (1 - ss(1.7, 2.3, r)); }
  }
}
// 누른 만큼 테두리까지 살이 밀려나가요. 이미 밀려난 데는 더 안 나가서, 여러 번 눌러도 팬케이크처럼 되지 않아요
const roomy = (k, x, y) => 1 - ss(.02, .085, ((P[k] - B[k]) * x + (P[k + 1] - B[k + 1]) * y) / (hypot(x, y) || 1));
function beginPress(f, z) {
  const sc = f.palm || 1, fx = f.palm ? f.px : f.x, fy = f.palm ? f.py : f.y, PR = PRESS * sc, RM = RIM * (sc > 1 ? .78 * sc : 1); // 12/21 사용자 '손바닥으로 누르면 꾹 눌려도 좋을 듯': 손바닥은 넓고 바닥이 평평하게, 둘레가 도톰하게
  if (shape !== 'sheet') {
    relief();
    const th = thicknessAt(f.x, f.y) / thick; f.top = th >= .60; f.on = th >= .36; // on = 몸 위에서 시작(그리기), 맨 가장자리를 잡으면 늘리기
  }
  if (!fingers.size) { RX.fill(0); RY.fill(0); }
  let back = z; if (shape !== 'sheet') for (let k = 0; k < P.length; k += 3) if (P[k + 2] < back && (P[k] - fx) ** 2 + (P[k + 1] - fy) ** 2 < .03 * sc * sc) back = P[k + 2];
  const localThickness = shape === 'sheet' ? 2 : z - back, mid = shape === 'sheet' ? -9 : (z + back) / 2, depth = Math.min(DEEP * (FEELS[feel].deep || 1) * (sc > 1 ? .55 : 1), localThickness * (sc > 1 ? .2 : .30)), ids = [], amount = [], dark = [], sideX = [], sideY = [], down = [], previous = [], flat = shape === 'sheet', others = [...fingers.values()].filter(q => q.dent && !q.pull).map(q => [q.x, q.y]);
  if (flat) { f.no = again.n++ & 63; f.odo = 100 * again.n; remember(); }
  const [from, to] = flat ? sheetRows(fy, sc * GROOVE * 1.85) : [0, 0];
  for (let i = from, k = 3 * from; i < to; i++, k += 3) {
    if (P[k + 2] < mid) continue; const r = hypot(P[k] - fx, P[k + 1] - fy) / (flat ? sc : 1); if (r > (flat ? GROOVE * 1.85 : RM)) continue;
    if (shape === 'sheet') { const c = groove(r), l = lipOf(r); if (c > 0 || l > 0) {
      const { was, seenBy, seenAt, dugBy, dugAt, live } = again, busy = live[dugBy[i]] - dugAt[i] < 1 && dugBy[i] !== f.no; previous.push(K[i], Q[i]); was[i] = K[i]; seenBy[i] = f.no; seenAt[i] = f.odo; let to = Math.max(deeper(c, l, K[i]), c * Math.min(1.3, K[i] + .12)); if (busy) to = Math.max(to, K[i]); else if (c > .03) { dugBy[i] = f.no; dugAt[i] = f.odo; }
      ids.push(i); amount.push(to - K[i]); dark.push(l); down.push(c); } continue; }
  }
  if (!flat) {
    const R = sc > 1 ? PALM * sc : BOWL, spread = wax || gum || shaped || sacky() || watery() ? 0 : SPREAD, lean = fx < 0 ? -.42 : .42, cl = Math.cos(lean), sl = Math.sin(lean), odd = 6.28 * Math.random(), full1 = Math.min(1, localThickness);
    for (let i = 0, k = 0; i < count; i++, k += 3) {
      const ox = P[k] - fx, oy = P[k + 1] - fy, u = (ox * cl + oy * sl) / (sc > 1 ? 1 : .93), v = (oy * cl - ox * sl) / (sc > 1 ? 1 : 1.08), way = Math.atan2(v, u), r = hypot(u, v) / (R * (1 + (sc > 1 ? .05 : .15) * Math.cos(way + 1.57) + .045 * Math.sin(2 * way + odd))); if (r >= (spread ? 5 : 2.7)) continue; // 손끝은 완전한 동그라미가 아니라 살짝 길쭉해요
      const face = ss(-.05, .42, N[k + 2]) * ss(mid - .22, mid + .12, P[k + 2]);
      let free = 1; if (sc === 1) for (const [qx, qy] of others) free = Math.min(free, ss(.35, 1.15, hypot(P[k] - qx, P[k + 1] - qy) / (.62 * BOWL))); // 손가락이 붙어 있어도 자국은 하나씩 따로
      const w = (sc > 1 ? 1 - ss(.30, 1.02, r) : 1 - ss(.07, 1, r)) * free * face, rim = ss(.78, 1.16, r) * (1 - ss(1.12, sc > 1 ? 1.95 : 2.65, r)) * free * face * (.78 + .44 * Math.sin(way + odd) + .20 * Math.sin(3 * way + 2 * odd)); // 바깥은 완만하게 풀려야 반짝임이 글자처럼 꺾이지 않아요
      const out = SHOVE * full1 * free * (sc > 1 ? 1.5 : 1) * ss(.25, .95, r) * (1 - ss(.95, 2.3, r)) / (hypot(ox, oy) || 1) + (spread ? roomy(k, ox, oy) * spread * full1 * ss(.6, 1.7, r) * (1 - ss(1.7, 5, r)) * (1 + .46 * Math.sin(way + 1.3 * odd) + .22 * Math.sin(2 * way - odd)) / (hypot(ox, oy) || 1) : 0); // 살은 사방으로 똑같이 밀리지 않아요
      const skin = sc > 1 || LITE ? 0 : .011 * full1 * free * face * ss(.45, .95, r) * (1 - ss(.95, 1.55, r)) * (Math.sin(8.3 * ox + 5.1 * oy + odd) + Math.sin(-4.7 * ox + 9.1 * oy + 2.3 * odd)); // 살결: 자국 둘레가 살짝 고르지 않아서 빛이 토막토막 비쳐요
      ids.push(i); amount.push(-depth * w + SWELL * (sc > 1 ? 2.3 : 1) * rim * full1 + skin); dark.push(.62 * w * depth / DEEP); sideX.push(ox * out); sideY.push(oy * out);
    }
  }
  if (flat) sinks.push({ f, ids, g: down, p: 0 });
  f.path = [[f.x, f.y]]; f.dent = { x: fx, y: fy, ids, amount, dark, sideX, sideY, value: 0, goal: 1, push: { value: 0 }, previous, at: flat ? null : new Map() };
  if (!flat) for (let j = 0; j < ids.length; j++) f.dent.at.set(ids[j], j);
  nudge(f, mid);
}
// 누른 자리의 파츠는 자국 둘레로 밀려나요 → 손가락 자국이 가려지지 않고 하나하나 보여요 (12/20 사용자 '세개 눌러지냐')
const back0 = { value: 1 };
let rimCandidates = new Uint32Array(0);
function nudge(f, mid) {
  if (wax || !charms) return; const sc = f.palm || 1, cx = f.palm ? f.px : f.x, cy = f.palm ? f.py : f.y, R = (shape === 'sheet' ? GROOVE * 1.05 : BOWL * .74) * sc;
  // 후보는 중심에서 반경 R * 1.16의 띠 안에 있다. 탐색 한계 제곱 .01을 포함한다.
  const ring = R * 1.16, inner2 = (ring - .101) ** 2, outer2 = (ring + .101) ** 2;
  if (rimCandidates.length < count) rimCandidates = new Uint32Array(full.D.length);
  let total = 0;
  for (let j = 0, q = 0; j < count; j++, q += 3) {
    if (P[q + 2] < mid) continue;
    const d = (P[q] - cx) ** 2 + (P[q + 1] - cy) ** 2;
    if (d >= inner2 && d <= outer2) rimCandidates[total++] = j;
  }
  seats.forEach((s, i) => {
    if (clear && i % 5 < 2) return; const k = 3 * s.v, dx = P[k] - cx, dy = P[k + 1] - cy, r = hypot(dx, dy); if (r > R || P[k + 2] < mid) return;
    const a = r > .02 ? Math.atan2(dy, dx) : s.turn, tx = cx + Math.cos(a) * R * 1.16, ty = cy + Math.sin(a) * R * 1.16; let best = s.v, near = 9;
    for (let v = 0; v < total; v++) {
      const j = rimCandidates[v], q = j * 3, d = (P[q] - tx) ** 2 + (P[q + 1] - ty) ** 2;
      if (d < near) { near = d; best = j; }
    }
    if (near > .01) return; const q = 3 * best; (f.dent.slides ||= []).push([s, s.v, s.home, s.slide]);
    s.home ??= s.v; s.slide = { by: f.dent.push, at: [P[k] - P[q], P[k + 1] - P[q + 1], P[k + 2] - P[q + 2]] }; s.v = best;
  });
}
function settleCharms() { back0.value = 0; for (const s of seats) if (s.home !== undefined) { const k = 3 * s.v, q = 3 * s.home; s.slide = { by: back0, at: [P[k] - P[q], P[k + 1] - P[q + 1], P[k + 2] - P[q + 2]] }; s.v = s.home; s.home = undefined; } }
// 진짜 슬라임처럼: 닿자마자 쑥 들어가고, 누르고 있으면 아주 천천히 더 가라앉아요. 떼면 금방 조금, 그다음 천천히 차오르다가 자국을 남기고 멈춰요
const SINK = .16, going = d => d.value !== d.goal || d.ease !== undefined, rising = t => 1 - .16 * (1 - Math.exp(-t / .13)) - .24 * (1 - Math.exp(-t / .95));
function moveDent(dent, dt) {
  const slow = shape !== 'sheet'; let v;
  if (slow && dent.ease !== undefined) {
    const t = dent.ease += dt;
    if (dent.rise) { v = dent.rise * rising(t); if (t > 3.4) { dent.goal = v; dent.ease = undefined; } }
    else { v = 1 + SINK * (1 - Math.exp(-t / 1.3)); if (t > 5) { dent.goal = v; dent.ease = undefined; } }
  } else {
    const k = !dent.goal ? dent.fade || 26 : !slow ? 11 : dent.value < .6 ? 24 : 10; v = dent.value + (dent.goal - dent.value) * (1 - Math.exp(-k * dt)); if (Math.abs(v - dent.goal) < .004) v = dent.goal;
    if (slow) { const most = 9.5 * Math.min(dt, .02); v = Math.max(dent.value - .6 * most, Math.min(dent.value + most, v)); } // 한 장면에 툭 꺼지거나 툭 올라오지 않고 스르륵 (12/20 사용자 '두 손으로 만질 때 움찔움찔')
    if (slow && dent.goal === 1) { if (dent.freed && v > .84) { dent.rise = v; dent.ease = 0; } else if (!dent.freed && v === 1) dent.ease = 0; }
  }
  dent.push.value = v === dent.goal ? 1 : dent.push.value + (1 - dent.push.value) * (1 - Math.exp(-11 * dt));
  const step = v - dent.value; dent.value = v;
  if (shape === 'sheet') { for (let j = 0; j < dent.ids.length; j++) { const i = dent.ids[j]; K[i] = Math.min(1.3, Math.max(0, K[i] + dent.amount[j] * step)); Q[i] = Math.max(Q[i], dent.dark[j] * v); } if (step && v === 1) sleekRim(dent.x, dent.y, 1); return v !== dent.goal; }
  for (let j = 0; j < dent.ids.length; j++) { const k = 3 * dent.ids[j]; P[k] += dent.sideX[j] * step; P[k + 1] += dent.sideY[j] * step; P[k + 2] += dent.amount[j] * step; D[dent.ids[j]] += dent.dark[j] * step; }
  return going(dent);
}
// 손가락 둘레의 살을 통째로(앞뒤 함께) 밀어요 → 접히거나 찢기지 않고, 끝은 통통한 덩어리로 남아요
const CORE = .25, REACH = .74;
// 속이 꽉 찬 클레이: 손끝 아래 속살을 쥐고 밀면 둘레 살이 물처럼 비켜 흘러요(살의 양이 그대로인 흐름이라 접히거나 얇은 막이 안 생겨요) (12/20 사용자 '내부 안에도 클레이가 있다는 그런 상태')
const GRIP = .64, SKIN = .52, E1 = GRIP ** 2, E2 = (GRIP * 1.25) ** 2, E3 = (GRIP * 1.6) ** 2, W2 = -(E3 - E1) / (E3 - E2), W3 = (E2 - E1) / (E3 - E2), FLOW = 1 / (1 / Math.sqrt(E1) + W2 / Math.sqrt(E2) + W3 / Math.sqrt(E3));
const SLIP = .68, STIR = .65; // 얼마나 빨리 색이 섞이는지(1 = 손가락이 몸 반만큼 움직일 때)
// 가장자리에서는 폭이 일정한 띠와 둥근 앞부분을 한 번에 밀어요.
const PUSH_R = .43, PUSH_OUT = .66, PUSH_BACK = .31, NECK_Z = .62, NECK_W = .24; // NECK: 늘어난 만큼 얇아지는 정도(두께, 폭). 폭은 조금만 → 끝이 물방울처럼 되지 않아요
// 12/22 사용자 'S자 그릴 때 평평한 데서 그리는 것처럼': 몸 위에서 시작한 손가락은 살을 끌고 가지 않고, 평평한 판과 똑같은 골을 지나간 길에 새겨요
const PEN = CRUNCH ? .86 : .70, PEN_DEEP = CRUNCH ? 1.15 : .66, /* 비즈가 든 공은 비즈에 골이 묻혀서 더 넓고 깊게 */ PEN_FLOW = .06, PEN_RISE = .5, penCut = r => { r /= GROOVE * PEN; return 1 - ss(.12, 1.12, r); }, isPen = f => f.on === true && !wax && shape !== 'sheet'; // 12/22 사용자 '최근에 만든 말랑이도 그런 식으로': 슬랑이·크런치볼도 같은 방식
function penGroove(f, s, ux = 0, uy = 0) {
  const g0 = f.grit ||= [6.28 * Math.random(), 6.28 * Math.random(), 6.28 * Math.random()], wob = 1 + .15 * Math.sin(2.6 * f.odo + g0[0]) + .08 * Math.sin(6.1 * f.odo + g0[1]);
  const crew = f.crew || 0, deep1 = wob * PEN_DEEP / (1 + .10 * crew) * (1 - Math.min(1, crew) * (f.light || 0) * (.72 + .28 * Math.sin(2.1 * f.odo))), slim1 = 1 + .13 * crew, { was, seenBy, seenAt, dugBy, dugAt, live } = again, far = GROOVE * PEN * 1.85; // 공은 판보다 작아서 골도 그만큼 가늘게(줄끼리 붙지 않게)
  for (let i = 0, k = 0; i < count; i++, k += 3) {
    const ox = P[k] - f.bx, oy = P[k + 1] - f.by; if (ox > far || ox < -far || oy > far || oy < -far || N[k + 2] < .03) continue;
    const r = Math.sqrt(ox * ox + oy * oy); if (r >= far) continue;
    const face = ss(.10, .42, N[k + 2]), g = penCut(r * slim1) * face * deep1 * (.5 + .5 * ss(.40, .88, N[k + 2])) /* 비탈진 데를 깊게 파면 벽이 안으로 말려 주름이 져요 */, l = lipOf(r * slim1 / PEN) * face * (CRUNCH ? .7 : (.50 + (.42 + .30 * crew) * Math.max(0, (ox * ux + oy * uy) / (r || 1))) * (1 + .42 * Math.sin(3.4 * f.odo + (oy * ux - ox * uy > 0 ? 0 : 2.2) + g0[2])));
    if (live[seenBy[i]] - seenAt[i] >= 1) was[i] = K[i]; seenBy[i] = f.no; seenAt[i] = f.odo; again.stroke[i] = f.stroke; const dug = live[dugBy[i]] - dugAt[i] < 1;
    if (g > 0) K[i] = Math.max(K[i], g * (1 + .2 * was[i])); if (g > .25) { dugBy[i] = f.no; dugAt[i] = f.odo; } else if (!dug) { const to = Math.max(g, was[i] * (1 - PEN_RISE * l)); if (to < K[i]) K[i] += (to - K[i]) * .22; }
    if (crew > .3 && !(live[dugBy[i]] - dugAt[i] < 1)) { const wipe = 1 - Math.exp(-s * crew * ss(.05, .5, g + l) / .09); K[i] += (g - K[i]) * wipe; was[i] *= 1 - wipe; }
    Q[i] = Math.max(Q[i], dug && dugBy[i] !== f.no ? .35 * l : l); if (crew > .3) Q[i] *= 1 - .22 * Math.min(1, crew) * ss(.22, .44, g); X[i] += (1 - X[i]) * Math.min(.5, g * s * STIR);
  }
}
// 12/22 사용자 'S자 그릴 때 왜케 흔들거려': 이 손가락이 방금 지나간 자리(뒤로 1.6칸)만 이웃과 고르게. 더 오래된 줄은 건드리지 않아서 그은 뒤엔 가만히 있어요
let roadPts = new Uint32Array(0), roadAvg = new Float32Array(0);
function smoothRoad(f, ux = 0, uy = 0) {
  if (roadPts.length < count) { roadPts = new Uint32Array(full.D.length); roadAvg = new Float32Array(2 * full.D.length); }
  const { seenBy, seenAt } = again; let m = 0; for (let i = 0; i < count; i++) if (seenBy[i] === f.no && f.odo - seenAt[i] < 1.6 && (K[i] > .004 || Q[i] > .004)) roadPts[m++] = i;
  const crew = f.crew || 0, many = Math.min(1, crew), along = many > .02 && (ux || uy); // 여러 손가락: 쓸어가는 방향의 이웃하고만 고르게 → 골 세 줄은 또렷이 남고 둔덕의 잔결만 펴져요
  for (let t = 0; t < m; t++) { const i = roadPts[t], a = start[i], b = start[i + 1]; let x = 0, y = 0, n = 0; if (along) { const k = 3 * i, x0 = P[k], y0 = P[k + 1]; for (let j = a; j < b; j++) { const v = nbr[j], q = 3 * v, dx = P[q] - x0, dy = P[q + 1] - y0, c = dx * ux + dy * uy, e = c * c / (dx * dx + dy * dy + 1e-9), w = 1.02 - many + many * e * e; x += w * K[v]; y += w * Q[v]; n += w; } } else { for (let j = a; j < b; j++) { x += K[nbr[j]]; y += Q[nbr[j]]; } n = b - a; } roadAvg[2 * t] = x / (n || 1); roadAvg[2 * t + 1] = y / (n || 1); }
  for (let t = 0; t < m; t++) { const i = roadPts[t], age = f.odo - seenAt[i], w = (.16 + .14 * many) * ss(.12, .45 - .15 * many, age) * (1 - many * ss(.75, 1.25, age)); K[i] += (roadAvg[2 * t] - K[i]) * w; Q[i] += (roadAvg[2 * t + 1] - Q[i]) * w; }
  for (let t = 0; t < m; t++) { const i = roadPts[t], soft1 = Math.min(1, .16 * crew + 3 * Math.max(0, D[i])); if (soft1 < .1) continue; const k = 3 * i, most = (1.9 - .85 * soft1) / CARVE;
    for (let j = start[i]; j < start[i + 1]; j++) { const v = nbr[j], q = 3 * v, d = K[i] - K[v]; if (d <= 0) continue; const x = P[k] - P[q], y = P[k + 1] - P[q + 1], over = d - most * Math.sqrt(x * x + y * y); if (over > 0) { K[i] -= .22 * over; K[v] += .22 * over; } } }
}
// 12/25 '진짜같이': 새로 쓸고 지나가면 예전에 눌린 자국은 밀린 살로 메워져요 → 겹쳐 만져도 구덩이가 되지 않고 새 골만 또렷해요
function refillDent(f, s) {
  if (f.dent && (going(f.dent) || f.dent.wait > 0)) return; const R = GROOVE * PEN * 2.3, R2 = R * R, held = [], hilly = towed && hillOf.length >= count;
  for (const g of fingers.values()) if (g !== f && g.dent && g.dent.at && g.dent.value > .01) held.push(g.dent.at); // 지금 누르고 있는 자국은 그대로
  for (const g of trail) if (g !== f && g.dent && g.dent.at && going(g.dent) && hypot(g.dent.x - f.bx, g.dent.y - f.by) < R + .6) { g.dent.goal = g.dent.value; g.dent.ease = undefined; } // 차오르던 자국은 여기서 멈추고 살로 메워요
  for (let i = 0, k = 0; i < count; i++, k += 3) {
    if (D[i] < .02 || held.length && held.some(m => m.has(i))) continue; const x = P[k] - f.bx, y = P[k + 1] - f.by, r2 = x * x + y * y; if (r2 >= R2) continue;
    const w = (1 - r2 / R2) ** 2, e = 1 - Math.exp(-s * w / .15), d = D[i] * e; D[i] -= d; P[k + 2] += Math.min(d * DEEP / .62, Math.max(0, B[k + 2] + (hilly ? hillOf[i] : 0) - P[k + 2])); M[i] = Math.max(M[i], .4 * w); // 주름진 살은 주름 높이까지 채워요
  }
}
// 12/25: 손톱만 한 날카로운 주름은 살이 스스로 펴요(넓은 골과 손자국은 그대로). 겹쳐 주무른 자리가 구겨진 종이처럼 되지 않아요
function easeCreases() {
  if (wax || gum || shape === 'sheet' || sacky() || watery()) return;
  for (let i = 0, k = 0; i < count; i++, k += 3) {
    if (N[k + 2] < -.2) continue; const a = start[i], b = start[i + 1], x0 = P[k], y0 = P[k + 1], z0 = P[k + 2]; let x = 0, y = 0, z = 0, l = 0;
    for (let j = a; j < b; j++) { const q = 3 * nbr[j], u = P[q] - x0, v = P[q + 1] - y0, w = P[q + 2] - z0; x += u; y += v; z += w; l += u * u + v * v + w * w; }
    const n = b - a || 1, bend = 2 * Math.sqrt(x * x + y * y + z * z) / (l + 4e-4 * n); if (bend > 5.5) M[i] = Math.max(M[i], .5 * ss(5.5, 11, bend));
  }
}
function countCrew(dt) { // 옆에서 같은 쪽으로 같이 쓰는 손가락 수
  for (const f of fingers.values()) {
    if (f.tow || !f.pull || !isPen(f)) { f.crew = 0; f.apart = false; continue; } const x = f.tx - f.bx, y = f.ty - f.by, l = hypot(x, y); if (l < .004 && f.crew !== undefined) continue; let n = 0; f.apart = false;
    if (l > .004) for (const g of fingers.values()) if (g !== f && g.pull && !g.tow && isPen(g)) { const u = g.tx - g.bx, v = g.ty - g.by, m = hypot(u, v), c = x * u + y * v; if (m > .004 && c < -.3 * l * m) f.apart = true; if (m > .004 && c > .3 * l * m && hypot(g.bx - f.bx, g.by - f.by) < 1.1) n++; }
    f.crew = (f.crew || 0) + (Math.min(3, n) - (f.crew || 0)) * (1 - Math.exp(-14 * dt));
  }
}
const EDGE_PUSH = .17;
function pushEdge(f, dx, dy, len) { // 12/24 '진짜같이': 테두리만. 골을 그은 윗면은 안 움직여서 S자가 흔들리지 않아요
  if (wax || gum || shaped || dip || sacky() || watery()) return; const C = full.C, ux = dx / len, uy = dy / len; let any = false;
  for (let i = 0, k = 0; i < count; i++, k += 3) {
    const x = P[k] - f.bx, y = P[k + 1] - f.by, r2 = x * x + y * y; if (r2 > 1) continue; const nz = H[k + 2] < 0 ? -H[k + 2] : H[k + 2]; if (nz > .86) continue;
    const out = H[k] * ux + H[k + 1] * uy, w = EDGE_PUSH * (1 - r2) ** 2 * (1 - ss(.30, .86, nz)) * (out > 0 ? 1 : .35) * (1 - ss(.04, .115, C[k] * ux + C[k + 1] * uy)); if (w < 1e-4) continue;
    const a = dx * w, b = dy * w; P[k] += a; P[k + 1] += b; B[k] += a; B[k + 1] += b; C[k] += a; C[k + 1] += b; any = true;
  }
  if (any) cinched = f.edged = true;
}
function knead(f, dx, dy) {
  const len = hypot(dx, dy); if (len < 1e-6) return; const allX = dx, allY = dy;
  const pen = isPen(f); if (pen) { f.odo ||= 100 * ++again.n; f.no ??= again.n & 63; f.stroke ??= again.n; f.light ??= .42 * Math.random(); remember(); } // light: 여러 손가락으로 쓸 때 손가락마다 누르는 힘이 달라요
  relief();
  const steps = Math.ceil(len / (lite ? .075 : .05)), s = len / steps, ux = dx / len, uy = dy / len;
  dx /= steps; dy /= steps;
  const gx = dx / s, gy = dy / s;
  let sampled = false;
  for (let q = 0; q < steps; q++) {
    f.bx += dx * .5; f.by += dy * .5;
    // 손끝 위치에서 B가 얇아질수록 미끄러짐이 줄고 밀기가 커져요.
    const th = thicknessAt(f.bx, f.by) / thick;
    // 진행 방향이 갑자기 바뀌어도 둥근 쪽은 몸 바깥을 봐요. 실제 이동은 dx, dy를 따라가요.
    const r = hypot(f.bx, f.by), ex = r > .05 ? f.bx / r : ux, ey = r > .05 ? f.by / r : uy;
    // 그리던 손가락은 몸 끝에서 바깥쪽으로 나갈 때만 살을 밀어 늘려요(옆으로 지나가면 골만 파여요)
    const edge = pen ? (thicknessAt(f.bx + ex * .15, f.by + ey * .15) / thick > th + .02 ? 0 : (1 - ss(.10, .42, th)) * ss(.15, .7, ux * ex + uy * ey)) : 1 - ss(.18, f.top === false ? .72 : .60, th), slip = (1 - SLIP) * (1 - edge) * (pen ? PEN_FLOW + (CRUNCH ? 0 : .10 * (f.crew || 0)) : 1);
    // 가장자리만 미는 동안에는 z를 쓰지 않으니 표면을 다시 찾지 않아요.
    if (slip > 0 && !sampled) {
      sampled = true;
      const top = hit(f.bx, f.by);
      if (top > -9) f.core += (Math.max(midZ(f.bx, f.by), top - SKIN) - f.core) * Math.min(1, len * 4);
    }
    // 별의 가느다란 끝을 바깥으로 당길 때만 진행 방향 양옆으로 펼친다.
    const fan = (shape === 'star' ? .34 : .50) * edge * Math.max(0, dx * ex + dy * ey), wing = shape === 'star' ? .32 : .44; // 12/25 '물방울 노노': 동그란 몸도 당긴 끝이 엄지처럼 도톰하게 펼쳐져요
    if (edge > .25) f.out = true; const hug = pen && !f.out ? .15 : 1; // 그리기만 할 때는 늘려 둔 살을 끌어 모으지 않아요
    const bx = f.bx, by = f.by, core = f.core, nextX = bx + dx * .5, nextY = by + dy * .5, away = edge > 0 ? dx * ex + dy * ey : 0;
    // 점별 밀기 직후 그 점만 되모은다. 이웃을 안 읽으므로 손가락/소단계 사이의 Float32 반올림도 같다.
    for (let i = 0, k = 0; i < count; i++, k += 3) {
      pushPoint: {
        const x = P[k] - bx, y = P[k + 1] - by, z = P[k + 2] - core;
        let same = 0, along = 0;
        if (edge > 0) {
          const a = x * ex + y * ey, b = y * ex - x * ey; // 바깥으로 잰 거리와 좌우 거리
          if (away && a > -1.42 && a < .42 && b < .92 && b > -.92) { // 뒤쪽 살이 덜 따라오는 만큼 길어지고, 길어진 만큼 얇고 살짝 가늘어져요(되밀면 다시 도톰). 몸에서 팔로 비탈지게 이어지게 넓고 부드럽게
            const t = (a + 1.42) / 1.84, thin = edge * away * 9.4 * t * t * (1 - t) * (1 - t) * (1 - ss(.22, .92, b < 0 ? -b : b)), s1 = b * Math.max(-.1, Math.min(.1, NECK_W * thin));
            P[k + 2] -= (P[k + 2] - f.z) * Math.max(-.2, Math.min(.2, NECK_Z * thin)); P[k] += s1 * ey; P[k + 1] -= s1 * ex;
          }
          const nose = Math.max(0, a + PUSH_BACK), d2 = b * b + nose * nose;
          if (a > -1.02 && d2 < PUSH_OUT * PUSH_OUT) {
            same = edge * ss(-1.02, -.40, a) * (1 - ss(PUSH_R, PUSH_OUT, Math.sqrt(d2)));
          } else if (!slip) break pushPoint;
        }
        if (slip > 0) {
          const r2 = x * x + y * y + z * z;
          if (r2 < 5) {
            const a = 1 / Math.sqrt(r2 + E1), b = 1 / Math.sqrt(r2 + E2), c = 1 / Math.sqrt(r2 + E3);
            const a3 = a * a * a, b3 = b * b * b * W2, c3 = c * c * c * W3;
            same += slip * .5 * (a + b * W2 + c * W3 + E1 * a3 + E2 * b3 + E3 * c3) * FLOW;
            along = slip * .5 * (a3 + b3 + c3) * FLOW * (x * dx + y * dy);
          } else if (!same) break pushPoint;
        }
        // 늘어났던 살을 다시 밀면 제자리쯤에서 멈춰요.
        const ahead = (B[k] - P[k]) * ux + (B[k + 1] - P[k + 1]) * uy, far = ahead <= .15 ? 0 : ss(.15, .5, ahead);
        if (far > 0 && far * far > RX[i] * RX[i] + RY[i] * RY[i]) { RX[i] = ux * far; RY[i] = uy * far; }
        const back = RX[i] * ux + RY[i] * uy;
        const hold = back > .05 ? 1 - .85 * Math.min(1, back * 1.2) * (1 - Math.min(1, Math.max(0, ahead) / .25)) : 1;
        const across = y * ux - x * uy;
        let side = along < 0 ? across * along * -.55 : 0;
        if (fan > 0) side += fan * across * same * ss(-1, -.45, x * ex + y * ey) * (1 - ss(wing, 1.55 * wing, Math.abs(across)));
        P[k] += (dx * same + x * along - side * uy) * hold;
        P[k + 1] += (dy * same + y * along + side * ux) * hold;
        P[k + 2] += z * along * hold * (along < 0 ? .6 : 1);
        const w = Math.min(1, same * 1.3); if (w > M[i]) M[i] = w;
        if (same > .05) X[i] += (1 - X[i]) * Math.min(.5, Math.min(1, same * 5) * s * STIR);
      }
      // 밀기 영역 밖에 있어도 되모으기는 적용된다.
      const ox = P[k] - nextX, oy = P[k + 1] - nextY, d2 = ox * ox + oy * oy;
      if (d2 > HUG * HUG || s < 1e-5) continue;
      const x = B[k] - P[k], y = B[k + 1] - P[k + 1], far = hypot(x, y);
      if (far < .02) continue;
      const toward = (x * gx + y * gy) / far;
      if (toward < .2) continue;
      const r2 = d2 / (HUG * HUG), e = 1 - Math.exp(-2.6 * hug * s * ss(.2, .8, toward) * (1 - r2) ** 2);
      P[k] += x * e; P[k + 1] += y * e; P[k + 2] += (B[k + 2] - P[k + 2]) * e; if (hillOf[i]) hillOf[i] -= hillOf[i] * e;
      D[i] -= D[i] * e; M[i] = Math.max(M[i], Math.min(.6, 4 * e));
    }
    f.bx = nextX; f.by = nextY;
    if (pen) { if (!CRUNCH) refillDent(f, s); penGroove(f, s, ux, uy); again.live[f.no] = f.odo += s; }
  }
  if (pen) {
    pushEdge(f, allX, allY, len); { const many = Math.min(1, f.crew || 0); sleekRim(f.bx, f.by, many > .5 ? 1 : 2, PEN * (1 - .30 * many)); } // 나란히 쓰는 손가락은 옆 골을 펴지 않게 좁게
    smoothRoad(f, ux, uy); // 방금 지나온 골 벽 전체를 고르게 → 구불구불한 주름·톱니가 안 생겨요
  }
}
let bulk = 0; const LID = 1.14, spare = () => 1 - .24 * ss(.25, 1.25, tow.sum), share = () => spare() * (1 - (1 - tow.lid) * ss(0, .25, tow.sum)); /* lid: 가장 높은 데가 처음 키의 LID배를 넘지 않게 */ // 길게 늘인 동안에는 두께를 조금 덜 채워요 → 손 옆 살이 산처럼 솟지 않아요. 도로 모이면 처음 양 그대로
function volume(A) { let v = 0; for (let i = 0; i < tri.length; i += 3) { const a = 3 * tri[i], b = 3 * tri[i + 1], c = 3 * tri[i + 2]; v += A[a] * (A[b + 1] * A[c + 2] - A[b + 2] * A[c + 1]) + A[a + 1] * (A[b + 2] * A[c] - A[b] * A[c + 2]) + A[a + 2] * (A[b] * A[c + 1] - A[b + 1] * A[c]); } return v / 6; }
function bottomOf(A) {
  let z = Infinity;
  for (let k = 2; k < A.length; k += 3) if (A[k] < z) z = A[k];
  return z;
}
function refill(A, bottom, v = volume(A)) {
  // 닫힌 그물에서 z만 g배 하면 부피도 정확히 g배예요. 탁자를 기준으로 높이를 맞춰 목의 폭을 보존해요.
  if (!(v > 1e-6) || !Number.isFinite(v)) return 1;
  const g = bulk * share() / v; if (Math.abs(g - 1) < 1e-7) return 1;
  for (let k = 2; k < A.length; k += 3) A[k] = bottom + (A[k] - bottom) * g;
  return g;
}
// 12/21 버추얼 영상: 몸 위를 문지르면 탁자에 대고 누르듯 위가 조금씩 납작해지고 옆으로 퍼져요(양은 그대로). 너무 납작해지진 않아요
let squash = 1;
function press(f, len) {
  if (squash <= .74 || len < 1e-4) return; relief(); const th = thicknessAt(f.bx, f.by) / thick; if (th < .45) return;
  const e = Math.min(.01, .035 * len, 1 - .74 / squash); if (e <= 0) return; if (!full.original) {
    full.original = new Float32Array(full.B.length);
    for (let k = 0; k < B.length; k++) full.original[k] = B[k] - full.C[k];
  }
  squash *= 1 - e; const wide = 1 / Math.sqrt(1 - e); let cx = 0, cy = 0;
  for (let k = 0; k < B.length; k += 3) { cx += B[k]; cy += B[k + 1]; } cx /= count; cy /= count;
  for (const A of [P, B]) for (let k = 0; k < 3 * count; k += 3) { A[k] = cx + (A[k] - cx) * wide; A[k + 1] = cy + (A[k + 1] - cy) * wide; A[k + 2] = floorZ + (A[k + 2] - floorZ) * (1 - e); }
  // 오므린 상태에서 눌러도 풀었을 때의 모양(B - C)이 같은 비율로 변해야 해요.
  if (cinched) {
    const C = full.C;
    for (let k = 0; k < B.length; k += 3) { C[k] *= wide; C[k + 1] *= wide; C[k + 2] *= 1 - e; }
  }
  reliefOf = null;
}
function carry(f, dx, dy) {
  stirDirty = true;
  if (shape !== 'sheet') { if (!isPen(f)) press(f, hypot(dx, dy)); return knead(f, dx, dy); }
  const len = hypot(dx, dy), steps = Math.max(1, Math.ceil(len / .03)), s = len / steps;
  dx /= steps; dy /= steps;
  f.odo ||= 100 * ++again.n; f.no ??= again.n & 63; remember();
  for (let q = 0; q < steps; q++) {
    const [from, to] = sheetRows(f.by, REACH);
    markSheet(from, to);
    for (let k = 3 * from; k < 3 * to; k += 3) {
      const ox = P[k] - f.bx, oy = P[k + 1] - f.by, r2 = ox * ox + oy * oy; if (r2 > REACH * REACH) continue;
      const r = Math.sqrt(r2), i = k / 3, t = Math.max(0, (r - CORE) / (REACH - CORE)), w = (1 - t * t) ** 2;
      P[k] += dx * w * .2; P[k + 1] += dy * w * .2;
      sheetDrift = Math.max(sheetDrift, Math.abs(P[k + 1] - base[k + 1]));
      // 손가락이 지나간 길에 골과 테두리를 만든다.
      if (r < GROOVE * 1.85) { const g = groove(r), l = lipOf(r), { was, seenBy, seenAt, dugBy, dugAt, live } = again;
        if (live[seenBy[i]] - seenAt[i] >= 1) was[i] = K[i]; seenBy[i] = f.no; seenAt[i] = f.odo; const free = ss(.8, 1.9, live[dugBy[i]] - dugAt[i]);
        // 이번에 판 자리는 벽 끝까지 그대로 두고(지우면 가장자리가 톱니가 돼요), 예전에 파 둔 골만 밀려온 살이 스르르 메워요
        if (g > 0) K[i] = Math.max(K[i], g * (1 + .2 * was[i])); if (g > .03) { dugBy[i] = f.no; dugAt[i] = f.odo; } else if (free > 0 && K[i] <= was[i] + 1e-4) K[i] = Math.min(K[i], Math.max(g, was[i] * (1 - RISE * l * free)));
        Q[i] = Math.max(Q[i], l); X[i] += (1 - X[i]) * Math.min(.5, g * s * STIR); }
    }
    f.bx += dx; f.by += dy; again.live[f.no] = f.odo += s;
  }
  sleekRim(f.bx, f.by, 1);
}
// 늘어난 살을 다시 몸 쪽으로 밀면 제자리로 둥글게 합쳐져요(밖으로 당길 때는 그대로 있어요) (12/19 사용자 '합쳤을때가 문제야')
const HUG = 1.15;
// 원래 몸의 앞뒤 높이를 투영해 쓸기와 당기기를 구분한다.
const CELL = 72, SPAN = 1.5, hi = new Float32Array(CELL * CELL), lo = new Float32Array(CELL * CELL);
const rawHi = new Float32Array(hi.length), rawLo = new Float32Array(hi.length), heightScratch = new Float32Array(hi.length);
let reliefOf = null, thick = 1;
function projectRest(first) {
  const q = CELL / (2 * SPAN), upper = rawHi, lower = rawLo;
  let changed = false;
  for (let k = 3 * first; k < B.length; k += 3) {
    const i = Math.floor((B[k] + SPAN) * q), j = Math.floor((B[k + 1] + SPAN) * q);
    if (i < 0 || j < 0 || i >= CELL || j >= CELL) continue;
    const c = j * CELL + i, z = B[k + 2];
    if (z > upper[c]) { upper[c] = z; changed = true; }
    if (z < lower[c]) { lower[c] = z; changed = true; }
  }
  return changed;
}
function filterRest(A, out) {
  out.set(A);
  // 가로로 한 칸씩 이동하며 유효한 표본 개수만 갱신한다. 실수 합은 원래 행 순서로.
  for (let row = CELL; row < CELL * (CELL - 1); row += CELL) {
    let left = 0, mid = 0;
    for (let i = row; i < row + CELL; i++) {
      const right = (Math.abs(A[i - CELL]) < 8) + (Math.abs(A[i]) < 8) + (Math.abs(A[i + CELL]) < 8);
      const n = left + mid + right; left = mid; mid = right;
      if (n <= 4 || i < row + 2) continue;
      const c = i - 1, a = c - CELL, b = c + CELL;
      if (n === 9) {
        out[c] = (A[a - 1] + A[a] + A[a + 1] + A[c - 1] + A[c] + A[c + 1] + A[b - 1] + A[b] + A[b + 1]) / 9;
      } else {
        let m = 0;
        for (let j = a; j <= b; j += CELL) for (let k = j - 1; k <= j + 1; k++) if (Math.abs(A[k]) < 8) m += A[k];
        out[c] = m / n;
      }
    }
  }
}
function extendRelief(first) {
  const changed = projectRest(first);
  reliefOf = B;
  if (first && !changed) return;
  filterRest(rawHi, heightScratch); filterRest(heightScratch, hi);
  filterRest(rawLo, heightScratch); filterRest(heightScratch, lo);
  thick = .01;
  for (let c = 0; c < hi.length; c++) {
    if (hi[c] < -8 || lo[c] > 8) hi[c] = lo[c] = 0;
    thick = Math.max(thick, hi[c] - lo[c]);
  }
}
function relief() {
  if (reliefOf === B) return;
  rawHi.fill(-9); rawLo.fill(9); extendRelief(0);
}
function height(A, x, y) {
  const u = (x + SPAN) * CELL / (2 * SPAN) - .5, v = (y + SPAN) * CELL / (2 * SPAN) - .5, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= CELL - 1 || j >= CELL - 1) return 0;
  const a = u - i, b = v - j, c = j * CELL + i; return (A[c] * (1 - a) + A[c + 1] * a) * (1 - b) + (A[c + CELL] * (1 - a) + A[c + CELL + 1] * a) * b;
}
function thicknessAt(x, y) {
  const u = (x + SPAN) * CELL / (2 * SPAN) - .5, v = (y + SPAN) * CELL / (2 * SPAN) - .5;
  const i = Math.floor(u), j = Math.floor(v);
  if (i < 0 || j < 0 || i >= CELL - 1 || j >= CELL - 1) return 0;
  const a = u - i, b = v - j, c = j * CELL + i;
  const top = (hi[c] * (1 - a) + hi[c + 1] * a) * (1 - b) + (hi[c + CELL] * (1 - a) + hi[c + CELL + 1] * a) * b;
  const bottom = (lo[c] * (1 - a) + lo[c + 1] * a) * (1 - b) + (lo[c + CELL] * (1 - a) + lo[c + CELL + 1] * a) * b;
  return top - bottom;
}
let pull3 = new Float32Array(0), soak = 0;
let eased = new Float32Array(0);
function cool(dt, speed) {
  const e = Math.exp(-speed * dt), back = Math.exp(-.8 * dt); let any = false; for (let i = 0; i < count; i++) { M[i] *= e; RX[i] *= back; RY[i] *= back; if (RX[i] || RY[i]) any = true; }
  if (!any) return; if (eased.length < 2 * full.D.length) eased = new Float32Array(2 * full.D.length);
  // 멈추는 살이 옆 살과 어긋나 삐죽한 조각이 되지 않게, 이웃끼리 같이 멈춰요 (12/20 사용자 사진 '이런거 뭔가 좀')
  for (let pass = lite ? 1 : 0; pass < 2; pass++) {
    for (let i = 0; i < count; i++) { const a = start[i], b = start[i + 1]; let x = 0, y = 0; for (let j = a; j < b; j++) { x += RX[nbr[j]]; y += RY[nbr[j]]; } const c = .6 / (b - a || 1); eased[2 * i] = RX[i] * .4 + x * c; eased[2 * i + 1] = RY[i] * .4 + y * c; }
    for (let i = 0; i < count; i++) { RX[i] = Math.abs(eased[2 * i]) < 1e-4 ? 0 : eased[2 * i]; RY[i] = Math.abs(eased[2 * i + 1]) < 1e-4 ? 0 : eased[2 * i + 1]; }
  }
}
// 방금 주무른 겉면만 다듬어요. 부피는 shade에서 맞추므로 매번 역방향으로 부풀리는 단계는 생략해요.
let warmed = new Uint32Array(0), heat = new Float32Array(0);
function reserveSmooth() {
  if (pull3.length < 3 * full.D.length) pull3 = new Float32Array(3 * full.D.length);
  if (warmed.length < full.D.length) { warmed = new Uint32Array(full.D.length); heat = new Float32Array(full.D.length); }
}
function smooth(rounds) {
  reserveSmooth(); let m = 0;
  for (let i = 0; i < count; i++) if (M[i] >= .02) { heat[m] = Math.min(1, 2 * M[i]); warmed[m++] = i; }
  for (let round = 0; round < rounds; round++) {
    for (let j = 0, o = 0; j < m; j++, o += 3) { const i = warmed[j], k = 3 * i, a = start[i], b = start[i + 1], c = 1 / (b - a), w = .42 * heat[j]; let x = 0, y = 0, z = 0; for (let q = a; q < b; q++) { const v = 3 * nbr[q]; x += P[v]; y += P[v + 1]; z += P[v + 2]; } pull3[o] = (x * c - P[k]) * w; pull3[o + 1] = (y * c - P[k + 1]) * w; pull3[o + 2] = (z * c - P[k + 2]) * w; }
    for (let j = 0, o = 0; j < m; j++, o += 3) { const k = 3 * warmed[j]; P[k] += pull3[o]; P[k + 1] += pull3[o + 1]; P[k + 2] += pull3[o + 2]; }
  }
}
// 지금 쓸고 있는 길 전체를 한꺼번에 다시 새겨요: 살이 옆으로 흘러도 골은 손가락 길에 그대로, 손가락 사이는 도톰한 주름으로 남아요 (칼자국 같은 줄이 안 생겨요)
let road1 = new Float32Array(0), road2 = road1, roadS = road1, roadIds = new Uint32Array(0), roadCount = 0;
// 한 칸의 모든 점은 중심에서 반 대각선 이내에 있다. 경계 칸은 범위 밖까지 담고 전부 검사한다.
const ROAD_CELLS = 64, ROAD_SCALE = 8, ROAD_PAD = Math.SQRT1_2 / ROAD_SCALE + 1e-6;
const roadHead = new Int32Array(ROAD_CELLS ** 2), roadBins = new Uint32Array(roadHead.length);
let roadNext = new Int32Array(0);
const segX = new Float64Array(22), segY = new Float64Array(22), segDX = new Float64Array(22);
const segDY = new Float64Array(22), segInv = new Float64Array(22), segDist = new Float64Array(22), nearby = new Uint8Array(22);
function reserveRoads() {
  if (road1.length >= count) return;
  const n = full.D.length;
  road1 = new Float32Array(n); road2 = new Float32Array(n); roadS = new Float32Array(n);
  roadIds = new Uint32Array(n); roadNext = new Int32Array(n);
}
function roadCell(x) { return Math.max(0, Math.min(ROAD_CELLS - 1, Math.floor(x * ROAD_SCALE) + ROAD_CELLS / 2)); }
function roadGrid() {
  roadHead.fill(-1);
  let bins = 0;
  for (let i = 0, k = 0; i < count; i++, k += 3) if (N[k + 2] > .02) {
    const cell = roadCell(P[k]) + ROAD_CELLS * roadCell(P[k + 1]);
    if (roadHead[cell] < 0) roadBins[bins++] = cell;
    roadNext[i] = roadHead[cell]; roadHead[cell] = i;
  }
  return bins;
}
function segmentDistance(q, x, y, late) {
  x -= segX[q]; y -= segY[q];
  const ax = segDX[q], ay = segDY[q], dot = x * ax + y * ay;
  if (!q && late && dot < 0) return 99;
  const t = Math.max(0, Math.min(1, dot * segInv[q]));
  return (x - ax * t) ** 2 + (y - ay * t) ** 2;
}
function nearbySegments(i, j, n, late) {
  if (!i || !j || i === ROAD_CELLS - 1 || j === ROAD_CELLS - 1) {
    for (let q = 0; q < n; q++) nearby[q] = q;
    return n;
  }
  const x = (i + .5 - ROAD_CELLS / 2) / ROAD_SCALE, y = (j + .5 - ROAD_CELLS / 2) / ROAD_SCALE;
  let best = Infinity;
  for (let q = 0; q < n; q++) {
    const d = segmentDistance(q, x, y, false); segDist[q] = d;
    // 오래된 첫 선분은 칸의 일부 점에서만 유효할 수 있어 상한을 줄이는 데 쓰지 않는다.
    if (q || !late) best = Math.min(best, d);
  }
  // 두 번째 거리는 .4*(r1+r2) < G0일 때만 폭에 영향을 준다. G0 <= GROOVE.
  const limit = (Math.min(GROOVE / .4, Math.sqrt(best) + ROAD_PAD) + ROAD_PAD) ** 2;
  let m = 0;
  for (let q = 0; q < n; q++) if (segDist[q] <= limit) nearby[m++] = q;
  return m;
}
// 손가락 여러 개를 오므리면 늘어났던 살이 가운데로 모여 다시 둥글게 뭉쳐요. 주름은 겉에 그대로 남아요 (12/21 사용자 '다시 뭉치고 막 그러던데 손동작')
let spanWas = 0, spanOf = 0, pinchGroup = {};
// 꼬집듯 오므리면 몸 전체가 손 쪽으로 쭈글쭈글 쭈그러들어요. 벌리면 다시 펴지고, 놓으면 그대로 있어요 (12/21 사용자 '이렇게 쭈그러들기도 하나')
// 제 모양(B)까지 같이 줄여서 두께·테두리가 따라와요. C = 제 모양에서 줄어든 만큼(되돌릴 때 빼요)
let cinched = false, pinch = null;
function uncinch() { if (!cinched) return; const C = full.C; for (let k = 0; k < 3 * count; k++) B[k] -= C[k]; C.fill(0); cinched = towed = false; tow.sum = 0; reliefOf = null; }
function squeezeIn(list, cx, cy, d, shut) {
  if (wax || gum || shaped) return; const C = full.C, n = list.length, grip = Math.min(1, .34 * (n - 1));
  if (shut < 0) { // 벌리면 줄었던 살이 손가락을 따라 펴져요
    if (!cinched || towed) return; const e = 1 - Math.exp(2.8 * grip * shut); for (let k = 0; k < 3 * count; k++) { const q = C[k] * e; if (q) { C[k] -= q; B[k] -= q; P[k] -= q; } } reliefOf = null; return; }
  if (towed) return;
  let now = 0, was = 0; for (let k = 0; k < 3 * count; k += 9) { now += hypot(B[k] - cx, B[k + 1] - cy); was += hypot(B[k] - C[k] - cx, B[k + 1] - C[k + 1] - cy); }
  const room = ss(.50, .72, now / Math.max(1e-6, was)); if (room < .01) return; if (!pinch) pinch = { seed: Math.random() * 6.28, sum: 0, at: list.map(f => [Math.atan2(f.y - cy, f.x - cx), .12 + .30 * Math.random()]) }; pinch.sum += shut * grip; cinched = true;
  const F = full.F; if (pinch.sum === shut * grip) { const s0 = pinch.seed; for (let i = 0, k = 0; i < count; i++, k += 3) { const x = P[k] - cx, y = P[k + 1] - cy, r = hypot(x, y), a = Math.atan2(y, x) + .14 * Math.sin(3.4 * r + s0); F[i] = .5 + .5 * Math.sin(9 * a + s0 + 1.2 * Math.sin(2 * a + s0)); } }
  const s0 = pinch.seed, R0 = 1.1 + 1.5 * d, R1 = 2 + 2.2 * d, amt = Math.min(.85, 1.35 * pinch.sum), pull = shut * grip * .80 * room;
  const squash = (A, k, back) => {
    const x = A[k] - cx, y = A[k + 1] - cy, r = hypot(x, y), near = 1 - ss(R0, R1, r); if (near < .01 || r < 1e-4) return; const a = Math.atan2(y, x); let g = .74 + .16 * Math.sin(3 * a + s0) + .12 * Math.sin(5 * a + 2.1 * s0);
    for (const [t, w] of pinch.at) { let q = a - t; q -= 6.2832 * Math.round(q / 6.2832); g += w * Math.exp(-q * q / .06); } // 손가락이 잡은 쪽이 더 들어가서 테두리가 울퉁불퉁 접혀요
    const e = Math.min(.2, pull * g * near * ss(0, .35, r)), z = A[k + 2] * e * .45; A[k] -= x * e; A[k + 1] -= y * e; A[k + 2] += z; if (back) { C[k] -= x * e; C[k + 1] -= y * e; C[k + 2] += z; } };
  for (let i = 0, k = 0; i < count; i++, k += 3) { squash(P, k, false); squash(B, k, true);
    const w = F[i]; const x = P[k] - cx, y = P[k + 1] - cy, r = hypot(x, y), near = (1 - ss(R0, R1, r)) * ss(.10, .42, r) * ss(0, .25, N[k + 2]); if (near < .02) continue;
    const c = amt * near * .9 * w * w * w, l = amt * near * .85 * (1 - w) ** 2, v = .3 * near; K[i] += (c - K[i]) * (c > K[i] ? .3 : .12 * v); Q[i] += (l - Q[i]) * (l > Q[i] ? .3 : .12 * v); M[i] = Math.max(M[i], Math.min(.5, 9 * pull)); }
  reliefOf = null;
}
// 12/24 '진짜같이': 두 손으로 잡고 벌리면(한 손은 붙잡고 한 손만 당겨도, 한쪽에 손가락이 여럿이어도) 그 사이 살이 통째로 쭉 늘어나요. 가운데는 얇아지고, 손을 돌리면 몸도 따라 돌아요
// 다시 오므리면 늘어난 만큼(tow.sum) 도로 모여요. 안 늘린 살을 오므리는 건 아래 bundle이 맡아요
const tow = { hands: null, a: null, b: null, last: null, top: 0, grown: 0, sum: 0, most: 0, shut: false, seed: 0, lump: null, old: null, fresh: null, folds: null, back: 0, slim: 0, again: 0, loose: 0, lean: 1, lid: 1, age: 0, debt: 0, flow: .14, neck: .2, wavy: null, from: 0, renew: false, dt: .016 }, NARROW = .55, THIN = .52, LATE = .34, FLATTEN = 4.2, MEMORY = .95, KEPT = .32, SNAP = 1.7, FLIP = .012;
let towed = false;
const reach = t => { const s = t * t; return t * (.3 * (1.5 - .5 * s) + .7 * (1.875 - 1.25 * s + .375 * s * s)); }, reachUp = t => { const s = 1 - t * t; return .45 * s + 1.3125 * s * s; }; // 손끝 바로 옆 살은 손에 붙어 있고, 멀어질수록 스르르 늘어나요
const canTow = () => shape !== 'sheet' && !wax && !gum && !shaped && !dip && !sacky() && !watery();
const gapOf = (a, b) => Math.max(.001, hypot(a.bx - b.bx, a.by - b.by));
function placeEnd(e) { let x = 0, y = 0, z = 0; const n = e.list.length; for (const f of e.list) { x += f.bx; y += f.by; z += f.z; } e.bx = x / n; e.by = y / n; e.z = z / n; return e; }
const grips = list => list.some(f => [[0, 0], [.13, 0], [-.13, 0], [0, .13], [0, -.13]].some(([x, y]) => hit(f.bx + x, f.by + y) !== -Infinity)); // 도넛 구멍 속 허공에서는 안 늘어나요
function startTow(one, two, shut) {
  tow.a = placeEnd({ list: one }); tow.b = placeEnd({ list: two }); tow.hands = [...one, ...two]; tow.last = [tow.a.bx, tow.a.by, tow.b.bx, tow.b.by]; tow.top = gapOf(tow.a, tow.b); tow.grown = 0; tow.age = tow.debt = 0; tow.shut = shut; tow.seed = 6.28 * Math.random(); if (drawn && !shut) { const q = towU.across.value, l = gapOf(tow.a, tow.b); tow.renew = Math.abs(q.x * (tow.a.bx - tow.b.bx) + q.y * (tow.a.by - tow.b.by)) / l > .42; } // 아까와 다른 쪽으로 당기면 결도 새로 서요
  mends.length = 0; for (const f of [...tow.hands, ...trail]) letGo(f); for (const f of trail) { f.pull = false; f.idle = true; } return true; // 막 뗀 손이 혼자 계속 밀지 않게
}
function leansAway(f, x, y) { // 막 움직이기 시작한 손가락이 다른 손가락 반대쪽으로 가는지(늘리기), 늘려 둔 살을 두 손가락이 마주 보고 오므리는지(모으기)
  if (tow.hands) return tow.hands.includes(f); if (!canTow() || f.palm) return false; const other = [...fingers.values()].filter(q => q !== f && !q.spin); if (other.length !== 1 || other[0].palm) return false; const o = other[0];
  const ux = f.x - o.bx, uy = f.y - o.by, gap = hypot(ux, uy), dx = x - f.x, dy = y - f.y, go = hypot(dx, dy); if (gap < .22 || !go) return false; const c = (ux * dx + uy * dy) / (gap * go);
  if (towed && c < -.72) { f.lean = performance.now(); if (!o.lean || f.lean - o.lean > 700 || !o.pull) return false; o.tow = true; return startTow([f], [o], true); }
  return c > .72 && !o.pull && grips([f]) && grips([o]) && startTow([f], [o], false);
}
function twoSides(list) { // 손가락이 셋 이상일 때: 가장 먼 두 손가락 쪽으로 나눠요
  let a = list[0], b = list[1], far = 0; for (const f of list) for (const g of list) { const l = hypot(f.bx - g.bx, f.by - g.by); if (l > far) { far = l; a = f; b = g; } }
  const one = [], two = []; for (const f of list) (hypot(f.bx - a.bx, f.by - a.by) <= hypot(f.bx - b.bx, f.by - b.by) ? one : two).push(f); return [one, two];
}
let drawn = 0; // 지금 가장 많이 늘어난 데의 늘어난 정도
function markLanes() { // 늘이기 시작할 때: 살마다 '당기는 쪽으로 어디(u), 옆으로 어디(v), 가장자리까지 얼마나(rim)'를 적어 둬요 → 결과 도톰한 테두리가 살에 붙어 같이 길어져요
  const { a, b } = tow, l = gapOf(a, b), ux = (a.bx - b.bx) / l, uy = (a.by - b.by) / l, cx = (a.bx + b.bx) / 2, cy = (a.by + b.by) / 2, S = full.S, n = 28, wide = new Float32Array(2 * n + 4); let lo = 9, hi = -9;
  for (let k = 0; k < 3 * count; k += 3) { const u = (P[k] - cx) * ux + (P[k + 1] - cy) * uy; if (u < lo) lo = u; if (u > hi) hi = u; } const q = (n - 1) / Math.max(.01, hi - lo);
  for (let i = 0, k = 0; i < count; i++, k += 3) { const x = P[k] - cx, y = P[k + 1] - cy, u = x * ux + y * uy, v = y * ux - x * uy, j = 2 * Math.round((u - lo) * q) + (v < 0 ? 1 : 0); S[4 * i] = v; S[4 * i + 1] = u; S[4 * i + 2] = 0; if (Math.abs(v) > wide[j]) wide[j] = Math.abs(v); }
  for (let r = 0; r < 2; r++) for (let j = 2; j < 2 * n - 2; j++) wide[j] = Math.max(wide[j], (wide[j - 2] + wide[j + 2]) / 2);
  for (let i = 0; i < count; i++) { const v = S[4 * i], p = (S[4 * i + 1] - lo) * q, j = Math.min(n - 2, p | 0), f = p - j, o = v < 0 ? 1 : 0, w = wide[2 * j + o] * (1 - f) + wide[2 * j + 2 + o] * f; S[4 * i + 3] = Math.min(1, Math.abs(v) / Math.max(.08, w)); }
  { const C = full.C; let far = 0; for (let k = 0; k < 3 * count; k += 3) far += Math.abs(C[k]) + Math.abs(C[k + 1]); tow.again = ss(.06, .30, far / count); } /* 이미 늘어나 있던 몸인지 */
  drawn = 0; laneDirty = true; tow.renew = false; tow.from = tow.sum; const r = Math.random; tow.neck = (.26 + .14 * r()) * (r() < .5 ? -1 : 1); tow.lean = r() < .5 ? -1 : 1; tow.slim = .20 + .14 * r(); tow.wavy = Array.from({ length: 8 }, () => 6.28 * r());
}
const tighten = () => { towU.pulled.value = drawn; towU.taut.value = ss(.42, .94, tow.sum / Math.max(.01, tow.most)) * (1 - tow.loose); }; // 팽팽할 때만 결이 서고, 느슨해지면 살 속으로 녹아요
function blend(w) { // 늘어난 정도를 이웃끼리 고르게: 두꺼운 데서 얇은 막으로 스르르 이어져요
  if (evens.length < 2 * count) evens = new Float32Array(2 * full.D.length); const S = full.S;
  for (let i = 0; i < count; i++) { let a = 0; const from = start[i], to = start[i + 1]; for (let j = from; j < to; j++) a += S[4 * nbr[j] + 2]; evens[i] = to > from ? a / (to - from) : S[4 * i + 2]; }
  for (let i = 0; i < count; i++) S[4 * i + 2] += (evens[i] - S[4 * i + 2]) * w;
}
function slacken(e) { // 도로 모이면 결도 스르르 사라져요
  if (!drawn) return; const S = full.S, c = 1 - e; drawn = drawn * c < .004 ? 0 : drawn * c; for (let j = 2; j < 4 * count; j += 4) S[j] = drawn ? S[j] * c : 0; laneDirty = true;
}
// 당긴 쪽으로 길게 서는 굵은 주름: 살에 적힌 자리로 정해서, 늘어나면 같이 길어지고 가늘어져요
function rib(j) { const S = full.S, v = S[j], u = S[j + 1], w = tow.wavy; return (.56 * Math.sin(9.3 * v + w[0] + .7 * Math.sin(1.7 * u + w[1])) + .44 * Math.sin(15.1 * v + w[2] + .9 * Math.sin(1.3 * u + w[3]))) * (1 - .8 * ss(.72, 1, S[j + 3])); }
function letGo(f) { const d = f.dent; if (d && d.ids) for (const A of [d.amount, d.sideX, d.sideY, d.dark]) for (let j = 0; j < A.length; j++) A[j] = 0; }
function keepMark(f) { // 손을 떼면 지금 자국에서부터 천천히 차올라요
  const d = f.dent; if (!d || !d.ids || !d.at) return; d.ids.length = d.amount.length = d.sideX.length = d.sideY.length = d.dark.length = 0; d.at.clear();
  for (let i = 0, k = 0; i < count; i++, k += 3) { if (N[k + 2] < .05) continue; const r = hypot(P[k] - f.bx, P[k + 1] - f.by) / BOWL; if (r >= 1.4) continue; const w = (1 - ss(1, 1.4, r)) / Math.max(1, markOf[i]); d.at.set(i, d.ids.length); d.ids.push(i); d.amount.push(Math.max(-.3, Math.min(0, P[k + 2] - B[k + 2] - (hillOf[i] || 0))) * w); d.sideX.push(0); d.sideY.push(0); d.dark.push(D[i] * w); }
  d.x = f.bx; d.y = f.by; d.value = d.goal = 1; d.ease = d.fade = undefined;
}
function endTow(released = false) {
  const hands = tow.hands; if (!hands) return; if (markOf.length < count) markOf = new Float32Array(full.D.length); markOf.fill(0, 0, count);
  for (const f of hands) if (f.dent) for (let i = 0, k = 0; i < count; i++, k += 3) { const r = hypot(P[k] - f.bx, P[k + 1] - f.by) / BOWL; if (r < 1.4) markOf[i] += 1 - ss(1, 1.4, r); }
  if (towed && tow.grown > .3) for (const [late, db] of [[90, -25], [210, -30]]) setTimeout(() => sound('touch_slime', { strength: .5, db: db - 3 * Math.random(), gap: 60, rate: .72 + .3 * Math.random() }), late + 60 * Math.random()); /* 손을 떼면 끈적하게 떨어지는 꼬리 */
  if (towed) for (let i = 0; i < count; i++) M[i] = G[i] < .85 ? Math.max(.3 * M[i], .15 * (1 - ss(.6, .85, G[i]))) : M[i] * .3; /* 접힌 겹은 손을 떼도 그대로, 촘촘히 뭉친 데의 잔티만 고르게 */ for (const f of hands) keepMark(f); for (let i = 0; i < count; i++) if (markOf[i] > .05) M[i] = Math.max(M[i], (folded && tow.back > .1 ? .10 : .34) * Math.min(1, markOf[i])); soak = .6; dirty = puffy = true;
  if (released && towed && tow.grown > .12) mends.push({ ids: [], whole: Math.min(.19 * tow.sum, .36 / Math.max(.3, tow.top)) * -Math.expm1(-WIND * tow.sum) / (WIND * tow.sum), t: 0, b: 0 });
  for (const f of hands) { f.tow = f.pull = false; f.lean = 0; f.sx = f.mx ?? f.sx; f.sy = f.my ?? f.sy; f.x = f.bx; f.y = f.by; f.path = [[f.bx, f.by]]; } // 그대로 눌러 둔 손가락으로: 자국이 사라지지 않고, 다시 움직이면 그때부터 새로 밀어요
  tow.hands = tow.a = tow.b = tow.last = null; tow.grown = 0; tow.shut = false; spanOf = 0;
}
// 12/25 '놓으면 화면이 멈춘 것 같아요': 두 손을 떼면 접힌 주름이 5초쯤 걸려 가는 것부터 스르르 녹고(굵은 건 반쯤 남아요), 팽팽하던 결도 살 속으로 풀려요. 손가락으로 그은 골(K)은 그대로예요
const THAW = 5; let thaw = 0, folded = false;
function sag(e) { // 높이를 e만큼 낮추고 그만큼 옆으로. 제자리(B)와 오므린 만큼(C)도 같은 비율로 바꿔요
  if (!full.original) { full.original = new Float32Array(full.B.length); for (let k = 0; k < B.length; k++) full.original[k] = B[k] - full.C[k]; }
  squash *= 1 - e; const wide = 1 / Math.sqrt(1 - e); let cx = 0, cy = 0; for (let k = 0; k < 3 * count; k += 3) { cx += B[k]; cy += B[k + 1]; } cx /= count; cy /= count;
  for (const A of [P, B]) for (let k = 0; k < 3 * count; k += 3) { A[k] = cx + (A[k] - cx) * wide; A[k + 1] = cy + (A[k + 1] - cy) * wide; A[k + 2] = floorZ + (A[k + 2] - floorZ) * (1 - e); }
  if (cinched) { const C = full.C; for (let k = 0; k < 3 * count; k += 3) { C[k] *= wide; C[k + 1] *= wide; C[k + 2] *= 1 - e; } } reliefOf = null;
}
function meltFolds(dt) {
  if (!(thaw > 0) || fingers.size) return false; if (tow.hands || soft || melt || wax || gum || shape === 'sheet') { thaw = 0; return false; }
  const t = THAW - thaw, rounds = LITE || lite ? 1 : 2, heat1 = .13 / rounds * Math.exp(-t / 2.2) * Math.min(1, thaw / .8), keep = Math.exp(-dt / 2.6); thaw = Math.max(0, thaw - dt);
  for (let i = 0; i < count; i++) { if (M[i] < heat1 || !(soak > 0)) M[i] = heat1; if (hillOf[i]) hillOf[i] *= keep; }
  { const e = Math.min(.004, .030 / 1.1 * Math.exp(-t / 1.1) * dt * Math.min(1, Math.max(0, squash - .90) / .05)); if (e > 1e-5) sag(e); }
  if (!(soak > 0)) smooth(rounds); if (drawn) { tow.loose += (.62 - tow.loose) * (1 - Math.exp(-dt / 1.3)); tighten(); }
  return true;
}
function cancelRecoil() { for (let q = mends.length - 1; q >= 0; q--) if (mends[q].whole) mends.splice(q, 1); }
function refillRest() { // 제 모양(B)도 늘어날 때마다 살의 양을 똑같이 맞춰요
  if (!(bulk > 0)) return; const v = volume(B); if (!(v > 1e-6)) return; let low = 9, top = -9; for (let k = 2; k < 3 * count; k += 3) { const z = B[k]; if (z < low) low = z; if (z > top) top = z; }
  const r = (top - low) * bulk * spare() / v / (LID * tall0); tow.lid = r > .9 ? (.9 + .1 * Math.tanh((r - .9) / .1)) / r : 1; const g = bulk * share() / v - 1; if (!Number.isFinite(g) || Math.abs(g) < 1e-5) return; const C = full.C;
  for (let k = 2; k < 3 * count; k += 3) { const z = (B[k] - low) * g; B[k] += z; C[k] += z; }
}
// 늘리는 손가락 밑 자국: 처음 누른 살은 늘어나 흩어지니까, 자국은 살이 아니라 손가락을 따라다녀요
const dimple = r => r >= 1.5 ? 0 : -.155 * (1 - ss(.05, 1, r)) + .016 * ss(.72, 1.1, r) * (1 - ss(1.1, 1.5, r));
function dips(x, y) { let deep = 1, up = 0; for (const f of tow.hands) { const r2 = (x - f.bx) ** 2 + (y - f.by) ** 2; if (r2 > 2.25 * BOWL * BOWL) continue; const q = dimple(Math.sqrt(r2) / BOWL); if (q < 0) deep += Math.exp(-q / .09) - 1; else if (q > up) up = q; } const low = .09 * Math.log(deep); return up * Math.max(0, 1 - low / .05) - low; } // 자국끼리 만나는 능선은 둥글게 이어져요
const firmness = () => { relief(); let t = 9; for (const f of tow.hands) t = Math.min(t, thicknessAt(f.bx, f.by) || thick); return Math.min(1, 1.5 * t / Math.max(.2, tall0)); }; // 얇게 늘어난 살은 덜 파여요
let markOf = new Float32Array(0);
// 12/25 '진짜같이': 늘어났던 살을 도로 오므리면 남는 살이 여러 겹 접혀요. 겹마다 길이·두께·기운 방향이 달라서 골덴 천처럼 보이지 않아요. 다시 늘이면 펴져요
function newFolds() {
  const r = Math.random, C = full.C, pick = f => Array.from({ length: 16 }, f); let far = 0; for (let k = 0; k < 3 * count; k += 3) far = Math.max(far, (B[k] - C[k]) ** 2 + (B[k + 1] - C[k + 1]) ** 2); far = Math.sqrt(far) || 1;
  const b0 = 6.28 * r(); // 한가운데는 늘 둔덕 → 골 하나가 가운데를 가르면 칼로 벤 것처럼 보여요
  tow.folds = { far, wide: far * (.40 + .06 * r()), turn: .30 * (r() - .5) - .15 * Math.sin(b0), tilt: .44 * (r() - .5), fan: (.26 + .20 * r()) * (r() < .5 ? -1 : 1) / far, bend: (.12 + .14 * r()) * (r() < .5 ? -1 : 1) / far, a: 6.28 * r(), b: b0,
    tall: pick(() => .42 + .78 * r()), at: pick(() => .9 * (r() - .5) * far), long: pick(() => far * (.46 + .62 * r())), lean: pick(() => 1.3 * (r() - .5)), seam: pick(() => -.30 * r()) }; const m = tow.folds.seam; m[14] = .40 + .50 * r(); m[1] = .40 + .50 * r(); m[r() < .5 ? 15 : 0] = .15 + .35 * r(); hillOf.fill(0); // 굵게 접힌 골은 가운데에서 비켜난 두세 줄만
}
function foldAt(u, v) { // 둔덕은 넓고 둥글게, 골은 좁게, 겹 끝은 스르르 사라지게
  const f = tow.folds, e = Math.abs(u) / f.far; if (e >= .98) return 0;
  const x = (u - f.tilt * v - f.fan * u * v - f.bend * v * v + .08 * Math.sin(2.6 * v + 1.3 * u + f.a)) / f.wide, s = x + .15 * Math.sin(2.4 * x + f.b) + f.turn, j = Math.floor(s), t = s - j, m = t * t * (3 - 2 * t), i = j & 15, n = j + 1 & 15;
  const a = f.tall[i] * (1 - .8 * ss(.40, 1, Math.abs(v - f.at[i]) / f.long[i])), b = f.tall[n] * (1 - .8 * ss(.40, 1, Math.abs(v - f.at[n]) / f.long[n])), q = t < .5 ? t : t - 1, c = Math.cos(Math.PI * (q + (f.lean[i] + (f.lean[n] - f.lean[i]) * m) * (.25 - q * q)));
  const p = (Math.sqrt(c * c + .08) - .2828) / .7564; return (p - .56) * (1 + f.seam[i] * (1 - p) * (1 - p)) * (a + (b - a) * m) * (1 - ss(.60, .98, e)) * (1 - .75 * ss(.42, .92, Math.abs(v) / f.far));
}
function imprint(i, k, e, firm, hill = 0, ek = e) { // 묵은 자국은 펴지고, 손끝 밑 자국만 남아요
  const top = H[k + 2] > 0 ? ss(0, .35, H[k + 2]) * firm : 0, dip1 = top ? top * dips(P[k], P[k + 1]) : 0;
  P[k] += (B[k] + H[k] * hill - P[k]) * e; P[k + 1] += (B[k + 1] + H[k + 1] * hill - P[k + 1]) * e; P[k + 2] += (B[k + 2] + H[k + 2] * hill + dip1 - P[k + 2]) * e; hillOf[i] += (H[k + 2] * hill - hillOf[i]) * e;
  K[i] -= K[i] * ek; Q[i] -= Q[i] * ek; D[i] += (Math.max(0, -1.7 * dip1) - D[i]) * e;
}
let evens = new Float32Array(0);
function mellow(w, rounds) { // 골과 둔덕을 이웃끼리 고르게: 늘어났다 모인 살의 잔결이 너덜거리지 않아요
  if (evens.length < 2 * count) evens = new Float32Array(2 * full.D.length);
  for (let r = 0; r < rounds; r++) {
    for (let i = 0; i < count; i++) { let a = 0, b = 0; const from = start[i], to = start[i + 1], n = to - from; for (let j = from; j < to; j++) { a += K[nbr[j]]; b += Q[nbr[j]]; } evens[2 * i] = n ? a / n : K[i]; evens[2 * i + 1] = n ? b / n : Q[i]; }
    for (let i = 0; i < count; i++) { const c = w * (1 - .9 * ss(.10, .22, Math.max(K[i], Q[i]))); K[i] += (evens[2 * i] - K[i]) * c; Q[i] += (evens[2 * i + 1] - Q[i]) * c; } // 또렷한 자국은 그대로, 잔결만
  }
}
// 손 사이 거리는 곱하기로 늘어나니까 되감을 때도 곱하기로 → 살이 손끝에 붙어 돌아오고, 여러 번 늘였다 모아도 가운데 살이 쌓여서 늘어나지 않아요
const WIND = 1.25, unwound = (sum, step) => 1 - Math.expm1(WIND * (sum - step)) / Math.expm1(WIND * sum);
function windBack(step) { // 늘렸던 길을 거꾸로 되감아요. 다 감으면 처음 모양으로(손으로 뭉친 듯 아주 살짝 울퉁불퉁)
  if (!(step > 0) || !(tow.sum > 0)) return; const C = full.C, e = step + .001 >= tow.sum ? 1 : unwound(tow.sum, step), ez = tow.hands ? 1 - (1 - e) ** 1.9 : e, big = ss(.10, .60, tow.most), L = tow.lump = tow.old.map((v, j) => v + (tow.fresh[j] - v) * big), ease1 = tow.hands ? 1 - Math.exp(-1.6 * FLATTEN * Math.min(.022, step)) : 0, firm = ease1 ? firmness() * (.24 + .76 * Math.min(1, tow.sum / Math.max(.3, tow.most))) : 0;
  if (ease1) { tow.back += step; tow.snaps = (tow.snaps || 0) + step; if (tow.snaps > .30 && tow.most > .35) { tow.snaps = -.16 * Math.random(); const u = Math.min(1, .35 + tow.back); setTimeout(() => sound(Math.random() < .6 ? 'peel_slime' : 'touch_slime', { strength: u, db: -21 - 5 * Math.random(), gap: 110, rate: .84 + .34 * Math.random(), x: .4 * (Math.random() - .5) }), 40 * Math.random()); } } const kept = 1 - Math.exp(-KEPT * Math.min(.03, step)), curl = ease1 ? ss(.12, .85, Math.max(1 - tow.sum / Math.max(.01, tow.most), tow.back / Math.max(.6, Math.min(1.05, tow.most)))) * ss(.22, .70, tow.most) : 0, gap1 = ease1 ? gapOf(tow.a, tow.b) : 1, ux = ease1 ? (tow.a.bx - tow.b.bx) / gap1 : 1, uy = ease1 ? (tow.a.by - tow.b.by) / gap1 : 0, fold = .135 * curl * Math.min(1, tall0 / 1.1), hubX = ease1 ? (tow.a.bx + tow.b.bx) / 2 : 0, hubY = ease1 ? (tow.a.by + tow.b.by) / 2 : 0;
  if (hillOf.length !== full.D.length) hillOf = new Float32Array(full.D.length);
  for (let i = 0, k = 0; i < count; i++, k += 3) {
    const ox = B[k] - C[k], oy = B[k + 1] - C[k + 1], oz = B[k + 2] - C[k + 2], or = Math.sqrt(ox * ox + oy * oy) || 1, c = ox / or, s = oy / or, c2 = c * c - s * s, s2 = 2 * c * s, c3 = c * (4 * c * c - 3), s3 = s * (3 - 4 * s * s), m = ss(.04, .62, or) * (L[0] * c2 + L[1] * s2 + L[2] * c3 + L[3] * s3 + L[4] * (c2 * c3 - s2 * s3) + L[5] * (s2 * c3 + c2 * s3)); // 한가운데로 갈수록 0 → 꼭대기가 별 모양으로 꼬집히지 않아요
    let q = (C[k] - ox * m) * e; C[k] -= q; B[k] -= q; P[k] -= q; q = (C[k + 1] - oy * m) * e; C[k + 1] -= q; B[k + 1] -= q; P[k + 1] -= q; q = (C[k + 2] + oz * m * .5) * ez; C[k + 2] -= q; B[k + 2] -= q; P[k + 2] -= q;
    let near = 9; if (ease1) { for (const f of tow.hands) near = Math.min(near, (P[k] - f.bx) ** 2 + (P[k + 1] - f.by) ** 2); imprint(i, k, ease1, firm * (1 - .75 * curl), curl && H[k + 2] > -.3 ? fold * ss(-.3, .4, H[k + 2]) * foldAt(ox * ux + oy * uy, oy * ux - ox * uy) : 0, kept + (ease1 - kept) * (1 - ss(1.2 * BOWL, 2.1 * BOWL, Math.sqrt(near)))); } { M[i] = Math.max(M[i], Math.min(.30, 6 * step) + .26 * (1 - ss(.55, .95, G[i])), near < 1 ? .62 * Math.min(1, 30 * step) * ss(.16, .34, Math.sqrt(near)) * (1 - ss(.62, .98, Math.sqrt(near))) : 0); }
    if (curl > .1) { const w = 1 - ss(.08, .34, hypot(P[k] - hubX, P[k + 1] - hubY)); if (w > 0) M[i] = Math.max(M[i], .62 * curl * w); } // 두 자국이 만나는 한가운데 꼬집힌 점을 펴요
  }
  if (ease1) mellow(Math.min(.6, 14 * step), 1);
  slacken(ease1 ? 1 - (1 - e) ** 2.4 : e); if (ease1) blend(Math.min(.8, 16 * step)); tighten(); refillRest(); tow.sum = e === 1 ? 0 : tow.sum - step; towed = tow.sum > 0; reliefOf = null;
}
const RIMS = 96, rimR = new Float32Array(RIMS), rimX = new Float32Array(RIMS), rimY = new Float32Array(RIMS), rimU = new Float32Array(RIMS + 1), rimV = new Float32Array(RIMS + 1), rimL = new Float32Array(RIMS + 1);
const spoke = (x, y) => { const l = (x < 0 ? -x : x) + (y < 0 ? -y : y); if (!l) return 0; const q = y / l; return Math.min(RIMS - .001, (x < 0 ? 2 - q : q < 0 ? 4 + q : q) * RIMS / 4); }; // 각도 대신 쓰는 싼 자
function roundOff(e) { // 살의 테두리(위에서 본 모양)를 손톱만큼 고르게 → 반지름이 작은 귀퉁이만 안으로 말려요. 넉넉히 둥근 데는 그대로
  const R0 = .36, wide = .20, base = wide * wide / (2 * R0), C = full.C; let cx = 0, cy = 0; for (let k = 0; k < 3 * count; k += 3) { cx += P[k]; cy += P[k + 1]; } cx /= count; cy /= count;
  rimR.fill(0); for (let k = 0; k < 3 * count; k += 3) { const x = P[k] - cx, y = P[k + 1] - cy, j = spoke(x, y) | 0, l = x * x + y * y; if (l > rimR[j]) { rimR[j] = l; rimX[j] = x; rimY[j] = y; } }
  for (let j = 0; j < RIMS; j++) if (!rimR[j]) { const q = (j + RIMS - 1) % RIMS; rimR[j] = rimR[q]; rimX[j] = rimX[q]; rimY[j] = rimY[q]; }
  for (let j = 0; j < RIMS; j++) {
    const x0 = rimX[j], y0 = rimY[j]; let ax = 0, ay = 0, w = 0;
    for (let o = -1; o < 2; o += 2) { let px = x0, py = y0, s = 0; for (let n = 1; n < 40; n++) { const q = (j + o * n + RIMS * 2) % RIMS, l = hypot(rimX[q] - px, rimY[q] - py), m = s + l / 2, g = l * Math.exp(-m * m / (2 * wide * wide)); ax += g * ((rimX[q] + px) / 2 - x0); ay += g * ((rimY[q] + py) / 2 - y0); w += g; s += l; px = rimX[q]; py = rimY[q]; if (s > .55) break; } }
    if (w) { ax /= w; ay /= w; } const l = hypot(ax, ay), k = l > base ? (l - base) / l : 0; rimU[j] = ax * k; rimV[j] = ay * k; rimL[j] = 1 / Math.sqrt(rimR[j] || 1);
  }
  for (const A of [rimU, rimV]) for (let r = 0; r < 3; r++) { const first = A[0]; let was = A[RIMS - 1]; for (let j = 0; j < RIMS; j++) { const now = A[j]; A[j] = .5 * now + .25 * (was + (j + 1 < RIMS ? A[j + 1] : first)); was = now; } }
  rimU[RIMS] = rimU[0]; rimV[RIMS] = rimV[0]; rimL[RIMS] = rimL[0];
  for (let k = 0; k < 3 * count; k += 3) { const x = P[k] - cx, y = P[k + 1] - cy, p = spoke(x, y), j = p | 0, f = p - j, u = rimU[j] + (rimU[j + 1] - rimU[j]) * f, v = rimV[j] + (rimV[j + 1] - rimV[j]) * f; if (!u && !v) continue;
    const w = e * ss(.30, .95, Math.sqrt(x * x + y * y) * (rimL[j] + (rimL[j + 1] - rimL[j]) * f)), a = u * w, b = v * w; P[k] += a; P[k + 1] += b; B[k] += a; B[k + 1] += b; C[k] += a; C[k + 1] += b; }
}
function stretch(still = false) { // 두 손이 조금 전 자리(tow.last)에서 지금 자리로 간 만큼 살을 옮겨요: 같이 옮기고, 같이 돌리고, 벌린 만큼 늘려요
  const { a, b } = tow, [ax, ay, bx, by] = still ? [a.bx, a.by, b.bx, b.by] : tow.last, cx = (ax + bx) / 2, cy = (ay + by) / 2, l0 = Math.max(.001, hypot(ax - bx, ay - by)), l1 = gapOf(a, b), vx = (ax - bx) / l0, vy = (ay - by) / l0, ux = (a.bx - b.bx) / l1, uy = (a.by - b.by) / l1;
  const h = Math.max(.12, l0 / 2), pull = Math.log(l1 / l0), rate = Math.min(.12, (tow.debt = pull < 0 ? 0 : tow.debt + pull) * tow.flow), grow = Math.max(0, (l1 - l0) / 2), twist = Math.max(-.5, Math.min(.5, Math.atan2(vx * uy - vy * ux, vx * ux + vy * uy))), C = full.C, mx = (a.bx + b.bx) / 2 - cx, my = (a.by + b.by) / 2 - cy, along = mx * ux + my * uy;
  let hiEnd = -9, loEnd = 9, mean = 0, mid = 0; for (let k = 0; k < 3 * count; k += 3) { mid += P[k + 2]; const t = P[k] * ux + P[k + 1] * uy; if (t > hiEnd) hiEnd = t; if (t < loEnd) loEnd = t; mean += P[k + 1] * ux - P[k] * uy; } mean /= count; mid /= count; // mid: 살이 얇아지며 모이는 높이(지금 몸의 한가운데)
  // 끝은 화면 밖으로 달아나지 않고, 손끝 바깥 살이 도톰하게 모여요
  const wall = 1.03 * Math.min(halfW / Math.max(.01, Math.abs(ux)), halfH / Math.max(.01, Math.abs(uy))), room = (go, end) => go > 1e-5 ? Math.max(.04, Math.min(.72, (wall - end) / go * .22)) : go < -1e-5 ? .62 : 1, keepA = room(along + grow, hiEnd), keepB = room(grow - along, -loEnd);
  let side = my * ux - mx * uy; if (side * mean > 0) side *= 1 - ss(.15, .60, Math.abs(mean));
  if (pull > 0) { if (!towed) markLanes(); else if (tow.renew) { slacken(1 - Math.exp(-14 * tow.dt)); if (drawn < .12) markLanes(); } } const NK = tow.neck, soft1 = .72 * ss(.03, .45, tow.sum - tow.from), T0 = Math.tanh(-SNAP * (1 + NK)), T1 = 2 / (Math.tanh(SNAP * (1 - NK)) - T0), gather = s => s + ((Math.tanh(SNAP * (s - NK)) - T0) * T1 - 1 - s) * soft1; // 처음엔 고루 늘다가, 갈수록 가운데에서 살짝 비켜난 한 군데(neck)가 먼저 얇아져요
  tow.debt -= rate; const S = full.S, wv = tow.wavy, st = Math.sin(twist), ct = Math.cos(twist); // 옆이 오므라들고 얇아지는 건 한 박자 늦게 따라와요 → 손을 벌리자마자 몸이 훅 줄지 않아요
  const move = (A, k) => {
    let x = A[k] - cx, y = A[k + 1] - cy; if (twist) { const q = x * ct - y * st; y = x * st + y * ct; x = q; }
    const t = (x * ux + y * uy) / h, q = t < 0 ? -t : t, v = y * ux - x * uy, past = (q - 1) * h, keep = q <= 1 ? 1 : 1 - (1 - (t > 0 ? keepA : keepB)) * ss(0, .9, past), g = q <= 1 ? gather(reach(t)) : t > 0 ? keep : -keep; // 손끝 밑 살은 손가락에 붙어 그대로 따라가요
    const av = v < 0 ? -v : v, left = ss(.86, 1.38, av), late = LATE * ss(.22, 1.05, av) + .52 * left, j = k / 3 * 4, rim = S[j + 3], u0 = S[j + 1], o = v > 0 ? 4 : 6, w = 1.22 * (1 - (.82 - (t > 0 === tow.lean > 0 ? tow.slim : -.4 * tow.slim)) * ss(-h, .62, past)) * (1 - .22 * soft1) + 1.05 * soft1 * Math.exp(-(((t - NK) / .46) ** 2)), odd = 1 + .15 * Math.sin(3.1 * u0 + wv[o]) + .10 * Math.sin(6.7 * u0 + wv[o + 1]), go = grow * g * (1 - late) + along * keep, up = side * keep - v * NARROW * rate * w * odd * (1 - .75 * left); // late: 손가락에서 옆으로 먼 살은 조금 늦게 따라와서 끝이 둥글게 모여요
    A[k] = cx + x + go * ux - up * uy; A[k + 1] = cy + y + go * uy + up * ux; A[k + 2] -= (A[k + 2] - mid) * THIN * rate * w * (1 - .75 * left) * (1 + (.42 - 1.02 * ss(v > 0 === tow.lean > 0 ? .44 : .14, v > 0 === tow.lean > 0 ? .98 : .86, rim)) * (1 - .62 * tow.again) * (1 - ss(.30, .85, q))); // 가운데는 얇은 막, 테두리는 도톰하게
  };
  if (hillOf.length !== full.D.length) hillOf = new Float32Array(full.D.length); stuffed = true;
  const lines = Math.min(1, tow.grown / 1.1), ease1 = 1 - Math.exp(-FLATTEN * Math.min(.026, Math.max(0, pull))), /* 늘이기 시작할 때 깊던 자국이 한 번에 튀어 오르지 않게 */ firm = ease1 ? firmness() : 0, O = full.original, keep1 = ease1 && 1 - Math.exp(-MEMORY * Math.min(.026, pull)); laneDirty = true; if (!tow.renew) towU.across.value.set(-uy, ux, 0);
  if (grow || rate > 1e-5 || Math.abs(twist) > 1e-5 || hypot(mx, my) > 1e-5) for (let i = 0, k = 0; i < count; i++, k += 3) {
    let ox = B[k] - C[k], oy = B[k + 1] - C[k + 1]; const oz = B[k + 2] - C[k + 2]; if (twist) { let q = ox * ct - oy * st; oy = ox * st + oy * ct; ox = q; q = H[k] * ct - H[k + 1] * st; H[k + 1] = H[k] * st + H[k + 1] * ct; H[k] = q; if (O) { q = O[k] * ct - O[k + 1] * st; O[k + 1] = O[k] * st + O[k + 1] * ct; O[k] = q; } }
    const x0 = P[k] - cx, y0 = P[k + 1] - cy, t0 = (x0 * vx + y0 * vy) / h, sj = 4 * i + 2; if (grow && t0 > -1 && t0 < 1) { const s0 = reach(t0), v0 = y0 * vx - x0 * vy, lens = 1 - .8 * ss(.55, 1.12, (v0 < 0 ? -v0 : v0) / (.28 + .78 * (1 - t0 * t0))), up1 = lens * grow / h * reachUp(t0) * (1 + ((1 - Math.tanh(SNAP * (s0 - NK)) ** 2) * SNAP * T1 - 1) * soft1); S[sj] += up1; if (S[sj] > drawn) drawn = S[sj]; }
    move(P, k); move(B, k); C[k] = B[k] - ox; C[k + 1] = B[k + 1] - oy; C[k + 2] = B[k + 2] - oz; if (!ease1) continue;
    { let near = 9; for (const f of tow.hands) near = Math.min(near, (P[k] - f.bx) ** 2 + (P[k + 1] - f.by) ** 2); const held = 1 - ss(1.2 * BOWL, 2.1 * BOWL, Math.sqrt(near)); imprint(i, k, keep1 + (ease1 - keep1) * held, firm, H[k + 2] > -.2 ? .026 * ss(.10, .80, S[sj]) * ss(-.2, .4, H[k + 2]) * rib(4 * i) : 0); }
    const x = P[k] - cx, y = P[k + 1] - cy, q = Math.abs(x * ux + y * uy) / h, v = y * ux - x * uy, w = (1 - ss(.35, 1.05, q)) * ss(.05, .5, N[k + 2]) * lines; // 당긴 쪽으로 길게 서는 결
    if (w > .02) { const c = w * .085 * (.5 + .5 * Math.sin(8.2 * v + 1.9 * Math.sin(4.3 * v + tow.seed) + .8 * Math.sin(2.1 * (x * ux + y * uy) + tow.seed) + tow.seed)) ** 2; if (c > K[i]) K[i] += (c - K[i]) * .12; }
    M[i] = Math.max(M[i], Math.min(.30, 6 * pull * (1 - ss(-.5 * h, .75, (q - 1) * h))), pull > 0 && N[k + 2] < .55 && N[k + 2] > -.7 ? Math.min(.46, 20 * pull) : 0);
  }
  if (pull > 0) { roundOff(1 - Math.exp(-11 * Math.min(.05, pull))); blend(Math.min(.8, 16 * pull)); } tighten(); cinched = true; reliefOf = null; if (pull <= 0) return windBack(-pull);
  if (!towed) { newFolds(); const w = 6.28 * Math.random(), u = 6.28 * Math.random(), v = 6.28 * Math.random(); tow.old = tow.lump || [0, 0, 0, 0, 0, 0]; tow.fresh = [.036 * Math.cos(w), .036 * Math.sin(w), .027 * Math.cos(u), .027 * Math.sin(u), .010 * Math.cos(v), .010 * Math.sin(v)]; tow.most = 0; }
  folded = true; tow.loose *= Math.exp(-7 * tow.dt); tow.back = Math.max(0, tow.back - 1.6 * pull); tow.sum += pull; tow.most = Math.max(tow.most, tow.sum); towed = true; refillRest();
}
function bundle(list) {
  if (list.length < 2) { spanOf = 0; pinch = null; return; }
  if (list.some(f => f.group !== pinchGroup)) {
    pinchGroup = {}; spanOf = 0; pinch = null;
    for (const f of list) f.group = pinchGroup;
  }
  let cx = 0, cy = 0, d = 0; for (const f of list) { cx += f.bx / list.length; cy += f.by / list.length; } for (const f of list) d += hypot(f.bx - cx, f.by - cy) / list.length;
  const shut = spanOf === list.length ? spanWas - d : 0, G = pinchGroup, at = f => hypot(f.bx - cx, f.by - cy); spanWas = d;
  const rest = () => { G.on = false; G.hi = G.lo = d; G.quiet = 0; for (const f of list) f.r0 = f.r1 = at(f); };
  if (spanOf !== list.length) { pinch = null; rest(); } spanOf = list.length;
  // 12/22 사용자 '두 손으로 만질 때 움찔움찔': 두 손으로 주무르면 손가락 사이가 조금만 흔들려도 꼬집기로 읽어 몸 전체가 쭈그러졌다 펴졌어요
  // → 모든 손가락이 함께 (이번 동작에서 가장 벌렸을 때보다) 32% 넘게 오므리거나, 쭈그러진 뒤엔 18% 넘게 벌려야 꼬집기로 쳐요. 0.6초쯤 가만있으면 다시 꺼요
  if (!G.on) {
    G.hi = Math.max(G.hi, d); G.lo = Math.min(G.lo, d); for (const f of list) { const r = at(f); f.r0 = Math.max(f.r0 ?? r, r); f.r1 = Math.min(f.r1 ?? r, r); }
    const m = .16 * G.hi, open1 = (d - G.lo) / Math.max(.05, G.lo), sides = list.length > 2 && canTow() && !list.some(f => f.palm);
    if (towed && canTow() && (G.hi - d) / Math.max(.05, G.hi) > .12 && list.every(f => at(f) < f.r0 - .04 * G.hi)) { const [a, b] = twoSides(list); for (const f of list) f.tow = f.pull = true; startTow(a, b, true); return; } // 늘려 둔 살은 여러 손가락으로 오므려도 도로 모여요
    if (sides && open1 > .20 && list.every(f => at(f) > f.r1 + .05 * G.lo)) { // 한쪽에 손가락 여럿씩 대고 벌려도 늘어나요
      const [a, b] = twoSides(list), A = placeEnd({ list: a }), Z = placeEnd({ list: b }), wide1 = .46 * gapOf(A, Z); if ([A, Z].every(q => q.list.every(f => hypot(f.bx - q.bx, f.by - q.by) < wide1) && grips(q.list))) { for (const f of list) f.tow = f.pull = true; startTow(a, b, false); return; } }
    if ((G.hi - d) / Math.max(.05, G.hi) > .32 && list.every(f => at(f) < f.r0 - m)) G.on = true;
    else if (cinched && (d - G.lo) / Math.max(.05, G.lo) > .18 && list.every(f => at(f) > f.r1 + m)) G.on = true;
    if (!G.on) return; G.quiet = 0;
  } else if (Math.abs(shut) < .002) { if (++G.quiet > 36) { rest(); return; } } else G.quiet = 0;
  if (Math.abs(shut) > .0008) squeezeIn(list, cx, cy, d, shut); if (shut < .0008) return; const e0 = 1 - Math.exp(-(1.3 + .5 * list.length) * shut);
  for (let i = 0, k = 0; i < count; i++, k += 3) { const x = B[k] - P[k], y = B[k + 1] - P[k + 1], z = B[k + 2] - P[k + 2], e = e0 * ss(.04, .35, hypot(x, y, z)); if (e < 1e-4) continue; P[k] += x * e; P[k + 1] += y * e; P[k + 2] += z * e; D[i] -= D[i] * e; if (hillOf[i]) hillOf[i] -= hillOf[i] * e; M[i] = Math.max(M[i], Math.min(.6, 5 * e)); }
}
function engrave(list) {
  roadCount = 0; if (!list.length) return;
  reserveRoads(); road1.fill(9, 0, count); road2.fill(9, 0, count); roadCount = 0;
  const ARM = GROOVE * 2.4, bins = roadGrid();
  for (const f of list) { const path = f.path, end = path[path.length - 1]; if (hypot(f.bx - end[0], f.by - end[1]) > .1) path.push([f.bx, f.by]); if (path.length > 22) { path.shift(); f.late = true; } // 방금 지나온 길만 새겨요: 빙글빙글 돌리면 앞서 낸 골이 남아 소용돌이 주름이 돼요
    const n = path.length, first = Math.max(0, n - 12), a = path[first];
    let l = 0, bx0 = 9, bx1 = -9, by0 = 9, by1 = -9;
    for (let q = 0; q < n; q++) {
      const x = path[q][0], y = path[q][1];
      const ax = (q + 1 < n ? path[q + 1][0] : f.bx) - x, ay = (q + 1 < n ? path[q + 1][1] : f.by) - y;
      if (q >= first) l += hypot(ax, ay);
      bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y);
      segX[q] = x; segY[q] = y; segDX[q] = ax; segDY[q] = ay; segInv[q] = 1 / (ax * ax + ay * ay || 1);
    }
    const to = l < .5 ? 1 : .56 + .44 * ss(.62, .95, hypot(f.bx - a[0], f.by - a[1]) / l);
    f.slim = (f.slim ?? 1) + (to - (f.slim ?? 1)) * .12;
    bx0 = Math.min(bx0, f.bx) - ARM; bx1 = Math.max(bx1, f.bx) + ARM;
    by0 = Math.min(by0, f.by) - ARM; by1 = Math.max(by1, f.by) + ARM;
    const left = roadCell(bx0), right = roadCell(bx1), bottom = roadCell(by0), top = roadCell(by1);
    for (let b = 0; b < bins; b++) {
      const cell = roadBins[b], col = cell % ROAD_CELLS, row = (cell / ROAD_CELLS) | 0;
      if (col < left || col > right || row < bottom || row > top) continue;
      const m = nearbySegments(col, row, n, f.late);
      if (!m) continue;
      for (let i = roadHead[cell]; i >= 0; i = roadNext[i]) {
        const x = P[3 * i], y = P[3 * i + 1];
        if (x <= bx0 || x >= bx1 || y <= by0 || y >= by1) continue;
        let d = 99;
        for (let j = 0; j < m; j++) d = Math.min(d, segmentDistance(nearby[j], x, y, f.late));
        // Float32 최솟값은 최솟값을 한 번 반올림한 결과와 같다. 손가락 사이의 동점 순서도 유지한다.
        const r = Math.sqrt(Math.fround(d));
        if (r < road1[i]) { road2[i] = road1[i]; road1[i] = r; roadS[i] = f.slim; }
        else if (r < road2[i]) road2[i] = r;
      }
    }
  }
  for (let i = 0; i < count; i++) { const r = road1[i], nz = N[3 * i + 2]; if (r > GROOVE * 1.85 || nz < .02) continue;
    if (r < GROOVE * 1.85) roadIds[roadCount++] = i;
    const G0 = GROOVE * roadS[i], wide = Math.max(.45 * G0, Math.min(G0, .40 * (r + road2[i]))), face = ss(.04, .3, nz), u = r / wide, c = (1 - ss(0, 1.25, u)) * face * Math.min(1, .25 + .75 * wide / GROOVE), l = ss(.8, 1.2, u) * (1 - ss(1.2, 1.85, r / G0)) * face, close = 1 - ss(1.2, 1.7, r / G0); // 손가락이 붙어 있으면 골도 그만큼 좁게 → 사이 살이 뾰족하지 않고 둥글어요
    K[i] += (c - K[i]) * (c > K[i] ? .4 : .3 * close); Q[i] += (l - Q[i]) * (l > Q[i] ? .4 : .3 * close); }
}
// 골 벽이 각지지 않게 이웃과 고르게
let evenA = new Float32Array(0);
function evenK() {
  if (evenA.length < 2 * roadCount) evenA = new Float32Array(2 * full.D.length);
  // 쓰기 전에 두 평균을 모두 구한다. 손가락 경로 밖은 이웃으로 읽기만 한다.
  for (let t = 0; t < roadCount; t++) {
    const i = roadIds[t], a = start[i], b = start[i + 1]; let x = 0, y = 0;
    for (let j = a; j < b; j++) { const q = nbr[j]; x += K[q]; y += Q[q]; }
    evenA[t * 2] = x / (b - a || 1); evenA[t * 2 + 1] = y / (b - a || 1);
  }
  for (let t = 0; t < roadCount; t++) {
    const i = roadIds[t]; K[i] += (evenA[t * 2] - K[i]) * .2; Q[i] += (evenA[t * 2 + 1] - Q[i]) * .2;
  }
}
// 손가락이 지나가면 파츠가 옆으로 밀려나 골 가장자리에 모여요(몇 개는 속에 그대로 박혀 있어요)
function shove(f) {
  const out = GROOVE * (shape === 'sheet' ? 1.12 : 1.02);
  seats.forEach((s, i) => {
    if (i % 7 === 3) return; const k = 3 * s.v, x = P[k] - f.bx, y = P[k + 1] - f.by, r = hypot(x, y); if (r > out || shape !== 'sheet' && P[k + 2] < f.z) return;
    s.home ??= s.v; // 원래대로를 누르면 제자리로 돌아와요
    for (let step = 0; step < 2; step++) { let best = s.v, far = hypot(P[3 * s.v] - f.bx, P[3 * s.v + 1] - f.by); for (let j = start[s.v]; j < start[s.v + 1]; j++) { const q = nbr[j], d = hypot(P[3 * q] - f.bx, P[3 * q + 1] - f.by); if (d > far) { far = d; best = q; } } s.v = best; if (far > out) break; }
  });
}
// 길게 늘어난 곳만 그물 간격을 고르게 → 각지지 않아요
function relax() {
  const limit = (1.7 * rest) ** 2;
  for (let i = 0, k = 0; i < count; i++, k += 3) {
    if (G[i] <= 1.12) continue;
    const a = start[i], b = start[i + 1]; let mx = 0, my = 0, mz = 0, far = 0, d = 0;
    for (let j = a; j < b; j++) { const q = 3 * nbr[j], x = P[q] - P[k], y = P[q + 1] - P[k + 1], z = P[q + 2] - P[k + 2], l = x * x + y * y + z * z; mx += x; my += y; mz += z; d += D[nbr[j]]; if (l > far) far = l; }
    const h = far > limit && G[i] > 1.12 ? 1 : .6 * ss(1.3, 2, G[i]); if (h < .03) continue; const c = 1 / (b - a); mx *= c; my *= c; mz *= c;
    const u = mx * N[k] + my * N[k + 1] + mz * N[k + 2];
    P[k] += .34 * h * (mx - .86 * u * N[k]); P[k + 1] += .34 * h * (my - .86 * u * N[k + 1]); P[k + 2] += .34 * h * (mz - .86 * u * N[k + 2]); D[i] += .06 * (d * c - D[i]);
  }
}
// 놓으면 늘어난 살의 접힌 데가 둥글게 풀려요(튀지 않아요)
// 12/22 사용자 '자꾸 아래로 흐르네': 탁자에 놓인 슬라임이라 놓아도 화면 아래쪽으로 흘러내리지 않아요(접힌 데만 둥글게 풀려요)
let ooze = 0;
function flow(dt) {
  ooze *= Math.exp(-1.15 * dt); if (ooze < .03 || shape === 'sheet') { ooze = 0; return false; }
  const c = Math.min(.5, 5 * dt) * ooze;
  for (let i = 0, k = 0; i < count; i++, k += 3) {
    const g = G[i]; if (g < 1.22) continue; const a = start[i], b = start[i + 1], far = Math.min(1.6, g - 1.2);
    let mx = 0, my = 0, mz = 0; for (let j = a; j < b; j++) { const q = 3 * nbr[j]; mx += P[q]; my += P[q + 1]; mz += P[q + 2]; } const w = 1 / (b - a), e = c * Math.min(1, far) * .55;
    P[k] += (mx * w - P[k]) * e; P[k + 1] += (my * w - P[k + 1]) * e; P[k + 2] += (mz * w - P[k + 2]) * e;
  }
  return true;
}
// 12/24 '진짜같이': 손 뗀 뒤 2초쯤. 그은 골은 살짝 차오르며 모서리가 둥글어지고, 늘린 살은 아주 조금 되돌아온 다음 완전히 멈춰요
const mends = [], CLOSE = .15, BACK = .07;
function startMend(f) {
  if (shape === 'sheet' || !f.pull || wax || sacky() || watery()) return; const ids = [], far = f.out ? hypot(f.bx - f.x, f.by - f.y) : 0;
  if (f.stroke !== undefined && again.of === full) for (let i = 0; i < count; i++) if (again.stroke[i] === f.stroke && (K[i] > .01 || Q[i] > .01)) ids.push(i);
  if (ids.length || far > .15) mends.push({ ids, stroke: f.stroke, had: count, t: 0, k: 1, far, x: f.bx, y: f.by, b: 0 });
}
function moveMends(dt) {
  if (!mends.length) return false; if (soft || melt || shape === 'sheet' || dip) { mends.length = 0; return false; }
  for (let q = mends.length - 1; q >= 0; q--) {
    const m = mends[q];
    if (m.whole) { // 두 손으로 늘린 살도 놓으면 톡 하고 아주 조금 줄어요(두 손이 다 떨어진 다음에)
      if (!towed) { mends.splice(q, 1); continue; } if (fingers.size) { if ((m.wait = (m.wait || 0) + dt) > .4) mends.splice(q, 1); continue; } m.t += dt; const b = .26 * (1 - Math.exp(-m.t / .10)) + .74 * (1 - Math.exp(-m.t / .90)); windBack((b - m.b) * m.whole); m.b = b; if (m.t > 3.8) mends.splice(q, 1); continue;
    }
    if (count > m.had) { if (m.stroke !== undefined && again.of === full) for (let i = m.had; i < count; i++) if (again.stroke[i] === m.stroke) m.ids.push(i); m.had = count; } // 손을 뗀 뒤 새로 생긴 점도 같이 차올라야 콕 박힌 점이 안 남아요
    m.t += dt; const k = 1 - CLOSE * (.45 * (1 - Math.exp(-m.t / .14)) + .55 * (1 - Math.exp(-m.t / .7))), step = k / m.k; m.k = k;
    const round = .20 * Math.exp(-m.t / .5) * Math.min(1, 60 * dt); // 모서리부터 둥글게
    if (roadPts.length < count) { roadPts = new Uint32Array(full.D.length); roadAvg = new Float32Array(2 * full.D.length); }
    if (round > .004) for (let t = 0; t < m.ids.length; t++) { const i = m.ids[t], a = start[i], b = start[i + 1]; let x = 0, y = 0; for (let j = a; j < b; j++) { x += K[nbr[j]]; y += Q[nbr[j]]; } roadAvg[2 * t] = x / (b - a || 1); roadAvg[2 * t + 1] = y / (b - a || 1); }
    for (let t = 0; t < m.ids.length; t++) { const i = m.ids[t]; if (again.stroke[i] !== m.stroke) continue; if (round > .004) { K[i] += (roadAvg[2 * t] - K[i]) * round; Q[i] += (roadAvg[2 * t + 1] - Q[i]) * round; } K[i] *= step; Q[i] *= step; }
    if (m.far) { // 늘어난 팔: 처음에 톡, 그다음 천천히
      const b = BACK * (.6 * (1 - Math.exp(-m.t / .09)) + .4 * (1 - Math.exp(-m.t / .6))), e = (b - m.b) / (1 - m.b); m.b = b;
      for (let i = 0, k = 0; i < count; i++, k += 3) { const x = B[k] - P[k], y = B[k + 1] - P[k + 1], w = ss(.10, .5, hypot(x, y)) * (1 - ss(.9, 2.2, hypot(P[k] - m.x, P[k + 1] - m.y))); if (w > 0) { P[k] += x * e * w; P[k + 1] += y * e * w; } }
    }
    if (m.t > 2.6) mends.splice(q, 1);
  }
  dirty = true; return true;
}
// 스르륵 원래 모양으로. soft = 저절로 천천히(버튼을 켰을 때), melt = ↻을 눌렀을 때 조금 빠르게
const kept = () => { try { return localStorage.getItem('mineslime-soft') === '1'; } catch { return false; } }; let soft = !!(fill && fill.core === 'slime') || kept(), melt = false; // 슬라임 속은 늘 스르륵 천천히 돌아와요
// 새 그물 또는 복귀 완료 시에 한 동작에 속한 기록과 잔여 힘만 비운다.
function resetMotion() {
  sinks.length = mends.length = 0; sunk.fill(0); hillOf.fill(0); stuffed = false;
  again.of = null; again.n = 0;
  pinchGroup = {}; spanOf = spanWas = 0; pinch = null; cinched = towed = false; tow.hands = tow.a = tow.b = tow.last = tow.lump = null; tow.sum = tow.grown = tow.from = 0; tow.shut = tow.renew = false; if (drawn) slacken(1); towU.pulled.value = 0; for (const f of fingers.values()) f.tow = false;
  squash = 1; soak = ooze = beat = thaw = tow.loose = 0; folded = false;
  molding = turned = puffy = false; reliefOf = null;
}
function restoreRest() {
  uncinch();
  if (full.original) {
    B.set(full.original.subarray(0, B.length));
    full.original = null; squash = 1; reliefOf = null;
  }
}
function finishReturn() {
  if (shape === 'sheet') { markSheet(0, count); }
  restoreRest(); P.set(B); unshape();
  D.fill(0); K.fill(0); Q.fill(0); M.fill(0); RX.fill(0); RY.fill(0); full.Y.fill(0);
  if (melt) stirDirty = true;
  if (melt) X.fill(0);
  melt = bent = false; resetMotion(); unsplit();
}
function settle(dt) {
  if (shape === 'sheet') { markSheet(0, count); }
  if (full.original) restoreRest();
  const e = 1 - Math.exp(-(melt ? 5 : .85) * dt); let far = 0;
  if (cinched) { tow.sum *= 1 - e; const up = melt ? 1 - Math.exp(-14 * dt) : e; slacken(up); tighten(); const C = full.C; if (melt && tow.sum > .02) for (let i = 0, k = 2; i < count; i++, k += 3) if (C[k] < -.03) M[i] = Math.max(M[i], Math.min(.8, -2.2 * C[k])); for (let k = 0; k < P.length; k++) { const d = C[k] * (k % 3 === 2 ? up : e); if (d) { C[k] -= d; B[k] -= d; P[k] -= d; if (Math.abs(C[k]) > far) far = Math.abs(C[k]); } } reliefOf = null; }
  for (let k = 0; k < P.length; k++) { const d = B[k] - P[k]; P[k] += d * e; if (d > far) far = d; else if (-d > far) far = -d; }
  if (melt) stirDirty = true;
  molding = false; for (let i = 0; i < count; i++) { D[i] -= D[i] * e; K[i] -= K[i] * e; Q[i] -= Q[i] * e; if (melt) X[i] -= X[i] * e; full.Y[i] -= full.Y[i] * e; }
  if (far < .003) { finishReturn(); return false; }
  return true;
}
function rotatePoints(A, ca, sa, cb, sb) {
  for (let k = 0; k < 3 * count; k += 3) {
    const x = A[k] * ca + A[k + 2] * sa, z = A[k + 2] * ca - A[k] * sa, y = A[k + 1];
    A[k] = x; A[k + 1] = y * cb - z * sb; A[k + 2] = y * sb + z * cb;
  }
}
function turn(dx, dy) {
  const a = dx * 1.1, b = -dy * 1.1, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  if (shape === 'sheet') { markSheet(0, count); sheetDrift = Infinity; }
  puffy = false; soak = ooze = 0; M.fill(0); RX.fill(0); RY.fill(0); // 돌리면 지금 모양 그대로 굳어요: 옆으로 나온 팔이 눌려 납작해지지 않게 (12/20)
  reliefOf = null; mends.length = trail.length = 0;
  rotatePoints(P, ca, sa, cb, sb); rotatePoints(B, ca, sa, cb, sb); rotatePoints(H, ca, sa, cb, sb);
  if (cinched) rotatePoints(full.C, ca, sa, cb, sb);
  if (drawn) { const q = towU.across.value, x = q.x * ca + q.z * sa, z = q.z * ca - q.x * sa, y = q.y; q.set(x, y * cb - z * sb, y * sb + z * cb); }
  if (full.original) rotatePoints(full.original, ca, sa, cb, sb);
  if (shaped) { rotatePoints(molded, ca, sa, cb, sb); rotatePoints(H0, ca, sa, cb, sb); }
  floorZ = bottomOf(P);
  // 12/21 사용자 '렉 안 걸리게': 돌리는 동안엔 이미 그린 겉면(골 포함)과 빛 방향도 같이 돌려서, 매 장면 골·점 채우기를 다시 안 해요. 손 떼면 한 번 다 다시 그려요
  rotatePoints(V, ca, sa, cb, sb); rotatePoints(N, ca, sa, cb, sb); spunPending = true;
}
// ── 소리 (12/20 사용자 '소리도 최고의 소리 진짜로'): 짧은 소리를 툭툭 트는 대신, 진짜 슬라임 녹음 하나가 손 빠르기를 따라 끊기지 않고 이어져요(feel-audio.js)
const FA = window.FeelAudio, sound = (bank, o) => { try { FA && FA.play(bank, o); } catch {} };
const voice = () => fill ? (fill.core === 'slime' || fill.core === 'water' ? 'mine' : fill.sound === 'sand' ? 'mineSand' : 'mineCrunch') : ({ butter: 'mineButter', cloud: 'mineCloud', glitter: 'mineGlit' })[feel] || (prickly > .35 ? 'mineStar' : 'mine');
const pan = e => (e.clientX / innerWidth * 2 - 1) * .35;
let munch = 0; // 알갱이: 누르면 와작, 문지르면 빠르기만큼 바스락
function grind(strength, hard) {
  const k = fill ? fill.sound : prickly > .2 ? 'sharp' : 0; if (!k || k === 'sand') return; const t = performance.now(); if (!hard && t < munch) return; munch = t + (hard ? 90 : 120 - 60 * strength);
  if (vac) strength = Math.min(1, strength * 1.35);
  if (k === 'crunch') hard ? crunchAudio.burst(strength) : crunchAudio.rub(strength);
  else if (k === 'sharp') { const q = Math.min(1, .45 + .55 * prickly); munch = t + (hard ? 30 : (38 + 150 * Math.random() ** 1.7) * (1.5 - .8 * strength)); prickTick(strength * q, hard); if (hard) { setTimeout(prickTick, 24 + 20 * Math.random(), strength * q * .8); setTimeout(prickTick, 62 + 40 * Math.random(), strength * q * .55); } else crunchAudio.rub(strength * .15 * q); }
  else if (k === 'bead') { sound('squish_press', { strength, db: hard ? -17 : -27, gap: hard ? 60 : 190, rate: .95 + Math.random() * .2 }); if (hard) crunchAudio.burst(strength * .35); else crunchAudio.rub(strength * .55); }
  else if (k === 'water') { if (hard) { sound('plop', { strength, db: -17 }); sound('touch_slime', { strength, db: -19 }); } else sound('touch_slime', { strength, db: -25, gap: 170 }); }
  else if (k === 'gem') sound('key', { strength, db: hard ? -22 : -31, gap: hard ? 50 : 130, rate: 1.5 + Math.random() * .4 });
  else if (k === 'sequin') sound('sugar', { strength, db: hard ? -17 : -25, gap: hard ? 60 : 110 });
}
// 12/24 '진짜같이': 손맛 진동(feel.js). 닿을 때 폭, 문지르면 미끄러지는 만큼만 아주 약하게, 늘린 살을 놓으면 톡. 아이폰은 이어지는 진동, 없는 기기는 조용히 넘어가요
const SF = window.SlimeFeel, touchOf = () => wax ? 'wax' : gum || watery() ? 'balloon' : fill ? (fill.core === 'slime' ? 'jelly' : fill.sound === 'sand' ? 'sand' : 'crunch') : prickly > .2 ? 'glitter' : ({ butter: 'butter', cloud: 'cloud', glitter: 'glitter' })[feel] || 'jelly';
if (SF) try { SF.attach(canvas, touchOf, { filter: e => { const p = world(e); return !dip && !!p && hit(p[0], p[1]) !== -Infinity; } }); } catch {}
const thump = (name, scale) => { try { SF && SF.tap(name, scale); } catch {} };
const prickTick = (s, hard) => { const u = Math.random(), up = tow.hands ? 10 : 7; if (u < .62) sound('key', { strength: .2 + .6 * s, db: up + (hard ? -22 : -26) - 7 * Math.random(), gap: 14, rate: 2.3 + 1.5 * Math.random(), x: .5 * (Math.random() - .5) }); else sound('sugar', { strength: s, db: up + (hard ? -22 : -25) - 5 * Math.random(), gap: 24, rate: 1.9 + .9 * Math.random(), x: .5 * (Math.random() - .5) }); }; // 조각끼리 부딪치는 톡톡
function pressNoise(e) { if (!FA) return crunchAudio.press(.8); const s = Math.min(1, .62 + .3 * Math.random()); FA.feel(voice(), e, { strength: s, pressure: .75, x: pan(e) }); if (gum && !gumMove) sound('gum_press', { strength: s, db: -20, x: pan(e) }); grind(.75, true); }
function pullNoise(e, f) { // 늘어날수록 눌린 무게가 빠져서 음이 올라가요
  if (!FA) return; const far = isPen(f) && !f.out && !f.tow ? 0 : Math.min(1, hypot(f.bx - f.x, f.by - f.y) / 1.2); FA.feel(voice(), e, { pressure: .75 - .55 * far, x: pan(e) });
  const now = performance.now(), v = hypot(e.clientX - (f.lx ?? e.clientX), e.clientY - (f.ly ?? e.clientY)) / Math.max(4, now - (f.lt ?? now - 16)); f.lx = e.clientX; f.ly = e.clientY; f.lt = now; const s = Math.min(1, v / 1.1); f.rush = (f.rush || 0) * .7 + s * .3;
  if (f.rush > .06) { grind(f.rush, false); if (gum && !gumMove && now > (f.creak || 0) && f.rush > .35) { f.creak = now + 420 + 380 * Math.random(); sound('gum_rub', { strength: f.rush, db: -27 + 5 * f.rush, rate: .8 + .25 * far, x: pan(e) }); } }
}
// 12/25 놓은 뒤가 갑자기 조용했어요: 늘어난 살이 스르르 가라앉는 동안 아주 작은 찐득 소리가 두세 번. 다시 만지면 안 나요
function settleNoise() { if (!FA) return; const soft1 = [[230, -26, .86], [720 + 160 * Math.random(), -30, .78], [1450 + 300 * Math.random(), -34, .74]]; for (const [ms, db, rate] of soft1) setTimeout(() => { if (!fingers.size && thaw > 0) sound('slime', { strength: .3 + .3 * Math.random(), db, rate, lp: 5200, gap: 60, x: .3 * (Math.random() - .5) }); }, ms); }
function liftNoise(e, f) { if (!FA) return; FA.feel(voice(), e, {}); const far = f.drew || hypot(f.bx - f.x, f.by - f.y); if ((f.drew || f.out) && far > .35) thump('light', Math.min(1, .5 + .5 * far)); if ((f.pull || f.drew) && far > .35) sound('peel_slime', { strength: Math.min(1, far), db: -19, x: pan(e) }); }
for (const type of ['pointerdown', 'pointerup']) addEventListener(type, () => { try { if (FA) { FA.load(voice()); } } catch {} }, { once: true, capture: true, passive: true });
// 한 손바닥의 중심이 바뀌면 이전 누름만 되돌린다. 이미 그린 다른 골은 유지한다.
function retirePress(f) {
  const d = f.dent;
  if (!d) return;
  if (shape === 'sheet') {
    for (let j = 0; j < d.ids.length; j++) {
      const i = d.ids[j];
      K[i] = d.previous[2 * j]; Q[i] = d.previous[2 * j + 1];
      if (again.dugBy[i] === f.no) again.dugAt[i] = -1e6;
      if (again.seenBy[i] === f.no) again.seenAt[i] = -1e6;
    }
    const index = sinks.findIndex(s => s.f === f);
    if (index >= 0) sinks.splice(index, 1);
  } else if (d.value) {
    for (let j = 0; j < d.ids.length; j++) {
      const i = d.ids[j];
      P[3 * i] -= d.sideX[j] * d.value; P[3 * i + 1] -= d.sideY[j] * d.value; P[3 * i + 2] -= d.amount[j] * d.value; D[i] -= d.dark[j] * d.value;
    }
  }
  if (d.slides) for (const [s, v, home, slide] of d.slides) {
    if (!s.slide || s.slide.by === d.push) { s.v = v; s.home = home; s.slide = slide; }
  }
  f.merged = true; f.dent = null; f.palm = 0;
}
function palmPress(f, e, z) {
  f.t0 = performance.now();
  if (wax) return z;
  const wide = Math.max(e.width || 0, e.height || 0);
  let scale = wide >= 46 ? Math.min(2.5, Math.max(1.9, wide / 30)) : 0;
  const near = [...fingers.values()].filter(q => (q.dent || q.merged) && !q.pull && f.t0 - q.t0 < 350);
  if (near.length && (scale || near.length >= 4 || near.some(q => q.palm))) {
    const all = [...near, f];
    let x = 0, y = 0, r = 0;
    for (const q of all) { x += q.x / all.length; y += q.y / all.length; }
    for (const q of all) r = Math.max(r, hypot(q.x - x, q.y - y));
    // 도넛 구멍 등 중심에 살이 없는 경우에는 각각 누른다.
    if (r < 1.1 && hit(x, y) !== -Infinity) {
      for (let i = near.length - 1; i >= 0; i--) {
        scale = Math.max(scale, near[i].palm || 0); retirePress(near[i]);
      }
      f.palm = Math.min(2.5, Math.max(scale, 1.8, (r + .2) / PRESS));
      f.px = x; f.py = y;
      return hit(x, y);
    }
  }
  if (scale) { f.palm = scale; f.px = f.x; f.py = f.y; }
  return z;
}
canvas.addEventListener('pointerdown', e => {
  if (dip || fingers.size >= 10 || fingers.has(e.pointerId)) return; e.preventDefault(); if (tow.hands) return; cancelRecoil(); // 두 손으로 늘리는 중에 스친 손가락은 무시해요
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  const point = world(e); if (!point) return;
  const [x, y] = point, z = hit(x, y), f = { x, y, tx: x, ty: y, bx: x, by: y, sx: e.clientX, sy: e.clientY, z: 0, pull: false, id: e.pointerId, spin: z === -Infinity };
  if (fingers.size && !wax && !gum && !sacky() && !watery() && shape !== 'sheet') { // 손가락이 둘 이상이면 바깥에서 들어와도 돌리지 않고 꼬집어요
    const close = q => q.spin && hypot(q.tx, q.ty) < 1.6; for (const q of fingers.values()) if (close(q)) grasp(q); if (close(f)) { grasp(f); bent = true; melt = false; fingers.set(e.pointerId, f); wake(); return; } }
  if (!f.spin) { if (sacky()) squeeze(f, z); else if (watery()) dive(f, z); else { bent = true; melt = false; beginPress(f, palmPress(f, e, z)); } f.z = shape === 'sheet' ? 0 : midZ(x, y); f.core = Math.max(f.z, z - SKIN); pressNoise(e); if (wax) { waxAudio(); const c = snap(x, y, .56, 1, shape === 'sheet' ? -9 : f.z); if (c > 4) crackle(3, Math.min(6, c / 12)); dirty = true; } }
  fingers.set(e.pointerId, f); wake();
});
function grasp(f) { f.spin = false; f.top = f.on = false; f.x = f.bx = f.tx; f.y = f.by = f.ty; f.z = f.core = 0; f.pull = false; f.path = [[f.tx, f.ty]]; }
function midZ(x, y) { let lo = 9, hi = -9; for (let k = 0; k < P.length; k += 3) if ((P[k] - x) ** 2 + (P[k + 1] - y) ** 2 < .06) { if (P[k + 2] < lo) lo = P[k + 2]; if (P[k + 2] > hi) hi = P[k + 2]; } return lo > hi ? 0 : (lo + hi) / 2; }
canvas.addEventListener('pointermove', e => {
  const f = fingers.get(e.pointerId); if (!f) return; const point = world(e); if (!point) return; const [x, y] = point;
  if (f.spin) { if (fingers.size > 1) { f.tx = x; f.ty = y; return; } turn(x - f.tx, y - f.ty); f.tx = x; f.ty = y; dirty = turned = true; wake(); return; }
  f.tx = x; f.ty = y; f.mx = e.clientX; f.my = e.clientY;
  if (!f.pull && hypot(e.clientX - f.sx, e.clientY - f.sy) > 13) { f.pull = true; if (leansAway(f, x, y)) f.tow = true; else if (f.dent) { const pal = shape !== 'sheet' && canTow() && [...fingers.values()].some(q => q !== f && !q.spin && !q.palm && !q.sack); f.dent.goal = shape === 'sheet' || pal ? f.dent.value : 0; f.dent.ease = undefined; if (pal) f.dent.wait = .13; } if (f.dent) f.dent.push.value = Math.max(f.dent.push.value, f.dent.goal === f.dent.value ? 1 : 0); }
  if (f.pull) { pullNoise(e, f); wake(); }
});
// ── 비즈만 든 고무공 (12/20 사용자 '쌀이나 모래, 눈 눌리듯이'): 누른 자리는 꾹 다져져 내려앉고, 밀린 비즈는 둘레로 수북이 올라와요. 손을 떼도 자국이 남아요
// full.Y = 점마다 눌려 내려간 깊이(위로 쌓였으면 마이너스)
const sacky = () => !!(fill && fill.loose) && !(fill.goo && !gum) && shape !== 'sheet', squeezed = [], FOOT = .29, HEAP = .12, STEEP = 1.5;
function squeeze(f, z) {
  if (melt) { melt = false; full.Y.fill(0); freeze(); } // 되돌아가던 중에 잡으면 그 모양에서 이어 만져요
  let at = 0, best = 1e9; for (let i = 0, k = 0; i < count; i++, k += 3) { const d = (P[k] - f.x) ** 2 + (P[k + 1] - f.y) ** 2 + .4 * (P[k + 2] - z) ** 2; if (d < best) { best = d; at = i; } } // 손가락에 잡힌 점
  let back = z, was = 0, near = 9; for (let i = 0, k = 0; i < count; i++, k += 3) { const r = (P[k] - f.x) ** 2 + (P[k + 1] - f.y) ** 2; if (P[k + 2] < back && r < .03) back = P[k + 2]; if (H[k + 2] > .1 && r < near) { near = r; was = full.Y[i]; } }
  f.sack = { deep: Math.min(.32, (z - back) * .32) + .35 * Math.max(0, was), most: Math.min(.42, (z - back + Math.max(0, was)) * .38), a: 0, dx: 0, dy: 0, at, z, held: true, pen: H[3 * at + 2] > .5, y0: shaped ? full.Y.slice() : null }; // pen = 가운데에서 시작: 끌고 가지 않고 지나간 길을 눌러 새겨요(12/22)
  bent = true; squeezed.push(f); sound('sand_press', { strength: .8, db: -19 });
}
function stamp(f, depth, x0, y0, size = 1) { // 손끝 모양대로 다지고, 밀려난 만큼 둘레에 쌓아요
  const Y = full.Y, ring = []; let gone = 0, sum = 0;
  for (let i = 0, k = 0; i < count; i++, k += 3) {
    const x = P[k] - x0, y = P[k + 1] - y0, r = hypot(x, y) / (FOOT * size); if (r > 2 || H[k + 2] < .02) continue; const front = ss(.02, .4, H[k + 2]);
    const to = depth * (1 - ss(.62, 1.06, r)) * front; if (to > Y[i]) { gone += to - Y[i]; Y[i] = to; } else if (r > .95) { const w = ss(.95, 1.2, r) * (1 - ss(1.25, 2, r)) * front * Math.max(0, 1 + Math.min(0, Y[i]) / HEAP); if (w > .01) { ring.push(i, w); sum += w; } }
  }
  if (gone > 0 && sum > 0) { const h = .8 * gone / sum; for (let j = 0; j < ring.length; j += 2) Y[ring[j]] = Math.max(-HEAP, Y[ring[j]] - h * ring[j + 1]); } return gone;
}
function slump(rounds) { // 너무 가파르면 모래처럼 흘러내려요
  const Y = full.Y; for (let q = 0; q < rounds; q++) for (let i = 0, k = 0; i < count; i++, k += 3) for (let j = start[i]; j < start[i + 1]; j++) { const v = nbr[j]; if (v < i) continue; const d = Y[i] - Y[v]; if (d < .02 && d > -.02) continue; const l = hypot(B[k] - B[3 * v], B[k + 1] - B[3 * v + 1], B[k + 2] - B[3 * v + 2]), over = Math.abs(d) - STEEP * l; if (over > 0) { const m = Math.sign(d) * over * .25; Y[i] -= m; Y[v] += m; } }
}
// 늘린 비즈볼 줄이기 (12/23 사용자 '비즈 늘렸다가 줄이면 좀 이상하당...줄여지지가않아'): 늘어난 끝을 몸 쪽으로 밀거나 두 손을 오므리면, 파이지 않고 처음 모양으로 줄어들어요
let undo = null; // { of: 줄이는 그물, from: 줄이기 전 모양, w: 점마다 얼마나 돌아갈지, span: 다 줄이는 데 필요한 거리, t, goal, who }
function reachOf(A, ux, uy) { let m = -9; for (let k = 0; k < 3 * count; k += 3) m = Math.max(m, A[k] * ux + A[k + 1] * uy); return m; }
function startUndo(who, ux, uy, span, both, from0) {
  if (squeezed.some(f => f.sack.dx || f.sack.dy)) setShape();
  const n = 3 * count, w = new Float32Array(count).fill(1); if (!both) for (let i = 0, k = 0; i < count; i++, k += 3) w[i] = ss(-1.1, .2, (B[k] * ux + B[k + 1] * uy) / (hypot(B[k], B[k + 1], B[k + 2]) || 1));
  const y0 = who[0].sack.y0; if (y0 && y0.length === full.Y.length) full.Y.set(y0); // 밀기 시작할 때 생긴 자국은 없던 걸로
  for (const f of who) { f.sack.pen = false; f.sack.back = true; }
  undo = { of: molded = molded.slice(0, n), from: molded.slice(), w, ux, uy, span: Math.max(.08, .62 * span), dents: full.Y.slice(), t: 0, goal: 0, who, both, from0 };
}
function seekUndo() {
  if (undo || !shaped || !sacky()) return; const held = squeezed.filter(f => f.sack.held && f.pull);
  if (squeezed.filter(f => f.sack.held).length === 2 && held.length) {
    const [a, b] = squeezed.filter(f => f.sack.held), gap = hypot(a.tx - b.tx, a.ty - b.ty), top = a.sack.gap = Math.max(gap, a.sack.gap || 0, hypot(a.x - b.x, a.y - b.y)); if (gap > top - .05 || gap < 1e-3) return;
    const ux = (a.x - b.x) / (hypot(a.x - b.x, a.y - b.y) || 1), uy = (a.y - b.y) / (hypot(a.x - b.x, a.y - b.y) || 1), long = reachOf(molded, ux, uy) + reachOf(molded, -ux, -uy), was = reachOf(B, ux, uy) + reachOf(B, -ux, -uy);
    if (long > was * 1.04) startUndo([a, b], ux, uy, (long - was) * tight0, true, top); return;
  }
  if (held.length !== 1 || squeezed.length !== 1) return; const f = held[0], q = f.sack; if (q.asked) return; q.asked = true; // 막 움직이기 시작했을 때 한 번만 정해요
  const l = hypot(f.x, f.y); if (l < .3) return; const ux = f.x / l, uy = f.y / l, dx = f.tx - f.x, dy = f.ty - f.y; if (-(dx * ux + dy * uy) < .7 * hypot(dx, dy)) return;
  const long = reachOf(molded, ux, uy), was = reachOf(B, ux, uy); if (long > was * 1.05 && l / tight0 > .7 * was) startUndo([f], ux, uy, (long - was) * tight0, false, l);
}
function moveUndo(dt) {
  const u = undo; if (!u) return false; if (!shaped || molded !== u.of || !sacky()) { undo = null; return false; }
  const held = u.who.filter(f => f.sack.held && fingers.get(f.id) === f); let done = false;
  if (held.length === u.who.length) { const [a, b] = held; u.goal = Math.max(0, Math.min(1, (u.from0 - (u.both ? hypot(a.tx - b.tx, a.ty - b.ty) : a.tx * u.ux + a.ty * u.uy)) / u.span)); }
  else if (u.goal > .65) { u.goal = 1; done = true; } // 거의 다 줄였으면 나머지는 저절로 처음 모양으로
  else if (Math.abs(u.goal - u.t) < .004) { undo = null; strayed1 = true; return true; }
  u.t += (u.goal - u.t) * (1 - Math.exp(-17 * dt)); let left = 0;
  if (done) for (let i = 0; i < count; i++) u.w[i] += ((u.near ??= nearRound(u)) - u.w[i] > 0 ? 1 - u.w[i] : 0) * (1 - Math.exp(-9 * dt));
  for (let i = 0, k = 0; i < count; i++, k += 3) { const a = u.t * u.w[i]; full.Y[i] = u.dents[i] * (1 - a); for (let c = k; c < k + 3; c++) { molded[c] = u.from[c] + (B[c] - u.from[c]) * a; left = Math.max(left, Math.abs(molded[c] - B[c])); } }
  if (done && left < .006) { undo = null; strayed1 = false; unshape(); } else { aim(molded); if (done && 1 - u.t < .002 && !u.near) { undo = null; strayed1 = true; } }
  return true;
}
function nearRound(u) { let m = 0; for (let i = 0, k = 0; i < count; i++, k += 3) for (let c = k; c < k + 3; c++) m = Math.max(m, Math.abs((u.from[c] - B[c]) * (1 - u.w[i]))); return m < .3 ? 1 : 0; } // 반대쪽도 늘려 둔 모양이면 그쪽은 그대로 둬요
function moveSack(dt) {
  if (watery()) return moveWater(dt); seekUndo(); const undoing = moveUndo(dt); if (!squeezed.length && !undoing) return roundUp(dt); let live = undoing, all = 0; const firm = 1 - .5 * gumU.vac.value; // 공기를 빼면 꽉 차서 덜 들어가요
  for (let i = squeezed.length - 1; i >= 0; i--) {
    const f = squeezed[i], q = f.sack; q.held = q.held && fingers.get(f.id) === f; const e = 1 - Math.exp(-(q.held ? 13 : 8) * dt), long = hypot(q.dx, q.dy);
    // 12/20 사용자 '쭉쭉 늘어나게': 잡힌 점이 손가락을 끝까지 따라가요. 놓으면 늘어난 모양 그대로 있어요(12/20 '돌아오는 탄력은 없어도')
    let x = 0, y = 0; if (q.back) { q.most = 0; } else if (q.held) { if (q.pen && f.pull && hit(f.tx / tight0, f.ty / tight0) === -Infinity) { q.pen = false; let near = 9; for (let i = 0, k = 0; i < count; i++, k += 3) { const r = (P[k] - f.bx / tight0) ** 2 + (P[k + 1] - f.by / tight0) ** 2; if (r < near && H[k + 2] > -.2) { near = r; q.at = i; } } } if (f.pull && !q.pen) { x = f.tx / tight0 - P[3 * q.at]; y = f.ty / tight0 - P[3 * q.at + 1]; const g = 1 - Math.exp(-17 * dt); q.dx += x * g; q.dy += y * g; } }
    else if (q.dx || q.dy) setShape();
    const a = (q.held ? Math.min(q.deep, q.most) * firm * (1 - ss(.1, .7, long)) : 0) - q.a, bx = q.held ? (f.tx - f.bx) * e : 0, by = q.held ? (f.ty - f.by) * e : 0, go = hypot(bx, by); q.a += a * e;
    if (q.held && !q.back && long < .3 && (Math.abs(a) > .002 || go > .0004)) { const n = Math.max(1, Math.ceil(go / .07)); for (let j = 1; j <= n; j++) stamp(f, q.a, (f.bx + bx * j / n) / tight0, (f.by + by * j / n) / tight0, q.pen ? .74 : 1); } f.bx += bx; f.by += by;
    if (wax && q.held && (f.crisp = (f.crisp || 0) + go) > .12) { f.crisp = 0; if (snap(f.bx, f.by, .6, .95, f.z - .1) > 5) crackle(1, 3); }
    all += q.a; if (Math.abs(a) + Math.abs(x) + Math.abs(y) + go > .0012) live = true; else if (!q.held) { squeezed.splice(i, 1); live = true; }
  }
  if (!live) return false; slump(2); lay(all); return true;
}
function unshape() {
  undo = null;
  snug = new Float32Array(0);
  if (shaped) H.set(H0);
  H0 = molded = snug; shaped = false;
}
function pullsOf(R) { // 손가락마다: 어느 쪽으로, 얼마나, 어디부터 늘어나는지
  const out = []; for (const f of squeezed) { const q = f.sack, L = hypot(q.dx, q.dy); if (L < 1e-4) continue; const ux = q.dx / L, uy = q.dy / L, k = 3 * q.at, ta = R[k] * ux + R[k + 1] * uy; let low = 9, high = -9, ahead = 0;
    for (let i = 0; i < 3 * count; i += 3) { const a = R[i] * ux + R[i + 1] * uy; if (a < low) low = a; if (a > high) high = a; if (a > ta + .04) ahead++; }
    const w = Math.max(1, ta - low), A = Math.max(.05, high - ta), push = ss(.55, .88, ahead / count), far = Math.max(1 - push, (L - .6 * A) / L), mid = new Float32Array(3 * (MID + 1)), num = new Float32Array(MID + 1), step = MID / Math.max(.01, high - low);
    for (let i = 0; i < 3 * count; i += 3) { const a = R[i] * ux + R[i + 1] * uy, b = Math.round((a - low) * step); mid[3 * b] += R[i] - a * ux; mid[3 * b + 1] += R[i + 1] - a * uy; mid[3 * b + 2] += R[i + 2]; num[b]++; }
    let last = -1; for (let b = 0; b <= MID; b++) if (num[b]) { for (let c = 0; c < 3; c++) mid[3 * b + c] /= num[b]; if (last < 0) for (let g = 0; g < b; g++) mid.copyWithin(3 * g, 3 * b, 3 * b + 3); last = b; } else if (last >= 0) mid.copyWithin(3 * b, 3 * last, 3 * last + 3);
    for (let pass = 0; pass < 4; pass++) for (let c = 0; c < 3; c++) { let was = mid[c]; for (let b = 1; b < MID; b++) { const now = mid[3 * b + c]; mid[3 * b + c] = .5 * now + .25 * (was + mid[3 * b + 3 + c]); was = now; } }
    out.push({ L, ux, uy, w, from: ta - w, ta, A, push, far, low, step, mid, tip: .17 * Math.tanh(L), fat: 1 / Math.sqrt(Math.max(.3, 1 - L * (1 - far) / A)) - 1 }); }
  return out;
}
function tug(x, y, z, pulls) { // 당긴 쪽으로 길어지고 길어진 만큼 가늘어져요. 몸 쪽으로 밀면 짧아지고 그만큼 통통해져요(부피 그대로)
  let px = x, py = y, pz = z; const share = 1 / Math.sqrt(Math.max(1, pulls.length));
  for (const q of pulls) {
    const along = x * q.ux + y * q.uy, u = (along - q.from) / q.w, s = Math.max(0, Math.min(1, u)), a = Math.max(0, Math.min(1, (along - q.ta) / q.A)); let g = s * s * (1.25 - .25 * s); g += (1 - g) * q.push; if (a > 0) g = 1 - (1 - q.far) * a;
    const thin = share * ((1 - (1 - q.tip * s * s) / Math.sqrt(1 + q.L * s * (2.5 - .75 * s) / q.w)) * (1 - .55 * ss(1, 1.9, u)) * (1 - q.push) - q.fat * ss(0, .3, a));
    const at = Math.max(0, Math.min(MID - .001, (along - q.low) * q.step)), b = 3 * (at | 0), v = at - (at | 0), m = q.mid;
    px += q.ux * q.L * g - (x - along * q.ux - m[b] - (m[b + 3] - m[b]) * v) * thin; py += q.uy * q.L * g - (y - along * q.uy - m[b + 1] - (m[b + 4] - m[b + 1]) * v) * thin; pz -= (z - m[b + 2] - (m[b + 5] - m[b + 2]) * v) * thin;
  }
  tugged[0] = px; tugged[1] = py; tugged[2] = pz;
}
function aim(F) { // 겉면이 보는 방향을 지금 모양에 맞춰요
  H.fill(0); for (let i = 0; i < tri.length; i += 3) { const a = 3 * tri[i], b = 3 * tri[i + 1], c = 3 * tri[i + 2], ux = F[b] - F[a], uy = F[b + 1] - F[a + 1], uz = F[b + 2] - F[a + 2], vx = F[c] - F[a], vy = F[c + 1] - F[a + 1], vz = F[c + 2] - F[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const o of [a, b, c]) { H[o] += x; H[o + 1] += y; H[o + 2] += z; } }
  for (let k = 0; k < 3 * count; k += 3) { const l = 1 / (hypot(H[k], H[k + 1], H[k + 2]) || 1); H[k] *= l; H[k + 1] *= l; H[k + 2] *= l; }
  for (let pass = 0; pass < 3; pass++) { const O = H.slice(); for (let i = 0, k = 0; i < count; i++, k += 3) { let x = O[k], y = O[k + 1], z = O[k + 2]; for (let j = start[i]; j < start[i + 1]; j++) { const o = 3 * nbr[j]; x += O[o]; y += O[o + 1]; z += O[o + 2]; } const l = 1 / (hypot(x, y, z) || 1); H[k] = x * l; H[k + 1] = y * l; H[k + 2] = z * l; } }
}
function freeze(pulls = []) { // 늘려 놓은 모양을 그대로 굳혀요. 눌린 자국은 따로 남아 있어요
  const n = 3 * count, F = new Float32Array(n), R = shaped ? molded : B; if (!shaped) H0 = H.slice();
  if (pulls.length) for (let k = 0; k < n; k += 3) { tug(R[k], R[k + 1], R[k + 2], pulls); F[k] = tugged[0]; F[k + 1] = tugged[1]; F[k + 2] = tugged[2]; } else F.set(P);
  shaped = true; molded = F; aim(F);
}
function volumeOf(A) { return Math.abs(volume(A)); }
let strayed1 = false; // 막 주물러서 실처럼 얇아지거나 화면 밖으로 나갔을 때만 살짝 모여요. 보통은 놓은 모양 그대로예요
function strain() { let n = 0, all = 0; for (let i = 0; i < count; i += 3) for (let j = start[i]; j < start[i + 1]; j++) { const a = 3 * i, b = 3 * nbr[j], g = hypot(molded[a] - molded[b], molded[a + 1] - molded[b + 1], molded[a + 2] - molded[b + 2]), h = hypot(B[a] - B[b], B[a + 1] - B[b + 1], B[a + 2] - B[b + 2]); all++; if (g > 4.2 * h) n++; } return n / Math.max(1, all); }
function smear() { // 처음 모양을 통째로 늘이고 기울여서 지금 모양에 가장 가깝게 맞춘 것: 알갱이 사이가 고르게 벌어진 늘어난 모양
  let c = [0, 0, 0], o = [0, 0, 0]; for (let k = 0; k < 3 * count; k++) { c[k % 3] += molded[k] / count; o[k % 3] += B[k] / count; }
  const S = new Float64Array(9), T1 = new Float64Array(9); for (let k = 0; k < 3 * count; k += 3) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { S[3 * a + b] += (B[k + a] - o[a]) * (B[k + b] - o[b]); T1[3 * a + b] += (molded[k + a] - c[a]) * (B[k + b] - o[b]); }
  const fit = new T.Matrix3().set(...T1).multiply(new T.Matrix3().set(...S).invert()), e = fit.elements; if (fit.determinant() < .12) for (const q of [0, 4, 8]) e[q] += .55; return { e, c, o };
}
function spread(A) { // 무게중심과 길쭉한 방향 셋, 방향마다 퍼진 정도(큰 것부터)
  let cx = 0, cy = 0, cz = 0; const n = 3 * count; for (let k = 0; k < n; k += 3) { cx += A[k]; cy += A[k + 1]; cz += A[k + 2]; } cx /= count; cy /= count; cz /= count;
  let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0; for (let k = 0; k < n; k += 3) { const x = A[k] - cx, y = A[k + 1] - cy, z = A[k + 2] - cz; xx += x * x; xy += x * y; xz += x * z; yy += y * y; yz += y * z; zz += z * z; }
  const by = ([x, y, z]) => [(xx * x + xy * y + xz * z) / count, (xy * x + yy * y + yz * z) / count, (xz * x + yz * y + zz * z) / count], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = hypot(...a) || 1; return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let u = unit([.3, .9, .1]); for (let q = 0; q < 40; q++) u = unit(by(u)); let v = unit(cross(u, Math.abs(u[2]) < .8 ? [0, 0, 1] : [1, 0, 0])); for (let q = 0; q < 40; q++) { const a = by(v), d = dot(a, u); v = unit([a[0] - d * u[0], a[1] - d * u[1], a[2] - d * u[2]]); }
  const w = cross(u, v); return { c: [cx, cy, cz], axes: [u, v, w], s: [u, v, w].map(a => Math.sqrt(Math.max(1e-6, dot(by(a), a)))) };
}
function roundUp(dt) {
  if (!strayed1 || !shaped || fingers.size || shape === 'sheet' || !sacky()) return false; const M1 = molded, n = 3 * count, wx = halfW, wy = halfH, torn = strain();
  if (torn > .02) { const { e, c, o } = smear(), g = 1 - Math.exp(-7 * dt); for (let k = 0; k < n; k += 3) { const x = B[k] - o[0], y = B[k + 1] - o[1], z = B[k + 2] - o[2]; M1[k] += (c[0] + e[0] * x + e[3] * y + e[6] * z - M1[k]) * g; M1[k + 1] += (c[1] + e[1] * x + e[4] * y + e[7] * z - M1[k + 1]) * g; M1[k + 2] += (c[2] + e[2] * x + e[5] * y + e[8] * z - M1[k + 2]) * g; } }
  const now = spread(M1), was = spread(B), [u, v, w] = now.axes, c = now.c; let low = 9, high = -9, x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let k = 0; k < n; k += 3) { const a = (M1[k] - c[0]) * u[0] + (M1[k + 1] - c[1]) * u[1] + (M1[k + 2] - c[2]) * u[2]; low = Math.min(low, a); high = Math.max(high, a); x0 = Math.min(x0, M1[k]); x1 = Math.max(x1, M1[k]); y0 = Math.min(y0, M1[k + 1]); y1 = Math.max(y1, M1[k + 1]); }
  const most = 2.35 * Math.min((wx + .25) / Math.max(.01, Math.abs(u[0])), wy / Math.max(.01, Math.abs(u[1])), 2.3), k1 = Math.min(1, most / (high - low)); let k2 = Math.min(1, 1.5 * was.s[1] / now.s[1]), k3 = 1; // 너무 길거나, 전처럼 납작하게 퍼졌거나, 부피가 달라졌을 때만
  const size = volumeOf(M1) * k1 * k2 / volumeOf(B); if (size < .7 || size > 1.3) { let m = Math.max(.3, Math.min(30, (size < 1 ? .8 : 1.2) / Math.max(.001, size))); if (m > 1) { k3 = Math.min(m, Math.max(1, now.s[1] * k2 / now.s[2])); m /= k3; } m = Math.sqrt(m); k2 *= m; k3 *= m; }
  const slip = (a, b, r) => Math.abs(a + b) / 2 > .12 && Math.max(Math.abs(a), Math.abs(b)) > r + .3 ? -(a + b) / 2 : 0, sx = slip(x0, x1, wx), sy = slip(y0, y1, wy);
  if (torn <= .02 && k1 > .985 && Math.abs(k2 - 1) < .015 && Math.abs(k3 - 1) < .015 && !sx && !sy) { strayed1 = false; return false; }
  const e = 1 - Math.exp(-7 * dt), g = [k1, k2, k3].map(k => Math.max(.8, Math.min(1.25, 1 + (k - 1) * e)) - 1); for (let k = 0; k < n; k += 3) { const x = M1[k] - c[0], y = M1[k + 1] - c[1], z = M1[k + 2] - c[2], a = (x * u[0] + y * u[1] + z * u[2]) * g[0], b = (x * v[0] + y * v[1] + z * v[2]) * g[1], d = (x * w[0] + y * w[1] + z * w[2]) * g[2]; M1[k] += u[0] * a + v[0] * b + w[0] * d + sx * e; M1[k + 1] += u[1] * a + v[1] * b + w[1] * d + sy * e; M1[k + 2] += u[2] * a + v[2] * b + w[2] * d - c[2] * e; }
  if (torn > .02) for (let i = 0; i < count; i++) full.Y[i] *= 1 - .6 * e; aim(M1); lay(0); return true;
}
function setShape() { strayed1 = true; freeze(pullsOf(shaped ? molded : B)); for (const f of squeezed) f.sack.dx = f.sack.dy = 0; }
function lay(all) {
  const Y = full.Y, wide = 1 + .10 * Math.min(.5, all), flat = 1 - .12 * Math.min(.5, all), R = shaped ? molded : B, pulls = pullsOf(R);
  for (let i = 0, k = 0; i < count; i++, k += 3) {
    const d = Y[i]; tug(R[k], R[k + 1], R[k + 2], pulls); const pz1 = R[k + 2] * (flat - 1) + tugged[2] - H[k + 2] * d, px = R[k] * (wide - 1) + tugged[0] - H[k] * d, py = R[k + 1] * (wide - 1) + tugged[1] - H[k + 1] * d;
    P[k] = px; P[k + 1] = py; P[k + 2] = pz1; D[i] = Math.max(0, Math.min(.24, .8 * d));
  }
  if (shaped || pulls.length) { if (snug.length !== count) snug = new Float32Array(count); for (let i = 0; i < count; i++) { let m = 1; const a = 3 * i; for (let j = start[i]; j < start[i + 1]; j++) { const b = 3 * nbr[j], h = hypot(B[a] - B[b], B[a + 1] - B[b + 1], B[a + 2] - B[b + 2]); if (h > 1e-5) m = Math.min(m, hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]) / h); } snug[i] = Math.max(.12, Math.min(1, 1.1 * m)); } } // 가늘어진 만큼 속 알갱이도 얕게: 반대쪽으로 뚫고 나가지 않아요
  dirty = true;
}
// ── 물 든 공 (12/20 사용자 '물 넣기도 하구'): 얇은 고무 속에 물이 가득. 누르면 쑥 들어갔다 바로 출렁 돌아오고, 알갱이는 물속에서 뜨고 가라앉고 밀려다녀요
const watery = () => !!(fill && fill.core === 'water') && shape !== 'sheet';
const GRID = 64, POOL = 1.75, frontZ = new Float32Array(GRID * GRID), backZ = new Float32Array(GRID * GRID), wallN = new Uint8Array(GRID * GRID), slosh = { t: 0, x: 0, y: 0, vx: 0, vy: 0, w: 0, vw: 0, spin: 0, idle: 9, rings: [] };
function walls() { // 공 안쪽의 앞벽·뒷벽 높이
  const c = GRID / (2 * POOL); frontZ.fill(-9); backZ.fill(9); wallN.fill(0);
  for (let k = 0; k < 3 * count; k += 3) { const i = Math.floor((P[k] + POOL) * c), j = Math.floor((P[k + 1] + POOL) * c); if (i < 0 || j < 0 || i >= GRID || j >= GRID) continue; const o = j * GRID + i, z = P[k + 2]; if (z > frontZ[o]) frontZ[o] = z; if (z < backZ[o]) backZ[o] = z; wallN[o] = 1; }
  for (let pass = 1; pass < 7; pass++) for (let j = 1; j < GRID - 1; j++) for (let i = 1; i < GRID - 1; i++) { const o = j * GRID + i; if (wallN[o]) continue; let f = 0, b = 0, m = 0; for (const q of [o - 1, o + 1, o - GRID, o + GRID]) if (wallN[q] && wallN[q] <= pass) { f += frontZ[q]; b += backZ[q]; m++; } if (m) { frontZ[o] = f / m - .16; backZ[o] = b / m + .16; wallN[o] = pass + 1; } }
}
function wallZ(A, x, y, none) { const c = GRID / (2 * POOL), u = Math.max(0, Math.min(GRID - 1.001, (x + POOL) * c - .5)), v = Math.max(0, Math.min(GRID - 1.001, (y + POOL) * c - .5)), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * GRID + i, z = q => Math.abs(A[q]) > 8 ? none : A[q]; return (z(o) * (1 - a) + z(o + 1) * a) * (1 - b) + (z(o + GRID) * (1 - a) + z(o + GRID + 1) * a) * b; }
function offWall(x, y) { const c = GRID / (2 * POOL), i = Math.floor((x + POOL) * c), j = Math.floor((y + POOL) * c), o = j * GRID + i; return !(i >= 0 && j >= 0 && i < GRID && j < GRID) || !wallN[o] || wallN[o] > 1; }
function nearest(q) { let v = -1, near = 1e9; for (let i = 0, k = 0; i < count; i++, k += 3) { const d = (P[k] - q.x) ** 2 + (P[k + 1] - q.y) ** 2 + (P[k + 2] - q.z) ** 2; if (d < near) { near = d; v = i; } } return v; }
function strayed(q) { const c = GRID / (2 * POOL), i = Math.floor((q.x + POOL) * c), j = Math.floor((q.y + POOL) * c); if (!(i >= 0 && j >= 0 && i < GRID && j < GRID)) return true; const o = j * GRID + i; return wallN[o] !== 1 || q.z > frontZ[o] + .05 || q.z < backZ[o] - .05; }
function keepIn(q, r) { // 가장 가까운 겉면 점을 따라가며, 벽에 닿으면 안쪽으로
  if (strayed(q)) { const v = nearest(q); if (v >= 0) { const k = 3 * v; q.v = v; q.x = P[k] - N[k] * r; q.y = P[k + 1] - N[k + 1] * r; q.z = P[k + 2] - N[k + 2] * r; } else { q.x = q.y = q.z = 0; } q.vx = q.vy = q.vz = 0; q.ox = undefined; return; } // 벽 밖으로 새어 나간 알갱이는 가장 가까운 안쪽으로
  let v = q.v, best = (P[3 * v] - q.x) ** 2 + (P[3 * v + 1] - q.y) ** 2 + (P[3 * v + 2] - q.z) ** 2;
  for (let hop = 0; hop < 60; hop++) { const at = v; for (let j = start[at]; j < start[at + 1]; j++) { const o = nbr[j], k = 3 * o, d = (P[k] - q.x) ** 2 + (P[k + 1] - q.y) ** 2 + (P[k + 2] - q.z) ** 2; if (d < best) { best = d; v = o; } } if (v === at) break; }
  q.v = v; const k = 3 * v, d = (P[k] - q.x) * N[k] + (P[k + 1] - q.y) * N[k + 1] + (P[k + 2] - q.z) * N[k + 2]; if (d < r) { const m = Math.min(.3, r - d); q.x -= N[k] * m; q.y -= N[k + 1] * m; q.z -= N[k + 2] * m; }
  for (const [A, way] of [[frontZ, 1], [backZ, -1]]) { const h = .05, z = wallZ(A, q.x, q.y, -9), gx = (wallZ(A, q.x + h, q.y, -9) - wallZ(A, q.x - h, q.y, -9)) / (2 * h), gy = (wallZ(A, q.x, q.y + h, -9) - wallZ(A, q.x, q.y - h, -9)) / (2 * h), l = hypot(1, gx, gy), gap = (z - q.z) * way / l; if (z < -8 || l > 2.2 || gap >= r) continue; const m = Math.min(.12, r - gap) / l; q.x += gx * m * way; q.y += gy * m * way; q.z -= m * way; } // 눌려 들어온 자리
}
function fillWater(list, names) {
  walls(); let room = 0; const cell = (2 * POOL / GRID) ** 2; for (let o = 0; o < GRID * GRID; o++) if (wallN[o] === 1) room += Math.max(0, frontZ[o] - backZ[o]) * cell; floats = []; coreU.firm.value = 1; coreU.hollow.value = 0; coreU.cut.value = 99; coreU.sunk.value = 0;
  list.forEach((p, s) => { const o = sets[names.indexOf(p.join())], g = o.g, lump = 4.19 * (g.size * (g.high < .2 ? .62 : g.lay === 'side' ? .76 : .9)) ** 3, n = Math.max(3, Math.min(120, Math.round(room * .034 / lump)));
    for (let j = 0; j < n; j++) { const t = 900 * s + j, size = g.size * (g.vary ? 1 - g.vary * rnd(t + 71) : .93 + .14 * rnd(t + 71)), q = { o, i: o.seats.length, v: Math.floor(rnd(t + 5) * count), scoop: s, wait: .55 * rnd(t + 33), size, r: size * (g.high && g.high < .2 ? .62 : .95) * (g.lay === 'side' ? .8 : 1), float: g.float * (.85 + .3 * rnd(t + 9)), x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, quat: new T.Quaternion().setFromEuler(new T.Euler(6.2 * rnd(t + 1), 6.2 * rnd(t + 2), 6.2 * rnd(t + 3))), cut: g.cuts ? Math.floor(rnd(t + 7) * g.cuts) : 0 };
      for (let a = 0; a < 30; a++) { q.x = 2.2 * rnd(t * 1.7 + a * 31) - 1.1; q.y = 2.2 * rnd(t * 2.3 + a * 17 + 4) - 1.1; const f = wallZ(frontZ, q.x, q.y, -1.3) - q.r, b = wallZ(backZ, q.x, q.y, 1.3) + q.r; if (f > b) { q.z = b + (f - b) * rnd(t * 3.1 + a); break; } }
      q.v = nearest(q); o.seats.push(q); floats.push(q); } });
  grainSeats = floats; grains = floats.length; sets = sets.filter(o => { if (o.seats.length) return true; o.g.geo.dispose(); o.g.mat.dispose(); return false; }); reach0 = .035; gumU.peak.value = .04; slosh.idle = 0; meshGrains(); for (let i = 0; i < (pour || dip ? 0 : 90); i++) drift(.03); dirty = true; wake();
}
const bins = new Map();
function drift(dt) { // 알갱이: 뜨는 힘 + 물살 + 서로 밀치기 + 벽
  if (!floats) return 0; const drag = Math.exp(-3.2 * dt); let top = 0;
  for (const q of floats) { if (pour && q.scoop === pour.scoop && pour.t < q.wait + .3) continue; const tx = -slosh.spin * q.y + slosh.vx * .35, ty = slosh.spin * q.x + slosh.vy * .35, w = .3 * Math.sin(q.wait * 40 + slosh.t * .7), k = 1 - drag; q.vx += (tx + .05 * w - q.vx) * k; q.vy += (ty + .62 * q.float + (q.float ? 0 : .05 * Math.sin(q.wait * 90 + slosh.t * .5)) - q.vy) * k; q.vz += (.04 * Math.cos(q.wait * 70 + slosh.t * .6) - q.vz) * k; q.ox = q.x; q.oy = q.y; q.oz = q.z; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; }
  let cell = .02; for (const q of floats) cell = Math.max(cell, 2 * q.r);
  for (let pass = 0; pass < 2; pass++) { bins.clear(); for (const q of floats) { const a = Math.floor(q.x / cell), b = Math.floor(q.y / cell), c = Math.floor(q.z / cell); q.b = (a + 500) * 1048576 + (b + 500) * 1024 + c + 500; let l = bins.get(q.b); if (!l) bins.set(q.b, l = []); l.push(q); }
    for (const q of floats) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const l = bins.get(q.b + a * 1048576 + b * 1024 + c); if (l) for (const o of l) { if (o === q || o.b < q.b || o.b === q.b && o.i <= q.i && o.o === q.o) continue; const x = o.x - q.x, y = o.y - q.y, z = o.z - q.z, r = q.r + o.r, d2 = x * x + y * y + z * z; if (d2 >= r * r || d2 < 1e-9) continue; const d = Math.sqrt(d2), m = .42 * (r - d) / d, wq = o.r ** 3 / (q.r ** 3 + o.r ** 3) * 2; q.x -= x * m * wq; q.y -= y * m * wq; q.z -= z * m * wq; o.x += x * m * (2 - wq); o.y += y * m * (2 - wq); o.z += z * m * (2 - wq); } }
    for (const q of floats) keepIn(q, q.r + .012); }
  for (const q of floats) { // 그래도 좁은 구석에서 삐져나오면 아까 괜찮던 자리로
    const e = .92 * q.r, poke = () => WAYS.some(([a, b]) => offWall(q.x + e * a, q.y + e * b)), out = strayed(q); if (!out && !poke()) { q.gx = q.x; q.gy = q.y; q.gz = q.z; continue; }
    if (q.gx !== undefined) { const x = q.x, y = q.y, z = q.z; q.x = q.gx; q.y = q.gy; q.z = q.gz; if (!strayed(q)) { q.vx = q.vy = q.vz = 0; q.ox = undefined; continue; } q.x = x; q.y = y; q.z = z; if (!out) continue; }
    q.vx = q.vy = q.vz = 0; q.ox = undefined; for (let t = 0; t < 24; t++) { const k = 3 * Math.floor(Math.random() * count), d = q.r + .02 + .3 * Math.random(); q.x = P[k] - N[k] * d; q.y = P[k + 1] - N[k + 1] * d; q.z = P[k + 2] - N[k + 2] * d; if (!strayed(q) && (t > 18 || !poke())) { q.v = nearest(q); break; } } }
  for (const q of floats) { if (q.ox === undefined) continue; const x = q.x - q.ox, y = q.y - q.oy, z = q.z - q.oz, l = hypot(x, y, z), v = Math.min(2.5, l / dt) / (l || 1); q.vx = x * v; q.vy = y * v; q.vz = z * v; top = Math.max(top, l / dt); if (l > 2e-4) q.quat.premultiply(gt.setFromAxisAngle(gs.set(-y, x, .4 * z + 1e-6).normalize(), Math.min(.2, 2.2 * l))); } return top;
}
function dressFloats() {
  const deep = wax ? .9 : 1; for (const q of floats) { const m = q.o.mesh, C = m.instanceColor.array, i = q.i; gp.set(q.x * deep, q.y * deep, q.z * deep); gq.copy(q.quat); let size = q.size;
    if (pour && q.scoop === pour.scoop) { const u = Math.min(1, Math.max(0, (pour.t - q.wait) / .45)), far = 1 - u * u; if (!u) size = 1e-5; else if (far > 0) { const in1 = Math.min(1, far * 1.6); gp.x *= 1 - .86 * in1; gp.z = gp.z * (1 - .86 * in1) + .02; gp.y += far * (1.7 + halfH * .55 - gp.y); } }
    gm.compose(gp, gq, gs.setScalar(size)); gm.toArray(m.instanceMatrix.array, 16 * i); const l = .74 + .26 * ss(-.7, .6, q.z); C[3 * i] = q.tint.r * l; C[3 * i + 1] = q.tint.g * l; C[3 * i + 2] = q.tint.b * l; }
  for (const { mesh: m } of sets) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
}
function dive(f, z) { // 물 든 공 누르기
  let back = z; for (let k = 0; k < 3 * count; k += 3) if (P[k + 2] < back && (P[k] - f.x) ** 2 + (P[k + 1] - f.y) ** 2 < .03) back = P[k + 2];
  f.sack = { deep: Math.min(.62, (z - back) * .46), a: 0, va: 0, dx: 0, dy: 0, ux: 0, uy: 0, z, held: true }; bent = true; squeezed.push(f); slosh.idle = 0; sound('plop', { strength: .5, db: -23, rate: .8 + .15 * Math.random() });
}
function moveWater(dt) {
  slosh.t = (slosh.t || 0) + dt; slosh.idle = fingers.size ? 0 : slosh.idle + dt; const s = slosh, steps = Math.ceil(dt / .012), h = dt / steps; let live = false, all = 0;
  for (let i = squeezed.length - 1; i >= 0; i--) { const f = squeezed[i], q = f.sack, was = q.held; q.held = q.held && fingers.get(f.id) === f; if (was && !q.held) { s.vw += 3.4 * q.a; s.vx += q.dx * 5; s.vy += q.dy * 5; s.rings.push({ x: f.bx, y: f.by, t: 0, a: .16 * q.a }); if (q.a > .12) sound('plop', { strength: .7, db: -19, rate: .65 + .2 * Math.random() }); }
    const far = hypot(f.tx - f.x, f.ty - f.y), l = .46 * (1 - Math.exp(-far / .9)), c = q.held && far > 1e-5 ? l / far : 0, gx = (f.tx - f.x) * c, gy = (f.ty - f.y) * c, goal = q.held ? q.deep * (1 - .35 * l / .46) : 0;
    for (let n = 0; n < steps; n++) { q.va += ((goal - q.a) * (q.held ? 190 : 150) - q.va * (q.held ? 19 : 10)) * h; q.a += q.va * h; q.ux += ((gx - q.dx) * 130 - q.ux * 12) * h; q.uy += ((gy - q.dy) * 130 - q.uy * 12) * h; q.dx += q.ux * h; q.dy += q.uy * h; }
    const e = 1 - Math.exp(-14 * dt), bx = q.held ? (f.tx - f.bx) * e : 0, by = q.held ? (f.ty - f.by) * e : 0; f.bx += bx; f.by += by; s.spin += 1.1 * (f.bx * by - f.by * bx); s.vx += .5 * bx; s.vy += .5 * by;
    if (floats) for (const o of floats) { const w = Math.exp(-((o.x - f.bx) ** 2 + (o.y - f.by) ** 2) / .10); if (w > .02) { o.vx += (bx * 24 + (o.x - f.bx) * Math.max(0, q.va) * .5) * w * .5; o.vy += (by * 24 + (o.y - f.by) * Math.max(0, q.va) * .5) * w * .5; } }
    if (wax && q.held && (f.crisp = (f.crisp || 0) + hypot(bx, by)) > .12) { f.crisp = 0; if (snap(f.bx, f.by, .6, .95, f.z - .1) > 5) crackle(1, 3); }
    all += Math.max(0, q.a); if (!q.held && Math.abs(q.a) + Math.abs(q.va) * .1 + hypot(q.dx, q.dy) + hypot(q.ux, q.uy) * .1 < .002) squeezed.splice(i, 1); else live = true; }
  for (let n = 0; n < steps; n++) { s.vw += (-s.w * 210 - s.vw * 4.6) * h; s.w += s.vw * h; s.vx += (-s.x * 150 - s.vx * 4.2) * h; s.vy += (-s.y * 150 - s.vy * 4.2) * h; s.x += s.vx * h; s.y += s.vy * h; } s.w = Math.max(-.08, Math.min(.08, s.w)); s.x = Math.max(-.14, Math.min(.14, s.x)); s.y = Math.max(-.14, Math.min(.14, s.y)); s.spin = Math.max(-3, Math.min(3, s.spin * Math.exp(-.55 * dt)));
  for (const r of s.rings) r.t += dt; s.rings = s.rings.filter(r => r.t < 1.3); const shaky = live || s.rings.length || Math.abs(s.w) + Math.abs(s.vw) * .05 + Math.abs(s.x) + Math.abs(s.y) + hypot(s.vx, s.vy) * .05 > .0016;
  if (shaky) { bent = true; pond(Math.min(.8, all)); } else if (bent && !squeezed.length) { uncinch(); P.set(B); unshape(); D.fill(0); s.w = s.vw = s.x = s.y = s.vx = s.vy = 0; bent = false; dirty = true; }
  if (s.idle > 7 && !shaky) return false; const calm = 1 - ss(4.5, 7, s.idle); tideU.tide.value += dt * (.25 + .75 * calm) * (1 + 1.6 * Math.min(1, Math.abs(s.spin) + all)) * Math.max(.04, calm);
  if (floats) { walls(); drift(Math.min(.03, dt)); if (!shaky) { dressGrains(); } } return true;
}
let shiftA = new Float32Array(0), shiftB = shiftA;
function evenOut(rounds) { // 움직인 만큼만 이웃끼리 고르게: 하트·별 모서리가 자글자글 찢어지지 않게
  const n = 3 * count; if (shiftA.length < n) { shiftA = new Float32Array(P.length); shiftB = new Float32Array(P.length); } for (let k = 0; k < n; k++) shiftA[k] = P[k] - B[k];
  for (let r = 0; r < rounds; r++) { for (let i = 0; i < count; i++) { let x = 0, y = 0, z = 0; const a = start[i], b = start[i + 1], w = .7 / Math.max(1, b - a), k = 3 * i; for (let j = a; j < b; j++) { const o = 3 * nbr[j]; x += shiftA[o]; y += shiftA[o + 1]; z += shiftA[o + 2]; } shiftB[k] = .3 * shiftA[k] + w * x; shiftB[k + 1] = .3 * shiftA[k + 1] + w * y; shiftB[k + 2] = .3 * shiftA[k + 2] + w * z; } [shiftA, shiftB] = [shiftB, shiftA]; }
  for (let k = 0; k < n; k++) P[k] = B[k] + shiftA[k];
}
function pond(all) { // 들어간 만큼 옆으로 불룩, 손 뗀 자리부터 잔물결
  relief();
  const s = slosh, wide = 1 + .20 * all + s.w, tall = 1 + .13 * all - s.w, thick = 1 - .05 * all;
  for (let i = 0, k = 0; i < count; i++, k += 3) {
    const x = B[k], y = B[k + 1], z = B[k + 2], front = ss(.08, .78, H[k + 2]); let push = 0, rise = 0, mx = 0, my = 0;
    for (const f of squeezed) { const q = f.sack, gx = x - (f.bx - q.dx), gy = y - (f.by - q.dy), r2 = gx * gx + gy * gy, r = Math.sqrt(r2); push += q.a * Math.exp(-r2 / .085) * front; rise += q.a * .17 * Math.exp(-((r - .60) ** 2) / .045) * front; const gz = z - q.z, w = Math.exp(-((x - f.x) ** 2 + (y - f.y) ** 2 + gz * gz) / .42) + .16; mx += q.dx * w; my += q.dy * w; }
    for (const r of s.rings) { const d = hypot(x - r.x, y - r.y) - 1.9 * r.t; rise += r.a * Math.exp(-2.6 * r.t) * Math.exp(-d * d / .05) * Math.cos(15 * d) * front; }
    if (push > 0) {
      const room = z - height(lo, x, y);
      push = Math.min(.82, push, .74 * Math.max(0, room) * thick);
    } const lean = .5 + .5 * z; P[k] = x * wide + H[k] * rise - H[k] * .22 * push + mx + s.x * lean; P[k + 1] = y * tall + H[k + 1] * rise - H[k + 1] * .22 * push + my + s.y * lean; P[k + 2] = z * thick + H[k + 2] * rise - push; D[i] = Math.min(.30, .55 * push);
  }
  evenOut(shape === 'ball' ? 1 : shape === 'cloud' ? 14 : 4); dirty = true;
}
const trail = [];
function lift(e) { const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (folded && !fingers.size) { folded = false; thaw = THAW; settleNoise(); for (let i = 0; i < count; i++) if (M[i] > .13) M[i] = .13; } if (tow.hands && tow.hands.includes(f)) { f.drew = tow.grown; endTow(e.type === 'pointerup'); } if (f.spin && spunPending) wake(); if (f.sack) { FA && FA.feel(voice(), e, {}); const far = hypot(f.sack.dx, f.sack.dy); if (far > .35) sound(gum ? 'gum_rub' : 'peel_slime', { strength: Math.min(1, .4 + .4 * far), db: gum ? -23 : -19, x: pan(e) }); return wake(); } if (f.dent && !f.pull && shape !== 'sheet') { const d = f.dent; d.freed = true; if (d.goal > 0 && (d.ease !== undefined || d.value > .84)) { d.rise = d.value; d.ease = 0; } } if (f.dent || f.pull) trail.push(f); if (f.edged) reliefOf = null; if (f.pull) { ooze = 1; startMend(f); } if (!f.spin) liftNoise(e, f); wake(); }
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift); canvas.addEventListener('lostpointercapture', lift);
// 만지는 동안엔 버튼이 다 들어가고, 손을 떼고 잠깐 뒤에 다시 나와요 (12/19 사용자 '만질때는 메뉴들 다 들어가고')
let calm = 0; const stage = canvas.parentElement;
canvas.addEventListener('pointerdown', e => { if (!fingers.has(e.pointerId)) return; clearTimeout(calm); stage.classList.add('touching'); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, () => { clearTimeout(calm); if (!fingers.size) calm = setTimeout(() => stage.classList.remove('touching'), 900); });

let frame = 0, last = 0, bent = false, molding = false, turned = false, puffy = false, spunPending = false;
let warmTicket = 0, warmPending = false, primedVoice = '';
function prepareTouch() {
  const ticket = warmTicket;
  const schedule = task => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(task);
    else if (typeof window.setTimeout === 'function') window.setTimeout(task, 60);
  };
  const stale = () => ticket !== warmTicket || document.hidden || bent || fingers.size || trail.length || dip || pour || gumMove;
  schedule(() => {
    if (stale()) return;
    if (shape === 'sheet') {
      reserveHistory();
      if (sunk.length < count) sunk = new Float32Array(full.D.length);
      if (sheetN.length < P.length) sheetN = new Float32Array(P.length);
      if (calmIds.length < count) { calmIds = new Uint32Array(full.D.length); calmK = new Float32Array(full.D.length); }
    } else if (!sacky() && !watery()) {
      relief();
    }
    hit(0, 0); // 읽기 전용. 가짜 포인터나 물리 스텝을 만들지 않는다.
    schedule(() => {
      if (stale()) return;
      if (shape !== 'sheet' && !sacky() && !watery()) {
        reserveCuts(); reserveSmooth(); reserveRoads();
        if (rawNormals.length < full.P.length) rawNormals = new Float32Array(full.P.length);
        reservePit(4 * 22 ** 3, 22 ** 2, 22 ** 2);
      }
      // 소리는 손이 처음 닿을 때 원래대로 준비해요(아이폰은 손 닿기 전에 소리 엔진을 만들면 소리가 안 날 수 있어요)
    });
  });
}
function wake() { if (!frame) { last = performance.now(); frame = requestAnimationFrame(draw); } }
// 느린 폰에서는 저절로 가볍게: 한 장 그리는 데 걸린 시간을 봐서, 눈에 잘 안 띄는 다듬기부터 줄여요 (12/20 사용자 '앱 전체적으로 랙 안걸리게')
let beat = 0, lite = 0, toil = 0;
const frameHands = [], framePulls = [];
function collectHands() {
  frameHands.length = 0;
  for (const f of fingers.values()) frameHands.push(f);
  for (const f of trail) frameHands.push(f);
}
// 안드로이드: 움직이는 동안만 해상도를 낮추고, 멈추면 다시 선명하게
const fullRatio = () => Math.min(2, devicePixelRatio || 1); let moveRatio = 2, slowRun = 0, sharpen = 0;
if (LITE) try { moveRatio = Math.max(1, Math.min(2, +localStorage.mineMoveRatio || 2)); } catch {}
function useRatio(to) {
  const q = Math.min(fullRatio(), to); if (Math.abs(renderer.getPixelRatio() - q) < .01) return false;
  renderer.setPixelRatio(q); renderer.getDrawingBufferSize(glassU.res.value); behind.setSize(Math.ceil(glassU.res.value.x * .7), Math.ceil(glassU.res.value.y * .7)); return true;
}
function pace(gap) {
  clearTimeout(sharpen); slowRun = gap > 30 ? slowRun + 1 : Math.max(0, slowRun - 1);
  if (slowRun >= (gap > 50 ? 3 : 9) && moveRatio > 1) { moveRatio = Math.max(1, Math.min(fullRatio(), moveRatio) - (gap > 50 ? .5 : .2)); slowRun = 0; try { localStorage.mineMoveRatio = moveRatio; } catch {} }
  if (fingers.size) useRatio(moveRatio);
}
function sharpenLater() { clearTimeout(sharpen); sharpen = setTimeout(() => { if (!frame && !fingers.size && useRatio(9)) wake(); }, 420); }
function draw(now) {
  if (LITE) pace(now - last);
  const t0 = performance.now(); frame = 0; const dt = Math.min(.04, Math.max(.004, (now - last) / 1000)); last = now; let busy = false, pulling = false;
  collectHands();
  if (tow.hands && (!canTow() || tow.hands.some(f => fingers.get(f.id) !== f))) endTow(); const pair = !!tow.hands; if (pair) { tow.age += dt; tow.dt = dt; tow.flow = 1 - Math.exp(-(3.4 + 8.6 * ss(.08, .30, tow.sum - tow.from)) * dt); /* 처음엔 버티다가 어느 순간 쭉 풀려요 */ } countCrew(dt);
  for (const f of frameHands) {
    if (f.dent && f.dent.wait > 0) { f.dent.wait -= dt; if (!f.apart && (f.crew > .2 || hypot(f.bx - f.dent.x, f.by - f.dent.y) > .16)) f.dent.wait = Math.min(0, f.dent.wait); if (f.tow) f.dent.wait = 0; else if (f.dent.wait <= 0) { f.dent.goal = 0; f.dent.ease = undefined; } busy = true; }
    if (f.dent && going(f.dent)) { busy = moveDent(f.dent, dt) || busy; dirty = true; }
    if (f.pull && !f.sack) {
      const e = 1 - Math.exp(-(pair && f.tow ? 7 + 15 * ss(0, .18, tow.age) : shape === 'sheet' || isPen(f) && !f.out ? 24 : 16) * dt), dx = (f.tx - f.bx) * e, dy = (f.ty - f.by) * e, d = hypot(dx, dy); // 12/24 '진짜같이': 손끝에 더 바짝 붙어요
      if (pair && f.tow) { f.bx += dx; f.by += dy; f.idle = d <= .0006; continue; }
      if (d > .0006) { carry(f, dx, dy); shove(f); if (wax && (f.crisp = (f.crisp || 0) + d) > .12) { f.crisp = 0; if (snap(f.bx, f.by, .6, .95, shape === 'sheet' ? -9 : f.z - .1) > 5) crackle(1, 3); } busy = pulling = dirty = puffy = true; f.idle = false; } else f.idle = true;
    }
  }
  if (pair) {
    const { a, b, last } = tow; placeEnd(a); placeEnd(b); const gap = gapOf(a, b), far = gap - tow.top, go = Math.max(hypot(a.bx - last[0], a.by - last[1]), hypot(b.bx - last[2], b.by - last[3]));
    if (!towed && (tow.shut || far < -.05)) endTow(); // 다 모았거나, 늘린 게 없이 오므리면 다시 보통 손가락
    else {
      if (go > .0012 && (!towed || far < 0 === tow.shut) || go > FLIP) { stretch(); tow.last = [a.bx, a.by, b.bx, b.by]; tow.top = gap; if (far && towed) tow.shut = far < 0; tow.grown = Math.max(0, tow.grown + far); busy = pulling = dirty = puffy = true; } // 손떨림만큼은 무시해요
      else if (tow.debt > .002) { stretch(true); busy = pulling = dirty = puffy = true; } // 손이 멈춰도 옆은 스르르 마저 따라와요
      if (tow.hands.some(f => f.pull && !f.idle)) busy = true;
    }
  }
  for (let i = trail.length - 1; i >= 0; i--) { const f = trail[i]; if ((!f.dent || !going(f.dent) || f.dent.ease !== undefined && (soft || melt)) && (!f.pull || f.idle)) trail.splice(i, 1); }
  if (!fingers.size && !trail.length && spanOf) { spanOf = spanWas = 0; pinch = null; }
  if (frameHands.length !== fingers.size + trail.length) collectHands();
  let dented = false; for (const f of frameHands) if (f.dent && !f.dent.cut && (f.dent.value === f.dent.goal || f.dent.ease !== undefined)) dented = f.dent.cut = true;
  let spinHeld = false; for (const f of fingers.values()) if (f.spin) { spinHeld = true; break; }
  const spinFast = !moving && spinHeld && turned && !dented && !pulling && !melt && !dip && !pour && !gumMove && !(wobble > 0) && !sacky() && !watery() && shape !== 'sheet';
  if (!spinHeld && spunPending) { spunPending = false; turned = dirty = true; } // 다 돌리고 손 떼면 안 보이던 쪽 점 채우기를 한 번에
  if (turned && !spinFast && bent && !dented && !pulling && !sacky() && !watery()) dented = true; turned = false; // 돌리면 안 보이던 쪽에도 점을 채워요
  if (shape === 'sheet' && (fingers.size || trail.length || molding || sinks.length) && !melt) { molding = mold(dt); if (molding) busy = dirty = true; }
  busy = moveSack(dt) || busy;
  if (pulling) {
    if (shape !== 'sheet') {
      relax(); easeCreases(); smooth(pair ? (LITE || lite ? 2 : 3) : 4 - lite); soak = .6; cool(dt, 1.6);
      const fade = 1 - Math.exp(-.16 * dt); for (const f of frameHands) if (f.pull && !f.tow && !isPen(f)) for (let i = 0, k = 0; i < count; i++, k += 3) { const w = 1 - ss(.7, 1.2, hypot(P[k] - f.bx, P[k + 1] - f.by)); if (w > 0) { K[i] *= 1 - fade * w; Q[i] *= 1 - fade * w; } } // 그린 골은 옅어지지 않고 그대로 남아요
    }
    beat = (beat + 1) & 3;
    if (beat % (lite ? 4 : 2) === 0) split();
    if (shape !== 'sheet') {
      const on = framePulls; on.length = 0;
      for (const f of frameHands) if (f.pull && fingers.get(f.id) === f) on.push(f);
      if (!pair) bundle(on); else { spanOf = 0; pinch = null; }
      if (!pair && (!lite || beat & 1)) {
        engrave(on.filter(f => !isPen(f)));
        if (beat === (lite ? 3 : 0)) evenK();
      }
    }
  }
  frameHands.length = framePulls.length = 0;
  busy = moveMends(dt) || busy; if (meltFolds(dt)) busy = dirty = true;
  if (stuffed && (tow.shut || !tow.hands) && !(++tidyBeat & 3)) tidy(); // 모으는 중에 치워야 티가 안 나요
  if (ooze && !fingers.size && !melt && !soft) { if (flow(dt)) busy = dirty = true; }
  if (puffy && !pulling && !melt && !soft && shape !== 'sheet') {
    if (soak > 0) { easeCreases(); smooth(lite ? 2 : 3); busy = dirty = true; }
    else if (!fingers.size) puffy = false;
    soak = Math.max(0, soak - dt); cool(dt, 5);
  }
  if (!fingers.size && !trail.length && !squeezed.length && (soft || melt) && bent) { bent = settle(dt); busy = busy || bent; dirty = true; }
  if (back0.value < 1) { back0.value += (1 - back0.value) * (1 - Math.exp(-5 * dt)); if (back0.value > .99) back0.value = 1; busy = dirty = true; }
  if (dip) { moveDip(dt); busy = true; }
  if (pour) busy = movePour(dt) || busy;
  busy = moveAir(dt) || busy;
  if (gumMove || wobble > 0) busy = moveGum(dt) || busy;
  if (moving && !pulling && shape !== 'sheet') dirty = true; moving = pulling; // 멈춘 첫 장면은 뒤쪽까지 빠짐없이 다듬어요
  if (dirty || dented) {
    // split은 P와 최신 N을 보지만 색과 업로드 표시는 중간 그물에서 아무도 읽지 않는다.
    if (spinFast) {
      floorZ = bottomOf(V); floor.position.z = mesh.position.z + floorZ * mesh.scale.z - .004; finishShade();
    } else if (dented && !pulling && !melt && !dip && !sacky() && !watery() && shape !== 'sheet') {
      shade(true);
      for (let q = 0; q < 2; q++) {
        const previous = count;
        if (!split()) break;
        shade(true, previous);
      }
      finishShade();
    } else shade();
    dressWax(); dressCharms(); dirty = false; filmDue = true;
  }
  castShade(); castCalm();
  if (clear) { camera.layers.set(1); renderer.setRenderTarget(behind); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null); camera.layers.set(0); }
  renderer.render(scene, camera);
  if (pulling) {
    const ms = Math.max(0, Math.min(60, performance.now() - t0));
    toil += (ms - toil) * .12;
    if (toil > (lite ? 17 : 11) && lite < 2) {
      lite++; toil = lite > 1 ? 0 : 11;
    }
  }
  if (busy || trail.length) frame = requestAnimationFrame(draw); else if (LITE) sharpenLater();
  if (warmPending) { warmPending = false; prepareTouch(); }
}
// ── 왁스에 퐁당 (12/19 사용자 '왁뿌볼은 왁스에 넣는 모습 있어야해'): 녹인 왁스 냄비가 올라오고, 쏙 잠겼다가 왁스를 입고 나와요
let dip = null;
const TILT = .46, POT = 1.08, waxy = new T.Color(.98, .94, .87); /* 12/22 입힌 왁스와 같은 우윳빛 파라핀 색 */
const liquidMat = new T.MeshPhysicalMaterial({ color: waxy, roughness: .10, clearcoat: 1, clearcoatRoughness: .04, emissive: waxy, emissiveIntensity: .26 });
const potMat = new T.MeshPhysicalMaterial({ color: 0xf7b4c9, roughness: .24, clearcoat: 1, clearcoatRoughness: .06, side: T.DoubleSide, emissive: 0xf7b4c9, emissiveIntensity: .16 });
function makePot() {
  const g = new T.Group(), line = [[POT * .96, -4], [POT, -.30], [POT + .005, .10], [POT + .03, .16], [POT + .075, .165], [POT + .10, .13], [POT + .095, .08], [POT + .06, .04], [POT + .06, -4]].map(p => new T.Vector2(...p));
  const wall = new T.Mesh(new T.LatheGeometry(line, 96), potMat); wall.receiveShadow = true;
  const pool = new T.Mesh(new T.RingGeometry(.001, POT, 96, 44).rotateX(-Math.PI / 2), liquidMat); pool.receiveShadow = true; pool.frustumCulled = wall.frustumCulled = false;
  g.add(wall, pool); g.rotation.x = TILT; g.userData = { pool, still: pool.geometry.attributes.position.array.slice() }; return g;
}
function body(y, sx = 1, sy = 1) { for (const m of [mesh, waxMesh, ...sets.map(o => o.mesh), gumMesh, ...(charms || [])]) if (m) { m.position.set(0, y, dip ? Math.min(0, y - dip.level) * Math.tan(TILT) : 0); m.scale.set(sx * tight0, sy * tight0, sx * tight0); }
  if (shape !== 'sheet') floor.position.z = mesh.position.z + floorZ * mesh.scale.z - .004;
  if (leafMesh) dressLeaf();
} // 냄비가 기울어 있어서 잠길수록 냄비 속(뒤쪽)으로 들어가요
const surface = new T.Plane(new T.Vector3(0, Math.cos(TILT), Math.sin(TILT)), 0); // 왁스 물낯: 비쳐 보이는 속 파츠는 물낯 아래에서 안 보여요
const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
function dunk() {
  if (dip) return; if (gum) { gum = vac = false; gumBack = true; gumMove = null; sound('gum_snap', { strength: .6, db: -15 }); dressGum(); } fingers.clear(); trail.length = squeezed.length = 0; ooze = soak = 0; puffy = strayed1 = false;
  floor.visible = false; back0.value = 1; // 고무공에 있으면 꺼내서 왁스를 입히고 다시 넣어요
  for (const s of seats) s.slide = null; waxAudio(); canvas.parentElement.classList.add('dipping');
  if (shape === 'sheet') { wax = true; if (bent) { melt = true; finishReturn(); } coat(true); pourU.pour.value = halfH + .4; dip = { t: 0, sheet: true }; dipSound('lift'); dirty = true; wake(); return; }
  let top = -9, wide = 0; for (let k = 0; k < P.length; k += 3) { if (P[k + 1] > top) top = P[k + 1]; wide = Math.max(wide, Math.abs(P[k])); }
  const level = -halfH + Math.min(1.25, halfH * .52), pot = makePot(); pot.position.y = level - 3.4; scene.add(pot);
  dip = { t: 0, pot, level, narrow: Math.min(1, .97 / wide), up: Math.min(.62, halfH - top - .12), down: level - top - .62, waves: [], drops: [], said: 0 }; renderer.localClippingEnabled = true; innerMat.clippingPlanes = [surface]; innerMat.needsUpdate = true; scene.environmentIntensity = 2.3; wake();
}
function splash(x, z, size) { dip.waves.push({ x, z, size, t: 0 }); if (dip.waves.length > 8) dip.waves.shift(); }
function ripple(dt) {
  const { pool, still } = dip.pot.userData, A = pool.geometry.attributes.position.array; for (const w of dip.waves) w.t += dt;
  for (let k = 0; k < A.length; k += 3) {
    let h = .006 * Math.sin(still[k] * 5 + dip.t * 3.1) * Math.sin(still[k + 2] * 4 - dip.t * 2.3);
    for (const w of dip.waves) { const r = hypot(still[k] - w.x, still[k + 2] - w.z), q = r - w.t * 1.5; h += w.size * Math.exp(-q * q * 14 - w.t * 2.1) * Math.cos(q * 15); }
    A[k + 1] = h;
  }
  pool.geometry.attributes.position.needsUpdate = true; pool.geometry.computeVertexNormals();
}
// 밑에서 길게 맺혔다 떨어지는 왁스 방울
const dropGeo = new T.SphereGeometry(1, 20, 16);
{ const p = dropGeo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = y > 0 ? (1 - y) ** .75 * (1 + .55 * y) : 1; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); if (y > 0) p.setY(i, y * 1.9); } dropGeo.computeVertexNormals(); }
function hang() {
  for (let q = 0; q < 6; q++) {
    const x = [-.42, .08, .46, -.16, .27, -.62][q] * dip.narrow; let low = 9, v = -1; for (let i = 0; i < count; i++) if (Math.abs(P[3 * i] - x) < .05 && P[3 * i + 1] < low) { low = P[3 * i + 1]; v = i; }
    if (v < 0) continue; const m = new T.Mesh(dropGeo, liquidMat); m.frustumCulled = false; m.scale.setScalar(.001); scene.add(m); dip.drops.push({ m, v, born: 1.95 + [0, .12, .22, .42, .62, .5][q], size: .036 + .016 * rnd(q + 77), fall: 0, speed: 0 });
  }
}
function moveDip(dt) {
  const d = dip; d.t += dt * .84; const t = d.t;
  if (d.sheet) { const e = t / 1.7; pourU.pour.value = halfH + .4 - (2 * halfH + 1.1) * Math.min(1, e * (.55 + .45 * e)); waxSkin.roughness = .12 + .34 * ease((t - 1.6) / .9); if (t > 2.5) endDip(); return; }
  const E = [.5, 1.2, 1.5, 2.45, 3.0, 3.55], sink = ease((t - E[0]) / (E[1] - E[0])), rise = ease((t - E[2]) / (E[3] - E[2])), home = ease((t - E[4]) / (E[5] - E[4])), slim = ease((t - .25) / .4) * (1 - home);
  const y = t < E[2] ? d.up * ease(t / E[0]) + (d.down - d.up) * sink : d.down + (d.up - d.down) * rise - d.up * home;
  const jig = t > E[3] ? .03 * Math.exp(-(t - E[3]) * 4) * Math.sin((t - E[3]) * 17) : 0, sx = 1 + (d.narrow - 1) * slim - jig; body(y, sx, 1 + (1 - d.narrow) * .5 * slim + jig);
  d.pot.position.y = d.level - 3.4 * (1 - ease(t / .5)) - 3.4 * ease((t - E[4]) / .5); surface.constant = -d.pot.position.y * Math.cos(TILT);
  if (!d.said && t > .74) { d.said = 1; dipSound('plop'); splash(0, 0, .13); } if (d.said === 1 && t > .98) { d.said = 2; splash(.2, .1, .10); splash(-.3, -.1, .08); }
  if (d.said === 2 && t > 1.3) { d.said = 3; wax = true; if (bent) { melt = true; finishReturn(); } coat(true); waxSkin.roughness = .1; waxSkin.clearcoat = 1; waxSkin.clearcoatRoughness = .04; dirty = true; shade(); dressCharms(); body(y, sx, 1); if (charms) charms[2].visible = false; hang(); }
  if (d.said === 3 && t > 1.72) { d.said = 4; dipSound('lift'); splash(0, 0, .09); } if (d.said === 4 && t > 2.1) { d.said = 5; splash(0, 0, .06); }
  for (const q of d.drops) {
    const a = t - q.born; if (a < 0 || q.gone) continue; const grow = ease(a / .35), x = P[3 * q.v] * sx, y0 = P[3 * q.v + 1] + y - .045;
    if (a > .42) { q.speed += 7 * dt; q.fall += q.speed * dt; } const s = q.size * grow, long = 1 + 1.3 * ease((a - .12) / .3) * (a < .42 ? 1 : Math.exp(-(a - .42) * 6)), at = (q.from ??= y0, a < .42 ? (q.from = y0) : q.from) - s * .6 - q.fall;
    q.m.position.set(x, at, 1.02); q.m.scale.set(s, s * long, s); if (at < d.pot.position.y - .10) { q.gone = true; q.m.visible = false; splash(x, .4, .05); dipSound('drop'); }
  }
  const dry = ease((t - 2.5) / 1); if (t > 1.3) { waxSkin.roughness = .1 + .36 * dry; waxSkin.clearcoat = 1 - .55 * dry; waxSkin.clearcoatRoughness = .04 + .26 * dry; }
  ripple(dt); if (t > E[5] + .05) endDip();
}
function endDip() {
  if (dip.pot) { scene.remove(dip.pot); dip.pot.children.forEach(m => m.geometry.dispose()); dip.drops.forEach(q => scene.remove(q.m)); body(0); if (charms) charms[2].visible = true; innerMat.clippingPlanes = null; innerMat.needsUpdate = true; scene.environmentIntensity = FEELS[feel].env || 1.25; }
  pourU.pour.value = -99; waxSkin.roughness = .46; waxSkin.clearcoat = .45; waxSkin.clearcoatRoughness = .3; dip = null; canvas.parentElement.classList.remove('dipping'); dirty = true; if (gumBack) { gumBack = false; wrap(true); }
}
function pick(s) {
  if (dip) return;
  gumMove = pour = null; wobble = 0; gumU.put.value = 1;
  shape = s; bent = melt = strayed1 = false; back0.value = 1;
  fingers.clear(); trail.length = squeezed.length = 0;
  H0 = molded = new Float32Array(0);
  Object.assign(slosh, { t: 0, x: 0, y: 0, vx: 0, vy: 0, w: 0, vw: 0, spin: 0, idle: 9, rings: [] });
  vac = false; gumU.vac.value = 0; tight0 = 1; crumpledOf = null;
  document.querySelectorAll('#shapes [data-shape]').forEach(b => b.setAttribute('aria-pressed', b.dataset.shape === s));
  build(); warmTicket++; warmPending = true; wake();
}
if (SLANG) { const row = document.getElementById('shapes'); row.querySelectorAll('[data-shape]').forEach(b => b.remove()); row.append(...SHAPES.map(([id, name], i) => { const b = document.createElement('button'), e = document.createElement('i'); b.className = 'kcap'; b.dataset.shape = id; b.setAttribute('aria-label', name); e.style.backgroundPosition = `${i * 100 / 6}% 0`; b.append(e); return b; })); document.documentElement.classList.add('slang'); document.title = '슬랑이'; }
document.querySelectorAll('#shapes [data-shape]').forEach(b => b.onclick = () => { const s = b.dataset.shape; if (!SLANG) return pick(s); if (dip) return; try { localStorage.setItem('slang-shape', s); } catch {} if (!fill.own) return pick(s); shape = s; use(OWN(s), gum); fillStep(); });
document.getElementById('check').onclick = () => { check = !check; try { localStorage.setItem('mineslime-check', check ? '1' : '0'); } catch {} dressTable(); dirty = true; wake(); };
// 보관함에 담을 때 지금 고른 질감도 함께
window.slimeWork = () => ({ ...recipe, mine: feel }); // 12/24 만들기 챌린지에 낼 때
window.slimeFeel = () => ({ finish: feel === 'clear' ? 'clear' : 'milky', texture: ({ butter: 'butter', cloud: 'cloud', glitter: 'glitter' })[feel] || 'jelly', look: ({ metal: 'metal', holo: 'metal', chrome: 'chrome', gold: 'gold', glow: 'glow' })[feel] || '', mine: feel });
document.getElementById('air').onclick = () => { if (!gumMove && gum) suck(!vac); };
document.getElementById('gum').onclick = () => { if (!gumMove) wrap(!gum); };
document.getElementById('wax').onclick = () => { if (dip) return; if (!wax) return dunk(); wax = false; coat(true); placeGrains(); dirty = true; wake(); };
const charmsMoved = () => seats.some(s => s.home !== undefined);
const startOver = () => {
  if (dip) return;
  if (wax) { if (bent || W.some(v => v > .3)) dunk(); return; }
  if (watery()) { pick(shape); return; }
  if (!bent && !charmsMoved() && !X.some(v => v > .02)) return;
  bent = melt = true; settleCharms(); dirty = true; wake();
};
document.getElementById('reset').onclick = () => { if (dip || !watery() && !bent && !charmsMoved() && !X.some(v => v > .02) && !(wax && W.some(v => v > .3))) return; (go => { try { const P = window.parent; if (P !== window && P.slimeAgain) return P.slimeAgain(go); } catch (e) {} go(); })(startOver); }; // 다시 하기: 광고 차례면 먼저 보고 다시(monetization.js slimeAgain)
const softBtn = document.getElementById('soft'); softBtn.setAttribute('aria-pressed', soft);
softBtn.onclick = () => { soft = !soft; softBtn.setAttribute('aria-pressed', soft); if (!(fill && fill.core === 'slime')) try { localStorage.setItem('mineslime-soft', soft ? '1' : '0'); } catch {} wake(); };
// 크런치볼 속 고르기 + 만들기 (12/20 사용자 '크런치볼 만들기도 새로', 유튜브 순서대로: 반죽 → 알갱이 여러 숟가락 → 고무에 쏙 → 공기 빼기)
const fillBox = document.getElementById('fills'), $ = id => document.getElementById(id);
let making = null;
// 12/20 사용자 '만들다가 갑자기 첨으로 돌아갔다': 고른 속과 부은 알갱이를 적어 두고, 앱이 꺼졌다 켜져도 이어서 만들어요
const NOWMAKE = 'crunch-make-now'; let wasMake = null, mademark = false; try { wasMake = JSON.parse(localStorage.getItem(NOWMAKE) || 'null'); } catch {}
function keepMake() { try { if (making) { mademark = true; localStorage.setItem(NOWMAKE, JSON.stringify({ at: Date.now(), step: making.step, core: making.core, clay: fill.clay, mix: fill.mix || [], sound: fill.sound })); } else if (mademark) { mademark = false; localStorage.removeItem(NOWMAKE); } } catch {} }
function bringMake() { const o = wasMake; wasMake = null; if (!o || !making || !(Date.now() - o.at < 18e5)) return; const c = CLAYS.find(q => q.name === o.clay && q.core === o.core), mix = (Array.isArray(o.mix) ? o.mix : []).map(m => [].concat(m)).filter(m => TOPS.some(p => p.piece.join() === [].concat(m).join())).slice(0, SCOOPS); if (!c) return;
  making.core = o.core; making.step = o.step ? 1 : 0; use({ ...inCore(c), mix, sound: o.sound || 'crunch' }, false); inside(); placeGrains(); fillBar(); dirty = true; wake(); }
function use(f, wrapped) { // 다른 속으로 바꾸기
  fill = f; colors.length = 0; colors.push(...f.colors.map(c => new T.Color(c))); feel = knownFeel(f.feel) ? f.feel : 'crunch'; gum = wrapped || f.core === 'water' || !!(making && f.loose); soft = f.core === 'slime' || kept(); softBtn.setAttribute('aria-pressed', soft); try { FA && FA.load(voice()); } catch {} pick(shape);
}
function ball([a, m, d, p, q], sand) { const cv = document.createElement('canvas'); cv.width = cv.height = 15; const g = cv.getContext('2d');
  for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) { const u = x - 7, v = y - 7, r = hypot(u, v); if (r > 7.4) continue; let c = r > 6.3 ? '#8c1c52' : u + v < -4 ? a : u + v < 4 ? m : d; if (p && r <= 5.6) { const s = (x * 5 + y * 3) % 11; if (s === 0 || s === 5 && !sand) c = p; else if (s === 3) c = q; } if (x >= 4 && x <= 5 && y === 3 || x === 3 && y >= 4 && y <= 5) c = '#fff'; g.fillStyle = c; g.fillRect(x, y, 1, 1); }
  return `url(${cv.toDataURL()})`; }
const mixHex = (c, to, k) => '#' + tint.set(c).lerp(new T.Color(to), k).getHexString();
function fillBar() {
  keepMake();
  fillBox.replaceChildren(); const add = (name, art, on, act) => { const b = document.createElement('button'); b.style.backgroundImage = art; b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', on); b.onclick = act; fillBox.append(b); return b; };
  $('steps').hidden = !making; canvas.parentElement.classList.toggle('making', !!making);
  if (!making) for (const f of SLANG ? [OWN(shape), ...GELS, ...MINE, ...FILLS] : [...MINE, ...FILLS]) add(f.name, ball(f.icon, f.sound === 'sand'), f === fill, () => { if (dip || f === fill) return; try { localStorage.setItem(NOTE, f.id); } catch {} const keep = !!fill.gum === !!f.gum ? gum : !!f.gum; use(f, keep); fillStep(); });
  else if (making.step === 0) for (const c of CLAYS.filter(c => c.core === making.core && !c.loose)) add(c.name, ball([mixHex(c.colors[0], '#ffffff', .45), c.colors[0], c.colors[1]]), fill.clay === c.name, () => { if (fill.clay === c.name) return; use(inCore(c), false); sound('press_slime', { strength: .7, db: -16 }); fillBar(); });
  else TOPS.forEach((p, i) => { const b = add(p.name, 'url(img/crunch-tops.png?v=7)', false, () => scoop(p)); b.className = 'top'; b.style.backgroundPosition = `${100 * i / (TOPS.length - 1)}% 0`; });
  $('cores').hidden = !making || !!making.step; document.querySelectorAll('#cores button').forEach(b => b.setAttribute('aria-pressed', !!making && b.dataset.core === making.core)); fillBox.style.visibility = making && !making.step && making.core === 'bead' ? 'hidden' : '';
  $('next').disabled = !!making && making.step === 1 && !fill.mix.length; $('next').firstElementChild.style.display = making && making.step ? 'none' : ''; $('next').lastElementChild.style.display = making && making.step ? '' : 'none';
  if (making) [...$('scoops').children].forEach((e, i) => { const p = fill.mix[i], at = p ? TOPS.findIndex(q => q.piece.join() === p.join()) : -1; e.style.backgroundImage = p ? 'url(img/crunch-tops.png?v=7)' : ''; e.style.backgroundPosition = `${100 * at / (TOPS.length - 1)}% 0`; });
  const on = fillBox.querySelector('[aria-pressed=true]'); fillBox.scrollLeft = on ? on.offsetLeft - (fillBox.clientWidth - on.offsetWidth) / 2 : 0;
}
const inCore = c => ({ ...fill, core: c.core, clay: c.name, loose: c.loose, colors: c.colors, feel: c.feel });
const word = t => { try { return window.parent !== window && window.parent.I18N ? window.parent.I18N.t(t) : t; } catch (e) { return t; } }; // 12/21 앱 번역표를 빌려 써요
if (CRUNCH) for (const c of CORES) { const b = document.createElement('button'); b.className = 'kcap'; b.dataset.core = c.id; b.setAttribute('aria-label', c.name); const art = document.createElement('i'), name = document.createElement('span'); art.style.backgroundImage = ball(c.icon); name.textContent = word(c.name); b.setAttribute('aria-label', name.textContent); b.append(art, name); $('cores').append(b);
  b.onclick = () => { if (dip || !making || making.core === c.id) return; making.core = c.id; const all = CLAYS.filter(q => q.core === c.id); use(inCore(all.find(q => q.name === fill.clay) || all[{ bead: 0, slime: 1, clay: 4, water: 7 }[c.id]]), false); inside(); sound(c.id === 'water' ? 'plop' : c.id === 'bead' ? 'sand_press' : 'press_slime', { strength: .7, db: -16 }); fillBar(); }; }
function scoop(p) { if (dip || fill.mix.length >= SCOOPS) return; fill = { ...fill, mix: [...fill.mix, p.piece], sound: p.sound }; pour = { t: 0, scoop: fill.mix.length - 1, next: 0 }; sound('sand_grain', { strength: .6, db: -20 }); try { FA && FA.load(voice()); } catch {} inside(); placeGrains(); fillStep(); dirty = true; wake(); }
// 비즈만: 알 사이로 보이는 속은 비즈 색을 진하게
function inside() { if (!fill.loose || !fill.mix || !fill.mix.length) return; const c = new T.Color(0, 0, 0), one = new T.Color(); for (const m of fill.mix) c.add(one.set((TOPS.find(p => p.piece.join() === m.join()) || TOPS[0]).hue)); c.multiplyScalar(.6 / fill.mix.length); const h = '#' + c.getHexString(); fill.colors = [h, h]; colors.length = 0; colors.push(c.clone(), c.clone()); look(); paint(); touch(geo.attributes.color); }
function fillStep() { const x = fillBox.scrollLeft; fillBar(); fillBox.scrollLeft = x; }
function startMake() { if (dip) return; making = { step: 0, core: 'bead', was: fill, gum }; if (wax) { wax = false; coat(true); } shape = 'ball'; const c = CLAYS[0]; use({ id: 'new', core: c.core, clay: c.name, loose: c.loose, colors: c.colors, mix: [], sound: 'crunch', name: '내 크런치볼' }, false); fillBar(); }
function stepBack() { if (dip || !making || rolling) return; if (making.step && fill.mix.length) { fill = { ...fill, mix: fill.mix.slice(0, -1) }; pour = null; inside(); placeGrains(); fillStep(); dirty = true; return wake(); } if (making.step) { making.step = 0; return fillBar(); } if (query.get('make') && making.first) try { const up = window.parent; if (up !== window && up.openBall) return up.openBall('make.html'); } catch {} const m = making; making = null; use(m.was, m.gum); fillBar(); }
/* 12/20 사용자 '랜덤 비즈도': 속과 알갱이를 알아서 골라 한 숟가락씩 붓고 → 광고 → 완성 */
let rolling = false; const idle1 = ms => new Promise(r => setTimeout(r, ms)), busy = on => { rolling = on; canvas.parentElement.classList.toggle('rolling', on); };
async function rollBeads() {
  if (rolling || dip || !making) return; busy(true); const R = a => a[Math.random() * a.length | 0], mine = making;
  try {
    const core = R(['bead', 'bead', 'bead', 'bead', 'bead', 'slime', 'slime', 'clay', 'water', 'water']), has = n => TOPS.find(p => p.name === n), bag = [];
    making.step = 0; making.core = core; pour = null; use({ ...inCore(R(CLAYS.filter(c => c.core === core))), mix: [] }, false); inside(); sound(core === 'water' ? 'plop' : core === 'bead' ? 'sand_press' : 'press_slime', { strength: .7, db: -16 }); fillBar(); await idle1(650);
    const groups = [['보석', '진주', '뾰족별', '파랑 스톤', '민트 스톤', '난사비즈'], ['별 반짝이', '스팽글', '얼음', '석류알', '검은 돌'], ['민트 구슬', '보라 구슬', '분홍 구슬', '하늘 구슬', '폼볼'], ['과일 조각', '젤리 큐브', '장미', '바나나', '비누 조각'], TOPS.filter(p => p.piece[0] === 'perler').map(p => p.name)], order = groups.map(g => [Math.random(), g]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    for (let i = 0, n = 3 + (Math.random() * 3 | 0); i < n; i++) { const left = order[i % order.length].map(has).filter(p => p && !bag.includes(p)); if (left.length) bag.push(R(left)); }
    making.step = 1; fillBar(); await idle1(350); for (const p of bag) { if (making !== mine) return; scoop(p); await idle1(820); } await idle1(450);
  } finally { busy(false); }
  if (making === mine && making.step === 1) stepNext();
}
async function adFirst() { // 다 만든 순간, 광고 차례면 먼저 광고. 아니면 바로 완성
  let up = null; try { up = window.parent !== window && window.parent.slimeAdDue && window.parent.slimeAdDue('make') ? window.parent : null; } catch {} if (!up) return;
  busy(true); await idle1(550); try { const ad = !document.hidden && up.slimeAdBreak('make', true); if (ad && ad.then) await ad; } catch {} busy(false);
}
async function stepNext() {
  if (rolling) return;
  if (dip || !making) return; if (!making.step) { making.step = 1; sound('touch_slime', { strength: .6, db: -17 }); return fillBar(); } if (!fill.mix.length) return; const mine = making; await adFirst(); if (making !== mine) return;
  const tops = fill.mix.map(m => TOPS.find(p => p.piece.join() === m.join())), c = fill.colors[0]; fill = { ...fill, id: 'mine-' + Date.now(), gum: 1, icon: [mixHex(c, '#ffffff', .45), c, fill.colors[1], tops[0].hue, tops[tops.length - 1].hue] };
  if (fill.loose) fill.icon = ['#ffffff', tops[0].hue, mixHex(tops[0].hue, '#3a1030', .3), tops[Math.min(1, tops.length - 1)].hue, tops[tops.length - 1].hue]; MINE.unshift(fill); try { localStorage.setItem('crunch-mine', JSON.stringify(MINE)); localStorage.setItem('crunch-fill', fill.id); } catch {} making = null; pour = null; fillBar(); if (watery()) { slosh.spin = 3; slosh.vw = 1.4; slosh.vy = 1; slosh.idle = 0; wobble = 1; sound('plop', { strength: .9, db: -15 }); dressGum(); dirty = true; return wake(); } if (!fill.loose) return wrap(true);
  placeGrains(); pour = { t: 0, shake: 1, next: 0 }; coreU.cut.value = -99; wobble = 1; gum = true; sound('sand_press', { strength: .9, db: -15 }); dirty = true; wake(); // 흔들어서 골고루
}
if (CRUNCH) { $('feels').hidden = true; fillBox.hidden = false; $('make').hidden = SLANG; $('make').onclick = startMake; $('dice').onclick = rollBeads; $('back').onclick = stepBack; $('next').onclick = stepNext; fillBar(); let revived = false; try { revived = window.parent !== window && !!window.parent.slimeRevive; } catch {} if (query.get('make') || revived && !SLANG && wasMake && Date.now() - wasMake.at < 6e5) setTimeout(() => { const o = wasMake; startMake(); if (query.get('make')) making.first = 1; wasMake = o; bringMake(); }); }
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; const old = halfH, oldW = halfW;
  halfW = 1.25; halfH = halfW * h / w; const low = w > h && h <= 600 ? 1.28 : 1.75; if (halfH < low) { halfH = low; halfW = halfH * w / h; }
  camera.left = -halfW; camera.right = halfW; camera.top = halfH; camera.bottom = -halfH; camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(w, h, false); renderer.getDrawingBufferSize(glassU.res.value); behind.setSize(Math.ceil(glassU.res.value.x * .7), Math.ceil(glassU.res.value.y * .7));
  sizeShade(); for (const t of calmTo) t.setSize(Math.max(16, Math.round(CALM * halfW / halfH)), CALM); table.scale.set(halfW * 2, halfH * 2, 1); checkTex.repeat.set(halfW * 2 / 1.06, halfH * 2 / 1.06);
  if (mesh && shape === 'sheet' && (old !== halfH || oldW !== halfW)) pick('sheet'); else wake();
}
resize(); pick(shape); new ResizeObserver(resize).observe(canvas); wake();
// 12/19 사용자 '슬라임 만지고 그다음에 왁뿌볼': 열 때는 늘 말랑한 슬라임이고, 왁뿌볼 버튼을 누르면 왁스에 담가요
// 보관함에 담을 때 쓰는 사진: 슬라임이 있는 가운데 네모
window.slimeSnapshot = () => {
  cancelAnimationFrame(frame); frame = 0; dirty = true; last = performance.now() - 16; draw(performance.now());
  const w = canvas.width, h = canvas.height, size = Math.min(w, h), c = document.createElement('canvas'); c.width = c.height = Math.min(640, size);
  const g = c.getContext('2d'); g.fillStyle = '#fdf7f9'; g.fillRect(0, 0, c.width, c.height); g.drawImage(canvas, (w - size) / 2, (h - size) / 2, size, size, 0, 0, c.width, c.height); return c;
};

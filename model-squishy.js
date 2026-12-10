// ===== 모델 말랑이: 인터넷에서 받은 진짜 3D 모델(glTF/GLB)을 squishy.html의 그물로 바꿔요 =====
// squishy.html의 buildFood가 돌려주는 것과 똑같은 꼴의 기록을 만들어요:
//   { pos, nrm, nrmB: null, posB: null, idx, nbOff, nbIdx, n, area, half, uv }
//   - pos: 점 자리(P0). 가운데 0, Y가 위, 크기 2쯤 — tools/models/fit.js가 파일을 미리 그렇게 맞춰요
//   - nrm: 처음 법선(N0). 누르는 방향·왁스 두께에 써요(그릴 때 법선은 squishy.html이 매 프레임 면에서 다시 재요)
//   - idx: 삼각형(Uint16 → 점이 65535개를 넘으면 안 돼요. fit.js가 2만 삼각형 아래로 줄여요)
//   - nbOff/nbIdx: 점마다 이웃(자국 다듬기·그늘·왁스). UV 이음새에서 같은 자리에 겹친 점들은 한 점처럼 묶어서 봐요
//     (따로 보면 눌렀을 때 이음새가 벌어져요)
//   - uv: 점마다 (u, v, 0). 셰이더의 aUv로 들어가서 uTex(모델의 색 사진)를 찍어요
// 브라우저: <script src="model-squishy.js"> 뒤에 window.ModelSquishy.load(food) → Promise(그물·사진·shape)
// 노드(tools/models/fit.js): require('../../www/model-squishy.js') — 파서와 그물 만들기만 써요(fetch·WebGL 없이)
// 지원: glTF 2.0 .glb / .gltf(바깥 .bin·사진, data: 주소), 삼각형 그물(TRIANGLES·STRIP·FAN), 노드 변환, 색 사진(baseColorTexture),
//       법선·거칠기 사진은 꺼내 두기만 해요. Draco·KTX2(basisu)·스킨·모프는 안 돼요(그런 파일은 다른 받기 옵션을 고르세요)
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.ModelSquishy = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const GLB_MAGIC = 0x46546C67, CHUNK_JSON = 0x4E4F534A, CHUNK_BIN = 0x004E4942, MAX_VERTS = 65535;
  const CT = { 5120: [Int8Array, 1, 127], 5121: [Uint8Array, 1, 255], 5122: [Int16Array, 2, 32767], 5123: [Uint16Array, 2, 65535], 5125: [Uint32Array, 4, 0], 5126: [Float32Array, 4, 0] };
  const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };
  const utf8 = u8 => typeof TextDecoder !== 'undefined' ? new TextDecoder().decode(u8) : Buffer.from(u8.buffer, u8.byteOffset, u8.byteLength).toString('utf8');
  const isData = uri => /^data:/i.test(uri || '');
  function dataUri(uri) { // data:...;base64,xxxx → 바이트
    const m = /^data:([^;,]*)((?:;[^;,]*)*),(.*)$/s.exec(uri); if (!m) throw new Error('data: 주소를 읽지 못했어요');
    if (!/;base64/i.test(m[2])) { const s = decodeURIComponent(m[3]); const o = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i) & 255; return { bytes: o, mime: m[1] }; }
    if (typeof Buffer !== 'undefined') return { bytes: new Uint8Array(Buffer.from(m[3], 'base64')), mime: m[1] };
    const s = atob(m[3]), o = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return { bytes: o, mime: m[1] };
  }

  // ---------- 1) 파일 → { json, bin } ----------
  function unpack(buf) {
    const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    if (u8.byteLength >= 12 && dv.getUint32(0, true) === GLB_MAGIC) {
      let o = 12, json = null, bin = null;
      while (o + 8 <= u8.byteLength) {
        const len = dv.getUint32(o, true), type = dv.getUint32(o + 4, true), chunk = u8.subarray(o + 8, Math.min(u8.byteLength, o + 8 + len));
        if (type === CHUNK_JSON) json = JSON.parse(utf8(chunk)); else if (type === CHUNK_BIN && !bin) bin = chunk;
        o = (o + 8 + len + 3) & ~3;
      }
      if (!json) throw new Error('GLB: JSON 덩어리가 없어요'); return { json, bin };
    }
    return { json: JSON.parse(utf8(u8)), bin: null }; // .gltf 글자 파일
  }
  // .gltf가 따로 가리키는 바깥 파일 주소들(.bin·사진). 불러오는 쪽이 받아서 Map(주소 → 바이트)으로 넘겨요
  function externalUris(json) { const out = new Set(); for (const b of json.buffers || []) if (b.uri && !isData(b.uri)) out.add(b.uri); for (const im of json.images || []) if (im.uri && !isData(im.uri)) out.add(im.uri); return [...out]; }
  function checkSupport(json) {
    const req = json.extensionsRequired || [];
    for (const e of req) if (/draco/i.test(e)) throw new Error('Draco로 압축된 파일이에요(KHR_draco_mesh_compression). 압축 안 된 glTF/GLB를 받아 주세요');
    for (const e of req) if (/basisu|ktx/i.test(e)) throw new Error('KTX2 사진(KHR_texture_basisu)은 못 읽어요. PNG/JPG 사진이 든 파일을 받아 주세요');
    for (const e of req) if (!/quantization|texture_transform|materials_|lights|mesh_quantization/i.test(e)) throw new Error('필요한 확장을 못 읽어요: ' + e);
  }
  function buffers(json, bin, ext) {
    return (json.buffers || []).map((b, i) => {
      if (b.uri === undefined) { if (!bin) throw new Error('buffers[' + i + ']: GLB 바이너리 덩어리가 없어요'); return bin; }
      if (isData(b.uri)) return dataUri(b.uri).bytes;
      const u = ext && ext.get(b.uri); if (!u) throw new Error('바깥 파일이 없어요: ' + b.uri); return u instanceof Uint8Array ? u : new Uint8Array(u);
    });
  }
  function viewBytes(json, bufs, vi) { const v = json.bufferViews[vi], b = bufs[v.buffer]; return b.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength); }
  // 접근자 → Float32Array(정규화 정수는 -1~1·0~1로) 또는 번호는 Uint32Array. size: 값 하나의 성분 수
  function accessor(json, bufs, ai, asIndex) {
    const a = json.accessors[ai]; if (!a) throw new Error('accessors[' + ai + ']가 없어요');
    if (a.sparse) throw new Error('sparse 접근자는 못 읽어요');
    const [T, bytes, maxv] = CT[a.componentType] || [], size = NC[a.type]; if (!T || !size) throw new Error('접근자 형식을 몰라요: ' + a.componentType + ' ' + a.type);
    const out = asIndex ? new Uint32Array(a.count) : new Float32Array(a.count * size);
    if (a.bufferView === undefined) return { data: out, count: a.count, size }; // 전부 0
    const v = json.bufferViews[a.bufferView], buf = bufs[v.buffer], base = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || size * bytes;
    const norm = a.normalized && maxv ? 1 / maxv : 0, signed = T === Int8Array || T === Int16Array;
    if (stride === size * bytes && base % bytes === 0) { // 촘촘히 붙은 자료: 한 번에
      const src = new T(buf.buffer, buf.byteOffset + base, a.count * size);
      if (asIndex) out.set(src); else if (!norm) out.set(src); else for (let i = 0; i < src.length; i++) out[i] = signed ? Math.max(-1, src[i] * norm) : src[i] * norm;
    } else { // 띄엄띄엄(byteStride) 또는 정렬이 안 맞음: 하나씩
      const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength), rd = { 5120: dv.getInt8, 5121: dv.getUint8, 5122: dv.getInt16, 5123: dv.getUint16, 5125: dv.getUint32, 5126: dv.getFloat32 }[a.componentType];
      for (let i = 0; i < a.count; i++) for (let c = 0; c < size; c++) { let x = rd.call(dv, base + i * stride + c * bytes, true); if (norm) x = signed ? Math.max(-1, x * norm) : x * norm; out[i * size + c] = x; }
    }
    return { data: out, count: a.count, size };
  }

  // ---------- 2) 노드 변환 ----------
  const mat4mul = (A, B) => { const o = new Float64Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c * 4 + r] = A[r] * B[c * 4] + A[4 + r] * B[c * 4 + 1] + A[8 + r] * B[c * 4 + 2] + A[12 + r] * B[c * 4 + 3]; return o; }; // 열 우선(glTF)
  function nodeLocal(nd) {
    if (nd.matrix) return Float64Array.from(nd.matrix);
    const t = nd.translation || [0, 0, 0], q = nd.rotation || [0, 0, 0, 1], s = nd.scale || [1, 1, 1], [x, y, z, w] = q;
    const xx = x * x, yy = y * y, zz = z * z, xy = x * y, xz = x * z, yz = y * z, wx = w * x, wy = w * y, wz = w * z;
    return Float64Array.from([(1 - 2 * (yy + zz)) * s[0], 2 * (xy + wz) * s[0], 2 * (xz - wy) * s[0], 0, 2 * (xy - wz) * s[1], (1 - 2 * (xx + zz)) * s[1], 2 * (yz + wx) * s[1], 0, 2 * (xz + wy) * s[2], 2 * (yz - wx) * s[2], (1 - 2 * (xx + yy)) * s[2], 0, t[0], t[1], t[2], 1]);
  }
  function meshNodes(json) { // 장면의 모든 노드를 돌며 (노드, 세계 변환) 목록
    const out = [], nodes = json.nodes || [], roots = json.scenes && json.scenes.length ? json.scenes[json.scene || 0].nodes || [] : nodes.map((_, i) => i), seen = new Set();
    const walk = (ni, parent, depth) => { if (seen.has(ni) || depth > 64) return; const nd = nodes[ni]; if (!nd) return; const M = mat4mul(parent, nodeLocal(nd)); if (nd.mesh !== undefined) out.push({ node: nd, M }); for (const c of nd.children || []) walk(c, M, depth + 1); };
    const I = Float64Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    for (const r of roots) walk(r, I, 0);
    if (!out.length) for (let i = 0; i < nodes.length; i++) if (nodes[i].mesh !== undefined) out.push({ node: nodes[i], M: I }); // 장면이 비었으면 그물 있는 노드 전부
    return out;
  }
  const normalMat = M => { // 법선용: 윗 3x3의 역행렬 전치(행 우선 9칸: n' = NM · n)
    const a = M[0], b = M[4], c = M[8], d = M[1], e = M[5], f = M[9], g = M[2], h = M[6], i = M[10], det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g) || 1;
    return [(e * i - f * h) / det, -(d * i - f * g) / det, (d * h - e * g) / det, -(b * i - c * h) / det, (a * i - c * g) / det, -(a * h - b * g) / det, (b * f - c * e) / det, -(a * f - c * d) / det, (a * e - b * d) / det];
  };
  function triList(mode, idx) { // STRIP·FAN → 삼각형 목록
    if (mode === 4 || mode === undefined) return idx;
    const out = [];
    if (mode === 5) for (let i = 0; i + 2 < idx.length; i++) { if (i % 2 === 0) out.push(idx[i], idx[i + 1], idx[i + 2]); else out.push(idx[i + 1], idx[i], idx[i + 2]); }
    else if (mode === 6) for (let i = 1; i + 1 < idx.length; i++) out.push(idx[0], idx[i], idx[i + 1]);
    else return null; // 점·선은 건너뛰어요
    return Uint32Array.from(out);
  }

  // ---------- 3) 그물 합치기: 모든 삼각형 그물을 세계 좌표로 모아요 ----------
  // 돌려줌: { pos, nrm|null, uv|null(점마다 u,v), idx(Uint32), material, baseColorFactor, tex: { baseColor, normal, roughness }(texture 번호), warnings }
  function geometry(json, bin, ext) {
    checkSupport(json);
    const bufs = buffers(json, bin, ext), P = [], N = [], UV = [], I = [], warnings = [];
    let hasN = true, hasUV = false, vo = 0, mat = null, matIdx = -1, texCoordWanted = 0;
    const mats = json.materials || [];
    const matTex = m => { const pbr = m && m.pbrMetallicRoughness || {}; return { baseColor: pbr.baseColorTexture, normal: m && m.normalTexture, roughness: pbr.metallicRoughnessTexture }; };
    for (const { node, M } of meshNodes(json)) {
      const mesh = json.meshes[node.mesh]; if (!mesh) continue; const NM = normalMat(M);
      for (const prim of mesh.primitives || []) {
        if (prim.extensions && prim.extensions.KHR_draco_mesh_compression) throw new Error('Draco로 압축된 그물이에요. 압축 안 된 glTF/GLB를 받아 주세요');
        const at = prim.attributes || {}; if (at.POSITION === undefined) continue;
        const m = mats[prim.material]; if (m && mat === null) { const t = matTex(m); if (t.baseColor) { mat = m; matIdx = prim.material; texCoordWanted = t.baseColor.texCoord || 0; } }
        else if (m && mat && prim.material !== matIdx) { const t = matTex(m); if (t.baseColor && json.textures[t.baseColor.index].source !== json.textures[matTex(mat).baseColor.index].source) warnings.push('색 사진이 둘 이상이에요(materials[' + matIdx + '], materials[' + prim.material + ']). 첫 사진만 써요 — fit.js로 합치거나 한 장짜리 모델을 고르세요'); }
        const pos = accessor(json, bufs, at.POSITION), n = pos.count;
        let idx = prim.indices !== undefined ? accessor(json, bufs, prim.indices, true).data : Uint32Array.from({ length: n }, (_, i) => i);
        idx = triList(prim.mode, idx); if (!idx) continue;
        const nrm = at.NORMAL !== undefined ? accessor(json, bufs, at.NORMAL) : null; if (!nrm) hasN = false;
        const uvKey = 'TEXCOORD_' + texCoordWanted, uv = at[uvKey] !== undefined ? accessor(json, bufs, at[uvKey]) : at.TEXCOORD_0 !== undefined ? accessor(json, bufs, at.TEXCOORD_0) : null; if (uv) hasUV = true;
        for (let i = 0; i < n; i++) {
          const x = pos.data[i * 3], y = pos.data[i * 3 + 1], z = pos.data[i * 3 + 2];
          P.push(M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]);
          if (nrm) { const a = nrm.data[i * 3], b = nrm.data[i * 3 + 1], c = nrm.data[i * 3 + 2], nx = NM[0] * a + NM[1] * b + NM[2] * c, ny = NM[3] * a + NM[4] * b + NM[5] * c, nz = NM[6] * a + NM[7] * b + NM[8] * c, l = Math.hypot(nx, ny, nz) || 1; N.push(nx / l, ny / l, nz / l); } else N.push(0, 0, 0);
          if (uv) UV.push(uv.data[i * uv.size], uv.data[i * uv.size + 1]); else UV.push(0, 0);
        }
        for (let t = 0; t < idx.length; t++) I.push(idx[t] + vo);
        vo += n;
      }
    }
    if (!P.length) throw new Error('삼각형 그물이 없어요');
    if (!mat && mats.length) { const mi = (json.meshes.flatMap(m => m.primitives || []).find(p => p.material !== undefined) || {}).material; if (mi !== undefined) { mat = mats[mi]; matIdx = mi; } }
    const pbr = mat && mat.pbrMetallicRoughness || {}, tex = matTex(mat), texIndex = t => t && json.textures && json.textures[t.index] ? t.index : -1;
    return { pos: Float32Array.from(P), nrm: hasN ? Float32Array.from(N) : null, uv: hasUV ? Float32Array.from(UV) : null, idx: Uint32Array.from(I), material: mat, materialIndex: matIdx, baseColorFactor: (pbr.baseColorFactor || [1, 1, 1, 1]).slice(0, 3), tex: { baseColor: texIndex(tex.baseColor), normal: texIndex(tex.normal), roughness: texIndex(tex.roughness) }, warnings };
  }
  // 사진 바이트 꺼내기: { baseColor, normal, roughness } 각각 { bytes, mime } 또는 null
  function images(json, bin, ext, geom) {
    const bufs = buffers(json, bin, ext), out = {};
    for (const k of ['baseColor', 'normal', 'roughness']) {
      out[k] = null; const ti = geom.tex[k]; if (ti < 0) continue; const t = json.textures[ti], src = t.source !== undefined ? t.source : t.extensions && t.extensions.EXT_texture_webp && t.extensions.EXT_texture_webp.source; const im = json.images && json.images[src]; if (!im) continue;
      if (im.bufferView !== undefined) out[k] = { bytes: viewBytes(json, bufs, im.bufferView), mime: im.mimeType || 'image/png' };
      else if (isData(im.uri)) out[k] = dataUri(im.uri);
      else { const u = ext && ext.get(im.uri); if (u) out[k] = { bytes: u instanceof Uint8Array ? u : new Uint8Array(u), mime: im.mimeType || (/\.jpe?g$/i.test(im.uri) ? 'image/jpeg' : /\.webp$/i.test(im.uri) ? 'image/webp' : 'image/png'), uri: im.uri }; }
    }
    return out;
  }

  // ---------- 4) squishy.html 그물로 ----------
  // 같은 자리에 겹친 점(UV 이음새·딱딱한 모서리)을 한 묶음으로 봐요: 법선은 묶음째 평균, 이웃은 묶음끼리
  function weldGroups(pos, n, tol) { // → { grp: Int32Array(점 → 묶음), members: [[...]] }
    const q = 1 / (tol || 1e-5), map = new Map(), grp = new Int32Array(n), members = [];
    for (let i = 0; i < n; i++) { const k = Math.round(pos[i * 3] * q) + ',' + Math.round(pos[i * 3 + 1] * q) + ',' + Math.round(pos[i * 3 + 2] * q); let g = map.get(k); if (g === undefined) { g = members.length; map.set(k, g); members.push([]); } grp[i] = g; members[g].push(i); }
    return { grp, members };
  }
  // 면 법선을 묶음에 모아(squishy.html의 faceNormals처럼 넓이 가중) 정규화. 묶음 안 점들은 전부 같은 법선 → 이음새가 매끈해요
  function weldNormals(pos, idx, n, weld) {
    const w = weld || weldGroups(pos, n), G = new Float64Array(w.members.length * 3), grp = w.grp, out = new Float32Array(n * 3);
    for (let f = 0; f < idx.length; f += 3) {
      const a = idx[f] * 3, b = idx[f + 1] * 3, c = idx[f + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const v of [idx[f], idx[f + 1], idx[f + 2]]) { const g = grp[v] * 3; G[g] += nx; G[g + 1] += ny; G[g + 2] += nz; }
    }
    for (let i = 0; i < n; i++) { const g = grp[i] * 3, l = Math.hypot(G[g], G[g + 1], G[g + 2]) || 1; out[i * 3] = G[g] / l; out[i * 3 + 1] = G[g + 1] / l; out[i * 3 + 2] = G[g + 2] / l; }
    return out;
  }
  function toMesh(g) {
    const n0 = g.pos.length / 3, used = new Uint8Array(n0); for (let t = 0; t < g.idx.length; t++) { if (g.idx[t] >= n0) throw new Error('삼각형이 없는 점을 가리켜요'); used[g.idx[t]] = 1; }
    const map = new Int32Array(n0); let n = 0; for (let i = 0; i < n0; i++) map[i] = used[i] ? n++ : -1; // 안 쓰는 점은 빼요(이웃 없는 점은 평균 낼 때 0으로 나눠요)
    if (n > MAX_VERTS) throw new Error('모델 점이 ' + n + '개예요: squishy.html은 65535개까지 그려요. tools/models/fit.js로 줄여 주세요');
    const pos = new Float32Array(n * 3), uv = new Float32Array(n * 3), nrmIn = g.nrm ? new Float32Array(n * 3) : null;
    for (let i = 0; i < n0; i++) { const j = map[i]; if (j < 0) continue; pos[j * 3] = g.pos[i * 3]; pos[j * 3 + 1] = g.pos[i * 3 + 1]; pos[j * 3 + 2] = g.pos[i * 3 + 2]; if (g.uv) { uv[j * 3] = g.uv[i * 2]; uv[j * 3 + 1] = g.uv[i * 2 + 1]; } if (nrmIn) { nrmIn[j * 3] = g.nrm[i * 3]; nrmIn[j * 3 + 1] = g.nrm[i * 3 + 1]; nrmIn[j * 3 + 2] = g.nrm[i * 3 + 2]; } }
    const tri = []; for (let t = 0; t < g.idx.length; t += 3) { const a = map[g.idx[t]], b = map[g.idx[t + 1]], c = map[g.idx[t + 2]]; if (a !== b && b !== c && a !== c) tri.push(a, b, c); }
    const idx = Uint16Array.from(tri); if (!idx.length) throw new Error('삼각형이 없어요');
    // 묶음(같은 자리 점들)과 묶음 이웃
    let ext = 0; for (let i = 0; i < n * 3; i++) ext = Math.max(ext, Math.abs(pos[i]));
    const weld = weldGroups(pos, n, ext * 1e-6), { grp, members } = weld, G = members.length, adj = Array.from({ length: G }, () => new Set());
    for (let t = 0; t < idx.length; t += 3) { const a = grp[idx[t]], b = grp[idx[t + 1]], c = grp[idx[t + 2]]; if (a !== b) { adj[a].add(b); adj[b].add(a); } if (b !== c) { adj[b].add(c); adj[c].add(b); } if (a !== c) { adj[a].add(c); adj[c].add(a); } }
    // 점마다 이웃: 이웃 묶음의 대표 점 하나씩(겹친 점들은 늘 같은 값이라 하나면 돼요. 다 넣으면 이음새 쪽만 무겁게 평균돼요)
    const nbOff = new Uint32Array(n + 1); let total = 0; for (let i = 0; i < n; i++) { nbOff[i] = total; total += adj[grp[i]].size; } nbOff[n] = total;
    const nbIdx = new Uint32Array(total); for (let i = 0; i < n; i++) { let w = nbOff[i]; for (const h of adj[grp[i]]) nbIdx[w++] = members[h][0]; }
    let nrm = weldNormals(pos, idx, n, weld);
    // 바깥을 향하게: 파일의 법선이 있으면 그걸 따르고, 없으면 가운데에서 바깥을 보는지로 판단. 뒤집혔으면 삼각형 방향을 바꿔요(squishy.html은 뒷면을 안 그려요)
    let vote = 0;
    if (nrmIn) { for (let i = 0; i < n * 3; i += 3) vote += nrm[i] * nrmIn[i] + nrm[i + 1] * nrmIn[i + 1] + nrm[i + 2] * nrmIn[i + 2]; }
    else { let cx = 0, cy = 0, cz = 0; for (let i = 0; i < n * 3; i += 3) { cx += pos[i]; cy += pos[i + 1]; cz += pos[i + 2]; } cx /= n; cy /= n; cz /= n; for (let i = 0; i < n * 3; i += 3) vote += nrm[i] * (pos[i] - cx) + nrm[i + 1] * (pos[i + 1] - cy) + nrm[i + 2] * (pos[i + 2] - cz); }
    let flipped = false;
    if (vote < 0) { flipped = true; for (let t = 0; t < idx.length; t += 3) { const tmp = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = tmp; } for (let i = 0; i < nrm.length; i++) nrm[i] = -nrm[i]; }
    let area = 0;
    for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2]; area += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; }
    const half = [0, 0, 0, 0]; for (let i = 0; i < n * 3; i++) half[i % 3] = Math.max(half[i % 3], Math.abs(pos[i]));
    for (let i = 0; i < n; i++) half[3] = Math.max(half[3], Math.hypot(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]));
    return { pos, nrm, nrmB: null, posB: null, idx, nbOff, nbIdx, n, area, half, uv, weld: grp, weldN: G, flipped };
  }

  // ---------- 5) 브라우저: 불러오기·사진·WebGL 텍스처 ----------
  const cache = new Map(); // id → { promise, entry }
  const idOf = f => typeof f === 'string' ? f : f && f.model;
  const urlOf = (id, base) => /[\/.]/.test(id) ? id : (base === undefined ? 'models/' : base) + id + '.glb'; // 'potato' → models/potato.glb, 주소를 통째로 적어도 돼요
  function fetchBytes(url) {
    if (typeof fetch === 'function') return fetch(url).then(r => { if (!(r.ok || r.status === 0)) throw new Error(url + ': ' + r.status); return r.arrayBuffer(); }).catch(e => xhrBytes(url).catch(() => { throw e; }));
    return xhrBytes(url);
  }
  const xhrBytes = url => new Promise((ok, no) => { try { const x = new XMLHttpRequest(); x.open('GET', url); x.responseType = 'arraybuffer'; x.onload = () => x.response && (x.status === 200 || x.status === 0) ? ok(x.response) : no(new Error(url + ': ' + x.status)); x.onerror = () => no(new Error(url + ': 못 읽었어요')); x.send(); } catch (e) { no(e); } });
  function decodeImage(im) {
    const blob = new Blob([im.bytes], { type: im.mime || 'image/png' });
    const viaImg = () => new Promise((ok, no) => { const u = URL.createObjectURL(blob), el = new Image(); el.onload = () => { URL.revokeObjectURL(u); ok(el); }; el.onerror = () => { URL.revokeObjectURL(u); no(new Error('모델 사진을 읽지 못했어요(' + (im.mime || '?') + ')')); }; el.src = u; });
    if (typeof createImageBitmap === 'function') return createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).catch(viaImg);
    return viaImg();
  }
  // food: FOODS 항목({ model: 'potato', ... }) 또는 'potato'. 다 되면 food.shape에 { type: 'model', a, b, c }(반지름 비슷한 값)를 넣어 줘요
  // → entry: { id, url, mesh, shape, color(파일의 baseColorFactor 0~1), images: { baseColor, normal, roughness }(ImageBitmap|Image|null), warnings }
  function load(food, opts) {
    const id = idOf(food); if (!id) return Promise.reject(new Error('model 이름이 없어요'));
    let c = cache.get(id);
    if (!c) {
      const url = urlOf(id, opts && opts.base);
      const promise = (async () => {
        const file = unpack(await fetchBytes(url)), ext = new Map(), abs = typeof document !== 'undefined' ? new URL(url, document.baseURI) : null;
        for (const u of externalUris(file.json)) ext.set(u, new Uint8Array(await fetchBytes(abs ? new URL(u, abs).href : u)));
        const geom = geometry(file.json, file.bin, ext), mesh = toMesh(geom), raw = images(file.json, file.bin, ext, geom), imgs = { baseColor: null, normal: null, roughness: null };
        for (const k of Object.keys(imgs)) if (raw[k]) { try { imgs[k] = await decodeImage(raw[k]); } catch (e) { geom.warnings.push(k + ': ' + e.message); } }
        if (!imgs.baseColor) geom.warnings.push('색 사진이 없어요: 셰이더가 uColor(FOODS의 color)만 써요');
        const entry = { id, url, mesh, shape: { type: 'model', a: mesh.half[0], b: mesh.half[1], c: mesh.half[2] }, color: geom.baseColorFactor, images: imgs, warnings: geom.warnings };
        c.entry = entry; return entry;
      })();
      c = { promise, entry: null }; cache.set(id, c);
      promise.catch(() => cache.delete(id)); // 실패하면 다음에 다시 시도할 수 있게
    }
    return c.promise.then(entry => { if (food && typeof food === 'object') food.shape = entry.shape; return entry; });
  }
  const get = f => { const c = cache.get(idOf(f)); return c && c.entry || null; };
  const ready = f => !!get(f);
  const need = f => { const e = get(f); if (!e) throw new Error('모델이 아직 안 불러와졌어요: ' + idOf(f) + ' (먼저 ModelSquishy.load(food)를 기다리세요)'); return e; };
  const mesh = f => need(f).mesh, shape = f => need(f).shape;
  // WebGL 텍스처(gl마다 따로 두고, 연결이 끊기면 비워요). kind: 'baseColor' | 'normal' | 'roughness'. 없으면 null
  const glTex = new WeakMap();
  function texture(gl, f, kind) {
    const e = get(f); if (!e || !gl) return null; kind = kind || 'baseColor'; const im = e.images[kind]; if (!im) return null;
    let m = glTex.get(gl); if (!m) { m = new Map(); glTex.set(gl, m); if (gl.canvas && gl.canvas.addEventListener) gl.canvas.addEventListener('webglcontextlost', () => m.clear()); }
    const key = e.id + '/' + kind; let t = m.get(key); if (t) return t;
    const prev = gl.getParameter(gl.TEXTURE_BINDING_2D); // 만들고 나서 원래 묶여 있던 텍스처로 되돌려요(그리는 쪽이 바인딩한 걸 바꾸지 않게)
    t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); // glTF의 uv (0,0)은 사진의 왼쪽 위 = WebGL이 올린 첫 줄. 뒤집지 않아요
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    const w = im.width || im.naturalWidth, h = im.height || im.naturalHeight, pot = w && h && !(w & (w - 1)) && !(h & (h - 1));
    if (pot) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); }
    else { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); } // WebGL1: 2의 거듭제곱이 아니면 밉맵·반복이 안 돼요(fit.js는 1024로 맞춰요)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.bindTexture(gl.TEXTURE_2D, prev);
    m.set(key, t); return t;
  }
  function dispose(gl) { const m = glTex.get(gl); if (m) { for (const t of m.values()) gl.deleteTexture(t); m.clear(); } }

  return { unpack, externalUris, dataUri, geometry, images, toMesh, weldGroups, weldNormals, load, get, ready, mesh, shape, texture, dispose, MAX_VERTS };
});

// 얇거나 가운데가 빈 부품(구멍 사이를 눌러도 잡히게): 안 보이는 받침 판을 깔아요
import { THREE, KIT } from './kit.js';
for (const t of ['hairclip', 'carabiner']) { const f = KIT[t], keep = Object.assign({}, f);
  KIT[t] = Object.assign((o = {}) => { const g = f(o), [w, d] = g.userData.size, h = 5;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); m.position.set(w / 2, h / 2, d / 2); m.userData.own = m.userData.ownMat = true; g.add(m); return g; }, keep); }

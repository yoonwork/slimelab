/* A route describes its dispatch time, extra orders, capacity rhythm and lane permutation. */
(function (root) {
    'use strict';
    const routes = [
        [44, 1, '222222', 1], [46, 2, '232222', 5], [48, 2, '223232', 1], [46, 2, '322223', 5],
        [50, 3, '232323', 1], [52, 3, '332232', 5], [48, 2, '233232', 1], [52, 3, '323323', 5],
        [54, 3, '332333', 1], [55, 4, '323233', 5], [51, 3, '233323', 1], [54, 3, '343232', 5],
        [56, 4, '332343', 1], [58, 4, '343323', 5], [52, 3, '323343', 1], [55, 4, '343233', 5],
        [57, 4, '334323', 1], [60, 5, '343343', 5], [54, 3, '322343', 1], [57, 4, '343323', 5],
        [59, 5, '334343', 1], [61, 5, '433343', 5], [55, 4, '323343', 1], [58, 4, '343433', 5],
        [61, 5, '434333', 1], [63, 5, '334434', 5], [56, 4, '343233', 1], [59, 5, '433343', 5],
        [62, 5, '344334', 1], [65, 6, '434343', 5], [58, 4, '323323', 1], [61, 5, '433434', 5],
        [64, 6, '344343', 1], [66, 6, '443434', 5], [60, 5, '343433', 1], [63, 5, '434344', 5],
        [65, 6, '344434', 1], [68, 6, '334343', 5], [70, 6, '443434', 1], [72, 6, '444344', 5]
    ];
    const unlock = [['glass',17], ['ice',20], ['sleep',23], ['pair',26], ['rainbow',29], ['switch',35]];
    const GAP = .16;
    const HEARTS = 3; // 12/4 통을 놓치면 하트가 하나씩 줄고, 다 없어지면 끝나요
    function beltSpeed(s,portrait){
        const base=(s.level<=3 ? .032 : .053)*(s.level<=8 ? 1.9 : 1.4); // 12/07 사용자 '속도가 너무 느려': 첫 지역(1~8)만 *1.4→*1.9 (1단계 벨트 22초→16초), 뒤 항로는 그대로(검토: 뒤쪽이 너무 어려워지지 않게) // 12/5 사용자 '컨베이어 너무 느려 아직도': *1.06→*1.4 (벨트 끝까지 1단계 29초→22초)
        return portrait && (s.endless || s.stage>=17) ? base*.88 : base; // 검토: 끝없는 구간(41~)도 세로는 같은 속도
    }
    function create(stage, endless = false) {
        const level = endless ? 9 + (stage - 1) % 32 : stage;
        const [duration, extra, caps] = routes[level - 1];
        const kinds = Math.min(8, 2 + Math.floor(level / 2));
        const lanes = [3, 4, 4, 5, 5, 6, 6, 7][level-1] || [7, 6, 8, 7, 8][(level-9)%5];
        const twist = [...unlock].reverse().find(([, first]) => level >= first)?.[0];
        const queues = Array.from({length: lanes}, () => []);
        let seed = (stage * 2654435761 + (endless ? 97 : 0)) >>> 0;
        const rand = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
        const stream = [];
        let total = 0;
        for (const count of [lanes, extra]) {
            const groups = [];
            for (let i = 0; i < count; i++) {
                const lane = (stage + i) % lanes;
                const base = (lane + stage - 1) % kinds;
                const variety = level < 9 ? 1 : level < 16 ? 2 : 3;
                const rhythm = Number(caps[i % caps.length]);
                const cap = twist === 'pair' ? 4 : 3; // 짝 판은 두 개씩 2종류 = 4개 (12/4 간격 넓혀서 6개는 너무 길어요) // 12/4 사용자: 상자마다 슬라임 3개씩 (예전: 리듬 2~4 + 종류 수)
                void rhythm;
                /* 12/4 사용자 '여러 가지 랜덤으로 포장, 슬라임 제품 많잖아': 상자마다 12가지 통 중 무작위로 섞어 담아요
                   (판마다 늘 같은 무작위 — 다시 해도 같은 주문). 짝 판은 두 개씩 2종류 */
                void base; void variety; void kinds;
                const picks = Array.from({length: cap === 4 ? 2 : cap}, () => Math.floor(rand() * 12));
                const wants = [];
                for (const type of picks) {
                    const same = wants.find(w => w.type === type);
                    if (same) same.count += cap === 4 ? 2 : 1;
                    else wants.push({type, count: cap === 4 ? 2 : 1, filled: 0});
                }
                queues[lane].push({lane, wants, cap, fill:0, contents:[], serial:total,
                    guest:(stage - 1 + total++) % 9});
                const group = [];
                for (const want of wants) {
                    for (let j=0; j<want.count;) {
                        const pair = twist === 'pair' && want.type % 2 === 0;
                        const kind = pair ? 'pair' : twist !== 'pair' && (i+j)%3 === 0 ? twist : '';
                        const qty = pair ? 2 : 1;
                        group.push({type:want.type, qty, kind, p:0, age:0});
                        j += qty;
                    }
                }
                groups.push(group);
            }
            while (groups.some(g => g.length))
                for (const group of groups) if (group.length) stream.push(group.shift());
        }
        stream.forEach((it,id) => it.id=id);
        const initial = level < 4 ? 3 : level < 7 ? 4 : 6;
        const remaining = stream.length-initial;
        const interval = (level <= 8 ? .6 : .75)*Math.min(73/remaining, Math.max(level <= 3 ? 3.3 : 2.25, duration/remaining)); // 12/5 통도 더 자주(1단계 4.9초→3.7초에 하나)
        const items = stream.slice(0,initial);
        const top=Math.max(.62,.06+(initial-1)*GAP); items.forEach((it,i) => it.p=top-i*((top-.06)/(initial-1))); // 검토: 통 사이는 GAP 이상(6개면 위가 .86) // 12/07 벨트가 빨라져서 처음 통들을 위쪽에 둬요(시작하자마자 떨어지지 않게)
        const palette = [...new Set(stream.map(it => it.type))];
        return {palette,nextId:stream.length,stage,endless,duration:interval*(stream.length-initial),level,twist,queues,stream,items,shelf:[],
            interval,top,startDelay:initial>=6 ? 1.6 : .8,speed:beltSpeed({level,stage,endless},false),next:interval,cursor:initial,total,packed:0,
            elapsed:0,peak:0,misses:0,hearts:HEARTS,status:'ready',gates:Array(lanes).fill(0),events:[]};
    }
    /* 12/4 사용자 '계속계속 생겨야지': 벨트에 통이 끊기지 않게, 주문 통이 다 나오면 덤 통(extra)을 계속 보태요.
       덤 통은 모자란 종류 먼저, 아니면 지금 상자들이 원하는 종류. 벨트 끝까지 가도 놓친 걸로 안 쳐요. */
    /* 상자 시간: 한 판 통이 다 한 바퀴 나오는 시간 × 1.2 + 15초 (시뮬: 1.5초에 하나씩 넣으면 40판 모두 통과) */
    const BOXTIME = (s, cap) => cap * s.interval * s.queues.length * 1.2 + 15;
    function remaining(s) {
        const need = new Map();
        for (const q of s.queues) for (const b of q) for (const w of b.wants) need.set(w.type,(need.get(w.type)||0)+w.count-w.filled);
        for (const it of [...s.items,...s.shelf,...s.stream.slice(s.cursor)]) if (need.has(it.type)) need.set(it.type,need.get(it.type)-it.qty);
        return need;
    }
    /* 시간이 반 넘게 지난 상자 중 가장 급한 상자가 원하는데 벨트에 없는 종류 */
    function urgent(s, share = .8) {
        const onBelt = t => s.items.filter(it => it.type === t && !it.held).reduce((n, it) => n + it.qty, 0); // 벨트 위에 이미 있는 것만 (대기 줄은 늦을 수 있어요)
        const boxes = active(s).filter(b => b && b.deadline != null && b.deadline - s.elapsed < s.boxTime * share)
            .sort((a, b) => a.deadline - b.deadline);
        for (const b of boxes) for (const w of b.wants) if (w.count - w.filled > onBelt(w.type)) return w.type;
    }
    function extra(s, hurry) {
        const short = hurry ?? urgent(s) ?? [...remaining(s)].find(([,n]) => n > 0)?.[0];
        const want = s.queues.map(q => q[0]).filter(Boolean).flatMap(b => b.wants.filter(w => w.filled < w.count).map(w => w.type));
        const pool = want.length && s.nextId % 2 ? want : s.palette; // 반은 지금 필요한 종류, 반은 아무 종류
        const type = short ?? pool[(s.nextId * 7 + s.stage) % pool.length];
        const pair = s.twist === 'pair' && type % 2 === 0; // 짝 판에선 짝수 종류는 두 개 묶음으로 (주문 통과 똑같이)
        return {type, qty:pair?2:1, kind:pair?'pair':'', p:0, age:0, id:s.nextId++, extra:short === undefined};
    }
    function topUp(s) {
        while (s.stream.length - s.cursor < 3) s.stream.push(extra(s));
    }
    function fill(s) {
        /* 12/4 사용자 '슬라임도 간격을 두고': 통 사이를 벨트 길이의 GAP 이상 띄워요. 나오는 박자도 그만큼 느리게 */
        const eff = Math.max(s.interval, GAP / beltSpeed(s, true));
        s.duration *= eff / s.interval; s.interval = eff; s.next = eff;
        /* 시작할 때도 벨트 위쪽 빈 곳을 덤 통으로 채워요 */
        const gap = Math.max(GAP, s.speed * s.interval);
        for (let p = s.top || .62; p > .02; p -= gap)
            if (!s.items.some(it => Math.abs(it.p - p) < gap * .6)) { const it = extra(s); it.extra = true; it.p = p; s.items.push(it); }
        topUp(s);
        /* 12/4 사용자 '박스 위에 시간 각각': 상자마다 제한 시간. 상자가 나타난 때부터 세고, 0이 되면 다시 하기 */
        const cap = s.queues[0][0].cap;
        s.starTime = Math.round(s.duration * 1.1 + 5); // 별 세 개 시간 (여러 가지 섞여서 조금 넉넉히)
        s.boxTime = Math.round(BOXTIME(s, cap));
        for (const q of s.queues) if (q[0]) q[0].deadline = s.boxTime;
        return s;
    }
    const active = s => s.queues.map(q => q[0]);
    function wanted(s,it,lane) {
        const box = s.queues[lane]?.[0];
        if (!box || s.elapsed < s.gates[lane]) return;
        const available = box.wants.filter(w => w.count-w.filled >= it.qty);
        return available.find(w => w.type === it.type) ||
            (it.kind === 'rainbow' && available.find(w => exchange(s,it,w.type)));
    }
    const accepts = (s,it,lane) => Boolean(wanted(s,it,lane));
    function exchange(s,it,type) {
        return [...s.items,...s.shelf,...s.stream.slice(s.cursor)].find(other => other !== it && other.type === type && other.qty === 1 && !other.held);
    }
    function drop(s,it,lane) {
        const list = s.items.includes(it) ? s.items : s.shelf;
        if (!['ready','run'].includes(s.status) || !list.includes(it)) return false;
        const b = s.queues[lane]?.[0];
        const want = wanted(s,it,lane);
        if (!want) return false;
        if (want.type !== it.type) exchange(s,it,want.type).type = it.type;
        want.filled += it.qty;
        for (let j=0; j<it.qty; j++) b.contents.push(want.type);
        list.splice(list.indexOf(it),1);
        b.fill += it.qty;
        const full = b.fill === b.cap;
        s.events.push({kind:'pack',it,lane,packedType:want.type,box:{...b,contents:[...b.contents],wants:b.wants.map(w=>({...w}))},full});
        if (full) {
            s.queues[lane].shift();
            s.gates[lane]=s.elapsed+1.35;
            if (s.queues[lane][0]) s.queues[lane][0].deadline = s.gates[lane] + s.boxTime;
            if (++s.packed === s.total) {
                s.status='done';
                const m=(s.misses||0)-(s.missBase||0); s.stars=1+Number(m<=1)+Number(!m && s.elapsed <= s.starTime); // 검토: 앞 구간 놓친 것은 빼고 // ★★ 하트 2개 이상 남김, ★★★ 하나도 안 놓치고 시간 안
            }
        }
        return true;
    }
    function stow(s,it) {
        if (!['ready','run'].includes(s.status) || !s.items.includes(it) || s.shelf.length===4) return false;
        s.items.splice(s.items.indexOf(it),1);
        s.shelf.push(it);
        s.peak=Math.max(s.peak,s.shelf.length);
        s.events.push({kind:'stow',it});
        if (s.shelf.length===4) s.status='lost';
        return true;
    }
    /* 12/4 사용자 '맨 아래 바구니 빼고 컨베이어 끝까지': 벨트 끝까지 간 통은 바구니 대신 기계로 돌아가 곧 다시 나와요.
       지지는 않고, 놓친 횟수(misses)가 별점에만 들어가요. */
    function recycle(s,it) {
        if (!s.items.includes(it)) return false;
        s.items.splice(s.items.indexOf(it),1);
        if (it.extra || !(remaining(s).get(it.type) > 0)) { s.events.push({kind:'gone',it}); return true; } // 덤·필요 없는 통은 그냥 사라짐
        const could = s.queues.some((q,l) => accepts(s,it,l)); // 지금 나와 있는 상자에 넣을 수 있었을 때만 놓친 걸로
        it.p=0; it.age=0;
        s.stream.splice(Math.min(s.stream.length,s.cursor+1),0,it);
        if (!could) { s.events.push({kind:'gone',it}); return true; }
        s.misses=(s.misses||0)+1;
        s.peak=Math.max(s.peak,s.misses);
        s.hearts=Math.max(0,s.hearts-1);
        s.events.push({kind:'miss',it,hearts:s.hearts});
        if (!s.hearts && s.status==='run') { s.status='lost'; s.lostBy='hearts'; s.events.push({kind:'heartout'}); } // 12/4 사용자 '시간이랑 하트': 세 번 놓치면 끝
        return true;
    }
    function step(s,dt) {
        if (s.status!=='run') return;
        s.elapsed+=dt;
        const late = active(s).findIndex(b => b && b.deadline != null && s.elapsed >= b.deadline);
        if (late >= 0) { s.status = 'lost'; s.lostBy='time'; s.events.push({kind:'timeup', lane:late}); return; }
        topUp(s);
        if(s.items.length<2 && s.cursor<s.stream.length) s.next=Math.min(s.next,s.elapsed+.55); // 클로드: 벨트가 비면 바로 다음 슬라임(기다림 없이)
        /* 12/4: 새 통은 앞 통이 조금 내려간 뒤에 나와요(위에서 겹쳐 나오지 않게, 원래 나오는 박자는 그대로) */
        while(s.cursor<s.stream.length && s.elapsed>=s.next && !s.items.some(it=>!it.held && it.p<GAP*.95)) {
            s.items.push(s.stream[s.cursor++]);
            s.next+=s.interval;
        }
        /* 급한 상자(시간 40% 안 남음)가 원하는 통은 차례를 기다리지 않고 빈자리에 바로 (평소엔 박자대로 띄엄띄엄) */
        const idle = !s.items.some(it => !it.held && s.queues.some((q, i) => accepts(s, it, i))); // 검토: 지금 넣을 수 있는 통이 벨트에 하나도 없으면
        const hurry = urgent(s, .4) ?? (idle ? urgent(s, 99) : undefined); // 보이는 상자가 원하는 통을 바로 (간격 GAP은 그대로)
        if(hurry!==undefined && !s.items.some(it=>!it.held && it.p<GAP*.95)) { const it=extra(s, hurry); it.extra=true; s.items.push(it); }
        for(const it of [...s.items]) {
            it.age+=dt;
            if(it.held) continue;
            if(it.returnTime>0){
                it.returnTime=Math.max(0,it.returnTime-dt);
                continue;
            }
            it.p=Math.min(1,it.p+dt*s.speed*(it.kind==='ice'?1.12:1));
            if(it.kind==='switch' && it.p>.48 && !it.switched && !it.held && it.type!==urgent(s,.5)) {
                const other=s.stream.slice(s.cursor).find(next=>next.type!==it.type && next.qty===1);
                if(other) [it.type,other.type]=[other.type,it.type];
                it.switched=true;
            }
            if(it.p===1 && !it.held) recycle(s,it);
            if(s.status!=='run') break;
        }
    }
    const api={create:(stage,endless)=>fill(create(stage,endless)),beltSpeed,active,accepts,drop,stow,recycle,step,unlock,routes};
    root.Parcel=api;
    if(typeof module!=='undefined') module.exports=api;
})(globalThis);

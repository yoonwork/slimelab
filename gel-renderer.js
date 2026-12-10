(function (root) {
  'use strict';

  // The simulation stays on its small physics grid. Only the optical surface is
  // shaded at the display resolution, so increasing clarity does not multiply
  // the JavaScript physics work or repeatedly resample the original gel image.
  const vertexSource = `#version 300 es
    precision highp float;
    const vec2 vertices[3] = vec2[3](vec2(-1., -1.), vec2(3., -1.), vec2(-1., 3.));
    void main() { gl_Position = vec4(vertices[gl_VertexID], 0., 1.); }
  `;
  const fragmentSource = `#version 300 es
    precision highp float;
    precision highp int;
    precision highp sampler2D;
    uniform sampler2D uDepth;
    uniform sampler2D uUV;
    uniform sampler2D uPigment;
    uniform sampler2D uGel;
    uniform ivec2 uGrid;
    uniform ivec2 uGelSize;
    uniform vec2 uResolution;
    uniform vec2 uOffset;
    uniform vec2 uStep;
    uniform float uStrength;
    uniform bool uClear;
    uniform bool uPhoto;
    uniform bool uPutty;
    uniform bool uHasColors;
    uniform bool uPreviewRim;
    uniform int uLayer;
    uniform float uVivid; // 0 = 예전 색, 1 = 맑은 색(흰빛 덜 섞고, 진한 골도 탁하지 않게)
    uniform int uTex;     // 질감: 0 젤리 · 1 버터 · 2 클라우드 · 3 크런치 · 4 글리터 · 5 아이싱
    uniform int uLook;    // 재질: 0 기본 · 1 글로우 인 더 다크 · 2 메탈릭
    uniform bool uEmbed;  // 파츠가 반죽 속에 박히는 질감(표면 막을 파츠 위에 한 겹 덮어요)
    uniform vec2 uTilt;   // 폰을 기울이면 조명이 살짝 움직여서 반사가 미끄러지듯 따라와요
    uniform vec4 uBub;     // 12/10 바풍: 가운데(격자 x,y)·밑동 반지름(칸)·꼭대기 높이(칸). 위에 얹는 것이 아니라 슬라임 그림 자체가 부풀어요(아래 '바풍' 묶음)
    uniform vec4 uBubHole; // 터질 때 찢어지는 구멍: 찌른 자리(x,y)·구멍 반지름(0이면 안 터짐)·w 막이 느슨한 정도(0 팽팽 ~ 1 쭈글)
    uniform float uBubK;   // 부푼 정도(높이에 곱해요: 바람이 빠지면 0으로 내려앉아요)
    uniform vec4 uBubAux;  // 출렁일 때 꼭대기가 쏠린 만큼(x,y: 반지름 단위)·달걀 모양의 긴 쪽 방향(라디안)·터질 때 구겨진 막이 하얗게 번쩍이는 정도
    uniform float uBubT;   // 막이 얇아진 정도(0 두꺼운 그대로 ~ 1 아주 얇음): 높이 부풀수록, 크게 부풀수록 얇아져서 꼭대기가 더 뿌옇고 잔잔해요
    ${root.SlimeOptics?.shader || ''}
    out vec4 result;

    // R32F/RG32F nearest sampling is core WebGL2. Manual interpolation also
    // works on Android GPUs without the optional float-linear extension.
    vec4 linearSample(sampler2D source, vec2 point, ivec2 size) {
      vec2 p = clamp(point, vec2(0.), vec2(size - 1));
      ivec2 a = ivec2(floor(p));
      ivec2 b = min(a + 1, size - 1);
      vec2 f = fract(p);
      return mix(mix(texelFetch(source, a, 0), texelFetch(source, ivec2(b.x, a.y), 0), f.x),
                 mix(texelFetch(source, ivec2(a.x, b.y), 0), texelFetch(source, b, 0), f.x), f.y);
    }
    float heightAt(vec2 p) { return linearSample(uDepth, p, uGrid).r; }
    // Smooth cubic warp: the moving gel pattern bends in curves, not straight-edged steps.
    vec2 cubicUV(vec2 p) {
      vec2 i = floor(p), f = p - i, g = 1. - f;
      vec4 wx = vec4(g.x*g.x*g.x, 3.*f.x*f.x*f.x - 6.*f.x*f.x + 4., -3.*f.x*f.x*f.x + 3.*f.x*f.x + 3.*f.x + 1., f.x*f.x*f.x) / 6.;
      vec4 wy = vec4(g.y*g.y*g.y, 3.*f.y*f.y*f.y - 6.*f.y*f.y + 4., -3.*f.y*f.y*f.y + 3.*f.y*f.y + 3.*f.y + 1., f.y*f.y*f.y) / 6.;
      ivec2 base = ivec2(i) - 1;
      vec2 sum = vec2(0.);
      for (int j = 0; j < 4; j++) {
        vec2 row = vec2(0.);
        for (int k = 0; k < 4; k++) row += texelFetch(uUV, clamp(base + ivec2(k, j), ivec2(0), uGrid - 1), 0).rg * wx[k];
        sum += row * wy[j];
      }
      return sum;
    }
    // Smooth cubic B-spline height with its exact slope: no faceted, blocky highlights
    // when the physics grid is magnified onto a 3x phone screen.
    vec3 heightAndSlope(vec2 p) {
      vec2 i = floor(p), f = p - i, g = 1. - f;
      vec4 wx = vec4(g.x*g.x*g.x, 3.*f.x*f.x*f.x - 6.*f.x*f.x + 4., -3.*f.x*f.x*f.x + 3.*f.x*f.x + 3.*f.x + 1., f.x*f.x*f.x) / 6.;
      vec4 wy = vec4(g.y*g.y*g.y, 3.*f.y*f.y*f.y - 6.*f.y*f.y + 4., -3.*f.y*f.y*f.y + 3.*f.y*f.y + 3.*f.y + 1., f.y*f.y*f.y) / 6.;
      vec4 dx = vec4(-g.x*g.x, 3.*f.x*f.x - 4.*f.x, -3.*f.x*f.x + 2.*f.x + 1., f.x*f.x) * .5;
      vec4 dy = vec4(-g.y*g.y, 3.*f.y*f.y - 4.*f.y, -3.*f.y*f.y + 2.*f.y + 1., f.y*f.y) * .5;
      ivec2 base = ivec2(i) - 1;
      float h = 0., gx = 0., gy = 0.;
      for (int j = 0; j < 4; j++) {
        float row = 0., rowSlope = 0.;
        for (int k = 0; k < 4; k++) {
          float v = texelFetch(uDepth, clamp(base + ivec2(k, j), ivec2(0), uGrid - 1), 0).r;
          row += v * wx[k]; rowSlope += v * dx[k];
        }
        h += row * wy[j]; gx += rowSlope * wy[j]; gy += row * dy[j];
      }
      return vec3(h, gx, gy);
    }

    float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec2 h22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
    float vnz(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y);
    }
    // 방향을 돌려 겹친 잡음 두 겹: 값 잡음 한 겹은 칸이 네모나게 보여서(글로우의 모자이크) 방향을 섞어 둥글게 흘러요(픽셀마다 여러 번 불러서 두 겹까지만)
    float fbm(vec2 q) { return vnz(q) * .667 + vnz(mat2(1.6, 1.2, -1.2, 1.6) * q + vec2(17.3, 9.1)) * .333; }
    // 접힌 주름: 휘어진 띠를 따라 높낮이가 이어져요(둥근 얼룩이 아니라 반죽을 접어 돌린 결). 버터는 크림처럼 굵고 완만하게, 글로우·메탈릭은 잔주름까지
    float foldH(vec2 q, float fx, float fy, float warp) { return .5 + .5 * sin(q.x * fx + q.y * fy + fbm(q * .0105 + 2.) * warp); }
    float butterH(vec2 q) { return foldH(q, .05, .027, 8.) * 7. + fbm(q * .03) * 3.; }
    float wrinkleH(vec2 q) { return foldH(q, .062, .034, 11.) * 4.2 + vnz(mat2(.08, .06, -.06, .08) * q + 5.) * .16; }
    // 클라우드: 크고 작은 몽글몽글 덩어리 세 겹(q는 칸 단위: 몇 mm짜리 덩어리라서, 예전처럼 칸보다 잘면 모래알·석고처럼 보여요)
    float cloudH(vec2 q) { return vnz(q * .03) * .6 + vnz(q * .08 + 7.3) * .3 + vnz(q * .2 + 13.1) * .03; }
    // 아이싱: 짜낸 크림의 줄무늬 능선(반죽을 따라 흐르는 좌표 위에 그려서, 주무르면 같이 휘어요)
    float icingH(vec2 q) { float r = q.x * .15 + q.y * .06 + vnz(q * .028) * 7.; return pow(.5 + .5 * sin(r), 1.5); }
    // 글리터 한 겹: 칸마다 돌린 육각·사각 조각(동그란 점이면 후추나 기포처럼 보였어요). 돌려주는 값: x 조각 안쪽, y 빛을 받은 정도, z 조각마다 다른 밝기
    vec3 flakes(vec2 gq, mat2 J, float s, float cover, float r0, float r1, vec3 L1, vec3 L2, vec2 grad) {
      vec2 gi = floor(gq), gf = fract(gq);
      if (h21(gi + s) < cover) return vec3(0.);
      vec2 oc = .3 + .4 * h22(gi + 11. + s);
      float fr = r0 + r1 * h21(gi + 5. + s), dj = determinant(J);
      // 딱딱한 조각이라 반죽이 늘어나도 같이 늘어나지 않아요: 화면에서 잰 거리로 재요
      vec2 sq = abs(dj) > 1e-8 ? inverse(J) * (gf - oc) * sqrt(abs(dj)) : gf - oc;
      float ang = h21(gi + 23. + s) * 6.2831853;
      float sector = 6.2831853 / (h21(gi + 37. + s) > .3 ? 6. : 4.), sa = atan(sq.y, sq.x) + ang;
      float inside = smoothstep(fr, fr * .84, cos(floor(.5 + sa / sector) * sector - sa) * length(sq));
      float tiltK = .15 + .65 * h21(gi + 41. + s);
      vec3 fn = normalize(vec3(cos(ang) * tiltK, sin(ang) * tiltK, 1.) + vec3(grad * .5, 0.));
      return vec3(inside, pow(max(dot(fn, L1), 0.), 90.) + .8 * pow(max(dot(fn, L2), 0.), 90.), h21(gi + 31. + s));
    }
    // 스튜디오 조명: 왼쪽 위 큰 소프트박스(창문 같은 네모 빛) + 오른쪽 작은 보조 조명 + 천장.
    // 둥근 점 반짝이 대신 네모난 빛이 굴곡 따라 휘어 비쳐서, 사진 속 젖은 슬라임처럼 보여요.
    vec3 keyDir() { return normalize(vec3(-.5 + uTilt.x, -.62 + uTilt.y, .62)); }
    vec3 fillDir() { return normalize(vec3(.6 + uTilt.x, .32 + uTilt.y, .74)); }
    float softbox(vec3 R, vec3 C, vec2 halfSize, float roundness) {
      float w = dot(R, C);
      if (w <= .05) return 0.;
      vec3 t1 = normalize(vec3(-C.y, C.x, 0.)), t2 = cross(C, t1);
      vec2 q = vec2(dot(R, t1), dot(R, t2)) / w;
      vec2 c = clamp(q / halfSize, -1., 1.);
      // 가운데가 가장 밝고 가장자리로 갈수록 은은하게(진짜 조명처럼 납작한 흰 스티커가 되지 않게)
      return (1. - smoothstep(-.035, .045, length(max(abs(q) - halfSize, 0.)) - roundness)) * (1. - .5 * dot(c, c));
    }
    float studio(vec3 R) {
      float room = mix(.12, .5, smoothstep(.5, .98, R.z)); // 위(천장)는 조금 밝고 옆 벽은 어두워서, 잔주름이 젖은 결처럼 보여요
      return room + 14. * softbox(R, keyDir(), vec2(.4, .22), .08) + 5. * softbox(R, fillDir(), vec2(.07, .22), .04);
    }
    // ── 12/10 바풍: 위에 얹는 공이 아니라, 화면의 슬라임 그림 자체가 뒤에서 바람을 넣은 고무판처럼 부풀어요 ──
    // 화면의 한 점이 '부푼 뒤에 슬라임의 어느 자리(bS)'를 보고 있는지 먼저 구하고, 아래 그리기는 전부 그 자리의 무늬·결·색을 그대로 읽어요.
    // 그래서 둘레에 있던 바로 그 소용돌이 줄이 끊기지 않고 밑동을 넘어 꼭대기까지 이어지고(밑동에서 자리도 기울기도 똑같아요), 꼭대기로 갈수록 같은 무늬가 늘어나 커져요.
    // 새 무늬·막·외곽선·떨어진 그림자는 그리지 않아요. 볼록함은 그늘(빛 반대쪽 안쪽 띠·밑동 그늘)과 얇아져 뿌연 꼭대기, 휘어 비친 조명으로만 보여요.
    // 누를수록 커지니까(화면 폭의 대부분까지) 클수록 막이 얇아져서(uBubT) 더 뿌옇고 잔잔해져요.
    vec2 bP, bS, bG, bMicro, bV;   // bV: 돔 안 자리(빛 방향에 고정된 반사광을 그리려고, 밑동 = 길이 1)
    float bDome;                   // 돔 막이 있는 정도(밑동 테두리까지, 구멍·내려앉음이면 0)   // 화면 자리 · 그 자리에 보이는 슬라임 자리 · 부푼 면의 기울기(바깥쪽 +) · 슬라임 결의 잔기울기(재질마다 넣어 줘요)
    float bAct, bRu, bThin, bRel, bBand, bFar, bDim, bArc, bRidge, bWhite, bSkin, bGlow; // 둘레 안인지 · 반지름(밑동 = 1) · 얇아진 정도 · 결이 남은 정도 · 밑동 안쪽 진한 띠 · 밑동 그늘 · 빛 쪽 밑동의 가는 빛 · 밑동 도톰함(칸) · 구겨져 하얀 정도 · 내려앉은 껍질 · 빛 반대쪽 안쪽에 비쳐 든 빛
    // 고무판이 늘어난 만큼: 화면 반지름 u(밑동 = 1)에 보이는 슬라임 자리의 반지름(index.html의 bubGeo와 같은 식).
    // 밑동에서 값 1+pull·기울기 1로 안팎이 매끈하게 만나고(이음매 없음), 가운데는 a배로 당겨 읽어서 무늬가 커 보이고, 밑동 바깥(1~1.6)은 pull만큼 끌려와 있어요
    float bubMap(float u, float a, float pull) {
      if (u >= 1.6) return u;
      if (u >= 1.) { float t = (u - 1.) / .6; return u + pull * (1. - t * t * (3. - 2. * t)); }
      float u2 = u * u;
      return u * (a + (2. - 2. * a + 2.5 * pull) * u2 + (a - 1. - 1.5 * pull) * u2 * u2);
    }
    // 바람 빠진 막의 주름 높이(0~1): 잡음이 가운데 값을 지나는 줄만 가늘게 솟아요. 밑동 둘레에 몰려 있고(가운데는 매끈), 군데군데만 잡혀요.
    // 부푼 채 느슨해질 때는 둘레의 잔 바퀴살 주름(방향 따라 촘촘히 변하고 반지름 따라 길게), 내려앉으면(fine) 구겨진 비닐 같은 잔 구김이 더해져요
    float bubWrinkle(vec2 q, float Re, float seed, float fine) {
      float rr = length(q); vec2 d = rr > 1e-3 ? q / rr : vec2(0., -1.); float u = rr / Re;
      float band = mix(smoothstep(.55, .9, u) * (1. - smoothstep(1.02, 1.18, u)), smoothstep(.85, .95, u) * (1. - smoothstep(1.03, 1.12, u)), fine);   // 내려앉은 뒤에는 밑동 고리에만(넓은 도마뱀 무늬 X)
      if (band <= 0.) return 0.;
      float a = 1. - abs(2. * vnz(d * 9. + u * vec2(.6, .35) + seed) - 1.), c = 1. - abs(2. * vnz(mat2(.8, .6, -.6, .8) * q * .31 + 7.3) - 1.);
      a *= a; c *= c;
      return (a * a * 1.2 + c * c * .75 * fine * min(1., 70. / Re)) * band * (.25 + .75 * smoothstep(.3, .7, vnz(d * 2.1 + seed * 3.)));
    }
    void bubSetup(vec2 p) {
      bP = p; bS = p; bG = vec2(0.); bMicro = vec2(0.); bV = vec2(0.); bDome = 0.;
      bAct = 0.; bRu = 9.; bThin = 0.; bRel = 1.; bBand = 0.; bFar = 0.; bDim = 0.; bArc = 0.; bRidge = 0.; bWhite = 0.; bSkin = 0.; bGlow = 0.;
      float R = uBub.z, H = uBub.w * uBubK, wr = uBubHole.w;
      if (R <= 1. || (H <= .02 && wr <= .004)) return;
      vec2 q = p - uBub.xy; float rr = length(q);
      if (rr > R * 1.95 + 2.) return;               // 바풍 둘레 밖은 아무것도 안 해요(폰 GPU)
      bAct = 1.;
      float hr = clamp(H / R, 0., 1.), hrk = smoothstep(0., .85, hr);
      vec2 dir0 = rr > 1e-3 ? q / rr : vec2(0., -1.);
      // 밑동은 컴퍼스로 그린 원이 아니라 살짝 달걀 모양(uBubAux.z 방향으로 길쭉)에 두어 군데 울퉁불퉁해요
      float ca = cos(uBubAux.z), sa = sin(uBubAux.z), c1 = dir0.x * ca + dir0.y * sa;
      float Re = R * (1. + .055 * (2. * c1 * c1 - 1.) + .028 * (4. * c1 * c1 * c1 - 3. * c1) + (.1 + .08 * wr) * (vnz(dir0 * 1.7 + uBub.xy * .021) - .5) + .055 * (vnz(dir0 * 4.1 + uBub.yx * .017) - .5));  // 바람이 빠지면 더 울퉁불퉁
      float u0 = rr / Re, w0 = max(0., 1. - u0 * u0);
      // 출렁임: 꼭대기만 한쪽으로 쏠려요(밑동은 제자리). 쏠린 쪽 옆벽은 가파르고 반대쪽은 완만해져서 비친 조명도 같이 미끄러져요
      vec2 qe = q - uBubAux.xy * (R * w0 * w0);
      float re = length(qe); vec2 dir = re > 1e-3 ? qe / re : dir0;
      float u = re / Re; bRu = u;
      if (u >= 1.6) { bAct = 0.; return; }           // 여기부터 밖은 아무것도 달라지지 않아요(폰 GPU)
      float side = dot(dir0, -normalize(keyDir().xy));  // +1 빛 반대쪽(오른쪽 아래) ~ -1 빛 쪽(왼쪽 위)
      bool lying = H <= .02;                             // 다 내려앉아 껍질만 남았어요
      // 찢어진 구멍(들쭉날쭉): 안쪽은 막이 걷혀서 부풀지 않은 슬라임 면이 그대로 보여요
      bool inHole = false; float xh = 1e3; vec2 hn = vec2(1., 0.);
      if (uBubHole.z > 0.) {
        vec2 hq = p - uBubHole.xy; float hd = length(hq); hn = hd > 1e-3 ? hq / hd : vec2(1., 0.);
        xh = hd - uBubHole.z * (1. + (vnz(hn * 2.3 + 11.) - .5) * .5 + (vnz(hn * 7. + 5.) - .5) * .22);
        inHole = xh < 0.;
      }
      float foot = 1. - smoothstep(.96, 1.2, u);
      vec2 g = vec2(0.);
      if (!lying) {
        float a = 1. / (1. + .3 * hr), pull = .12 * hr;   // 12/10 진짜 영상 46개: 얇은 막은 뒤를 거의 확대하지 않아요(렌즈처럼 휘지 않게)
        if (inHole && u < 1.) bS = uBub.xy + dir * (Re * u * (1. + pull * u * u * u * u));  // 걷힌 자리는 평평(둘레와는 그대로 이어져요)
        else {
          bS = uBub.xy + dir * (Re * bubMap(u, a, pull));
          if (!inHole) {   // 막이 걷힌 자리는(밑동 밖까지 찢어져 나간 곳도) 자락 기울기·띠·그늘이 같이 걷혀요(터지는 동안 밑동에 동그란 금이 보이던 것)
          // 단면 기울기: 가운데는 완만한 둥근 꼭대기, 밑동 바로 안쪽(0.87)이 가장 가파르고, 밖으로는 짧은 자락이 되어 스르르 슬라임 면이 돼요(1.2쯤). 한 식이라 어디에도 꺾인 금이 없어요
          float x = u / .87, x2 = x * x, x4 = x2 * x2;
          g = (dir + dir0 * (4. * u0 * w0 * dot(uBubAux.xy, dir))) * (1.4 * hr * x * exp((1. - x4 * x4 * x4) * .0833));
          // 밑동에 밀려 모인 슬라임: 군데군데만 도톰하게 접혀요(한 바퀴 고른 둑이 되지 않게)
          float knot = smoothstep(.4, .75, vnz(dir0 * 2.6 + uBub.xy * .017 + 9.)), xr = (u - 1.06) / .085, er = exp(-xr * xr), Ar = .042 * hrk * (.05 + knot);
          g += dir * (Ar * 23.5 * xr * er);
          bRidge = Ar * er * R;
          { float xr2 = (u - .99) / .075, ring = exp(-xr2 * xr2) * hrk;   // 밑동에 모인 두꺼운 슬라임은 살짝 쭈글쭈글해요(풍선껌 밑동처럼)
            if (ring > .02) { vec2 l2 = normalize(keyDir().xy); float sd = uBub.x * .013 + uBub.y * .007;
              g += l2 * ((bubWrinkle(q, Re, sd, 0.) - bubWrinkle(q + l2 * 1.2, Re, sd, 0.)) * .55 * ring); } }
          float far = smoothstep(-.45, .85, side), lit = smoothstep(.25, 1., -side); bFar = far;
          bV = dir * u; bDome = hrk * (1. - smoothstep(1., 1.04, u));
          if (u < 1.) {
            bThin = (uClear ? hrk : uBubT) * (1. - smoothstep(.6, 1., u)) * (1. - .5 * wr);   // 부푼 막은 고르게 얇고, 밑동 가까이에서만 두꺼운 그대로(매끈하게 0이 돼요). 맑은 슬라임은 커져도 무늬가 그대로 비쳐야 해요(12/10 사용자: 11:50 모습이 맞음, 하얀 공 X)
            bRel = 1. - (uClear ? .5 : .6) * bThin;
            // 얇은 막으로 들어온 빛이 빛 반대쪽 안벽에 은은하게 맺혀요(속이 빈 돔이라는 단서. 띠 바로 안쪽)
            float xg = (u - .62) / .2; bGlow = exp(-xg * xg) * far * uBubT * hrk;
          }
          // 밑동 안쪽 띠: 옆벽을 비스듬히 봐서 진해요. 빛 반대쪽은 넓고 진하게, 빛 쪽은 좁고 옅게(한 바퀴 고른 테가 아니에요)
          float big = smoothstep(70., 150., R);   // 큰 바풍은 띠·그늘이 반지름만큼 넓어지면 바닥에 드리운 그림자처럼 보여서, 좁고 옅게
          float wb = mix(.085, .15, far) * (1. - .32 * big), xb = (u - .88 + .03 * far) / wb, xc = (u - 1.05) / (.085 * (1. - .4 * big)), xa = (u - .95 - .02 * (knot - .5)) / .07;
          if (uClear) { float xb0 = (u - .9) / .1; bBand = exp(-xb0 * xb0) * hrk * (1. + .25 * big) * (.42 + .4 * smoothstep(-.3, .9, side)); }   // 밑동은 슬라임이 두껍게 모인 자리라 조금 더 진해요   // 맑은 슬라임: 옅은 띠(11:50 그대로)
          else bBand = exp(-xb * xb) * hrk * (1. - .2 * big) * mix(.34, .74, far) * (.8 + .4 * vnz(dir0 * 2.3 + uBub.yx * .013 + 3.));
          if (uClear) { float xc0 = (u - 1.04) / .07; bDim = exp(-xc0 * xc0) * .045 * (1. - .5 * big) * hrk * smoothstep(-.1, .9, side); }
          else bDim = exp(-xc * xc) * .11 * (1. - .6 * big) * hrk * far * far;                              // 밑동에 딱 붙은 그늘(빛 반대쪽만, 반지름의 0.1 남짓. 떨어진 그림자는 없어요)
          if (lit > 0. && (uPhoto ? uLayer == 0 : uLayer == 1)) {   // 빛 쪽 호는 맨 위 층에서만, 빛 쪽에서만 계산해요
          float an = vnz(dir0 * 3.3 + uBub.xy * .019 + 21.);
          bArc = (exp(-xa * xa) * smoothstep(.25, .7, an) * (.45 + .55 * vnz(dir0 * 9. + 5.)) + exp(-xb * xb) * .25) * hrk * lit; // 빛 쪽: 옆벽이 환하고, 밑동을 따라 군데군데 가는 빛(고른 선이 아니에요)
          }
          }
        }
      }
      float lump = (uBubAux.w > 0. || uBubHole.z > 0. || wr > .004) ? vnz(dir0 * 3.1 + uBub.xy * .023 + 31.) : .5;   // 둘레를 따라 두어 군데 뭉친 자리(터지거나 느슨해질 때만 써요)
      // 터질 때: 달아나는 막 끝은 말려서 도톰하고, 구겨진 막이 잠깐 하얗게 번쩍여요. 다 달아나면 밑동 고리에 모여요
      if (uBubAux.w > 0. || uBubHole.z > 0.) {
        float fold = 1. - abs(2. * vnz(p * .33 + 3.) - 1.), crum = .25 + .75 * fold * fold;  // 구겨진 막의 접힌 금만 더 하얘요
        if (uBubHole.z > 0. && !inHole && !lying && u < 1.1) {
          float w = 1.2 + .03 * R, e = exp(-(xh - w) * (xh - w) / (w * w));   // 달아나는 구멍 테두리는 밝고 도톰해요(반지름의 3% 남짓)
          g += hn * ((xh - w) / w * e * 1.2);
          float tear = smoothstep(.72, .92, vnz(hn * 15. + 3.)) * exp(-max(xh - w, 0.) / (.09 * R)) * step(0., xh);   // 테두리 앞쪽으로 짧게 뻗는 찢김 선 몇 가닥
          float ev = vnz(hn * 5.3 + 17.); bWhite = uBubAux.w * tear * .8 + uBubAux.w * (exp(-xh / (.26 * R)) * crum * 1.1 * (.45 + .55 * smoothstep(.2, .6, lump)) + e * (.25 + .75 * ev * ev)) * (1. - smoothstep(.96, 1.1, u));   // 말린 막 끝은 군데군데만 반짝(고른 흰 선이 아니에요)
        } else { float ring = (u - .9 - .08 * lump) / .07; bWhite = uBubAux.w * exp(-ring * ring) * .7 * crum * smoothstep(.25, .6, lump); }
      }
      // 바람이 빠져 느슨해진 막: 둘레부터 바퀴살 주름이 잡히고, 내려앉으면 구겨진 비닐 같은 껍질과 고리 자국이 남았다가 펴져요
      if (wr > .004) {
        float amp = wr * foot * ((lying || (inHole && u < 1.)) ? 1. : max(smoothstep(.95 - 1.3 * wr, 1. - .8 * wr, u), uBubHole.z > 0. ? exp(-max(xh, 0.) / (.3 * R)) : 0.));  // 터지는 중에는 달아나는 막 끝 가까이도 구겨져요
        if (amp > .003) { // 주름은 빛 쪽으로 한 칸 옆과의 높이 차이만 봐요(빛 받는 쪽은 가는 흰 줄, 반대쪽은 그늘)
          vec2 l2 = normalize(keyDir().xy); float sd = uBub.x * .013 + uBub.y * .007, fine = (lying || inHole) ? 1. : 1. - smoothstep(.05, .3, hr);
          g += l2 * ((bubWrinkle(q, Re, sd, fine) - bubWrinkle(q + l2 * 1.2, Re, sd, fine)) * (uClear ? 1.5 : 1.) * amp);
          bSkin = amp;
          bool opqS = uTex == 1 || uTex == 2 || uTex == 3 || uTex == 5 || uPutty;
          if ((lying || inHole) && !opqS && R <= 100.) for (int i = 0; i < 3; i++) { // 껍질 밑에 갇힌 작은 공기 물집 몇 개: 하나씩 꺼져요
            float fi = float(i), on = smoothstep(.26 + .17 * fi, .36 + .17 * fi, wr);
            vec2 bc = (h22(uBub.xy * .37 + fi * 7.1) - .5) * 1.25, bq = q / R - bc; float rb = (.07 + .045 * h21(uBub.xy + fi * 3.3)) * min(1., 62. / R), ub = length(bq) / rb;   // 큰 바풍이어도 물집은 작아요
            if (on > 0. && ub < 1.6) { vec2 bn = normalize(bq + 1e-4); float t = ub / .8, t2 = t * t, t4 = t2 * t2; g += bn * (.35 * on * t * exp((1. - t4 * t4) * .125)); bWhite += on * .12 * exp(-(ub - .92) * (ub - .92) / .02) * smoothstep(-.6, .4, dot(bn, l2)); } // 물집 둘레는 빛 쪽이 가늘게 반짝
          }
        }
        if (lying && wr > .02) {   // 터진 자리에 남는 별 모양 구김(가는 팔 대여섯 개): 껍질보다 빨리 녹아요
          vec2 sq = p - uBubHole.xy; float sdd = length(sq);
          if (sdd < .24 * R) { float na = .8 + .3 * h21(uBubHole.xy), ka = atan(sq.y, sq.x + 1e-5) * na + (vnz(vec2(sdd * .06, 3.)) - .5) * .7 + h21(uBubHole.xy);   // 갈래 5~8개(바풍마다 달라요), 살짝 굽게
            float arc = abs(fract(ka) - .5) * 6.2832 / na * sdd, arm = exp(-arc * arc / .9) * (1. - smoothstep(.06, .1 + .15 * h21(vec2(floor(ka), 3.)), sdd / R));   // 갈래마다 길이가 달라요
            bWhite += arm * wr * wr * .35; g += normalize(keyDir().xy) * arm * .6 * wr; }   // 흰 선보다 구김(빛·그늘)으로
          float xr3 = (u - 1. - .05 * (lump - .5)) / .05; bWhite += exp(-xr3 * xr3) * wr * wr * .5 * (.5 + .5 * lump); }   // 밑동이 있던 자리의 들쭉날쭉한 고리 자국(하얗게, 금방 녹아요)
        float xi = (u - 1. - .05 * (lump - .5)) * R / (.09 * min(R, 110.)), low = (lying || inHole) ? 1. : 1. - smoothstep(.05, .3, hr);
        g += dir * (wr * low * (uClear ? 1. : .55) * min(1., 85. / R) * (.3 + 1.4 * lump) * xi * exp(-xi * xi));   // 다 내려앉으면 밑동이 있던 자리에 고리 자국이 남아요(울퉁불퉁, 부푼 동안에는 없어요)
      }
      { vec2 ed = min(p, vec2(uGrid - 1) - p); bS = p + (bS - p) * smoothstep(0., 60., min(ed.x, ed.y)); }   // 화면 끝 가까이에서는 자리 옮김이 스르르 0이 돼요(큰 바풍이 화면 밖 무늬를 끌어오지 않게. index.html bubGeo.fwd와 같은 식)
      bS = vec2(uGrid - 1) - abs(vec2(uGrid - 1) - abs(bS));   // 화면 가장자리 밖을 읽게 되면 거울처럼 되돌려 읽어요(끝 줄이 길게 늘어져 보이지 않게)
      bG = g;
    }
    // 바풍에 비친 조명: 얇은 막이라 창문 빛이 번져서 부드럽게 맺혀요(유리구슬처럼 또렷한 네모가 아니에요)
    float bubBox(vec3 R, vec3 C, vec2 halfSize, float blur) {
      float w = dot(R, C);
      if (w <= .05) return 0.;
      vec3 t1 = normalize(vec3(-C.y, C.x, 0.)), t2 = cross(C, t1);
      vec2 q = vec2(dot(R, t1), dot(R, t2)) / w, cc = clamp(q / halfSize, -1., 1.);
      return (1. - smoothstep(0., blur, length(max(abs(q) - halfSize, 0.)))) * (1. - .3 * dot(cc, cc));
    }
    // 층마다 다 그린 뒤: 볼록한 면의 그늘·얇은 꼭대기의 뿌연 빛·비친 조명을 그 슬라임 색 위에 입혀요(어떤 질감이든 같은 방식)
    void bubPost() {
      if (bAct < .5) return;
      vec3 c = result.rgb; float a = result.a;       // 미리 곱한 알파
      bool top = uPhoto ? uLayer == 0 : uLayer == 1;  // 빛·뿌연 막은 맨 위 층에 한 번만
      float opq = (uTex == 1 || uTex == 2 || uTex == 3 || uTex == 5 || uPutty) ? 1. : (uClear ? 0. : .6);
      vec3 L = keyDir(), Nd = normalize(vec3(bG, 1.));
      // 볼록한 면의 그늘: 빛(왼쪽 위)을 받는 쪽은 살짝 밝게, 등진 쪽은 어둡게. 자락까지 이어지니까 테두리 선 없이 볼록해 보여요
      float wl = dot(Nd, L) - L.z;
      if (wl < 0.) wl *= 1. - mix(.55, .88, smoothstep(70., 150., uBub.z)) * smoothstep(.97, 1.12, bRu);   // 밑동 밖 자락의 그늘은 옅게(바닥에 떨어진 그림자처럼 보이지 않게)
      wl *= 1. + (uClear ? .8 : 1.6) * (1. - smoothstep(0., .6, uBub.w * uBubK / max(uBub.z, 1.)));   // 아직 낮은 베개일 때는 기울기가 작아서, 그늘을 더 세게 줘야 솟은 게 보여요
      float bandO = bBand * mix(.3, 1., bFar);   // 색·불투명 슬라임은 빛 쪽 띠를 훨씬 옅게(한 바퀴 두른 테두리로 보이지 않게)
      float dkO = opq * (max(0., -wl) * (opq > .9 ? .7 : .42) + bandO * (opq > .9 ? .5 : .26));   // 되직한 반죽은 덩어리처럼 그늘져요: 회색을 덮지 않고 그 반죽의 더 진한 색으로(사진 속 접힌 골처럼)
      if (opq > .9) dkO *= mix(.25, 1., smoothstep(.85, .98, bRu));   // 되직한 반죽도 돔 안쪽은 어둡게 하지 않아요(움푹한 그릇처럼 보이지 않게)
      c *= clamp(1. + wl * (wl < 0. ? (uClear ? .13 : .16) * (1. - opq) : (uClear ? .2 : mix(.22, .42, opq))), .66, 1.2);   // 얇은 막은 공처럼 넓게 어두워지지 않아요(그늘은 밑동 띠가 맡아요)
      float amt = clamp((uClear ? min(bBand * .35, .22) : bandO * .6) * (1. - .75 * opq) + dkO * 1.5, 0., .8);
      if (uClear) c = mix(c, c * c / max(a, 1e-3) * .95, amt);
      else { float mx = max(max(c.r, c.g), max(c.b, 1e-3)); c = mix(c, c * sqrt(c / mx) * (opq > .9 ? .85 : .8), amt * smoothstep(.12, .5, dot(c, vec3(.3, .6, .1)) / max(a, 1e-3))); }   // 색·불투명: 회색 때가 아니라 그 슬라임의 더 진한 색(버터는 진한 노랑주황), 이미 어두운 골은 더 어둡게 하지 않아요   // 밑동 띠는 회색이 아니라 그 슬라임의 더 진한 색으로
      c *= 1. - bDim - dkO * (uClear ? .35 : .1) - (uClear ? 0. : bBand * .16 * (1. - opq));
      if (top) {
        // 얇은 꼭대기: 빛이 비쳐서 뿌옇게 연해요(맑은 슬라임은 살짝 젖빛으로, 색 슬라임은 색이 빠지고, 버터처럼 되직한 건 거의 그대로). 클수록 더 연해요
        float hz = bThin * (uClear ? .045 : (opq > .9 ? (uTex == 1 ? .13 : .2) : .42)) + bGlow * (uClear ? 0. : .12) * (1. - opq) + bSkin * .12 * (1. - smoothstep(.8, 1.08, bRu));
        c = c * (1. - hz) + mix(vec3(.965, .98, 1.), vec3(1.), opq) * hz; a = a * (1. - hz) + hz;
        // ── 12/10 진짜 바풍 영상 46개를 보고: 막이 '자기 표면'을 가져요 ──
        // 꼭대기는 거의 무색(뒤가 비치고 채도 절반 + 옅은 흰 베일), 밑동만 그 슬라임의 진한 본색 밧줄(투명이면 하얀 구김 테), 가는 밝은 윤곽선, 빛 쪽 어깨의 초승달 반사·작은 반사점·넓고 흐린 광택.
        // 바닥 사진의 하얀 소용돌이 반사는 돔 안에서 많이 줄여요(그래야 돔이 돔으로 보여요). 처음엔 뿌옇다가 커지며 맑아져요
        if (bDome > .002) {
          vec3 c0 = c / max(a, 1e-3);   // 바꾸기 전 원래 색
          vec3 cb = c0; float lum = dot(cb, vec3(.3, .59, .11)), mxc = max(max(cb.r, cb.g), max(cb.b, 1e-3)), sat = mxc - min(min(cb.r, cb.g), cb.b);
          float colr = uClear ? smoothstep(.05, .16, sat) : 1.;                 // 색이 있는 슬라임인지(무색 투명 슬라임은 0)
          float M = bDome * (1. - smoothstep(.96, 1., bRu)), M2 = bDome * (1. - smoothstep(.82, 1., bRu));   // 막 안쪽(밑동 테두리 전까지) · 넓고 부드러운 가장자리
          float late = smoothstep(.15, .4, uBubT);                               // 선·밧줄은 조금 커진 뒤에 나타나요(낮은 베개 때부터 선이 보이면 스티커 같아요)
          float tk = .07 + .93 * smoothstep(.55, .97, bRu);                      // 막 두께: 꼭대기 얇고 밑동 두꺼움
          float matK = opq > .9 ? .45 : (uClear ? 1. : .8);
          // 1) 바닥 반사(하얀 소용돌이) 줄이기
          float hiL = .72; if (lum > hiL) cb *= mix(1., (hiL + (lum - hiL) * .35) / lum, .4 * M);
          lum = dot(cb, vec3(.3, .59, .11));
          // 4) 두께에 따라 색이 빠지고 옅은 흰 베일(문턱 근처에서 빠르게)
          vec3 filmC = mix(cb, vec3(1.), uClear ? mix(.1, .3, colr) : .35); filmC = mix(vec3(dot(filmC, vec3(.3, .59, .11))), filmC, .55) * 1.06;   // 회색이 아니라 흰 쪽으로 빠져요(젖빛 회색 공 X), 꼭대기가 바깥보다 어둡지 않게
          cb = mix(cb, mix(filmC, cb, smoothstep(.55, .75, tk)), M * matK);
          // 8) 처음 0.3초쯤은 뿌연 우윳빛(그 슬라임 색)이다가 커지면서 맑아져요
          float haze = (1. - smoothstep(.06, .3, uBubT)) * .55;
          cb = mix(cb, mix(c0, vec3(1.), .3), haze * M2);
          // 5) 밑동: 진한 본색 밧줄(윗선은 물결), 무색 투명이면 하얗게 구겨진 테
          vec2 dv = normalize(bV + 1e-4);
          float ue = .935 + .04 * (vnz(dv * 2.3 + uBub.xy * .02) - .5) + .02 * (vnz(dv * 6.1 + 5.) - .5);
          float rope = smoothstep(ue - .012, ue + .012, bRu) * (1. - smoothstep(.985, 1., bRu)) * bDome * late;   // 실루엣 안쪽에만(바깥 네온 테 X)
          vec3 ropeC = clamp(mix(vec3(lum), c0, 1.2) * .82, 0., 1.);   // 빛이 아니라 진한 반죽 색
          float crin = .55 + .45 * smoothstep(.3, .7, vnz(bP * .9 + 2.));
          cb = mix(cb, mix(mix(cb, vec3(1.), .5 * crin), ropeC, colr), rope * (colr > .5 ? .85 : .55));
          // 2) 가는 밝은 윤곽선 + (색 슬라임이면) 바로 안쪽 본색 선
          float lw = max(.012, 1.1 / max(uBub.z, 1.)), xl = (bRu - .965) / lw, xi2 = (bRu - .945) / (lw * .7);
          float rimL = exp(-xl * xl) * step(bRu, 1.) * bDome * late * (.72 + .28 * bFar) * (.8 + .2 * vnz(dv * 7. + 9.));
          cb = mix(cb, mix(vec3(lum), c0, .4) * .8, exp(-xi2 * xi2) * bDome * late * colr * .6);
          cb = mix(cb, vec3(1.), rimL * mix(.75, .5, step(.9, opq)));
          // 3) 돔 전용 반사광(화면의 빛 방향에 고정: 돔이 기울면 미끄러져요)
          vec2 l2 = normalize(keyDir().xy), pp = vec2(-l2.y, l2.x);
          float big = smoothstep(60., 150., uBub.z), cw = .028 * (1. + big);
          float xcr = (bRu - .86) / cw, cres = exp(-xcr * xcr) * smoothstep(.5, .82, dot(dv, l2)) * .95;
          vec2 jl = uBubAux.xy * .3, d1 = bV - (l2 * .5 + pp * .12 + (h22(uBub.xy * .1 + 1.) - .5) * .12 - jl), d2 = bV - (l2 * .32 - pp * .17 + (h22(uBub.xy * .1 + 2.) - .5) * .12 - jl), d3 = bV - (l2 * .08 + pp * .06 + (h22(uBub.xy * .1 + 3.) - .5) * .12 - jl);   // 바풍마다 조금씩 다른 자리, 출렁이면 같이
          float dots = exp(-pow(length(d1) / .045, 4.)) * .9 + exp(-pow(length(d2) / .03, 4.)) * .8 + exp(-pow(length(d3) / .022, 4.)) * .25;
          float sheen = .12 * smoothstep(-.15, .65, dot(bV, l2)) * (1. - smoothstep(.8, .95, bRu));
          float spk = clamp((cres + dots) * (1. - smoothstep(.93, .98, bRu)) + sheen, 0., 1.) * bDome * mix(1., .7, step(.9, opq)) * smoothstep(.15, .45, uBubT + .3 * clamp(uBub.w * uBubK / max(uBub.z, 1.), 0., 1.));
          cb = mix(cb, vec3(1.), spk);
          c = cb * a;
        }
        // 조명(창문 같은 네모 빛)이 볼록한 면에 휘어 비쳐요: 빛 쪽에 크고 부드러운 것 하나, 반대쪽에 흐린 것 하나, 빛 쪽 밑동을 따라 가는 호. 출렁이면 같이 미끄러져요
        vec2 sp = (bP / vec2(uGrid) - .5) * vec2(float(uGrid.x) / float(uGrid.y), 1.);
        vec3 V = normalize(vec3(-sp * .5, 1.2)), Rr = reflect(-V, normalize(vec3(bG + bMicro * (.5 * bRel * bRel), 1.)));
        float hrP = smoothstep(.3, .8, clamp(uBub.w * uBubK / max(uBub.z, 1.), 0., 1.));   // 아직 낮을 때는 비친 조명이 넓게 번져요(또렷한 흰 덩어리가 되지 않게)
        float wet = uCraftWet * (uTex == 2 ? .3 : 1.) * mix(.55, 1., hrP), blur = mix(.1, .3, opq) + .22 * (1. - hrP);
        float s = (bubBox(Rr, L, vec2(.3, .16), blur) * .35 + bubBox(Rr, fillDir(), vec2(.08, .2), blur) * (uClear ? .24 : .26)) * (1. - smoothstep(.88, 1.04, bRu)) * mix(1., .45, opq) * wet;
        s = clamp(s + bArc * (uClear ? .5 : .08) * wet * (1. - .8 * opq) + bWhite * mix(1., .6, opq), 0., .95);   // 가는 빛은 맑은 슬라임에서만 또렷해요
        c = c * (1. - s) + s; a = a * (1. - s) + s;
      }
      result = vec4(c, a);
    }
    void slimeMain() {
      // Uploaded rows are in Canvas top-to-bottom order. Flip only the screen
      // coordinate, never the uploaded arrays, to keep touches and charms aligned.
      vec2 p = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y) * vec2(uGrid) / uResolution - .5;
      p = clamp(p, vec2(0.), vec2(uGrid - 1));
      // 12/10 바풍: 부푼 뒤에 이 점이 슬라임의 어느 자리를 보는지(bS) 구해서, 아래는 전부 그 자리의 무늬·결·색으로 그려요
      if (uPhoto && uLayer == 1) { result = vec4(0.); return; }   // 사진 재질의 층 1은 비어 있어요(아래에서 하던 일을 먼저)
      bubSetup(p);
      p = bS;
      vec3 hs = heightAndSlope(p);
      hs *= bRel;       // 팽팽하게 늘어난 막은 눌린 자국·주름이 펴져요
      hs.x -= bRidge;   // 밑동에 밀려 도톰해진 테(두꺼운 자리)
      float d = hs.x;
      vec2 gradient = hs.yz;
      float inverseNormal = inversesqrt(dot(gradient, gradient) + 1.);
      float reflected = max(0., dot(-gradient, vec2(.24, .3)) + .924) * inverseNormal;
      float slope = length(gradient);
      vec2 refracted = clamp(p + gradient * 6., vec2(0.), vec2(uGrid - 1));
      vec3 pigment = texture(uPigment, (refracted + .5) / vec2(uGrid)).rgb;
      if(uPhoto){
        if(uLayer==1){result=vec4(0.);return;}
        vec2 uv=(clamp(cubicUV(refracted),vec2(0.),vec2(uGrid-1))+.5)/vec2(uGrid),e=1./vec2(uGrid);
        pigment=texture(uPigment,uv).rgb;
        vec3 lw=vec3(.3,.55,.15);
        vec3 nR=texture(uPigment,uv+vec2(e.x,0.)).rgb,nL=texture(uPigment,uv-vec2(e.x,0.)).rgb,nD=texture(uPigment,uv+vec2(0.,e.y)).rgb,nU=texture(uPigment,uv-vec2(0.,e.y)).rgb;
        vec2 fold=vec2(dot(nR-nL,lw),dot(nD-nU,lw));
        // 젤 사진은 폰 화면에서 몇 배로 늘어나 흐려 보여요: 이미 읽은 옆 칸 네 개로 결 가장자리만 또렷하게(추가로 읽는 것 없음)
        vec3 near4=(nR+nL+nD+nU)*.25;
        pigment=clamp(pigment+(pigment-near4)*.6,0.,1.);
        if(bThin>0.){ // 12/10 바풍: 얇게 늘어난 꼭대기는 같은 사진이 조금 잔잔해져요(새 무늬를 그리지 않고, 둘레 칸과 고르게 섞기만)
          vec2 e3=e*2.2,e4=e*4.4;
          vec3 wide=(texture(uPigment,uv+e3).rgb+texture(uPigment,uv-e3).rgb+texture(uPigment,uv+vec2(e3.x,-e3.y)).rgb+texture(uPigment,uv-vec2(e3.x,-e3.y)).rgb
            +texture(uPigment,uv+vec2(e4.x,0.)).rgb+texture(uPigment,uv-vec2(e4.x,0.)).rgb+texture(uPigment,uv+vec2(0.,e4.y)).rgb+texture(uPigment,uv-vec2(0.,e4.y)).rgb)*.125;
          pigment=mix(pigment,mix(near4,wide,.7),bThin*(uClear?.1:.4));fold*=bRel;
        }
        bMicro=-fold*2.;
        vec3 N=normalize(vec3(-gradient-fold*2.,1.)),V=vec3(0.,0.,1.),L=keyDir();
        float light=(dot(-gradient,vec2(.48,.58))+.66)*inverseNormal;
        vec3 c=pigment*clamp(1.+(light-.66)*.18-d*.002,.9,1.08);
        float wet=max(0.,craftGloss(N,V,L)-craftGloss(vec3(0.,0.,1.),V,L));
        c=mix(c,vec3(1.),min(.35,wet));
        c+=craftSpark(cubicUV(p)/float(uGrid.x),N,V,L);
        result=vec4(clamp(c,0.,1.),1.);return;
      }
      pigment = clamp(mix(vec3(dot(pigment, vec3(.2126, .7152, .0722))), pigment, 1. + .25 * uVivid), 0., 1.);
      vec3 color;
      float alpha;
      float sheen = 0.; // 표면에 비친 조명(흰 빛). 젤 막 위에 마지막으로 얹어요

      // 불투명 질감(버터·클라우드·크런치·아이싱): 젤리 막 대신 질감마다 다른 표면을 그려요.
      if (uTex == 1 || uTex == 2 || uTex == 3 || uTex == 5) {
        vec3 Lt = normalize(vec3(-.45, -.6, .66)), Ht = normalize(Lt + vec3(0., 0., 1.));
        float lightT = (dot(-gradient, vec2(.48, .58)) + .66) * inverseNormal;
        if (uTex == 1) {
          // 버터: 처음부터 크림처럼 완만한 높낮이와 넓은 새틴 광택(예전엔 결도 윤기도 없는 판이었어요), 벨벳 같은 결, 눌린 주름 속은 따뜻하고 진하게
          vec2 mu = cubicUV(p);
          float bL = butterH(mu - vec2(2.5, 0.)), bR = butterH(mu + vec2(2.5, 0.)), bU = butterH(mu - vec2(0., 2.5)), bD = butterH(mu + vec2(0., 2.5));
          vec2 gb = vec2(bR - bL, bD - bU) / 5.;
          vec2 g2 = gradient + gb / (1. + length(gb) * 1.6); // 주름이 가팔라도 그늘이 때처럼 어두워지지 않게
          float lamb = (dot(-g2, vec2(.48, .58)) + .66) * inversesqrt(dot(g2, g2) + 1.);
          float grain = vnz(mu * .85) - .5;
          float lam = clamp(.985 + (lamb - .66) * .42 - d * .007 + grain * .025, .84, 1.05);
          float nh = max(0., dot(normalize(vec3(-g2, 1.)), normalize(keyDir() + vec3(0., 0., 1.))));
          float satin = pow(nh, 14.) * .16 + pow(nh, 70.) * .07;
          float tuck = clamp(-d * .012 + slope * .3 + (.5 - (bL + bR + bU + bD) / 40.) * .7, 0., .5);
          vec3 cream = mix(pigment, vec3(1.), .14), deepC = cream * vec3(1., .9, .68); // 그늘도 회색이 아니라 따뜻한 색으로
          color = mix(cream, deepC, tuck) * pow(vec3(lam), vec3(.45, .85, 1.15)) + satin * vec3(1., .98, .9); // 그늘일수록 푸른빛을 먼저 빼서 황금빛으로
        } else if (uTex == 2) {
          // 클라우드: 폭신한 덩어리 결 + 주무른 방향으로 흐르는 솜결(솜사탕처럼) + 은은한 새틴 윤기, 눌린 곳은 연보라 그늘
          vec2 mu = cubicUV(p);
          float h0 = cloudH(mu);
          vec2 g2 = gradient * .55 + vec2(cloudH(mu + vec2(1.5, 0.)) - cloudH(mu - vec2(1.5, 0.)), cloudH(mu + vec2(0., 1.5)) - cloudH(mu - vec2(0., 1.5))) * 1.2;
          float lamb = (dot(-g2, vec2(.48, .58)) + .66) * inversesqrt(dot(g2, g2) + 1.);
          float lam = clamp(.97 + (lamb - .66) * .55 + (h0 - .5) * .05, .7, 1.06);
          // 솜: 큰 몽글 덩어리(반죽 따라) + 보송한 잔털(화면에 고정)
          float cot = (vnz(mu / 7.) - .5) * .5 + (vnz(p / 1.1 + vec2(7., 3.)) - .5) * .5 + (vnz(p / .45) - .5) * .25; // 보송한 잔털은 화면에 고정(반죽 따라 늘어나지 않게)
          vec3 base = mix(pigment, vec3(1.), .4) * (1. + cot * .1);
          float ao = clamp(-d * .011 + slope * .16, 0., .4);
          float satin = pow(max(0., dot(normalize(vec3(-g2, 1.)), normalize(keyDir() + vec3(0., 0., 1.)))), 28.);
          color = base * lam * mix(vec3(1.), vec3(.9, .91, 1.), ao) + satin * .02; // 솜은 윤기 없이 보송하게
        } else if (uTex == 5) {
          // 아이싱: 짜서 올린 크림의 줄무늬 능선, 매끈하고 넓은 윤기
          vec2 mu = cubicUV(refracted);
          float r0 = icingH(mu);
          vec2 g2 = gradient * .6 + vec2(icingH(mu + vec2(1., 0.)) - icingH(mu - vec2(1., 0.)), icingH(mu + vec2(0., 1.)) - icingH(mu - vec2(0., 1.))) * 2.2;
          vec3 n2 = normalize(vec3(-g2, 1.));
          float nh = max(0., dot(n2, Ht));
          vec3 cream = mix(pigment, vec3(1.), .12);
          color = cream * (.62 + .5 * max(0., dot(n2, Lt))) * (1. - clamp(.55 - r0, 0., .55) * .22) + pow(nh, 55.) * .38 + pow(nh, 12.) * .06;
        } else {
          // 크런치: 둥근 알갱이(폼 비드)가 반죽에 빼곡히. 알갱이마다 색이 조금씩 달라요.
          vec2 mu = cubicUV(p);
          vec2 gq = mu / 11., ci = floor(gq), cf = fract(gq);
          float best = 0.;
          vec3 bn = vec3(0., 0., 1.), bc = pigment * .85;
          for (int j = -1; j <= 1; j++) {
            for (int k = -1; k <= 1; k++) {
              vec2 cell = ci + vec2(float(k), float(j));
              vec2 q = cf - (vec2(float(k), float(j)) + .22 + .56 * h22(cell));
              float rad = .30 + .16 * h21(cell + 3.7);
              float dd = length(q);
              if (dd < rad) {
                float hh = sqrt(1. - (dd / rad) * (dd / rad));
                if (hh > best) {
                  best = hh;
                  bn = normalize(vec3(q / rad, hh));
                  float t = h21(cell + 9.1);
                  bc = uHasColors ? mix(pigment * .88, mix(pigment, vec3(1.), .55), t)
                    : (t < .34 ? vec3(1., .86, .93) : (t < .67 ? vec3(.93, .88, 1.) : vec3(1., .96, .82)));
                }
              }
            }
          }
          float bead = smoothstep(0., .12, best);
          vec3 beadC = bc * (.6 + .55 * max(0., dot(bn, Lt))) + pow(max(0., dot(bn, Ht)), 40.) * .5;
          vec3 gapC = mix(pigment, vec3(1.), .1) * clamp(.9 + (lightT - .66) * .5 - d * .008, .6, 1.1);
          color = mix(gapC, beadC * clamp(.95 + (lightT - .66) * .5 - d * .006, .6, 1.1), bead);
        }
        if(uCraftAmount>0.)color+=craftSpark(cubicUV(p)/float(uGrid.x),normalize(vec3(-gradient,1.)),vec3(0.,0.,1.),keyDir());
        alpha = (uLayer == 0) ? 1. : (uEmbed ? .3 : 0.);
        result = vec4(clamp(color, 0., 1.) * alpha, alpha);
        return;
      }

      // 글로우·메탈릭: 젤리 막 대신 재질 전용 표면을 그려요(바닥층은 색, 표면층은 반짝임만)
      if (uLook != 0) {
        vec3 nL = normalize(vec3(-gradient * .55, 1.));
        vec3 HL = normalize(normalize(vec3(-.45, -.6, .66)) + vec3(0., 0., 1.));
        float specL = pow(max(dot(nL, HL), 0.), 90.);
        float lightL = (dot(-gradient, vec2(.48, .58)) + .66) * inverseNormal;
        if (uLayer == 0) {
          if (uLook == 1) {
            // 안에서 은은하게 빛나는 연두빛. 빛 덩어리가 반죽 따라 둥글게 흐르고, 눌려 얇아진 곳은 더 환해요
            vec2 wq = cubicUV(p) * .011;
            float sw = fbm(wq * 1.4 + 2.4 * vec2(fbm(wq + 3.1), fbm(wq + 8.7)));
            float rd = clamp(length(p / vec2(uGrid) - .5) * 1.5, 0., 1.);
            vec3 hi = uHasColors ? mix(pigment, vec3(.84, 1., .74), .55) : vec3(.92, 1., .7);
            vec3 lo = uHasColors ? mix(pigment, vec3(.6, .93, .55), .45) : vec3(.72, .97, .6);
            vec3 gc = mix(lo, hi, smoothstep(.22, .78, sw) * (1. - rd * .45));
            // 젖은 겉: 잔주름 따라 얇은 반사가 비쳐요(판처럼 보이지 않게)
            vec2 mg = cubicUV(p);
            vec2 gw = vec2(wrinkleH(mg + vec2(1.5, 0.)) - wrinkleH(mg - vec2(1.5, 0.)), wrinkleH(mg + vec2(0., 1.5)) - wrinkleH(mg - vec2(0., 1.5))) / 3. * .55;
            vec2 gg = gradient + gw;
            float lg = (dot(-gg, vec2(.48, .58)) + .66) * inversesqrt(dot(gg, gg) + 1.);
            float bright = clamp(.95 + d * .012 + (lg - .66) * .34, .74, 1.16);
            vec3 ng = normalize(vec3(-gg * .55, 1.));
            float gs = softbox(vec3(2. * ng.x * ng.z, 2. * ng.y * ng.z, 2. * ng.z * ng.z - 1.), normalize(vec3(-.2 + uTilt.x, -.28 + uTilt.y, .94)), vec2(.2, .1), .05);
            color = gc * bright + vec3(.05, .1, .02) * (1. - bright) + gs * .3;
          } else {
            // 액체 금속: 잔주름이 주변 반사를 휘어서, 만지지 않아도 거울처럼 일렁여요(예전엔 회색 판에 흰 띠 하나였어요)
            vec2 mu = cubicUV(p);
            vec2 gw = vec2(wrinkleH(mu + vec2(1.5, 0.)) - wrinkleH(mu - vec2(1.5, 0.)), wrinkleH(mu + vec2(0., 1.5)) - wrinkleH(mu - vec2(0., 1.5))) / 3.;
            gw += (vec2(foldH(mu + vec2(31.5, 31.), -.13, .09, 9.), foldH(mu + vec2(31., 31.5), -.13, .09, 9.)) - foldH(mu + 31., -.13, .09, 9.)) * 1.4; // 잔잔한 결 한 겹
            vec3 nM = normalize(vec3(-gradient * .55 - gw, 1.));
            vec3 r = vec3(2. * nM.x * nM.z, 2. * nM.y * nM.z, 2. * nM.z * nM.z - 1.);
            r.xy += (p / vec2(uGrid) - .5) * vec2(.7, 1.1); // 평평한 자리도 환경이 비스듬히 비쳐요
            float sky = smoothstep(-.9, .9, r.y);
            float wave = .5 + .5 * sin(r.y * 4.6 + 1.3 * sin(r.x * 3.1 + 1.2)); // 창문과 벽이 번갈아 비친 넓은 띠
            float env = sky * .4 + wave * wave * .38 + .25;
            vec3 chrome = mix(vec3(.17, .19, .24), vec3(.93, .95, .99), env) + vec3(.08, .06, .03) * smoothstep(0., .8, -r.y);
            chrome += 1.3 * softbox(normalize(vec3(r.xy, max(r.z, .05))), keyDir(), vec2(.3, .13), .05);
            vec3 tint = uHasColors ? mix(vec3(1.), pigment * 1.15 + .15, .8) : vec3(.98, .99, 1.);
            color = chrome * tint + specL * 1.2;
          }
          result = vec4(clamp(color, 0., 1.), 1.);
        } else {
          float sh = clamp(specL * (uLook == 2 ? .8 : .9) + (uLook == 1 ? pow(reflected, 40.) * .35 : 0.), 0., .9);
          result = vec4(vec3(sh), sh);
        }
        return;
      }

      if (uLayer == 0) {
        if (uClear) {
          vec2 ellipse = (p / vec2(uGrid) - vec2(.5, .53)) / vec2(.47, .45);
          float radius = length(ellipse);
          float edge = uPreviewRim ? exp(-pow((radius - .976) / .014, 2.)) : 0.;
          float fold = clamp(max(0., -d) * .014 + slope * .055, 0., .38);
          float tint = (uHasColors ? .08 + uStrength * .006 : .025) + (uPutty ? .16 : 0.);
          float reflection = pow(reflected, 90.);
          alpha = clamp(tint + fold + edge * .22 + reflection * .32, 0., .62);
          if (uPreviewRim) alpha *= clamp((1. - radius) * 180., 0., 1.);
          float shine = clamp(reflection * 1.6 + edge * max(0., (-ellipse.x - ellipse.y) * .55), 0., 1.);
          float shadow = edge * (1. - shine) * .16 + min(.13, slope * .024);
          color = mix(pigment, vec3(1.), shine) - shadow;
          if (!uPreviewRim) {
            // 투명 슬라임: 무늬 없는 하얀 판 위에 얹힌 맑은 젤. 얇은 곳은 거의 하얗게 비치고,
            // 접히고 비탈진 곳은 두꺼워져 색이 진하게 맺혀서(유리 가장자리처럼) 맑은 덩어리로 보여요
            vec2 uv = (p - gradient * 2.6) / vec2(uGrid);
            vec3 board = mix(vec3(1., .975, .99), vec3(.9, .88, .93), smoothstep(.25, .95, length((uv - .5) * vec2(1., .7)) * 1.3));
            float th = clamp(.8 - d * .02 + slope * .7, .3, 3.);
            vec3 tcol = uHasColors ? pow(max(pigment, vec3(.002)), vec3(th * (.3 + uStrength / 70. * 1.))) : vec3(.96, .985, 1.); // 기본 농도에서도 빨강은 빨강으로(예전엔 연분홍)
            float caustic = clamp(-dot(gradient, vec2(.45, .55)) * .18, 0., .25); // 빛이 모이는 밝은 물결
            color = board * tcol * (1. - min(.18, slope * .03)) + caustic * tcol + shine * .6;
            alpha = 1.;
          }
        } else {
          float light = (dot(-gradient, vec2(.48, .58)) + .66) * inverseNormal;
          float shade = clamp(mix(.72, .8, uVivid) + light * .42 - d * .006, .30, 1.17); // 맑게: 조금 덜 어둡게(빛 대비는 그대로)
          float gleam = (pow(reflected, 30.) - pow(.924, 30.)) * (60. / 255.);
          // 두께에 따른 색: 눌려 얇아진 자리는 빛이 비쳐 맑고 연하게, 접혀 두꺼운 자리는 진하게(진짜 젤리처럼)
          float thick0 = clamp(1. - d * .014 + slope * .1, .5, 1.6);
          color = pow(max(pigment, vec3(.002)), vec3(thick0)) * shade + gleam;
          alpha = 1.;
        }
      } else {
        float ridge = clamp(-d / 22., 0., 1.);
        float glint = pow(reflected, 65.);
        vec2 movingUV = cubicUV(refracted);
        // Mipmapped lookup: where kneading squeezes the pattern into thin bands, it is
        // filtered smoothly instead of shimmering as pixel noise.
        vec2 tuv = (uOffset + movingUV * uStep + .5) / vec2(uGelSize);
        float detail = texture(uGel, tuv).r;
        float textureStrength = uPutty ? (uClear ? .62 : .22) : (uClear ? 1. : .28);
        // 입체: 젤 무늬를 높낮이로 읽어서(밝은 결 = 솟은 젤) 빛·그림자·반짝임을 줘요.
        // 주물러서 패인 자리(depth)와 같은 빛으로 비춰서, 무늬가 반죽 따라 같이 휘어도 계속 도톰해 보여요.
        vec2 e = max(uStep, vec2(1.)) * .7 / vec2(uGelSize);
        float rx = texture(uGel, tuv + vec2(e.x, 0.)).r - texture(uGel, tuv - vec2(e.x, 0.)).r;
        float ry = texture(uGel, tuv + vec2(0., e.y)).r - texture(uGel, tuv - vec2(0., e.y)).r;
        // 젤리: 무늬를 두툼한 높낮이로(골은 깊고 색이 진하게, 등은 밝고 투명하게), 젖은 반짝임 두 개 + 테두리 빛.
        // 표면 높이 = 젤 결(밝을수록 솟음) − 눌린 깊이. 바닥층과 같은 왼쪽 위 빛으로 비춰요
        // (예전엔 눌린 자리만 빛이 반대쪽에서 들어와서, 움푹한 곳이 볼록해 보였어요)
        vec2 g3 = -gradient * .3 + vec2(rx, ry) * 15.; // 결이 낮아진(밝은) 젤리 텍스처라 기울기를 더 키워요
        vec3 n3 = normalize(vec3(-g3, 1.));
        vec3 L3 = keyDir(), L4 = fillDir();
        float ndl = max(0., dot(n3, L3));
        // 카메라는 가운데 위에서 내려다봐요: 가장자리일수록 비스듬히 보여서 반사가 자리마다 달라져요
        vec2 sp = (p / vec2(uGrid) - .5) * vec2(float(uGrid.x) / float(uGrid.y), 1.);
        vec3 V = normalize(vec3(-sp, 1.2));
        // 비친 조명은 잔결을 덜 따라가게(두툼한 젤리 표면처럼 넓고 매끈한 반사), 아주 작은 반짝은 잔결 그대로
        vec3 nE = normalize(vec3(gradient * .3 - vec2(rx, ry) * 12., 1.));
        float F = .04 + .96 * pow(1. - max(dot(nE, V), 0.), 5.); // 프레넬: 비스듬할수록 거울처럼
        float spec3 = F * studio(reflect(-V, nE)) + pow(max(0., dot(n3, normalize(L3 + V))), 420.) * 1.2;
        float fres = pow(1. - n3.z, 2.);
        float relief = uPutty ? textureStrength * .5 : 1.;
        float thick = clamp((.9 - detail) * 4., 0., 1.) * (1. - .2 * uVivid); // 골: 젤리가 두꺼워 색이 진해요(맑게: 조금만 덜)
        vec3 deep = mix(pigment * pigment * .85, pigment * mix(vec3(1.), pigment, .4) * .92, uVivid); // 두꺼운 젤리 색(맑게: 회색빛으로 탁해지지 않게)
        vec3 jelly = mix(mix(pigment, vec3(1.), .18 - .12 * uVivid), deep, thick);
        float crease = clamp(dot(gradient, vec2(.45, .55)) * .32, 0., .42);
        vec3 body = jelly * (1. - glint) * (1. - crease) + glint;
        vec3 lit = body * mix(1., mix(.5 + .7 * ndl, .58 + .66 * ndl, uVivid), relief) + fres * relief * (.35 - .17 * uVivid);
        alpha = clamp(.35 + thick * .45 + slope * .085 + glint * .55 + ridge * .2 + fres * relief * .3, 0., .95) * (uPutty ? .8 : 1.)
          * mix(1., uClear ? .8 : .9, uVivid); // 맑게: 젤 막을 조금 더 비치게(뒤 색이 살아요)
        if (uClear && !uPreviewRim) alpha *= .42; // 투명: 표면 막은 얇게(뒤가 비쳐 보이게), 반짝임은 그대로
        color = lit;
        sheen = clamp(spec3 * relief, 0., 1.);
        if(uCraftAmount>0.) {
          vec3 spark=craftSpark(movingUV/float(uGrid.x),n3,V,normalize(L3));
          float a=max(spark.r,max(spark.g,spark.b));
          color+=spark/max(alpha,.25);alpha=max(alpha,min(.9,a));
        }
        sheen=clamp(sheen+craftGloss(nE,V,normalize(L3))*.65,0.,.85);

      }
      // Canvas drawImage expects the default WebGL premultiplied-alpha surface.
      // The reflected light lies over the gel film like white glass of opacity sheen.
      result = vec4(clamp(color, 0., 1.) * alpha * (1. - sheen) + sheen, alpha * (1. - sheen) + sheen);
    }
    void main() { slimeMain(); if (!(uPhoto && uLayer == 1)) bubPost(); }
  `;

  function create() {
    let gl, canvas, program, vertex, fragment, vao;
    const textures = [];
    let failed = false, ready = false;
    function dispose() {
      ready = false;
      failed = true;
      if (!gl || gl.isContextLost()) return;
      textures.forEach(texture => gl.deleteTexture(texture));
      if (vao) gl.deleteVertexArray(vao);
      if (program) gl.deleteProgram(program);
      if (vertex) gl.deleteShader(vertex);
      if (fragment) gl.deleteShader(fragment);
      // 드로잉 버퍼까지 놓아 줘요(왁뿌볼·3D를 열 때 메모리를 비워 아이폰에서 꺼지지 않게)
      try { const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); } catch (e) {}
      if (canvas) { canvas.width = 1; canvas.height = 1; }
    }
    try {
      canvas = document.createElement('canvas');
      gl = canvas.getContext('webgl2', {
        alpha: true, antialias: false, depth: false, stencil: false,
        premultipliedAlpha: true, preserveDrawingBuffer: false
      });
      if (!gl) return null;
      canvas.addEventListener('webglcontextlost', event => {
        event.preventDefault();
        failed = true;
        ready = false;
      });
      function compile(type, source) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          gl.deleteShader(shader);
          throw new Error('Gel shader unavailable');
        }
        return shader;
      }
      vertex = compile(gl.VERTEX_SHADER, vertexSource);
      fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
      program = gl.createProgram();
      gl.attachShader(program, vertex);
      gl.attachShader(program, fragment);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Gel shader link unavailable');
      gl.useProgram(program);
      vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.disable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);

      const names = ['uGrid', 'uGelSize', 'uResolution', 'uOffset', 'uStep', 'uStrength', 'uClear', 'uPhoto', 'uPutty', 'uHasColors', 'uPreviewRim', 'uLayer', 'uVivid', 'uTex', 'uLook', 'uEmbed', 'uTilt', 'uBub', 'uBubHole', 'uBubK', 'uBubAux', 'uBubT', 'uCraftAmount', 'uCraftTime', 'uCraftWet', 'uCraftQuality', 'uCraftColor', 'uCraftColor2'];
      const uniforms = Object.fromEntries(names.map(name => [name, gl.getUniformLocation(program, name)]));
      ['uDepth', 'uUV', 'uPigment', 'uGel'].forEach((name, unit) => {
        const texture = gl.createTexture();
        if (!texture) throw new Error('Gel texture unavailable');
        textures.push(texture);
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const filter = unit === 2 ? gl.LINEAR : gl.NEAREST;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
        gl.uniform1i(gl.getUniformLocation(program, name), unit);
      });
      const maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      const maxViewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
      let gridWidth = 0, gridHeight = 0, sourceMap = null, sourceWidth = 0, sourceHeight = 0;
      let pixelArray = null, pixelBytes = null, lastTexVer;
      function upload(unit, internalFormat, format, type, width, height, data, allocate) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, textures[unit]);
        if (allocate) gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, width, height, 0, format, type, data);
        else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, format, type, data);
      }
      return {
        lost: () => failed || gl.isContextLost(), // 컨텍스트를 잃으면 index.html이 잠시 뒤 새로 만들어요
        prepare(options) {
          ready = false;
          if (failed || gl.isContextLost()) return false;
          try {
            const {width, height, nx, ny, depth, uv, pixels, gelMap, gelWidth, gelHeight, offsetX, offsetY, stepX, stepY, clear, photo = false, putty = false, hasColors, strength, previewRim = false, texture = 0, look = 0, embed = false} = options;
            if (![width, height, nx, ny, gelWidth, gelHeight].every(value => Number.isInteger(value) && value > 0)
              || Math.max(nx, ny, gelWidth, gelHeight) > maxTexture
              || width > maxViewport[0] || height > maxViewport[1]
              || !(depth instanceof Float32Array) || depth.length !== nx * ny
              || !(uv instanceof Float32Array) || uv.length !== nx * ny * 2
              || !pixels || pixels.BYTES_PER_ELEMENT !== 1 || pixels.length !== nx * ny * 4
              || !(gelMap instanceof Float32Array) || gelMap.length !== gelWidth * gelHeight
              || ![offsetX, offsetY, stepX, stepY, strength].every(Number.isFinite)) return false;
            if (canvas.width !== width) canvas.width = width;
            if (canvas.height !== height) canvas.height = height;
            gl.viewport(0, 0, width, height);
            gl.useProgram(program);
            gl.bindVertexArray(vao);
            const resized = gridWidth !== nx || gridHeight !== ny;
            upload(0, gl.R32F, gl.RED, gl.FLOAT, nx, ny, depth, resized);
            // 12/10 검토: 바풍만 움직이는 장면에서는 무늬(uv·색)가 그대로라 다시 올리지 않아요(texVer: index.html이 무늬를 바꿀 때마다 올려요)
            const texSame = !resized && options.texVer !== undefined && options.texVer === lastTexVer && pixelArray === pixels;
            if (!texSame) upload(1, gl.RG32F, gl.RG, gl.FLOAT, nx, ny, uv, resized);
            // Reuse a byte view of ImageData, never clone the pixels each frame.
            if (pixelArray !== pixels) {
              pixelArray = pixels;
              pixelBytes = new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength);
            }
            if (!texSame) upload(2, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, nx, ny, pixelBytes, resized);
            lastTexVer = options.texVer;
            gridWidth = nx;
            gridHeight = ny;
            const sourceChanged = sourceMap !== gelMap || sourceWidth !== gelWidth || sourceHeight !== gelHeight;
            if (sourceChanged) {
              const bytes = new Uint8Array(gelMap.length);
              for (let i = 0; i < bytes.length; i++) bytes[i] = Math.max(0, Math.min(255, Math.round(gelMap[i] * 255)));
              upload(3, gl.R8, gl.RED, gl.UNSIGNED_BYTE, gelWidth, gelHeight, bytes, true);
              gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
              gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
              gl.generateMipmap(gl.TEXTURE_2D);
              sourceMap = gelMap;
              sourceWidth = gelWidth;
              sourceHeight = gelHeight;
            }
            gl.uniform2i(uniforms.uGrid, nx, ny);
            gl.uniform2i(uniforms.uGelSize, gelWidth, gelHeight);
            gl.uniform2f(uniforms.uResolution, width, height);
            gl.uniform2f(uniforms.uOffset, offsetX, offsetY);
            gl.uniform2f(uniforms.uStep, stepX, stepY);
            const optics=options.optics||{amount:texture===4?1:0,wet:1,color:[.82,.9,1],color2:[.82,.9,1]};
            gl.uniform1f(uniforms.uCraftAmount,optics.amount);
            gl.uniform1f(uniforms.uCraftTime,root.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:performance.now()/1000);
            gl.uniform1f(uniforms.uCraftWet,optics.wet);
            gl.uniform1f(uniforms.uCraftQuality,width*height>1.2e6?0:1);
            gl.uniform3fv(uniforms.uCraftColor,optics.color);gl.uniform3fv(uniforms.uCraftColor2,optics.color2);
            gl.uniform1f(uniforms.uStrength, strength);
            gl.uniform1i(uniforms.uClear, clear ? 1 : 0);
            gl.uniform1i(uniforms.uPhoto, photo ? 1 : 0);
            gl.uniform1i(uniforms.uPutty, putty ? 1 : 0);
            gl.uniform1i(uniforms.uHasColors, hasColors ? 1 : 0);
            gl.uniform1i(uniforms.uPreviewRim, previewRim ? 1 : 0);
            gl.uniform1f(uniforms.uVivid, typeof root.SLIME_2D_VIVID === 'number' ? root.SLIME_2D_VIVID : 1); // 기본: 맑은 색(입체감 유지). 비교용으로 0이면 예전 색
            gl.uniform1i(uniforms.uTex, texture | 0);
            gl.uniform1i(uniforms.uLook, look | 0);
            gl.uniform1i(uniforms.uEmbed, embed ? 1 : 0);
            const bub = options.bubble; // 12/10 바풍(없으면 0)
            const bubbleOn = !!(bub && bub.r > 1 && (bub.k > 0 || bub.slack > 0));
            gl.uniform4f(uniforms.uBub, bubbleOn ? bub.x : 0, bubbleOn ? bub.y : 0, bubbleOn ? bub.r : 0, bubbleOn ? bub.h : 0);
            gl.uniform4f(uniforms.uBubHole, bubbleOn ? bub.hx || 0 : 0, bubbleOn ? bub.hy || 0 : 0, bubbleOn ? bub.hr || 0 : 0, bubbleOn ? bub.slack || 0 : 0);
            gl.uniform1f(uniforms.uBubK, bubbleOn ? bub.k : 0);
            gl.uniform4f(uniforms.uBubAux, bubbleOn ? bub.lx || 0 : 0, bubbleOn ? bub.ly || 0 : 0, bubbleOn ? bub.ea || 0 : 0, bubbleOn ? bub.fl || 0 : 0);
            gl.uniform1f(uniforms.uBubT, bubbleOn ? (Number.isFinite(bub.th) ? bub.th : 1) : 0);
            const tilt = root.SLIME_TILT;
            gl.uniform2f(uniforms.uTilt, tilt && Number.isFinite(tilt.x) ? tilt.x : 0, tilt && Number.isFinite(tilt.y) ? tilt.y : 0);
            if ((resized || sourceChanged) && gl.getError() !== gl.NO_ERROR) {
              dispose();
              return false;
            }
            ready = true;
            return true;
          } catch (error) {
            dispose();
            return false;
          }
        },
        draw(layer) {
          if (!ready || failed || gl.isContextLost() || (layer !== 0 && layer !== 1)) return null;
          try {
            gl.uniform1i(uniforms.uLayer, layer);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            return canvas;
          } catch (error) {
            dispose();
            return null;
          }
        },
        // 젤 바닥(0)과 표면(1)을 이 캔버스에서 바로 겹쳐 그려요. 2D 화면으로는 한 번만 옮기면 돼서,
        // 오래 문질러도 느려지지 않아요(아이폰 17: 0개·100개 모두 60초 내내 60fps, 두 번 옮기면 30~40fps로 떨어짐).
        drawBoth() {
          if (!ready || failed || gl.isContextLost()) return null;
          try {
            gl.disable(gl.BLEND);
            gl.uniform1i(uniforms.uLayer, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
            gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            gl.uniform1i(uniforms.uLayer, 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
            gl.disable(gl.BLEND);
            return canvas;
          } catch (error) {
            dispose();
            return null;
          }
        },
        dispose
      };
    } catch (error) {
      dispose();
      return null;
    }
  }

  root.GelRenderer = {create};
})(typeof window === 'undefined' ? globalThis : window);

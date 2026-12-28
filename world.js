// The page's graph as a space that one flies through by scrolling: the name, then the graphs of real
// searches, joined to one tree. The films are bent sheets, balls and ribbons at the place of the question.
// Everything is drawn in one WebGL canvas behind the text. Without WebGL 2, or where less motion is
// wanted, the page stays as it is written: words and films one below the other.
(async () => {
const root = document.documentElement, stage = document.getElementById('stage'), world = document.getElementById('world');
if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
const gl = stage.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
if (!gl) return;
let data;
try { data = await (await fetch('name.json')).json(); } catch { return; }

const night = matchMedia('(prefers-color-scheme: dark)');
const isDark = () => (root.dataset.theme || (night.matches ? 'dark' : 'light')) === 'dark';
const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = t => t * t * (3 - 2 * t);
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);

// ---- What stands where. y goes up, the reader looks along -z.
const Z = -64;
const stops = {
  demo: { at: [0, 0, Z], w: 15.1, h: 10, crop: [.15, 0, 1, 1], shape: 0, curl: .035, ground: '#ffffff', side: 1, yaw: [-.34, .2], pitch: .04, roll: -.02 },
  holmes: { at: [6, -44, Z + 6], w: 7.4, h: 11.1, shape: 1, curl: .05, ground: '#4a0d18', side: -1, yaw: [.5, -.25], pitch: .06, roll: .04 },
  darwin: { at: [-36, -38, Z - 6], w: 11.5, h: 11.5, shape: 2, ground: '#0a3a2e', side: 1, yaw: [-.5, .3], pitch: .02, roll: 0 },
  law: { at: [-60, -70, Z + 4], w: 13.2, h: 9, back: 8, shape: 3, curl: .05, ground: '#ffd24a', side: -1, yaw: [.42, -.3], pitch: .12, roll: -.1 },
  git: { at: [-10, -84, Z], w: 17.2, h: 7.54, back: 8, crop: [.18, 0, 1, 1], shape: 4, ground: '#16238f', side: 1, yaw: [-.45, .28], pitch: -.05, roll: .07 },
  compute: { at: [34, -68, Z + 8], w: 11, h: 11, crop: [.165, -.1, .805, 1.04], shape: 2, ground: '#ffb996', side: -1, yaw: [.45, -.28], pitch: .03, roll: 0 },
  tree: { at: [60, -34, Z], w: 12, h: 8.33, back: 8, crop: [.02, 0, .83, 1], shape: 3, curl: .05, ground: '#d3c0fa', side: 1, yaw: [-.4, .1], pitch: .1, roll: .09 },
};
const order = ['demo', 'how', 'holmes', 'darwin', 'law', 'git', 'compute', 'tree'];
const howAt = [36, -17, Z - 2], whole = [0, -47, Z];
const balls = [], rods = [], tags = [];
const ball = (x, y, z, r, strong, birth, kind = 0) => balls.push([x, y, z, r, strong, birth, kind]) - 1;
const rod = (a, b, r, strong, birth) => rods.push([a, b, r, strong, birth]);

// A link grows from a ball that is there, and the next ball appears where its tip arrives
const reach = (from, to) => Math.max(balls[to][5] - .17, balls[from][5] + .1);

// The name. Its small parts, which are not letters, lie at other depths.
{
  const next = dice(5), B = data.balls, first = balls.length;
  for (let i = 0; i < B.length; i += 4) {
    const big = B[i + 3], z = big ? 0 : -(.2 + next() ** 2 * 9) * (next() > .2 ? 1 : -.35), k = big ? 1 : 1 - z * .03;
    ball((B[i] / 100 - 13.32) * k, B[i + 1] / 100 * k, z, B[i + 2] / 100 * (big ? 1.08 : k), big, -20, big ? 0 : 2);
  }
  const R = data.rods;
  for (let i = 0; i < R.length; i += 3) rod(first + R[i], first + R[i + 1], R[i + 2] / 1000, R[i + 2] >= 65 ? 1 : 0, -20);
}

// ---- The places of the camera, one for each step of the page
const keys = [];
const step = (name, kind) => keys.findIndex(key => key.name === name && key.kind === kind);
keys.push({ name: 'name', kind: 0 });
for (const name of order) {
  if (name === 'how') for (let i = 0; i < 4; i++) keys.push({ name, kind: i });
  else keys.push({ name, kind: 0 }, { name, kind: 1 });
}

// The graph of a search hangs under its question, one layer for each step back
const hang = (graph, at, top, born, size, spread, tilt, back) => {
  const depth = graph.nodes.map(() => 99), next = dice(at[0] * 7 + 999 | 0 || 3);
  depth[0] = 0;
  const isOne = new Set(graph.nodes.slice(1).map(title => title.split(', ')[0])).size === 1;
  for (let n = 0; n < 6; n++) for (const [a, b] of graph.edges) depth[b] = Math.min(depth[b], depth[a] + 1);
  const rows = [];
  depth.forEach((d, i) => (rows[d] ??= []).push(i));
  const where = [];
  rows.forEach((row, d) => row.forEach((node, i) => {
    if (!d) return;
    const u = row.length > 1 ? i / (row.length - 1) * 2 - 1 : (next() - .5) * .8;
    const x = at[0] + u * spread * (.75 + .12 * d) + (next() - .5) * 1.4, y = at[1] - top - d * 4.1 - (next() - .5) * 1.6;
    where[node] = ball(x, y, at[2] + (next() - .5) * 7 + tilt * u, size * (1.06 - d * .1), 1, born + d * .24 + i * .03);
    tags.push({ ball: where[node], text: isOne ? graph.nodes[node].split(', ').pop() : graph.nodes[node], born: born + d * .24 + i * .03 + .15 });
  }));
  where[0] = ball(at[0], at[1] - (top > 6 ? 0 : top) + .1, at[2] - back, .5, 1, born - .1);
  for (const [a, b] of graph.edges) rod(where[a], where[b], .17, 1, reach(where[a], where[b]));
  return { where, low: where[graph.nodes.length - 1] };
};
const ends = {};
for (const name of order) {
  const stop = stops[name], graph = data.graphs[name === 'demo' ? isDark() ? 'einstein' : 'einstein_white' : name];
  if (stop && graph) ends[name] = hang(graph, stop.at, stop.h / 2 - .2, step(name, 0) + .08, .74, Math.max(6, stop.w * .5), stop.side * 2, stop.shape === 4 ? 2.4 : 1.1).low;
  else if (stop) ends[name] = ball(stop.at[0], stop.at[1] - stop.h * .3, stop.at[2] - .7, .5, 1, step(name, 0) - .3);
}
// The signs printed on the balls of the next graph
const signs = ['?', '1', '7', '3', '4', '6', '2', '5'];
// How a search goes: the graph of the picture that was here before, node by node
{
  const k = step('how', 0), [x, y, z] = howAt;
  const at = [[0, 6.6, 0], [-5.6, 3, 1.5], [2.6, 2.4, 0], [1, -2.6, 2.6], [-3.6, -1, -2], [7, -.9, -1.6], [-1.2, -6.6, .6], [7.4, -5.2, 1.4], [7.9, -8.7, 2]];
  const born = [k - .3, k + .1, k + .25, k + 1.1, k + 1.2, k + 1.3, k + 1.7, k + 1.8, k + 2.1];
  const n = at.map(([a, b, c], i) => ball(x + a, y + b, z + c, i === 0 ? 1.65 : i === 8 ? .42 : 1.22, i === 0 ? 1 : 0, born[i], signs[i] ? 1 + (i + 1) / 100 : 1));
  for (const [a, b] of [[0, 1], [0, 2], [2, 3], [2, 4], [2, 5], [4, 3], [3, 6], [5, 7], [7, 8]]) rod(n[a], n[b], b === 8 ? .13 : .3, 0, reach(n[a], n[b]));
  tags.push({ ball: n[8], text: 'still open', born: born[8] + .2 });
  ends.how = n[6];
  stops.how = { top: n[0] };
}
// One question leads to the next
order.slice(1).forEach((name, i) => {
  const next = dice(77 + i * 13), from = ends[order[i]], a = balls[from], stop = stops[name], k = step(name, 0);
  const goal = stop.top ?? ball(stop.at[0], stop.at[1] + (stop.h / 2) * (stop.shape === 2 ? .7 : 1) + .1, stop.at[2] - (stop.shape === 4 ? 2.4 : 1.1), .5, 1, k - .22), b = balls[goal];
  const first = Math.max(k - 1.15, a[5] + .1), pace = (b[5] - .17 - first) / 4;
  let last = from;
  for (let j = 1; j < 5; j++) {
    const t = j / 5, me = ball(mix(a[0], b[0], t) + (next() - .5) * 5, mix(a[1], b[1], t) + (next() - .5) * 5, mix(a[2], b[2], t) - 2 - next() * 4, .34 + next() * .3, 1, first + (j - 1) * pace + .17);
    rod(last, me, .13, 1, first + (j - 1) * pace);
    last = me;
  }
  rod(last, goal, .13, 1, first + 4 * pace);
});
// All the passages that nobody has asked for yet: evenly spread, and past every edge of the last view,
// which is wide on a desk and tall on a phone
{
  const next = dice(31), first = balls.length, cell = 4.5, cells = new Map(), small = [];
  const isSeen = (x, y) => [[200, 92], [130, 122], [88, 205]].some(([w, h]) => Math.abs(x) < w && Math.abs(y) < h);
  for (let row = -46; row <= 46; row++) for (let column = -45; column <= 45; column++) {
    const x = (column + next() * .96) * cell, y = (row + next() * .96) * cell, front = next() < .11, z = front ? Z + 9 + next() * 14 : Z - 11 - next() ** 1.4 * 46;
    if (!isSeen(x, y)) continue;
    const p = [whole[0] + x, whole[1] + y, z];
    // Nothing passes in front of a film
    if (front && [...Object.values(stops), { at: howAt, w: 18, h: 20 }].some(({ at, w, h }) => at && Math.abs(p[0] - at[0]) < w / 2 + 13 && Math.abs(p[1] - at[1]) < h / 2 + 12)) continue;
    cells.set(row * 1000 + column, small.length);
    small.push([...p, row, column]);
    ball(...p, .22 + next() ** 3 * .62, 0, -9, 2);
  }
  const done = new Set();
  small.forEach((p, i) => {
    const near = [];
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) {
      const j = cells.get((p[3] + a) * 1000 + p[4] + b);
      if (j === undefined || j === i) continue;
      const q = small[j], far = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + ((p[2] - q[2]) * 1.4) ** 2;
      if (far < 130) near.push([far, j]);
    }
    near.sort((a, b) => a[0] - b[0]).slice(0, 2).forEach(([, j]) => {
      const key = Math.min(i, j) * small.length + Math.max(i, j);
      if (!done.has(key)) { done.add(key); rod(first + i, first + j, .075, 0, -9); }
    });
  });
}

// ---- Shaders
const shared = `#version 300 es
precision highp float;
uniform mat4 uView; uniform vec4 uLens; uniform vec4 uGo;
// uLens: focal x, focal y, shift x, shift y. uGo: how far, time, speed
vec4 screen(vec3 v){ const float n=.3,f=900.; return vec4(v.x*uLens.x-v.z*uLens.z, v.y*uLens.y-v.z*uLens.w, -v.z*(f+n)/(f-n)-2.*f*n/(f-n), -v.z); }
`;
const moved = `
// Before -15 is the name, which one leaves behind
float grown(float birth){ if(birth<-15.) return 1.-smoothstep(3.,4.,uGo.x); float t=clamp((uGo.x-birth)/.4,0.,1.); float s=t-1.; return 1.+2.7*s*s*s+1.7*s*s; }
// The place of a ball: it sways, trails behind a fast scroll, and drifts its own way when the ink reaches it
vec3 place(vec4 p, float seed, float hot){
  vec3 q=p.xyz+vec3(sin(uGo.y*.5+seed*6.),cos(uGo.y*.42+seed*9.),sin(uGo.y*.37+seed*4.))*.09*(1.+p.w*.0);
  q.y+=uGo.z*(.25+fract(seed*7.3)*1.1);
  q+=vec3(sin(seed*40.),cos(seed*57.),sin(seed*23.))*hot*.2;
  return (uView*vec4(q,1.)).xyz;
}`;
const dots = `
uniform sampler2D uNoise; uniform vec4 uAir; uniform vec4 uQuiet[3]; uniform vec2 uPage; uniform float uNight, uDot, uLeave; // uLeave: how much of the picture has left at the top
// uAir: near from, near to, far from, far to. uQuiet: where words stand right now (centre, half size), kept clear; uPage: half the window in pixels
float grain(float k){ return texelFetch(uNoise, ivec2(mod(floor(gl_FragCoord.xy/uDot)+k*vec2(19.,37.),64.)),0).r*.98+.01; }
const vec3 L=vec3(-.46,.6,.655);
float words(vec2 at){ float near=1e3; for(int i=0;i<3;i++) near=min(near,length(max(abs(at-uQuiet[i].xy)-uQuiet[i].zw,0.)*uPage)); return 1.-smoothstep(14.,min(130.,uPage.x*.3),near); }
void air(float far, float kind, vec2 at){
  float a=smoothstep(uAir.x,uAir.y,far)*(1.-smoothstep(uAir.z,uAir.w,far));
  float w=words(at); a*=kind>1.5?1.-w:1.-w*.93;
  a*=mix(1.,smoothstep(-1.,-.55,at.y),smoothstep(0.,.12,uLeave));
  if(a<grain(1.)) discard;
}
vec3 ink(vec3 n, float strong, float edge){
  float l=max(dot(n,L),0.), s=uNight>.5?mix(.1+.62*l*l,.5+.75*l,strong):mix(.42+.95*l,.06+.62*l*l,strong);
  if(uNight<.5&&edge>0.) s=0.;
  return vec3(step(grain(0.),s));
}`;
const ballV = shared + moved + `
layout(location=0) in vec2 c; layout(location=1) in vec4 aAt; layout(location=2) in vec4 aIs; layout(location=3) in float aHot; // strong, birth, kind, seed
out vec2 u; out vec3 vAt; out vec4 vIs; out vec2 vScreen; out float vWide;
uniform vec2 uSize;
void main(){ float r=aAt.w*max(grown(aIs.y),0.); vec3 v=place(aAt,aIs.w,aHot); r=max(r,step(.001,r)*-v.z*2.2/(uLens.y*uSize.y));
  u=c*1.04; vAt=v; vIs=vec4(aIs.x+aHot*(aIs.x>.5?-.22:abs(aIs.z-1.)<.3?.12:.95),r,aIs.z,0.); vWide=r*uLens.y*uSize.y*.5/max(-v.z,.01);
  gl_Position=screen(v+vec3(u*r,0.)); if(r<=0.||v.z>-.4) gl_Position=vec4(2.,2.,2.,1.); vec4 s=screen(v); vScreen=s.xy/s.w; }`;
const ballF = `#version 300 es
precision highp float;
in vec2 u; in vec3 vAt; in vec4 vIs; in vec2 vScreen; in float vWide; out vec4 o; uniform mat4 uView; uniform sampler2D uSigns;` + dots + `
void main(){ float q=dot(u,u); if(q>1.) discard; vec3 n=vec3(u,sqrt(1.-q)); air(-vAt.z,vIs.z,vScreen);
  float z=min(vAt.z+n.z*vIs.y,-.31); const float N=.3,F=900.; float d=(-z*(F+N)/(F-N)-2.*F*N/(F-N))/-z; gl_FragDepth=d*.5+.5;
  float strong=uNight>.5&&abs(vIs.z-1.)<.3?max(vIs.x,.7):vIs.x; // its number stays readable
  vec3 c=ink(n,strong,sqrt(q)*vWide-(vWide-1.5*uDot));
  // A sign is printed on the ball: it lies along the surface and turns with it
  vec3 m=transpose(mat3(uView))*n; vec2 p=vec2(m.x,-m.y)*acos(clamp(m.z,-1.,1.))/max(length(m.xy),1e-4)/1.55+.5;
  float sign=floor((vIs.z-1.)*100.+.5), print; vec2 spot=vec2((sign-1.+clamp(p.x,.01,.99))/8.,clamp(p.y,.01,.99)); print=texture(uSigns,spot).r;
  // White on black needs solid ink around it
  if(sign==1.&&m.z>0.&&uNight<.5) c=mix(c,vec3(0.),smoothstep(.04,.16,textureLod(uSigns,spot,5.).r));
  if(sign>.5&&sign<8.5&&m.z>0.) c=mix(c,vec3(uNight<.5&&vIs.x>.5?1.:0.),smoothstep(.35,.65,print));
  o=vec4(c,1.); }`;
const rodV = shared + moved + `
layout(location=0) in vec2 c; layout(location=1) in vec4 aA; layout(location=2) in vec4 aB; layout(location=3) in vec4 aIs; layout(location=4) in vec2 aSeed; layout(location=5) in vec2 aHot;
out float u; out vec3 vN, vS, vAt; out vec3 vIs; out vec2 vScreen; out float vR; flat out vec4 vA, vB, vTip; uniform vec2 uSize;
void main(){ float t=aIs.z<-15.?1.-smoothstep(3.,4.,uGo.x):clamp((uGo.x-aIs.z)/.2,0.,1.); vec3 a=place(aA,aSeed.x,aHot.x), b=place(aB,aSeed.y,aHot.y), far=b; float hot=mix(aHot.x,aHot.y,c.x*.5+.5);
  float px=2.2/(uLens.y*uSize.y); vA=vec4(a,max(aA.w,-a.z*px)); 
  // The ball at its end grows a little later than the rod
  float ready=aIs.z<-5.?1.:max(grown(aIs.z+.17),0.); vB=vec4(far,ready<.05?-99.:max(aB.w*ready,-far.z*px)); b=mix(a,b,t*t*(3.-2.*t));
  if(a.z>-.35&&b.z>-.35||t<=0.){ gl_Position=vec4(2.,2.,2.,1.); return; }
  if(a.z>-.35) a=mix(b,a,(b.z+.35)/(b.z-a.z)); if(b.z>-.35) b=mix(a,b,(a.z+.35)/(a.z-b.z));
  vec3 m=mix(a,b,c.x*.5+.5), x=normalize(b-a+1e-5), s=normalize(cross(x,m)); float r=max(aIs.x*(1.+hot*(aIs.y>.5?0.:.9)),-m.z*1.5/(uLens.y*uSize.y));
  u=c.y; vR=r; vS=s; vN=cross(s,x); if(dot(vN,m)>0.) vN=-vN;
  // Seen from its end, the round surface reaches further than the axis
  vec3 e=normalize(-m); m+=x*c.x*min(r*abs(dot(e,x))/max(length(e-x*dot(e,x)),.05),r*8.); if(m.z>-.35) m.z=-.35; vAt=m; vTip=vec4(b,t<1.?1.:0.); vIs=vec3(aIs.y+hot*(aIs.y>.5?-.22:.95),r*uLens.y*uSize.y*.5/max(-m.z,.01),aIs.w);
  gl_Position=screen(m+s*u*r); vec4 q=screen(m); vScreen=q.xy/q.w; }`;
const rodF = `#version 300 es
precision highp float;
in float u, vR; in vec3 vN, vS, vAt; in vec3 vIs; in vec2 vScreen; flat in vec4 vA, vB, vTip; out vec4 o;` + dots + `
uniform vec2 uSize;
void main(){ air(-vAt.z,vIs.z,gl_FragCoord.xy/uSize*2.-1.); float up=sqrt(max(0.,1.-u*u)); vec3 n=vS*u+vN*up, e=normalize(-vAt);
  // The place on the round rod that is seen here, so that rod and ball meet in a curve
  vec3 p=vAt+e*min(vR*up/max(dot(e,vN),.05),vR*9.);
  vec3 l=vTip.xyz-vA.xyz; float edge=abs(u);
  if(vTip.w>0.){ // while it grows it has a round tip
    float len=length(l); vec3 x=l/max(len,1e-4), C=vTip.xyz-x*min(vR,len);
    if(dot(p-C,x)>0.){ vec3 d=normalize(vAt+vS*u*vR); float b=dot(d,C), k=b*b-dot(C,C)+vR*vR; if(k<0.) discard; p=d*(b-sqrt(k)); n=(p-C)/vR; edge=sqrt(max(0.,1.-k/(vR*vR))); }
  }
  float part=dot(p-vA.xyz,l)/max(dot(l,l),1e-6); if(part<0.||part>1.) discard;
  edge=vIs.y<1.3*uDot?-1.:edge*vIs.y-(vIs.y-1.25*uDot);
  // An ink line and some shade where they touch
  float gap=min(distance(p,vA.xyz)-vA.w,distance(p,vB.xyz)-vB.w); if(vIs.y>2.5*uDot&&gap*vIs.y/vR<1.3*uDot) edge=1.;
  vec3 c=ink(n,vIs.x,edge); if(vIs.y>2.5*uDot&&exp(-max(gap,0.)/(vR*.7))*.6>grain(2.)) c=vec3(0.);
  o=vec4(c,1.); }`;
const filmV = shared + `
layout(location=0) in vec2 c; uniform mat4 uAt; uniform vec4 uForm; uniform vec2 uWide; // uForm: shape, curl, rolled, bend
out vec2 uv; out vec3 vN, vL, vAt; out vec2 vScreen;
vec2 curled(float s,float k){ return abs(k)<.0005?vec2(s,0.):vec2(sin(s*k)/k,(1.-cos(s*k))/k); }
vec3 form(vec2 p){ float k=uForm.x; vec2 h=uWide*.5, q=p*h;
  if(k==2.){ float a=p.x*3.14159,b=p.y*1.5708; return vec3(sin(a)*cos(b),sin(b),cos(a)*cos(b))*h.x*max(1.-uForm.z,.02); }
  float t=uGo.y;
  if(k==4.){ float w=p.x*2.3+t*.55+uGo.x*2.; q.x*=1.-uForm.z*.9; return vec3(q.x, q.y+sin(w*.8)*.5, sin(w)*(1.5+uForm.z*4.)+uForm.w*q.x*q.x*.03); }
  if(k==1.){ // a scroll: it is rolled up at both ends, and unrolls as one comes near
    float open=h.y*(1.-uForm.z*.92), s=q.y, e=abs(s)-open*.86; vec2 r=vec2(abs(s),0.);
    if(e>0.){ float R=.85,a=e/R; r=vec2(open*.86+sin(a)*R,(1.-cos(a))*R*(1.-.05*a)); }
    vec2 x=curled(q.x,uForm.y); return vec3(x.x,sign(s)*r.x,r.y+x.y+uForm.w*s*s*.02+sin(s*.5+t*.6)*.1); }
  float roll=uForm.z; vec2 x=curled(q.x,uForm.y*(k==3.?1.:-1.)+roll*(k==3.?.17:.5)); vec3 v=vec3(x.x,q.y,x.y);
  v.z+=uForm.w*(q.y*q.y+q.x*q.x*.3)*.022+sin(q.x*.35+q.y*.3+t*.7)*.13;
  if(k==3.){ float d=(p.x-p.y)*.5-.42; if(d>0.){ v.z+=d*d*h.x*2.6; v.xy+=vec2(-1.,1.)*d*d*h.x*.8; } } // a corner lifts
  return v; }
void main(){ vec3 p=form(c); const float e=.012; vec2 d=vec2(c.x>.9?-e:e,c.y>.9?-e:e);
  vec3 n=cross((form(c+vec2(d.x,0.))-p)*sign(d.x),(form(c+vec2(0.,d.y))-p)*sign(d.y));
  if(uForm.x==2.) n=p; vL=p/uWide.x*2.; vN=mat3(uView)*mat3(uAt)*normalize(n+1e-6); uv=c; vec4 v=uView*uAt*vec4(p,1.); vAt=v.xyz; gl_Position=screen(v.xyz); vScreen=gl_Position.xy/gl_Position.w; }`;
const filmF = `#version 300 es
precision highp float;
in vec2 uv; in vec3 vN, vL, vAt; in vec2 vScreen; out vec4 o; uniform sampler2D uFilm; uniform vec4 uCrop; uniform vec3 uGround; uniform vec4 uForm; uniform vec2 uWide; uniform float uShow;` + dots + `
void main(){ float a=smoothstep(uAir.x,uAir.y,-vAt.z)*uShow; // it comes out of the dots, and stays behind the words
  a*=1.-words(vScreen)*(1.-smoothstep(.55,1.,uShow));
  if(a<grain(1.)) discard;
  bool ball=uForm.x==2.; vec3 n=normalize(vN); bool back=!ball&&!gl_FrontFacing; if(back) n=-n;
  // A ball wears the film like a label: the way along its surface counts, so that letters keep their size as it turns
  vec3 q=normalize(vL+1e-6); float away=acos(clamp(q.z,-1.,1.)); vec2 lie=q.xy*away/max(length(q.xy),1e-4);
  vec2 p=ball?vec2(lie.x,-lie.y)/1.76+.5:vec2(uv.x,-uv.y)*.5+.5; bool on=!back&&(!ball||vL.z>-.5)&&all(greaterThan(p,vec2(.004)))&&all(lessThan(p,vec2(.996)));
  vec2 t=mix(uCrop.xy,uCrop.zw,p); if(any(lessThan(t,vec2(0.)))||any(greaterThan(t,vec2(1.)))) on=false;
  vec3 g=back?uGround*.72:uGround, c=on?texture(uFilm,t,-.6).rgb:g; if(!on) texture(uFilm,vec2(.5));
  float l=max(dot(n,L),0.), dark=dot(uGround,vec3(.3,.6,.1))<.03?1.:0.;
  if(ball) l+=.6*smoothstep(.45,.97,dot(n,normalize(-vAt)));
  float shade=smoothstep(.5,-.06,l), shine=pow(max(dot(reflect(-L,n),normalize(-vAt)),0.),ball?26.:14.);
  if(dark>.5){ c+=vec3(step(grain(2.),(ball?.4:.09)*pow(1.-max(dot(n,normalize(-vAt)),0.),ball?1.6:1.)+shine*(ball?.3:.12)))*.85; }
  else { c*=1.-.2*shade; vec2 rim=min(p,1.-p); float calm=ball&&on?smoothstep(0.,.16,min(rim.x,rim.y)):0.; if(shade*(.8-.45*calm)>grain(2.)) c*=uNight>.5?.25:.22; if(!on&&shine*.3>grain(3.)) c=mix(c,vec3(1.),.75); }
  vec2 w=fwidth(uv); vec2 m=(1.-abs(uv))/w; if(!ball&&min(m.x,m.y)<1.6*uDot) c=dark>.5?vec3(1.):mix(g*.25,vec3(0.),.5);
  if(ball&&uNight<.5&&dot(n,normalize(-vAt))<.17) c=vec3(0.);
  o=vec4(min(c,1.),1.); }`;

const build = (v, f) => {
  const program = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getAttachedShaders(program).map(s => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(program));
  const at = {};
  for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(program, i); at[name.replace('[0]', '')] = gl.getUniformLocation(program, name); }
  return { program, at };
};
let P;
try { P = { ball: build(ballV, ballF), rod: build(rodV, rodF), film: build(filmV, filmF) }; } catch (error) { console.error(error); return; }

const buffer = (values, kind = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, values, gl.STATIC_DRAW); return b; };
const shape = (corners, values, parts) => {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  buffer(corners);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  if (values) {
    buffer(new Float32Array(values.flat()));
    const wide = parts.reduce((a, b) => a + b);
    parts.reduce((from, n, i) => {
      gl.enableVertexAttribArray(i + 1);
      gl.vertexAttribPointer(i + 1, n, gl.FLOAT, false, wide * 4, from * 4);
      gl.vertexAttribDivisor(i + 1, 1);
      return from + n;
    }, 0);
  }
  return vao;
};
const square = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
const seed = i => (i * .61803) % 1;
const ballShape = shape(square, balls.map(([x, y, z, r, strong, birth, kind], i) => [x, y, z, r, strong, birth, kind, seed(i)]), [4, 4]);
const rodShape = shape(square, rods.map(([a, b, r, strong, birth]) => [...balls[a].slice(0, 4), ...balls[b].slice(0, 4), r, strong, birth, balls[a][6] === 2 && balls[b][6] === 2 ? 2 : 0, seed(a), seed(b)]), [4, 4, 4, 2]);
// How much ink of the pointer each ball holds, and each end of a rod
const ballHot = new Float32Array(balls.length), rodHot = new Float32Array(rods.length * 2);
const pour = (vao, place, n, values) => {
  gl.bindVertexArray(vao);
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, values, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(place);
  gl.vertexAttribPointer(place, n, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(place, 1);
  return b;
};
const ballInk = pour(ballShape, 3, 1, ballHot), rodInk = pour(rodShape, 5, 2, rodHot);
// The ink runs from the ball at the pointer along the links, far along some and not at all along others
const links = balls.map(() => []), wanted = new Float32Array(balls.length), late = new Float32Array(balls.length);
rods.forEach(([a, b, , , birth], i) => {
  const way = .1 + seed(i * 7 + 3) ** 2 * .55;
  links[a].push([b, way, birth]);
  links[b].push([a, way, birth]);
});
let touched = -1, wet = false;
const touch = (which, p) => {
  if (which === touched) return;
  touched = which;
  wanted.fill(0);
  if (which < 0) return;
  wanted[which] = 1; late[which] = 0;
  const open = [which];
  while (open.length) {
    const i = open.shift();
    for (const [j, way, birth] of links[i]) {
      const ink = wanted[i] - way;
      if (birth < p && ink > .06 && ink > wanted[j]) { wanted[j] = ink; late[j] = 1 - ink; open.push(j); }
    }
  }
};
const soak = dt => {
  let most = 0;
  for (let i = 0; i < ballHot.length; i++) {
    const to = wanted[i], is = ballHot[i];
    if (to === is) continue;
    ballHot[i] = Math.abs(to - is) < .004 ? to : is + (to - is) * (1 - Math.exp(-dt * (to > is ? 9 / (1 + late[i] * 5) : .9 + seed(i) * 2.6)));
    most = Math.max(most, ballHot[i]);
  }
  if (!most && !wet) return false;
  wet = most > 0;
  rods.forEach(([a, b], i) => { rodHot[i * 2] = ballHot[a]; rodHot[i * 2 + 1] = ballHot[b]; });
  gl.bindBuffer(gl.ARRAY_BUFFER, ballInk); gl.bufferSubData(gl.ARRAY_BUFFER, 0, ballHot);
  gl.bindBuffer(gl.ARRAY_BUFFER, rodInk); gl.bufferSubData(gl.ARRAY_BUFFER, 0, rodHot);
  return wet;
};
const NX = 72, NY = 48, cloth = [];
for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
  const [a, b, c, d] = [x / NX, (x + 1) / NX, y / NY, (y + 1) / NY].map(v => v * 2 - 1);
  cloth.push(a, c, b, c, a, d, a, d, b, c, b, d);
}
const clothShape = shape(new Float32Array(cloth));
gl.bindVertexArray(null);

const texture = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); return t; };
const noise = texture();
gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 64, 64, 0, gl.RED, gl.UNSIGNED_BYTE, Uint8Array.from(atob(data.noise), c => c.charCodeAt(0)));
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

// The signs, white on black, drawn again when the font is there
const sheet = texture();
const write = () => {
  const paper = document.createElement('canvas'), pen = paper.getContext('2d');
  paper.width = 256 * signs.length; paper.height = 256;
  pen.fillRect(0, 0, paper.width, 256);
  pen.fillStyle = '#fff'; pen.textAlign = 'center'; pen.font = '700 200px "Familjen Grotesk",system-ui,sans-serif';
  signs.forEach((sign, i) => {
    const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = pen.measureText(sign);
    pen.fillText(sign, i * 256 + 128, 128 + (up - down) / 2);
  });
  gl.bindTexture(gl.TEXTURE_2D, sheet);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paper);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
};
write();

// ---- The films
const finest = gl.getExtension('EXT_texture_filter_anisotropic');
const films = Object.entries(stops).filter(([, stop]) => stop.w).map(([name, stop]) => {
  const film = { ...stop, name, video: world.querySelector(`[data-stop=${name}] video`), texture: texture(), k: step(name, 0), last: -1, poster: '' };
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128]));
  for (const [key, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
  if (finest) gl.texParameterf(gl.TEXTURE_2D, finest.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  gl.generateMipmap(gl.TEXTURE_2D);
  return film;
});
const fill = (film, source) => {
  gl.bindTexture(gl.TEXTURE_2D, film.texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
  gl.generateMipmap(gl.TEXTURE_2D);
  dirty = true;
};
const refresh = film => {
  const { video } = film, file = video.dataset.film;
  if (film.poster !== file) {
    film.poster = file;
    film.last = -1;
    const image = new Image();
    image.onload = () => { if (film.poster === file && film.last < 0) fill(film, image); };
    image.src = `images/${file}.jpg`;
  }
  if (video.readyState > 1 && video.dataset.now === file && !video.seeking && video.currentTime !== film.last && (video.currentTime > 0)) { film.last = video.currentTime; fill(film, video); }
};

// ---- Labels: which passage a ball is
const labels = document.createElement('div');
labels.className = 'labels';
labels.setAttribute('aria-hidden', 'true');
stage.after(labels);
for (const tag of tags) {
  tag.box = document.createElement('span');
  tag.box.textContent = tag.text;
  labels.append(tag.box);
}

// ---- Where the page is, and where the camera is
root.classList.add('world');
let texts = [], W = 0, H = 0, ratio = 1, dirty = true, tall = false;
const FOV = Math.tan(.33);
const layout = () => {
  W = stage.clientWidth; H = stage.clientHeight;
  if (!W || !H) return;
  ratio = Math.min(devicePixelRatio || 1, 2);
  if (W * H * ratio * ratio > 5e6) ratio = Math.sqrt(5e6 / W / H);
  stage.width = Math.round(W * ratio); stage.height = Math.round(H * ratio);
  tall = W < H * .95 || W < 760;
  const top = scrollY - 0, aspect = W / H;
  const words = name => [...world.querySelectorAll(`[data-stop=${name}] .say`)];
  // How far away a thing of this size fills that part of the screen
  const away = (w, h, fw, fh) => Math.max(w / (fw * aspect), h / fh) / (2 * FOV);
  for (const key of keys) {
    const stop = stops[key.name], side = tall ? 0 : stop?.side;
    const box = (words(key.name)[key.name === 'how' ? key.kind : 0] || world).getBoundingClientRect();
    const mid = box.top + top + box.height / 2;
    if (key.name === 'name') Object.assign(key, tall
      ? { scroll: 0, to: [-9.6, 0, 0], far: away(9, 5, 1, .5), yaw: 0, pitch: 0, shift: [0, .3] }
      : { scroll: 0, to: [0, 0, 0], far: away(27.6, 5, .94, .6), yaw: 0, pitch: 0, shift: [0, .26] });
    else if (key.name === 'how') Object.assign(key, { scroll: mid - H * (tall ? .74 : .5), to: [howAt[0] + .8, howAt[1] - .8 - key.kind * .3, howAt[2]], far: away(15, 18, tall ? .86 : .46, tall ? .56 : .84),
      yaw: -.42 + key.kind * .3, pitch: .1 - key.kind * .05, shift: tall ? [0, .3] : [.42, 0] });
    else if (key.kind === 0) Object.assign(key, { scroll: mid - H * (tall ? .74 : .5), to: stop.at, far: away(stop.w, stop.h, tall ? .9 : stop.shape === 4 ? .57 : .53, tall ? .5 : stop.shape === 2 ? .84 : .74),
      yaw: mix(...stop.yaw, .42) * (tall ? .5 : 1), pitch: stop.pitch, shift: tall ? [0, .34] : [side * .4, .1] });
    else if (key.name === 'tree') Object.assign(key, { scroll: mid + H * .62, to: whole, far: away(tall ? 150 : 164, 122, 1, 1), yaw: .16, pitch: -.08, shift: [0, 0] });
    else Object.assign(key, { scroll: mid + H * (tall ? .1 : .3), to: [stop.at[0], stop.at[1] - stop.h / 2 - 6, stop.at[2]], far: away(17, 15, tall ? .95 : .6, tall ? .7 : .86), yaw: stop.yaw[1], pitch: stop.pitch + .22, shift: [side * .12, 0] });
  }
  texts = [...world.querySelectorAll('.intro, .say')].map(box => {
    const all = document.createRange(); all.selectNodeContents(box);
    const lines = [], walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) if (walk.currentNode.data.trim()) { all.selectNodeContents(walk.currentNode); lines.push(...all.getClientRects()); }
    const [l, t, r, b] = [Math.min(...lines.map(o => o.left)), Math.min(...lines.map(o => o.top)), Math.max(...lines.map(o => o.right)), Math.max(...lines.map(o => o.bottom))];
    return box.matches('.intro') ? [W / 2, (t + b) / 2 + top, W, (b - t) / 2 + 30] : [(l + r) / 2, (t + b) / 2 + top, (r - l) / 2, (b - t) / 2]; // centre and half size, on the page
  });
  dirty = true;
};
const now = { p: 0, speed: 0, x: 0, y: 0 };
const goal = () => {
  const y = scrollY;
  let i = 0;
  while (i < keys.length - 2 && y > keys[i + 1].scroll) i++;
  const a = keys[i], b = keys[i + 1];
  return i + clamp((y - a.scroll) / Math.max(1, b.scroll - a.scroll));
};
const pose = p => {
  const i = Math.min(keys.length - 2, Math.floor(p)), t = p - i, a = keys[i], b = keys[i + 1], s = mix(ease(t), t, .22);
  const between = name => a[name].map((v, j) => mix(v, b[name][j], s));
  // On a long way the camera steps back in the middle
  const way = Math.hypot(...a.to.map((v, j) => v - b.to[j])), lift = i && b.to !== whole ? Math.sin(Math.PI * t) ** 2 * way * .22 : 0;
  return { to: between('to'), far: Math.exp(mix(Math.log(a.far), Math.log(b.far), s)) + lift, yaw: mix(a.yaw, b.yaw, s) + (i ? Math.sin(Math.PI * t) * .1 : 0), pitch: mix(a.pitch, b.pitch, s), shift: between('shift'), wide: b.to === whole ? s : 0 };
};
let mouse = [0, 0], isOver = false, clock = 0, before = 0, seen = true, running = false;
const mat = (yaw, pitch, roll) => {
  const [a, b, c, d, e, f] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  return [a * e + b * d * f, c * f, -b * e + a * d * f, -a * f + b * d * e, c * e, b * f + a * d * e, b * c, -d, a * c]; // columns
};

const draw = time => {
  running = false;
  const dt = Math.min(.05, (time - before) / 1000 || .016), still = 'still' in root.dataset;
  before = time;
  if (!still) clock += dt;
  const want = goal(), old = now.p;
  now.p += (want - now.p) * (1 - Math.exp(-dt * 9));
  if (Math.abs(want - now.p) < .0004) now.p = want;
  const speed = clamp((now.p - old) / dt, -2.4, 2.4);
  now.speed += (speed - now.speed) * (1 - Math.exp(-dt * 7));
  now.x += (mouse[0] - now.x) * (1 - Math.exp(-dt * 6));
  now.y += (mouse[1] - now.y) * (1 - Math.exp(-dt * 6));
  const wetter = soak(dt);
  const moving = Math.abs(now.speed) > .002 || Math.abs(want - now.p) > 0 || Math.abs(mouse[0] - now.x) + Math.abs(mouse[1] - now.y) > .002 || wetter;
  for (const film of films) if (Math.abs(film.k - now.p) < 6 || now.p > keys.length - 2.6) refresh(film);
  if (!still || moving || dirty) paint();
  dirty = false;
  if (seen && !document.hidden) { running = true; requestAnimationFrame(draw); }
};
const paint = () => {
  const cam = pose(now.p), dark = isDark(), aspect = W / H, focus = 1 / (2 * FOV) * 2;
  const yaw = cam.yaw + now.x * .13, pitch = clamp(cam.pitch - now.y * .09, -1, 1);
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  const back = [sy * cp, sp, cy * cp], right = [cy, 0, -sy], up = [-sy * sp, cp, -cy * sp];
  const eye = cam.to.map((v, i) => v + back[i] * cam.far), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const view = [right[0], up[0], back[0], 0, right[1], up[1], back[1], 0, right[2], up[2], back[2], 0, -dot(right, eye), -dot(up, eye), -dot(back, eye), 1];
  const lens = [focus / aspect, focus, cam.shift[0], cam.shift[1]];
  // Which ball is at the pointer
  let nearest = -1, best = isOver ? 70 : 0;
  if (isOver) for (let i = 0; i < balls.length; i++) {
    const [x, y, z, r, , birth] = balls[i];
    if (birth > now.p || birth < -15 && now.p > 3) continue;
    const far = -(view[2] * x + view[6] * y + view[10] * z + view[14]);
    if (far < 2 || far > cam.far + mix(30, 95, cam.wide)) continue;
    const sx = (view[0] * x + view[4] * y + view[8] * z + view[12]) * lens[0] / far + lens[2] - mouse[0], sy = (view[1] * x + view[5] * y + view[9] * z + view[13]) * lens[1] / far + lens[3] - mouse[1];
    const off = Math.hypot(sx * W, sy * H) / 2 - r * lens[1] / far * H * .5 + (i === touched ? -8 : 0);
    if (off < best) { best = off; nearest = i; }
  }
  touch(nearest, now.p);
  const ground = dark ? 0 : 1;
  // The clear places go up with their words
  const quiet = texts.map(([x, y, w, h]) => [x / W * 2 - 1, 1 - (y - scrollY) / H * 2, w / W * 2, h / H * 2]).sort((a, b) => Math.abs(a[1]) - a[3] - Math.abs(b[1]) + b[3]).slice(0, 3);
  const gone = clamp(-stage.getBoundingClientRect().top / H);
  gl.viewport(0, 0, stage.width, stage.height);
  gl.clearColor(ground, ground, ground, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, noise);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, sheet);
  gl.activeTexture(gl.TEXTURE0);
  // Between the name and the first film one sees further, so that it is never empty
  const first = now.p < 1 ? Math.sin(Math.PI * now.p) : 0;
  const use = ({ program, at }) => {
    gl.useProgram(program);
    gl.uniformMatrix4fv(at.uView, false, view);
    gl.uniform4f(at.uLens, ...lens);
    gl.uniform4f(at.uGo, now.p, clock, now.speed * .5 * (1 - cam.wide), 0);
    gl.uniform1i(at.uNoise, 1);
    if (at.uSigns) gl.uniform1i(at.uSigns, 2);
    gl.uniform4f(at.uAir, 1.5, 6, cam.far + mix(12, 60, cam.wide) + first * 14, cam.far + mix(48, 130, cam.wide) + first * 42);
    gl.uniform4fv(at.uQuiet, quiet.flat());
    gl.uniform2f(at.uPage, W / 2, H / 2);
    gl.uniform1f(at.uNight, dark ? 1 : 0);
    gl.uniform1f(at.uLeave, gone);
    gl.uniform1f(at.uDot, Math.max(1, Math.round(ratio * .75)) );
    if (at.uSize) gl.uniform2f(at.uSize, stage.width, stage.height);
    return at;
  };
  let at = use(P.film);
  gl.uniform1i(at.uFilm, 0);
  gl.bindVertexArray(clothShape);
  for (const film of films) {
    const ahead = film.k - now.p, rolled = ease(clamp((ahead - .12) / .75)), near = Math.max(ahead, -1);
    // A film starts far behind the graph and unseen; the first one waits until the first words are gone
    const from = film.name === 'demo' ? .62 : .98, show = ease(clamp((from - ahead) / .42));
    if (show <= 0) continue;
    // A ball rolls in, and then keeps its face towards the reader
    const eye = [0, 2].map(i => -(view[i * 4] * view[12] + view[i * 4 + 1] * view[13] + view[i * 4 + 2] * view[14]));
    const face = film.shape === 2 ? Math.atan2(eye[0] - film.at[0], eye[1] - film.at[2]) * .85 - .06 : 0;
    const spin = film.shape === 2 ? Math.max(near, 0) * 1.3 : near * .35;
    const m = mat(clamp(spin, -.35, 1.6) * (cam.wide ? 1 - cam.wide : 1) + face * (1 - cam.wide) + now.x * -.05, 0, film.roll + near * .05 * (1 - cam.wide));
    const scale = mix(1, 1.45, cam.wide);
    gl.uniformMatrix4fv(at.uAt, false, [m[0] * scale, m[1] * scale, m[2] * scale, 0, m[3] * scale, m[4] * scale, m[5] * scale, 0, m[6] * scale, m[7] * scale, m[8] * scale, 0, film.at[0], film.at[1], film.at[2] - (film.back || 34) * (1 - show) ** 2, 1]);
    gl.uniform4f(at.uForm, film.shape, film.curl || 0, rolled, clamp(now.speed, -1.6, 1.6));
    gl.uniform2f(at.uWide, film.w, film.h);
    gl.uniform1f(at.uShow, show);
    gl.uniform4f(at.uCrop, ...(film.crop || [0, 0, 1, 1]));
    gl.uniform3f(at.uGround, ...hex(film.ground));
    gl.bindTexture(gl.TEXTURE_2D, film.texture);
    gl.drawArrays(gl.TRIANGLES, 0, cloth.length / 2);
  }
  use(P.rod); gl.bindVertexArray(rodShape); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, rods.length);
  use(P.ball); gl.bindVertexArray(ballShape); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, balls.length);
  gl.bindVertexArray(null);

  const reach = Math.max(62, Math.min(cam.far, 80) + 22) * (1 - cam.wide) + 62 * cam.wide;
  for (const tag of tags) {
    const [x, y, z, r] = balls[tag.ball], v = [0, 1, 2].map(i => view[i] * x + view[4 + i] * y + view[8 + i] * z + view[12 + i]);
    const far = -v[2], age = clamp((now.p - tag.born) / .15), show = far > 3 && far < reach && now.p - tag.born < 2.9 ? age : 0;
    if (!show) { if (tag.on) { tag.box.style.opacity = 0; tag.on = false; } continue; }
    const sx = (v[0] * lens[0] / far + lens[2]) * .5 + .5, sy2 = .5 - (v[1] * lens[1] / far + lens[3]) * .5, wide = r * lens[1] / far * H * .5;
    tag.on = true;
    // Behind passing words a label goes with its ball
    const high = sy2 * H + wide + 14;
    const off = Math.min(...quiet.map(([x, y, w, h]) => Math.hypot(Math.max(Math.abs(sx * 2 - 1 - x) - w, 0) * W / 2, Math.max(Math.abs(1 - high / H * 2 - y) - h, 0) * H / 2)));
    tag.box.style.opacity = show * clamp((reach - far) / 12) * ease(clamp((off - 14) / (Math.min(130, W * .15) - 14)));
    tag.box.style.transform = `translate(${sx * W}px,${sy2 * H + wide + 5}px) translateX(-50%)`;
  }
};
const wake = () => { dirty = true; if (!running && seen) { running = true; requestAnimationFrame(draw); } };
new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; if (seen) wake(); }).observe(stage);
new ResizeObserver(() => { layout(); wake(); }).observe(world);
new ResizeObserver(() => { layout(); wake(); }).observe(stage);
document.fonts?.ready.then(() => { write(); layout(); wake(); });
document.addEventListener('visibilitychange', wake);
night.addEventListener('change', wake);
new MutationObserver(wake).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-still'] });
addEventListener('scroll', wake, { passive: true });
addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse') return;
  const box = stage.getBoundingClientRect();
  mouse = [clamp((event.clientX - box.left) / W * 2 - 1, -1, 1), clamp(1 - (event.clientY - box.top) / H * 2, -1, 1)];
  isOver = true;
  wake();
}, { passive: true });
document.addEventListener('pointerleave', () => { mouse = [0, 0]; isOver = false; wake(); });
stage.addEventListener('webglcontextlost', () => { root.classList.remove('world'); });
layout(); if (location.hostname === '127.0.0.1') window.__w = { now, goal, keys, pose };
now.p = goal();
wake();
})();

// The two grid coordinates are distance around a closed curve and angle around its tube.
// Moving the frame in the shader keeps geometry stable as the glass flexes.
const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec2 uv;
uniform vec3 pose;
uniform float time,scale;
uniform int shape;
uniform vec4 orb;
out vec3 N,P;
out vec2 coord;
out float occlusion;
const float pi=3.14159265;
mat2 spin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 curve(float u){
 if(shape==1) return vec3(1.1*cos(u),1.08*sin(u),.48*sin(u*3.+time*.36));
 if(shape==2) return vec3(.445*(sin(u)+2.*sin(2.*u)),.445*(cos(u)-2.*cos(2.*u)),.45*sin(3.*u));
 return vec3(1.29*cos(u),.73*sin(2.*u),.50*sin(u));
}
// Analytic curve derivative avoids resampling the centreline for each normal.
vec3 tangent(float u){
 if(shape==1) return vec3(-1.1*sin(u),1.08*cos(u),1.44*cos(3.*u+time*.36));
 if(shape==2) return vec3(.445*(cos(u)+4.*cos(2.*u)),.445*(-sin(u)+4.*sin(2.*u)),1.35*cos(3.*u));
 return vec3(-1.29*sin(u),1.46*cos(2.*u),.50*cos(u));
}
mat3 frameAt(float u){
 vec3 t=normalize(tangent(u));
 vec3 a=normalize(cross(t,vec3(0,0,1)));
 return mat3(a,cross(a,t),curve(u));
}
void main(){
 float u=uv.x*2.*pi, v=uv.y*2.*pi;
 coord=vec2(u,v);
 vec3 p,n;
 if(orb.w==0.){
   float radius=shape==1?1.13:(shape==2?.74:1.);
   mat2 twist=spin(u*1.5+time*.22);
   vec2 offset=twist*(vec2(cos(v)*.47,sin(v)*.348)*radius);
   mat3 basis=frameAt(u);
   p=basis*vec3(offset,1.);
   vec3 dv=basis*vec3(twist*vec2(-sin(v)*.47,cos(v)*.348),0.);
   vec3 du=(frameAt(u+.002)-frameAt(u-.002))*vec3(offset,1.)
           +basis*vec3(-offset.y,offset.x,0.)*.006;
   n=normalize(cross(du,dv));
   if(dot(n,p-basis[2])<0.)n=-n;
   float z=pose.z;
   p.yz=spin(pose.x)*p.yz;n.yz=spin(pose.x)*n.yz;
   p.xz=spin(pose.y)*p.xz;n.xz=spin(pose.y)*n.xz;
   p.xy=spin(z)*p.xy;n.xy=spin(z)*n.xy;
   p*=scale;
   occlusion=smoothstep(-.88,.37,p.z);
 }else{
   n=vec3(cos(u)*sin(.5*v),sin(u)*sin(.5*v),cos(.5*v));
   p=n*orb.w+orb.xyz;occlusion=1.;
 }
 P=p;N=n;
 gl_Position=vec4(p.xy/2.03,-p.z*.34,1.);
}`

// Analytic studio strips and a ridged dielectric surface. The tangent normal
// comes from the interpolated position so the facets follow the actual twist.
const fragment = `#version 300 es
precision highp float;
in vec3 N,P;
in vec2 coord;
in float occlusion;
uniform float time, ribs;
uniform int material;
out vec4 color;
float bell(float x,float k){return exp(-x*x*k);}
float studio(vec3 r){
 float key=bell(r.y-.68-.14*r.x,185.)*smoothstep(-.36,.3,r.z);
 float strip=bell(r.x+.79,910.)*smoothstep(-.3,.65,r.y);
 float edge=bell(r.x-.84,380.)*smoothstep(-.35,.5,r.z);
 float top=bell(r.y-.94,340.);
 return key+strip+edge+top*.86;
}
void main(){
 vec3 n=normalize(N);
 vec3 view=normalize(vec3(-P.xy*.085,1.));
 if(dot(n,view)<0.)n=-n;
 vec3 refl=reflect(-view,n);
 float front=clamp(dot(n,view),0.,1.);
 float fres=pow(1.-front,3.);
 float u=coord.x,v=coord.y;
 vec3 rgb;
 if(material==0){
   vec3 du=dFdx(P),dv=dFdy(P);
   vec3 ribDir=normalize(du*dFdy(coord.x)-dv*dFdx(coord.x));
   if(dFdx(coord.y)*dFdy(coord.x)-dFdy(coord.y)*dFdx(coord.x)<0.)ribDir=-ribDir;
   float a=(v+.5*u)*ribs-time*1.8;
   float w=1.-smoothstep(.5,3.0,fwidth(a));
   float ridges=sin(a)*w;
   vec3 m=normalize(n+ribDir*(.096*ridges+.017*sin(2.*a)*w));
   vec3 r=reflect(-view,m);
   float glass=clamp(dot(m,view),0.,1.);
   float bands=.5+.5*cos(5.*v+2.5*u-time*.42);
   float fold=.5+.5*sin(3.*v+u*1.5+1.);
   float glow=clamp(.49+.39*sin(2.*v+u+time*.46)+.24*cos(3.*u-1.)+.25*P.y+.34*fold,0.,1.);
   float internal=bell(glass-.4,55.)+.5*bell(glass-.83,100.);
   float ray=(.5+.5*cos(a))*w;
   float energy=.17+glow*.7+.24*internal+.12*ray+.16*bands;
   vec3 ember=vec3(1.,.214,.024), honey=vec3(1.,.58,.135);
   rgb=mix(vec3(.09,.012,.004),ember,glow*.89+.13)*energy;
   rgb+=honey*(.14*internal+.12*pow(ray,5.)+.046*bands);
   rgb*=.47+.65*occlusion;
   rgb*=.62+.38*smoothstep(.018,.24,front);
   float fine=pow(max(0.,cos(a+.7)),12.)*w;
   rgb+=vec3(1.,.45,.12)*fine*(.16+.3*glow);
   rgb+=vec3(1.,.26,.06)*(.4*bell(glass-.19,440.)+.24*bell(glass-.94,580.));
   float shine=studio(r);
   float spec=.23*studio(refl)+shine*(.56+.45*ray)+.16*pow(max(0.,r.y),7.);
   rgb+=vec3(1.,.87,.76)*spec*(.51+.56*occlusion);
   rgb+=vec3(1.,.70,.43)*(.9*pow(fres,3.)+.22*fres);
   rgb+=vec3(1.,.64,.36)*bell(r.y+.62,2100.)*.79;
 }else{
   float l=studio(refl);
   float y=refl.y;
   float sky=smoothstep(.07,.7,y)*.43+.05;
   float warm=bell(y+.32+.2*refl.x,13.);
   rgb=vec3(.97,.94,.94)*sky+vec3(1.,.32,.08)*warm*(.56+.44*refl.x);
   rgb+=vec3(1.,.87,.74)*(fres*.68+l*.96);
   if(material==2) rgb=rgb*vec3(1.,.43,.18)+vec3(.82,.16,.012)*(.6+.4*n.y)+vec3(.8)*l;
 }
 color=vec4(rgb,1.);
}`

export type GlassInput = { index: number; paused: boolean; wake?: () => void }
export function mountGlass(canvas: HTMLCanvasElement, input: GlassInput) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' })
  if (!gl) return
  const shader = (source: string, type: number) => {
    const handle = gl.createShader(type)!
    gl.shaderSource(handle, source)
    gl.compileShader(handle)
    if (!gl.getShaderParameter(handle, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(handle) || 'shader')
    return handle
  }
  const program = gl.createProgram()!
  const stages = [shader(vertex, gl.VERTEX_SHADER), shader(fragment, gl.FRAGMENT_SHADER)]
  stages.forEach((s) => gl.attachShader(program, s))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('WebGL link')
  gl.useProgram(program)
  const location = (s: string) => gl.getUniformLocation(program, s)
  const pose = location('pose'),
    time = location('time'),
    scale = location('scale'),
    shape = location('shape'),
    orb = location('orb'),
    material = location('material')
  const buffers: WebGLBuffer[] = []
  const grid = (x: number, y: number) => {
    const verts: number[] = [],
      faces: number[] = []
    for (let i = 0; i <= x; i++)
      for (let j = 0; j <= y; j++) {
        verts.push(i / x, j / y)
        if (i < x && j < y) {
          const a = i * (y + 1) + j,
            b = a + y + 1
          faces.push(a, b, b + 1, a, b + 1, a + 1)
        }
      }
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    const vb = gl.createBuffer()!,
      ib = gl.createBuffer()!
    buffers.push(vb, ib)
    gl.bindBuffer(gl.ARRAY_BUFFER, vb)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0)
    gl.enableVertexAttribArray(0)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces), gl.STATIC_DRAW)
    return { vao, count: faces.length }
  }
  // Small planner cards need fewer triangles than the fullscreen landing scene.
  const compact = !!canvas.closest('.scene')
  gl.uniform1f(location('ribs'), compact ? 24 : 44)
  const landing = !!canvas.closest('.landing')
  const budget = landing && navigator.hardwareConcurrency <= 4
  const small = !compact && (budget || matchMedia('(max-width: 850px)').matches)
  const loop = compact || budget ? grid(160, 48) : small ? grid(208, 60) : grid(288, 80),
    ball = compact || small ? grid(24, 16) : grid(36, 24)
  gl.enable(gl.DEPTH_TEST)
  let x = 0,
    y = 0,
    tx = 0,
    ty = 0,
    t = 0,
    frame = 0,
    last = 0,
    index = input.index,
    transition = 0,
    visible = false,
    dirty = true
  const wake = () => {
    if (visible && !document.hidden && !frame) frame = requestAnimationFrame(render)
  }
  input.wake = wake
  const resize = () => {
    const side = Math.max(
      1,
      Math.min(
        budget ? 480 : compact ? 480 : landing ? (small ? 600 : 960) : small ? 686 : 1152,
        Math.ceil(
          canvas.clientWidth *
            Math.min(
              Math.max(devicePixelRatio, compact ? 1.25 : 1),
              compact ? 1.4 : landing ? 1.3 : 1.5,
            ),
        ),
      ),
    )
    if (canvas.width !== side || canvas.height !== side) {
      canvas.width = canvas.height = side
      gl.viewport(0, 0, side, side)
    }
    dirty = true
    wake()
  }
  const mouse = (e: PointerEvent) => {
    if (!visible || input.paused) return
    tx = (e.clientX / innerWidth - 0.5) * 2
    ty = (e.clientY / innerHeight - 0.5) * 2
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    canvas.closest('.art-stage')?.toggleAttribute('data-away', !visible)
    dirty = true
    wake()
  })
  observer.observe(canvas)
  const sizeObserver = new ResizeObserver(resize)
  sizeObserver.observe(canvas)
  resize()
  window.addEventListener('pointermove', mouse, { passive: true })
  window.addEventListener('pointerdown', mouse, { passive: true })
  const points = [
    [-1.18, 0.88, 0.33, 0.126, 1],
    [1.29, -0.76, 0.86, 0.191, 1],
    [-0.32, -1.56, 0.75, 0.063, 2],
    [1.49, 0.44, -0.32, 0.051, 2],
    [-1.52, 0.38, -0.6, 0.034, 2],
  ]
  let nextFrame = 0
  const render = (now: number) => {
    frame = 0
    if (
      !visible ||
      gl.isContextLost() ||
      document.hidden ||
      (input.paused && !dirty && index === input.index && transition === 0)
    )
      return
    if (!input.paused) wake()
    // Keep a deadline instead of dropping the fractional part of each refresh.
    // A fast burst follows gestures and scene changes, then settle to 30 Hz.
    const fast = transition > 0 || index !== input.index || Math.abs(tx - x) + Math.abs(ty - y) > 0.08
    const interval = 1000 / (fast ? 60 : 30)
    if (!input.paused && !dirty && index === input.index && now + 1 < nextFrame) return
    const dt = dirty || now - last > 250 ? 1 / 60 : Math.min(0.066, (now - last) / 1000)
    nextFrame =
      dirty || now - nextFrame > interval || now + 1 < nextFrame ? now + interval : nextFrame + interval
    last = now
    dirty = false
    if (index !== input.index && transition === 0) transition = 1
    if (transition > 0) {
      transition = input.paused ? 0 : Math.max(0, transition - dt * 1.28)
      if (transition <= 0.5) index = input.index
    }
    if (!input.paused) {
      t += dt
      const ease = 1 - Math.exp(-4 * dt)
      x += (tx - x) * ease
      y += (ty - y) * ease
    }
    const turn = Math.sin(transition * Math.PI)
    const base = [0.65, -0.22, 0.43][index]
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.uniform1f(time, t)
    gl.uniform3f(
      pose,
      -0.21 + 0.18 * Math.sin(0.43 * t) + 0.18 * y + turn * 1.55,
      0.14 * Math.sin(t * 0.37) + x * 0.23 + turn * 1.36,
      base + Math.sin(t * 0.31) * 0.084 + turn * 0.64 + (index === 1 ? t * 0.13 : 0),
    )
    gl.uniform1i(shape, index)
    gl.uniform1f(scale, 1 - turn * 0.96)
    gl.uniform1i(material, 0)
    gl.uniform4f(orb, 0, 0, 0, 0)
    gl.bindVertexArray(loop.vao)
    gl.drawElements(gl.TRIANGLES, loop.count, gl.UNSIGNED_SHORT, 0)
    gl.bindVertexArray(ball.vao)
    points.forEach(([cx, cy, z, r, m], i) => {
      gl.uniform4f(
        orb,
        cx + 0.07 * Math.sin(t * 0.51 + i) + x * z * 0.12,
        cy + 0.09 * Math.sin(t * 0.71 + i) - y * z * 0.1,
        z,
        r,
      )
      gl.uniform1i(material, m)
      gl.drawElements(gl.TRIANGLES, ball.count, gl.UNSIGNED_SHORT, 0)
    })
    if (canvas.dataset.ready !== 'true') canvas.dataset.ready = 'true'
  }
  const lost = () => {
    visible = false
    canvas.dataset.ready = 'false'
  }
  canvas.addEventListener('webglcontextlost', lost)
  document.addEventListener('visibilitychange', wake)
  return () => {
    delete input.wake
    document.removeEventListener('visibilitychange', wake)
    cancelAnimationFrame(frame)
    observer.disconnect()
    sizeObserver.disconnect()
    window.removeEventListener('pointermove', mouse)
    window.removeEventListener('pointerdown', mouse)
    canvas.removeEventListener('webglcontextlost', lost)
    buffers.forEach((b) => gl.deleteBuffer(b))
    gl.deleteVertexArray(loop.vao)
    gl.deleteVertexArray(ball.vao)
    stages.forEach((s) => gl.deleteShader(s))
    gl.deleteProgram(program)
    if (!canvas.isConnected) gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}

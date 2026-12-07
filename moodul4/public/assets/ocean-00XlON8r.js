const I=`
attribute float a_band; attribute float a_t; attribute float a_off; attribute float a_z; attribute float a_seed; attribute float a_kind;
uniform vec2 u_c[12];
uniform float u_time; uniform vec2 u_res; uniform vec2 u_ptr; uniform float u_ptrOn; uniform float u_scroll; uniform float u_dpr;
uniform vec3 u_ping[4];
varying vec3 v_col; varying float v_a;
vec2 bez(vec2 a, vec2 b, vec2 c, vec2 d, float t) { float u = 1.0 - t; return u*u*u*a + 3.0*u*u*t*b + 3.0*u*t*t*c + t*t*t*d; }
vec2 dbez(vec2 a, vec2 b, vec2 c, vec2 d, float t) { float u = 1.0 - t; return 3.0*u*u*(b-a) + 6.0*u*t*(c-b) + 3.0*t*t*(d-c); }
void main() {
  vec2 a; vec2 b; vec2 c; vec2 d; float width;
  if (a_band < 0.5) { a = u_c[0]; b = u_c[1]; c = u_c[2]; d = u_c[3]; width = 0.075; }
  else if (a_band < 1.5) { a = u_c[4]; b = u_c[5]; c = u_c[6]; d = u_c[7]; width = 0.05; }
  else { a = u_c[8]; b = u_c[9]; c = u_c[10]; d = u_c[11]; width = 0.095; }
  vec2 asp = vec2(u_res.x / u_res.y, 1.0);
  float t = fract(a_t + u_time * (0.004 + a_seed * 0.009));
  vec2 p = bez(a, b, c, d, t);
  vec2 tg = normalize(dbez(a, b, c, d, t) * asp + 1e-5);
  vec2 n = vec2(-tg.y, tg.x) / asp;
  float breathe = 1.0 + 0.35 * sin(t * 14.0 + u_time * 0.4 + a_seed * 6.2831);
  p += n * a_off * width * breathe;
  p.y = mod(p.y - u_scroll * (0.25 + a_z * 0.45) + 0.25, 1.5) - 0.25;
  p += (u_ptr - 0.5) * (a_z - 0.4) * 0.035 * u_ptrOn;
  vec2 dv = (p - u_ptr) * asp;
  float dist = length(dv);
  float lamp = u_ptrOn * smoothstep(0.24, 0.0, dist);
  p += normalize(dv + 1e-5) / asp * lamp * 0.028;
  float wave = 0.0;
  for (int i = 0; i < 4; i++) {
    float age = u_time - u_ping[i].z;
    if (age > 0.0 && age < 4.0) {
      vec2 dp = (p - u_ping[i].xy) * asp;
      float r = length(dp);
      float w = exp(-pow((r - age * 0.42) * 20.0, 2.0)) * (1.0 - age / 4.0);
      wave += w;
      p += normalize(dp + 1e-5) / asp * w * 0.012;
    }
  }
  float vis = step(a_seed, 1.0 - u_scroll * 0.5);
  vec3 bone = vec3(0.93, 0.90, 0.87);
  vec3 plum = vec3(0.69, 0.52, 0.82);
  vec3 sig = vec3(1.0, 0.42, 0.24);
  vec3 col = a_kind < 0.5 ? bone : (a_kind < 1.5 ? plum : sig);
  col = mix(col, plum * 0.85, u_scroll * 0.4 * (1.0 - step(1.5, a_kind)));
  col = mix(col, sig, clamp(wave * 0.9, 0.0, 1.0));
  float tw = 0.6 + 0.4 * sin(u_time * (0.5 + a_seed * 1.4) + a_seed * 40.0);
  v_a = vis * (0.34 + a_z * 0.85) * tw * (1.0 + lamp * 1.6 + wave * 2.4);
  v_col = col;
  gl_Position = vec4(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
  gl_PointSize = (1.1 + a_z * 2.3) * u_dpr * (1.0 + lamp * 0.8 + wave * 1.3);
}`,N=`
precision mediump float;
varying vec3 v_col; varying float v_a;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float m = smoothstep(0.5, 0.12, d);
  gl_FragColor = vec4(v_col * v_a * m, 1.0);
}`,C=[[[-.12,.22],[.3,.98],[.66,-.22],[1.12,.58]],[[-.12,.72],[.36,.04],[.7,1.06],[1.12,.34]],[[-.12,.96],[.42,.52],[.6,.88],[1.12,.12]]];function O(n,e,l){const a=n.createShader(e);if(n.shaderSource(a,l),n.compileShader(a),!n.getShaderParameter(a,n.COMPILE_STATUS))throw new Error(n.getShaderInfoLog(a));return a}function D(n){if(!n)return null;let e;try{e=n.getContext("webgl",{antialias:!1,alpha:!1,powerPreference:"low-power",preserveDrawingBuffer:!1})}catch{e=null}if(!e)return null;const l=matchMedia("(prefers-reduced-motion: reduce)").matches,a=e.createProgram();try{if(e.attachShader(a,O(e,e.VERTEX_SHADER,I)),e.attachShader(a,O(e,e.FRAGMENT_SHADER,N)),e.linkProgram(a),!e.getProgramParameter(a,e.LINK_STATUS))throw new Error(e.getProgramInfoLog(a))}catch(t){return console.warn("Ocean background disabled:",t.message),null}e.useProgram(a);const P=window.innerWidth*window.innerHeight/(1920*1080),p=Math.round(Math.min(1.15,Math.max(.32,P))*44e3),y=new Float32Array(p*6);let v=7;const r=()=>(v=v*16807%2147483647,v/2147483647);for(let t=0;t<p;t++){const i=r(),s=i<.3?0:i<.76?1:2,u=(r()+r()+r()-1.5)/1.5,m=r();y.set([s,r(),u*(r()<.06?2.2:1),r()**1.6,r(),m<.5?0:m<.965?1:2],t*6)}const M=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,M),e.bufferData(e.ARRAY_BUFFER,y,e.STATIC_DRAW),["a_band","a_t","a_off","a_z","a_seed","a_kind"].forEach((t,i)=>{const s=e.getAttribLocation(a,t);e.enableVertexAttribArray(s),e.vertexAttribPointer(s,1,e.FLOAT,!1,24,i*4)});const c=Object.fromEntries(["u_c","u_time","u_res","u_ptr","u_ptrOn","u_scroll","u_dpr","u_ping"].map(t=>[t,e.getUniformLocation(a,t)]));e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE),e.clearColor(11/255,8/255,18/255,1);const w=Math.min(window.devicePixelRatio||1,1.5),o={x:.5,y:.5,tx:.5,ty:.5,on:0,ton:0},x=new Float32Array(12).fill(-99);let h=0,g=0,F=0;const T=performance.now(),z=()=>(performance.now()-T)/1e3,b=new Float32Array(24);function S(){n.width=Math.round(window.innerWidth*w),n.height=Math.round(window.innerHeight*w),e.viewport(0,0,n.width,n.height)}function A(t,i){x.set([t,i,z()],h*3),h=(h+1)%4}function f(t){C.forEach((s,u)=>s.forEach(([m,H],d)=>{const L=24+(u*4+d)*7%28,R=d===0||d===3?.03:.12;b[(u*4+d)*2]=m+Math.sin(t/L*6.2831+u*1.7+d)*R*.6,b[(u*4+d)*2+1]=H+Math.cos(t/L*6.2831*.8+u+d*2.1)*R})),o.x+=(o.tx-o.x)*.07,o.y+=(o.ty-o.y)*.07,o.on+=(o.ton-o.on)*.05;const i=document.documentElement.scrollHeight-window.innerHeight;g+=((i>0?window.scrollY/i:0)-g)*.08,!l&&t-F>7&&(F=t,A(.78+Math.sin(t)*.05,.62+Math.cos(t)*.05)),e.clear(e.COLOR_BUFFER_BIT),e.uniform2fv(c.u_c,b),e.uniform1f(c.u_time,t),e.uniform2f(c.u_res,n.width,n.height),e.uniform2f(c.u_ptr,o.x,o.y),e.uniform1f(c.u_ptrOn,o.on),e.uniform1f(c.u_scroll,g),e.uniform1f(c.u_dpr,w),e.uniform3fv(c.u_ping,x),e.drawArrays(e.POINTS,0,p)}let _=0;const E=()=>{f(z()),_=requestAnimationFrame(E)},B=t=>t.closest('a, button, input, select, textarea, label, summary, [role="button"], [data-slider-track]');return window.addEventListener("resize",()=>{S(),l&&f(20)}),window.addEventListener("pointermove",t=>{o.tx=t.clientX/window.innerWidth,o.ty=t.clientY/window.innerHeight,o.ton=1},{passive:!0}),document.documentElement.addEventListener("pointerleave",()=>{o.ton=0}),window.addEventListener("pointerdown",t=>{B(t.target)||A(t.clientX/window.innerWidth,t.clientY/window.innerHeight)}),document.addEventListener("visibilitychange",()=>{cancelAnimationFrame(_),!document.hidden&&!l&&(_=requestAnimationFrame(E))}),l&&window.addEventListener("scroll",()=>requestAnimationFrame(()=>f(20)),{passive:!0}),S(),n.classList.add("is-live"),l?f(20):_=requestAnimationFrame(E),{ping:A}}export{D as initOcean};

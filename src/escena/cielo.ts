import * as THREE from 'three';
import { azar } from './util';

/** Un momento del día: todo lo que cambia en la luz. */
export interface Hora {
  cenit: string;
  horizonte: string;
  sol: string;
  intensidad: number;
  ambiente: number;
  /** Dirección del sol o la luna. */
  dir: [number, number, number];
  noche: number;
  /** Distancia a la que la niebla se cierra. */
  niebla: number;
}

export function crearCielo(escena: THREE.Scene, ligero: boolean) {
  const u = {
    cenit: { value: new THREE.Color() },
    horizonte: { value: new THREE.Color() },
    sol: { value: new THREE.Color() },
    dir: { value: new THREE.Vector3(0, 1, 0) },
    noche: { value: 0 },
    tiempo: { value: 0 },
  };
  const domo = new THREE.Mesh(
    new THREE.SphereGeometry(900, 40, 24),
    new THREE.ShaderMaterial({
      uniforms: u,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w * 0.999999; }`,
      fragmentShader: `
        varying vec3 vD; uniform vec3 cenit, horizonte, sol, dir; uniform float noche, tiempo;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        float fb(vec2 p){ float r=0., a=.5; for(int i=0;i<${ligero ? 3 : 5};i++){ r+=a*n(p); p=p*2.03+7.; a*=.5; } return r; }
        void main(){
          vec3 d = normalize(vD);
          float y = max(d.y, 0.0);
          vec3 c = mix(horizonte, cenit, pow(smoothstep(0.0, 0.62, y), 0.7));
          float s = max(dot(d, normalize(dir)), 0.0);
          c += sol * (pow(s, 500.0) * 1.6 + pow(s, 14.0) * 0.28 * (1.0 - noche * 0.6));
          if (d.y > 0.02) {
            vec2 q = d.xz / (d.y + 0.16) * 1.5 + tiempo * 0.006;
            float nube = smoothstep(0.52, 0.82, fb(q)) * smoothstep(0.02, 0.2, d.y);
            c = mix(c, mix(vec3(1.0), sol, 0.35) * mix(1.0, 0.16, noche), nube * mix(0.8, 0.35, noche));
            vec2 e = d.xz / (d.y + 0.3) * 90.0; vec2 ce = floor(e);
            float est = step(0.987, h(ce)) * smoothstep(0.42, 0.0, length(fract(e) - 0.5));
            c += est * noche * (0.6 + 0.4 * sin(tiempo * 2.0 + h(ce + 3.0) * 40.0)) * (1.0 - nube);
          }
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  // De último entre lo opaco: solo se calculan las nubes que de verdad se ven.
  domo.renderOrder = 10;
  domo.frustumCulled = false;
  escena.add(domo);

  const sol = new THREE.DirectionalLight('#fff', 1);
  if (!ligero) {
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    const s = sol.shadow.camera;
    s.left = s.bottom = -34;
    s.right = s.top = 34;
    s.near = 1;
    s.far = 190;
    sol.shadow.bias = -0.0006;
    sol.shadow.normalBias = 0.05;
  }
  const ambiente = new THREE.HemisphereLight('#cfe4ff', '#6b6a48', 1);
  escena.add(sol, sol.target, ambiente);
  const niebla = new THREE.Fog('#fff', 60, 500);
  escena.fog = niebla;

  const ca = new THREE.Color();
  const cb = new THREE.Color();
  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  const mezcla = (a: string, b: string, t: number, en: THREE.Color) => en.copy(ca.set(a)).lerp(cb.set(b), t);

  return {
    /** Interpola entre dos horas y centra las sombras en `foco`. */
    aplicar(a: Hora, b: Hora, t: number, foco: THREE.Vector3, tiempo: number) {
      const L = THREE.MathUtils.lerp;
      mezcla(a.cenit, b.cenit, t, u.cenit.value);
      mezcla(a.horizonte, b.horizonte, t, u.horizonte.value);
      mezcla(a.sol, b.sol, t, u.sol.value);
      va.set(...a.dir).normalize();
      vb.set(...b.dir).normalize();
      u.dir.value.lerpVectors(va, vb, t).normalize();
      u.noche.value = L(a.noche, b.noche, t);
      u.tiempo.value = tiempo;
      sol.color.copy(u.sol.value);
      sol.intensity = L(a.intensidad, b.intensidad, t);
      sol.target.position.copy(foco);
      sol.position.copy(foco).addScaledVector(u.dir.value, 95);
      ambiente.intensity = L(a.ambiente, b.ambiente, t);
      ambiente.color.copy(u.cenit.value).lerp(cb.set('#ffffff'), 0.45);
      niebla.color.copy(u.horizonte.value);
      niebla.near = L(a.niebla, b.niebla, t) * 0.16;
      niebla.far = L(a.niebla, b.niebla, t);
      return u.noche.value;
    },
    seguir(p: THREE.Vector3) {
      domo.position.copy(p);
    },
  };
}

/** Pólvora: cada estallido es una nube de puntos animada en la GPU. */
export function crearPolvora(cuantos = 12, chispas = 260) {
  const grupo = new THREE.Group();
  const r = azar(77);
  const paleta = ['#ffc62e', '#ff4f8b', '#5fd0ff', '#fff3d0', '#7ef08a', '#ff6a3d'];
  const cohetes = Array.from({ length: cuantos }, () => {
    const vel = new Float32Array(chispas * 3);
    const al = new Float32Array(chispas);
    for (let i = 0; i < chispas; i++) {
      const z = r() * 2 - 1;
      const a = r() * Math.PI * 2;
      const q = Math.sqrt(1 - z * z);
      const f = 0.72 + r() * 0.28;
      vel.set([q * Math.cos(a) * f, z * f, q * Math.sin(a) * f], i * 3);
      al[i] = r();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(vel, 3));
    g.setAttribute('azar', new THREE.BufferAttribute(al, 1));
    const un = {
      t: { value: 99 },
      radio: { value: 14 },
      color: { value: new THREE.Color() },
      color2: { value: new THREE.Color() },
      px: { value: 1 },
      suelo: { value: 0 },
    };
    const p = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: un,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `attribute float azar; uniform float t, radio, px, suelo; varying float vA; varying float vM;
          void main(){
            float sube = 1.1; vec3 p; 
            if (t < sube) { float k = t / sube; p = vec3(sin(k*9.0+azar)*0.15, mix(suelo, 0.0, 1.0 - pow(1.0-k, 2.0)) - azar*2.2*(1.0-k), 0.0); vA = 0.55*(1.0-azar); gl_PointSize = 5.0*px; }
            else { float e = t - sube; float d = 1.0 - exp(-e*2.1); p = position*radio*d; p.y -= e*e*1.5; 
              vA = smoothstep(3.1, 0.5, e + azar*0.9) * (0.7 + 0.3*sin(e*34.0 + azar*50.0)); gl_PointSize = (8.5 - e*1.3)*px; }
            vM = azar; vec4 mv = modelViewMatrix * vec4(p,1.0); gl_PointSize *= 60.0 / max(8.0, -mv.z) ; gl_Position = projectionMatrix*mv; }`,
        fragmentShader: `uniform vec3 color, color2; varying float vA; varying float vM;
          void main(){ float d = length(gl_PointCoord-0.5); float a = (smoothstep(0.5,0.0,d)*0.55 + smoothstep(0.2,0.0,d))*vA; if(a<0.01) discard;
            gl_FragColor = vec4(mix(color, color2, step(0.62, vM))*2.5, a); }`,
      }),
    );
    p.frustumCulled = false;
    p.visible = false;
    grupo.add(p);
    return { p, un };
  });
  let sig = 0;
  return {
    grupo,
    lanzar(x: number, y: number, z: number, radio = 12 + Math.random() * 8) {
      const c = cohetes[sig++ % cuantos];
      c.p.position.set(x, y, z);
      c.p.visible = true;
      c.un.t.value = 0;
      c.un.radio.value = radio;
      c.un.suelo.value = -y * 0.8;
      const i = Math.floor(Math.random() * paleta.length);
      c.un.color.value.set(paleta[i]);
      c.un.color2.value.set(paleta[(i + 1 + Math.floor(Math.random() * 4)) % paleta.length]);
    },
    animar(dt: number, px: number) {
      for (const c of cohetes) {
        if (!c.p.visible) continue;
        c.un.t.value += dt;
        c.un.px.value = px;
        if (c.un.t.value > 5) c.p.visible = false;
      }
    },
  };
}

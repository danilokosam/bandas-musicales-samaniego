import * as THREE from 'three';
import { azar } from './util';

const COLORES = ['#ffc62e', '#f0327c', '#2b6bff', '#fbf8ec', '#19a06b', '#e5352f'];

/** Papelitos que caen alrededor de la cámara. Todo el movimiento ocurre en la GPU. */
export function crearConfeti(n: number) {
  const r = azar(42);
  const g = new THREE.InstancedBufferGeometry();
  const base = new THREE.PlaneGeometry(0.13, 0.2);
  g.index = base.index;
  g.setAttribute('position', base.attributes.position);
  const sitio = new Float32Array(n * 4);
  const color = new Float32Array(n * 3);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    sitio.set([r(), r(), r(), r()], i * 4);
    c.set(COLORES[i % COLORES.length]).toArray(color, i * 3);
  }
  g.setAttribute('aSitio', new THREE.InstancedBufferAttribute(sitio, 4));
  g.setAttribute('aColor', new THREE.InstancedBufferAttribute(color, 3));
  g.instanceCount = n;
  const u = { t: { value: 0 }, ojo: { value: new THREE.Vector3() }, luz: { value: 1 } };
  const malla = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: u,
      side: THREE.DoubleSide,
      vertexShader: `attribute vec4 aSitio; attribute vec3 aColor; uniform float t; uniform vec3 ojo; varying vec3 vC; varying float vB;
        void main(){
          vec3 caja = vec3(30., 13., 30.);
          vec3 p = aSitio.xyz * caja;
          p.y -= t * (0.7 + aSitio.w * 0.8);
          p.xz += vec2(sin(t * 0.9 + aSitio.w * 40.), cos(t * 0.7 + aSitio.w * 30.)) * 0.6;
          p = mod(p - vec3(ojo.x, 0., ojo.z), caja) - vec3(caja.x * .5, 0., caja.z * .5) + vec3(ojo.x, 0., ojo.z);
          float a = t * (2. + aSitio.w * 3.) + aSitio.x * 20.; float b = t * 1.7 + aSitio.z * 20.;
          vec3 q = position; q.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * q.yz; q.xz = mat2(cos(b), sin(b), -sin(b), cos(b)) * q.xz;
          // Muy cerca del lente estorban: se encogen.
          q *= smoothstep(1.2, 3.2, distance(p, ojo));
          vC = aColor; vB = 0.72 + 0.28 * sin(a);
          gl_Position = projectionMatrix * viewMatrix * vec4(p + q, 1.);
        }`,
      fragmentShader: `varying vec3 vC; varying float vB; uniform float luz;
        void main(){ gl_FragColor = vec4(vC * vB * luz, 1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  malla.frustumCulled = false;
  return {
    malla,
    animar(t: number, ojo: THREE.Vector3, noche: number) {
      u.t.value = t;
      u.ojo.value.copy(ojo);
      u.luz.value = 1 - noche * 0.35;
    },
  };
}

/** Reflectores de la tarima: conos de luz que barren el cielo cuando anochece. */
export function crearHaces(x: number, y: number, z: number) {
  const grupo = new THREE.Group();
  const conos = ['#ffc62e', '#ff4f97', '#58c7ff', '#8be36a', '#ff4f97', '#ffc62e'].map((color, i) => {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 0.12, 34, 18, 1, true).translate(0, 17, 0),
      new THREE.ShaderMaterial({
        uniforms: { color: { value: new THREE.Color(color) }, fuerza: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        vertexShader: 'varying float vA; varying vec3 vN; varying vec3 vV; void main(){ vA = position.y / 34.; vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }',
        fragmentShader: 'varying float vA; varying vec3 vN; varying vec3 vV; uniform vec3 color; uniform float fuerza; void main(){ float b = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); gl_FragColor = vec4(color, b * pow(1. - vA, 1.7) * fuerza); }',
        toneMapped: false,
      }),
    );
    m.position.set(-6 + i * 2.4, 0, 0);
    grupo.add(m);
    return m;
  });
  grupo.position.set(x, y, z);
  return {
    grupo,
    animar(t: number, noche: number, golpe: number) {
      grupo.visible = noche > 0.55;
      if (!grupo.visible) return;
      conos.forEach((m, i) => {
        m.rotation.set(Math.sin(t * 0.5 + i) * 0.22 - 0.12, 0, Math.sin(t * 0.62 + i * 1.7) * 0.5 - (i - 2.5) * 0.16);
        m.material.uniforms.fuerza.value = (noche - 0.5) * (0.62 + golpe * 0.5);
      });
    },
  };
}

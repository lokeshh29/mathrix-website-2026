import {
  WebGLRenderer, PerspectiveCamera, Scene, BufferGeometry, Float32BufferAttribute,
  InstancedBufferAttribute, InstancedMesh, Mesh, BoxGeometry, ShaderMaterial,
  Vector2, DoubleSide, Group, LatheGeometry, SphereGeometry, CylinderGeometry
} from 'three'

const smooth = (a,b,x) => {
  const k = Math.min(1, Math.max(0,(x-a)/(b-a)))
  return k*k*(3-2*k)
}

// Sweep a fluted cross section around a closed polar curve.
// The three lobes twist five times around the sweep.
function sweep(compact) {
  const rings = compact ? 150 : 256
  const sides = compact ? 72 : 120
  const vertices = [], uv = [], faces = []
  const { sin, cos, PI } = Math
  for (let i = 0; i <= rings; i++) {
    const t = i/rings * PI*2
    for (let j = 0; j <= sides; j++) {
      const a = j/sides * PI*2
      const r = .318 + .073*cos(3*a + 5*t) + .012*cos(18*a + 30*t)
      const rho = 1.02 + .09*cos(3*t) + r*cos(a)
      vertices.push(rho*cos(t),rho*sin(t),.22*sin(3*t) + r*sin(a))
      uv.push(i/rings, j/sides)
      const k = i*(sides+1)+j
      if(i<rings && j<sides) faces.push(k,k+sides+1,k+1,k+1,k+sides+1,k+sides+2)
    }
  }
  const shape = new BufferGeometry()
  shape.setAttribute('position', new Float32BufferAttribute(vertices,3))
  shape.setAttribute('uv', new Float32BufferAttribute(uv,2))
  shape.setIndex(faces)
  shape.computeVertexNormals()
  return shape
}

const vertexShader = `
  varying vec3 vNormal, vEye, vLocal;
  varying vec2 tex;
  varying float seed;
  #ifdef USE_INSTANCING
    attribute vec3 cell;
    uniform float explode;
    uniform float turn;
  #endif
  void main() {
    vec3 p = position;
    vec3 n = normal;
    tex = uv;
    vLocal = p;
    seed = 0.;
    #ifdef USE_INSTANCING
      seed = fract(dot(cell, vec3(.137,.313,.572)) + .12);
      float a = explode * (seed - .5) * 5. + turn * cell.y;
      mat2 spin = mat2(cos(a),sin(a),-sin(a),cos(a));
      p.xz = spin * p.xz;
      n.xz = spin * n.xz;
      vec3 offset = cell * (.325 + explode * (.38 + seed * 1.6));
      offset.xz = spin * offset.xz;
      p += offset;
    #endif
    vec4 eye = modelViewMatrix * vec4(p, 1.);
    vEye = -eye.xyz;
    vNormal = normalMatrix * n;
    gl_Position = projectionMatrix * eye;
  }
`

// Analytic studio lights, avoiding HDR maps, shadow passes or postprocessing.
const fragmentShader = `
  varying vec3 vNormal, vEye, vLocal;
  varying vec2 tex;
  varying float seed;
  uniform float clock, dark, matrixMode;
  uniform vec2 cursor;
  void main() {
    vec3 V = normalize(vEye);
    vec3 N = normalize(vNormal);
    if (!gl_FrontFacing) N = -N;
    vec3 R = reflect(-V,N);
    float f = pow(1.-abs(dot(N,V)), 2.);
    float t = R.y*.8 + R.x*.32 + cursor.x*.24 + .08*sin(clock);
    float pearl = smoothstep(-.62,.95,t);
    vec3 rose = vec3(1.,.38,.68), violet = vec3(.36,.22,.94);
    float blend = .5+.5*sin(2.2*vLocal.x + R.z*1.7 + R.y*1.2 + clock*.4 + seed*5.);
    vec3 tint = mix(violet,rose,blend);
    vec3 col = mix(tint*.42, mix(tint,vec3(1.,.98,1.),.72), pearl);
    col += .23 * tint;
    col = mix(col,vec3(.105,.064,.21),.85*(1.-smoothstep(.005,.19,abs(t+.31))));
    col += vec3(.9,.79,.94)*pow(max(0.,1.-abs(t-.42)),13.);
    col += vec3(.86,.9,1.)*pow(max(0.,1.-abs(R.x+.64)),20.);
    col += vec3(.81,.8,1.) * f;
    if(matrixMode>.5){
      vec2 uv = abs(tex-.5)*2.;
      float edge = max(uv.x,uv.y);
      float lit = max(0., dot(N,normalize(vec3(.4,1.,.6))));
      vec3 solid = mix(vec3(.045,.033,.11),tint*.77,lit*.75+.2*seed);
      solid += tint*.25*sin(3.*seed+clock)*lit;
      if(seed>.8) solid = tint * (.66+lit*.59);
      col = mix(solid,col,.17);
      col = mix(col,vec3(.97,.81,1.),smoothstep(.93,1.,edge)*.85);
    }else{
      float filaments = .5 + .5*cos(6.283185*(tex.y*108.+tex.x*180.));
      col *= .9+.1*filaments;
      col *= 1.-dark*.36;
    }
    gl_FragColor = vec4(col,1.);
  }
`

// Use the camera-space normals for a porcelain finish without runtime light passes.
function porcelain(trim) {
  return new ShaderMaterial({
    vertexShader,
    side: DoubleSide,
    uniforms:{trim:{value:trim}},
    fragmentShader: `
      varying vec3 vNormal, vEye;
      uniform bool trim;
      void main() {
        vec3 n = normalize(vNormal);
        if (!gl_FrontFacing) n = -n;
        vec3 v = normalize(vEye);
        vec3 r = reflect(-v,n);
        vec3 key = normalize(vec3(-.65,.85,.65));
        float illumination = .54 + .46 * dot(n,key);
        vec3 base = trim ? vec3(1.,.57,.79) : vec3(.60,.30,.84);
        vec3 col = base * (.31 + .84 * illumination);
        col += vec3(.58,.37,.61) * pow(1. - abs(dot(n,v)),2.);
        col += vec3(.96,.84,.95) * pow(max(0.,dot(r,key)),24.);
        col += vec3(.9,.48,.84) * smoothstep(.66,.96,n.x);
        col += vec3(.34,.28,.42) * pow(max(0.,1.-abs(r.x+.56)),18.);
        gl_FragColor = vec4(col,1.);
      }
    `
  })
}

// Turn the queen's profile around its vertical axis and build a nine-point crown.
function chessQueen(compact){
  const queen=new Group()
  const profile=[
    [0,-1.32],[.55,-1.32],[.62,-1.28],[.62,-1.21],[.55,-1.16],
    [.57,-1.13],[.56,-1.08],[.46,-1.03],[.44,-.94],[.36,-.87],
    [.33,-.84],[.32,-.78],[.35,-.74],[.34,-.7],
    [.29,-.68],[.23,-.45],[.20,-.22],[.19,.04],[.21,.26],
    [.27,.36],[.39,.4],[.42,.44],[.42,.49],[.38,.53],[.3,.54],
    [.32,.59],[.35,.64],[.33,.69],[.29,.71],[.32,.78],[.42,1.04],
    [.37,1.06],[.22,.94],[0,.94]
  ]
  const body=porcelain(false)
  const trim=porcelain(true)
  queen.add(new Mesh(new LatheGeometry(profile.map(([r,y])=>new Vector2(r,y)),compact?40:80),body))
  function part(geometry,material,x,y,z){
    const mesh=new Mesh(geometry,material)
    mesh.position.set(x,y,z)
    queen.add(mesh)
    return mesh
  }
  const bead=new SphereGeometry(.064,14,10)
  const tooth=new CylinderGeometry(.02,.124,.26,4)
  for(let i=0;i<9;i++){
    const angle=i*Math.PI*2/9
    const x=Math.sin(angle),z=Math.cos(angle)
    const mount=part(tooth,body,.4*x,1.105,.4*z)
    mount.rotation.set(.31,angle,0,'YXZ')
    part(bead,trim,.448*x,1.235,.448*z)
  }
  part(new SphereGeometry(.154,24,16),trim,0,1.18,0)
  part(new CylinderGeometry(.09,.2,.27,28),body,0,1.025,0)
  for(const [r,y] of [[.627,-1.236],[.356,-.74],[.429,.466],[.418,1.02]]){
    part(new CylinderGeometry(r,r,.038,56),trim,0,y,0)
  }
  return queen
}

export function createWorld(canvas, compact) {
  const context=canvas.getContext('webgl2',{alpha:true,antialias:!compact,powerPreference:'low-power'})
  if(!context) throw new Error('WebGL 2 unavailable')
  const renderer = new WebGLRenderer({canvas,context,alpha:true,antialias:!compact})
  const camera = new PerspectiveCamera(38,1,.06,60)
  camera.position.z = 5
  const scene = new Scene()
  const cursor = new Vector2()
  const uniforms = {
    cursor:{value:cursor},clock:{value:0},dark:{value:0},matrixMode:{value:0},
    explode:{value:0},turn:{value:0}
  }
  const ring = new Mesh(sweep(compact),new ShaderMaterial({vertexShader,fragmentShader,uniforms,side:DoubleSide}))
  const cells = []
  for(let x=-2;x<=2;x++) for(let y=-2;y<=2;y++) for(let z=-2;z<=2;z++){
    if(!compact || Math.max(Math.abs(x),Math.abs(y),Math.abs(z))===2) cells.push(x,y,z)
  }
  const box = new BoxGeometry(.285,.285,.285)
  box.setAttribute('cell',new InstancedBufferAttribute(new Float32Array(cells),3))
  const cube = new InstancedMesh(box,new ShaderMaterial({
    uniforms:{...uniforms,matrixMode:{value:1}},vertexShader,fragmentShader
  }),cells.length/3)
  cube.frustumCulled = false
  const queen=chessQueen(compact)
  scene.add(ring,cube,queen)
  let wasVisible = true
  let portrait
  function resize(){
    const {clientWidth:w,clientHeight:h} = canvas
    portrait = w/h<.94
    renderer.setPixelRatio(Math.min(devicePixelRatio,w<720?1.35:1.75))
    renderer.setSize(w,h,false)
    camera.aspect = w/h
    camera.updateProjectionMatrix()
  }
  resize()
  return {
    resize,
    draw(p,seconds,x,y) {
      cursor.set(x,y)
      uniforms.clock.value = seconds*.38 + p*2
      uniforms.dark.value = smooth(1.1,2,p)
      const aspect = camera.aspect
      const shift = 3.44*aspect
      const scale = portrait ? Math.min(.84,aspect*.99) : 1
      const exit=smooth(.08,.84,p)
      ring.visible=p<.84
      if(ring.visible){
        ring.position.set(-exit*shift*.29,portrait ? .18 : 0,exit*4.3)
        ring.scale.setScalar(scale*(.98-exit*.97))
        ring.rotation.set(.33+.1*y,-.4+.14*x+exit*1.3,-.52+p*2.8+.09*Math.sin(seconds*.6)+x*.16)
      }
      cube.visible=p>2.38 && p<3.79
      if(cube.visible){
        const build=smooth(2.38,2.97,p)
        const fly=smooth(3.12,3.79,p)
        cube.position.set(portrait?0:-shift*.234*build,portrait ? .4 : 0,-1.6*(1-build)+fly*2.5)
        cube.scale.setScalar((portrait?Math.min(.76,aspect*.79):.82)*build*(1-fly))
        cube.rotation.set(.57+fly+y*.22,p*2.35+seconds*.086+x*.31,.08+.13*Math.cos(p*2))
        uniforms.explode.value=2.2*(1-build)+2.4*fly+.012
        uniforms.turn.value=.075*Math.sin(p*3.1)+.62*fly
      }
      queen.visible=p>5.22
      if(queen.visible){
        const enter=smooth(5.22,5.92,p)
        queen.position.set(portrait?0:-.228*shift,portrait ? .45 : 0,-3*(1-enter))
        queen.scale.setScalar(enter*(portrait?Math.min(.53,aspect*.9):.87))
        queen.rotation.set(.18+y*.24,seconds*.24+p*3+x*.45,.24+1.5*(1-enter)+.04*Math.sin(seconds))
      }
      const visible=ring.visible || cube.visible || queen.visible
      if(visible || wasVisible) renderer.render(scene,camera)
      wasVisible=visible
    },
    dispose(){
      const resources=new Set()
      scene.traverse(mesh=>{
        if(mesh.isMesh){
          resources.add(mesh.geometry)
          resources.add(mesh.material)
        }
      })
      resources.forEach(resource=>resource.dispose())
      cube.dispose()
      renderer.dispose()
    }
  }
}

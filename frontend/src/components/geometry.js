import {
  WebGLRenderer, PerspectiveCamera, Scene, BufferGeometry, Float32BufferAttribute,
  InstancedBufferAttribute, InstancedMesh, Mesh, BoxGeometry, ShaderMaterial,
  Vector2, DoubleSide, Group, LatheGeometry, SphereGeometry, CylinderGeometry,
  LineLoop, LineBasicMaterial
} from 'three'

const smooth = (a,b,x) => {
  const k = Math.min(1, Math.max(0,(x-a)/(b-a)))
  return k*k*(3-2*k)
}

// Build a lined 3D Armillary Sphere (tilted latitude, meridian & ecliptic rings).
function sweepLines(compact) {
  const segs = compact ? 72 : 128
  const group = new Group()
  const { sin, cos, PI } = Math
  const goldBright = new LineBasicMaterial({ color: 0xa6d936, transparent: true, opacity: 0.78 })
  const goldSoft = new LineBasicMaterial({ color: 0xc4e875, transparent: true, opacity: 0.38 })
  const stoneMat = new LineBasicMaterial({ color: 0x4a5e32, transparent: true, opacity: 0.42 })

  const circle = (radius, mat) => {
    const pts = []
    for (let j = 0; j < segs; j++) {
      const a = (j / segs) * PI * 2
      pts.push(radius * cos(a), 0, radius * sin(a))
    }
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(pts, 3))
    return new LineLoop(geo, mat)
  }

  // Outer celestial frame & tilted ecliptic ring
  const outer = circle(1.48, goldBright)
  outer.rotation.set(PI / 2, 0, 0)
  group.add(outer)

  const ecliptic = circle(1.42, goldBright)
  ecliptic.rotation.set(0.41, 0.25, 0.35)
  group.add(ecliptic)

  // Meridian great circles
  const meridians = compact ? 6 : 8
  for (let i = 0; i < meridians; i++) {
    const ring = circle(1.36, i % 2 === 0 ? goldSoft : stoneMat)
    ring.rotation.set(PI / 2, (i / meridians) * PI, 0)
    group.add(ring)
  }

  // Latitude parallels
  const lats = [-0.92, -0.46, 0, 0.46, 0.92]
  lats.forEach((lat) => {
    const r = 1.36 * cos(lat)
    const y = 1.36 * sin(lat)
    const ring = circle(r, lat === 0 ? goldBright : stoneMat)
    ring.position.y = y
    group.add(ring)
  })

  // Delicate inner inclined orbital ring
  const inner = circle(0.84, stoneMat)
  inner.rotation.set(-0.62, 0.48, 0.22)
  group.add(inner)

  return group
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
    vec3 rose = vec3(.34,.34,.34), violet = vec3(.22,.22,.22);
    float blend = .5+.5*sin(2.2*vLocal.x + R.z*1.7 + R.y*1.2 + clock*.4 + seed*5.);
    vec3 tint = mix(violet,rose,blend);
    vec3 col = mix(tint*.45, mix(tint,vec3(.58,.58,.58),.55), pearl);
    col += .12 * tint;
    col = mix(col,vec3(.09,.09,.09),.85*(1.-smoothstep(.005,.19,abs(t+.31))));
    col += vec3(.60,.60,.60)*pow(max(0.,1.-abs(t-.42)),13.);
    col += vec3(.52,.52,.52)*pow(max(0.,1.-abs(R.x+.64)),20.);
    col += vec3(.45,.45,.45) * f;
    if(matrixMode>.5){
      vec2 uv = abs(tex-.5)*2.;
      float edge = max(uv.x,uv.y);
      float lit = max(0., dot(N,normalize(vec3(.4,1.,.6))));
      vec3 solid = mix(vec3(.08,.08,.08),tint*.77,lit*.75+.2*seed);
      solid += tint*.22*sin(3.*seed+clock)*lit;
      if(seed>.8) solid = tint * (.66+lit*.52);
      col = mix(solid,col,.17);
      col = mix(col,vec3(.78,.78,.78),smoothstep(.93,1.,edge)*.85);
    }else{
      float filaments = .5 + .5*cos(6.283185*(tex.y*108.+tex.x*180.));
      col *= .75 * (.9+.1*filaments);
      col *= 1.-dark*.30;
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
        vec3 base = trim ? vec3(.90,.70,.33) : vec3(.52,.45,.34);
        vec3 col = base * (.32 + .80 * illumination);
        col += vec3(.62,.54,.38) * pow(1. - abs(dot(n,v)),2.);
        col += vec3(.96,.91,.80) * pow(max(0.,dot(r,key)),24.);
        col += vec3(.88,.72,.40) * smoothstep(.66,.96,n.x);
        col += vec3(.32,.28,.22) * pow(max(0.,1.-abs(r.x+.56)),18.);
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
  const ring = sweepLines(compact)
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
      scene.traverse(obj=>{
        if(obj.isMesh || obj.isLine){
          resources.add(obj.geometry)
          resources.add(obj.material)
        }
      })
      resources.forEach(resource=>resource.dispose())
      cube.dispose()
      renderer.dispose()
    }
  }
}

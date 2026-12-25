import {
  WebGLRenderer, PerspectiveCamera, Scene, Shape, ExtrudeGeometry,
  Mesh, ShaderMaterial, Group
} from 'three'

const smooth = (a,b,x) => {
  const k = Math.min(1, Math.max(0,(x-a)/(b-a)))
  return k*k*(3-2*k)
}

// Trace the two brackets and the connected bands in the logo's 340-unit frame.
function createEmblem(compact) {
  const emblem = new Group()
  const material = new ShaderMaterial({
    vertexShader: `
      varying vec3 normalView, point;
      void main(){
        normalView = normalMatrix * normal;
        point = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 normalView, point;
      void main(){
        vec3 n = normalize(normalView);
        float band = point.y*.8 + point.x*.34 + n.x*.75;
        float sheen = exp(-16.*band*band);
        float rim = pow(1.-abs(n.z),2.);
        float key = max(dot(n,normalize(vec3(-.55,.78,.55))),0.);
        vec3 base = mix(vec3(.07,.18,.14),vec3(.68,.81,.74),abs(n.z));
        base *= .68 + .32*key;
        base *= point.x > 0. ? .84 : 1.;
        base += vec3(.28,.27,.25)*sheen + vec3(.14,.21,.16)*rim + .32*pow(key,8.);
        gl_FragColor=vec4(base,1.);
      }`
  })
  function plate(points) {
    const shape = new Shape()
    points.forEach(([x,y],i) => {
      const a=(x-165)/162, b=(173-y)/162
      if(i===0) shape.moveTo(a,b)
      else shape.lineTo(a,b)
    })
    shape.closePath()
    const geo = new ExtrudeGeometry(shape, {
      depth:.21, bevelThickness:.018, bevelSize:.011, bevelSegments:compact?1:3
    })
    geo.translate(0,0,-.105)
    emblem.add(new Mesh(geo, material))
  }
  plate([[34,87],[162,13],[169,13],[194,28],[94,87],[195,145],[168,160],[162,160]])
  plate([[195,57],[220,43],[226,43],[298,85],[225,126],[218,126],[197,113],[242,85]])
  plate([[25,114],[29,106],[36,104],[160,173],[170,173],[303,99],[307,102],
    [307,131],[169,210],[162,210],[56,150],[56,171],[61,179],[162,235],[169,235],
    [304,160],[307,163],[307,191],[168,271],[162,271],[55,211],[55,233],[61,241],
    [162,297],[169,297],[304,221],[307,224],[307,252],[169,333],[162,333],
    [24,256],[24,229],[30,222],[24,214],[24,168],[30,161],[25,154]])
  return emblem
}

export function createWorld(canvas, compact) {
  const context=canvas.getContext('webgl2',{alpha:true,antialias:!compact,powerPreference:'low-power'})
  if(!context) throw new Error('WebGL 2 unavailable')
  const renderer = new WebGLRenderer({canvas,context,alpha:true,antialias:!compact})
  const camera = new PerspectiveCamera(38,1,.06,60)
  camera.position.z = 5
  const scene = new Scene()
  const emblem = createEmblem(compact)
  scene.add(emblem)
  let wasVisible = true
  let emblemY, emblemScale
  function resize(){
    const {clientWidth:w,clientHeight:h} = canvas
    renderer.setPixelRatio(Math.min(devicePixelRatio,w<720?1.35:1.75))
    renderer.setSize(w,h,false)
    const slot = canvas.closest('.stage').querySelector('.logo-slot')
    const opening = slot.parentElement
    const center = opening.offsetTop - opening.offsetHeight/2 + slot.offsetTop + slot.offsetHeight/2
    emblemY = (.5-center/h)*3.44
    emblemScale = 1.67*slot.offsetHeight/h
    camera.aspect = w/h
    camera.updateProjectionMatrix()
  }
  resize()
  return {
    resize,
    draw(p,seconds,x,y) {
      const exit=smooth(.05,.63,p)
      emblem.visible=p<.63
      if(emblem.visible){
        emblem.position.set(0,emblemY+exit*.42,0)
        emblem.scale.setScalar(emblemScale*(1-exit))
        const angle = seconds*.41
        const turn = angle - .64*Math.sin(angle)
        emblem.rotation.set(Math.atan(emblemY/5)+y*.16,turn+x*.34+exit*2.1,.025*Math.sin(seconds*.6))
      }
      const visible=emblem.visible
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
      renderer.dispose()
    }
  }
}

import { createProjection } from './chapterArt'
import { useLayoutEffect, useRef } from 'react'
import { animate, createTimeline } from 'animejs'
import { ArrowDown, ArrowUpRight, ArrowRight, Calendar } from 'lucide-react'
import { Link } from 'react-router-dom'
import CountdownTimer from './CountdownTimer'
import './sequence.css'
import { Orbits } from './Orbits'
import { createOrbits } from './orbitMotion'

const clamp = v => Math.max(0,Math.min(1,v))

function direct(track) {
  const nav = track.closest('[data-home]')
  const stage = track.querySelector('.stage')
  const canvas = stage.querySelector('canvas')
  const drawing = createProjection(stage.querySelector('.projection'))
  const layers = [...stage.querySelectorAll('[data-shot]')]
  const orbits = createOrbits(stage)
  const fallback = stage.querySelector('.poster')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let frame, world, loading, visible = false, disposed = false
  let previousFrame=-1
  let last = 0, time = 0, x = 0, y = 0, dx = 0, dy = 0, previous = -1
  const controls = { position: 0 }
  const intro = !reduced.matches && animate(stage.querySelectorAll('.opening h1,.opening h2'), {
    opacity:[0,1],y:[24,0],ease:'outCubic',delay:(_,i)=>i*115,duration:760
  })
  // One paused Anime timeline acts as a playhead. Seeking is reversible, including on touch.
  const film = createTimeline({autoplay:false,defaults:{ease:'linear'}})
  film.add(controls,{position:[0,6],duration:6000},0)
  layers.forEach((layer,index) => {
    const at = index*1000
    if(index>0) film.add(layer,{
      opacity:[0,1],scale:[.72,1],y:[46,0],duration:540,ease:'outCubic'
    },at-490)
    if(index<6) film.add(layer,{
      opacity:[1,0],scale:[1,index===0?1.75:1.34],y:[0,-58],duration:450,ease:'inQuad'
    },at+110)
  })
  const scroll = () => {
    if (reduced.matches || disposed) return
    const rect=track.getBoundingClientRect()
    const progress=clamp(-rect.top / Math.max(1,rect.height-stage.offsetHeight))
    nav.classList.toggle('past-film',rect.bottom < 70)
    if (previous===progress) return
    previous=progress
    film.seek(progress*6000)
    const p = controls.position
    const shade = clamp((p-1.15)/.76)*(1-clamp((p-4.96)/.65))
    stage.style.setProperty('--night',shade)
    stage.style.setProperty('--contrast', Math.sin(Math.PI*shade))
    nav.classList.toggle('light-nav',shade < .48)
    layers.forEach((layer,i) => {
      layer.inert = Math.abs(p-i) > .5
    })
    if(!world){
      fallback.style.opacity = clamp(1-p*1.55)
      fallback.style.transform = 'rotate('+p*105+'deg) scale('+(1+.23*Math.sin(p*Math.PI))+')'
    }
  }

  function render(now) {
    if(!visible || reduced.matches || disposed || document.hidden) return
    frame = requestAnimationFrame(render)
    const moving = Math.abs(x-dx)+Math.abs(y-dy)>.005
    if(!moving && now-last<40 && controls.position===previousFrame) return
    time += Math.min(70,now-last)/1000
    last=now
    x+=(dx-x)*.08
    y+=(dy-y)*.08
    orbits.draw(controls.position,time,x,y)
    drawing.draw(controls.position,time,x,y,!world)
    world?.draw(controls.position,time,x,y)
    previousFrame=controls.position
    if(canvas.style.opacity!=='1') canvas.style.opacity=1
  }

  async function update(){
    cancelAnimationFrame(frame)
    if(reduced.matches){
      if(intro) intro.complete()
      film.seek(0)
      previous=-1
      layers.forEach(layer=>{layer.inert=false})
      nav.classList.remove('light-nav','past-film')
      return
    }
    if(!visible || document.hidden || disposed) return
    scroll()
    frame=requestAnimationFrame(render)
    if(!loading){
      loading=true
      try {
        const {createWorld}=await import('./geometry')
        if(disposed || reduced.matches) {loading=false;return}
        world=createWorld(canvas,canvas.clientWidth<720)
        stage.classList.add('ready')
      }catch{
        // The vector version remains scrollable without WebGL.
        stage.classList.add('vector')
      }
    }
  }

  function pointer(e){
    dx=e.clientX/innerWidth-.5
    dy=e.clientY/innerHeight-.5
  }
  const observer = new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    update()
  })
  observer.observe(track)
  const resize = new ResizeObserver(()=>{
    world?.resize()
    drawing.resize()
    orbits.resize()
    previous=-1
    scroll()
  })
  resize.observe(stage)
  window.addEventListener('scroll',scroll,{passive:true})
  stage.addEventListener('pointermove',pointer)
  document.addEventListener('visibilitychange',update)
  reduced.addEventListener('change',update)
  scroll()
  return ()=>{
    disposed=true
    cancelAnimationFrame(frame)
    if(intro) intro.revert()
    orbits.dispose()
    film.revert()
    observer.disconnect()
    resize.disconnect()
    world?.dispose()
    nav.classList.remove('light-nav','past-film')
    window.removeEventListener('scroll',scroll)
    stage.removeEventListener('pointermove',pointer)
    document.removeEventListener('visibilitychange',update)
    reduced.removeEventListener('change',update)
  }
}

function VectorLoop(){
  return (
    <svg className="poster" viewBox="-150 -150 300 300" fill="none" aria-hidden="true">
      {Array.from({length:72},(_,i)=>{
        const t=i*Math.PI/36
        return <ellipse key={i} rx="38" ry="27" cx={94+10*Math.cos(t*3)} transform={'rotate('+i*5+')'} stroke={i<36?'#af84ef':'#eb8bb7'} />
      })}
    </svg>
  )
}

export default function ThreeBackground(){
  const track = useRef(null)
  useLayoutEffect(()=>direct(track.current),[])
  return (
    <section className="sequence" ref={track}>
      <div className="stage">
        <div className="world" aria-hidden="true">
          <VectorLoop />
          <canvas />
          <canvas className="projection" />
          <Orbits />
        </div>
        <div className="opening shot" data-shot="">
          <h1>MATHRIX<span>'27</span></h1>
          <h2>Technical Symposium</h2>
        </div>
        <p className="shot align-left logic" data-shot="">Where<br/><em>Logic</em></p>
        <p className="shot meets" data-shot="">Meets</p>
        <p className="shot align-right creativity" data-shot="">Creativity.</p>
        <p className="shot invite" data-shot="">Join the ultimate technical fest in Chennai.</p>
        <Link to="/events" className="shot align-left category" data-shot="">
          <h3>Tech Events <ArrowUpRight /></h3>
        </Link>
        <Link to="/events" className="shot align-right category" data-shot="">
          <h3>Non-Tech Events <ArrowUpRight /></h3>
        </Link>
        <div className="film-controls">
          <h2>Department of Mathematics<br/> CEG, Anna University</h2>
          <div className="dock">
            <ArrowDown className="down" aria-hidden="true" size={22}/>
            <Link to="/events">Explore Events <ArrowRight size={17}/></Link>
            <Link to="/schedule"><Calendar size={16}/> View Schedule</Link>
          </div>
          <CountdownTimer />
        </div>
      </div>
    </section>
  )
}

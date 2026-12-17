import { useLayoutEffect, useRef } from 'react'
import { animate, createTimeline, stagger } from 'animejs'

const clamp = n => Math.max(0,Math.min(1,n))

function bindScroll(root) {
  const stage = root.querySelector('.programme-stage')
  const tape = root.querySelector('.tape')
  const story = root.previousElementSibling
  const terminal = story.querySelector('.console')
  const lines = terminal.querySelectorAll('.output > div')
  const run = createTimeline({autoplay:false,defaults:{ease:'linear'}})
  run.add(terminal, { rotateY:[-32,0],rotateX:[16,0],scale:[.8,1],opacity:[0,1], duration:430 },0)
    .add(lines,{ opacity:[0,1],x:[12,0],duration:80,delay:stagger(100) },305)
    .add(story.querySelectorAll('code'),{rotate:[-20,12],y:[28,-45],duration:1000},0)
  let travel, scrub, visible = true
  const pause = 110

  function render() {
    if(!visible) return
    const view = window.innerHeight
    const rect = terminal.parentElement.getBoundingClientRect()
    run.seek(1000*clamp((view-rect.top)/(view*.62)))
    if(scrub) {
      const progress=clamp((-root.getBoundingClientRect().top-pause)/travel)
      scrub.seek(progress*1000)
    }
  }
  function measure() {
    scrub?.revert()
    scrub = null
    const tall = tape && !matchMedia('(max-height: 645px)').matches
    root.classList.toggle('gallery',tall)
    if(tall){
      if (stage.scrollHeight > stage.clientHeight || tape.offsetHeight + stage.querySelector('header').offsetHeight + 132 > stage.clientHeight) {
        root.classList.remove('gallery')
        render()
        return
      }
      travel = Math.max(1,tape.scrollWidth-stage.clientWidth)
      root.style.setProperty('--travel',(travel+pause*2)+'px')
      scrub = animate(tape,{x:[0,-travel],duration:1000,autoplay:false,ease:'linear'})
    }
    render()
  }
  function focus(e){
    if(!scrub || !e.target.matches(':focus-visible'))return
    const card=e.target.closest('article')
    if(card){
      const x=card.offsetLeft-(innerWidth-card.offsetWidth)/2
      window.scrollTo({top:root.getBoundingClientRect().top+scrollY+pause+Math.min(travel,Math.max(0,x)),behavior:'instant'})
    }
  }
  measure()
  window.addEventListener('resize',measure)
  document.fonts.addEventListener('loadingdone',measure)
  const observer = new IntersectionObserver(entries=>{
    for(const entry of entries) entry.target.dataset.visible=String(entry.isIntersecting)
    visible = root.dataset.visible==='true' || story.dataset.visible==='true'
    render()
  },{rootMargin:'200px'})
  observer.observe(story)
  observer.observe(root)
  window.addEventListener('scroll',render,{passive:true})
  root.addEventListener('focusin',focus)
  return ()=>{
    observer.disconnect()
    window.removeEventListener('resize',measure)
    document.fonts.removeEventListener('loadingdone',measure)
    window.removeEventListener('scroll',render)
    root.removeEventListener('focusin',focus)
    scrub?.revert()
    run.revert()
    root.classList.remove('gallery')
    root.style.removeProperty('--travel')
  }
}

export default function Programme({children}){
  const root=useRef(null)
  useLayoutEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)')
    let dispose
    function update(){
      dispose?.()
      dispose=media.matches?undefined:bindScroll(root.current)
    }
    update()
    media.addEventListener('change',update)
    return ()=>{
      media.removeEventListener('change',update)
      dispose?.()
    }
  },[])
  return <section ref={root} className="programme">
    <div className="programme-stage">{children}</div>
  </section>
}

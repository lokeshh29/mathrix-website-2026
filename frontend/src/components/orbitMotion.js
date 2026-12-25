import { animate } from 'animejs'

const clamp = n => Math.max(0, Math.min(1,n))
const turn = 2*Math.PI

export function createOrbits(stage) {
  const paths = [...stage.querySelectorAll('.notation')].map(group => ({
    line:group.querySelector('circle'), nodes:[...group.querySelectorAll('i')]
  }))
  const phase = { outer:0, inner:0 }
  // Seek from the hero clock so an offscreen tab never advances the orbit.
  const motion = animate(phase,{
    outer:[0,turn*3], inner:[0,turn*4], ease:'linear', duration:90000, autoplay:false
  })
  const outer = []
  let width, height, compact, hidden, spacing
  const opening = stage.querySelector('.opening')
  const zones = [...opening.children].map(node => ({node}))
  function resize() {
    width = stage.clientWidth
    height = stage.clientHeight
    spacing = parseFloat(getComputedStyle(paths[0].nodes[0]).fontSize)
    for (const zone of zones) {
      zone.top = opening.offsetTop - opening.offsetHeight/2 + zone.node.offsetTop - height/2
      zone.bottom = zone.top + zone.node.offsetHeight
      zone.radius = zone.node.offsetWidth/2
    }
    compact = width < 720 || height < 480
    paths.forEach(({nodes},index) => {
      const count = compact ? [14,10][index] : nodes.length
      nodes.forEach((node,i) => { node.hidden = i >= count })
    })
  }
  resize()
  return {
    resize,
    dispose: () => motion.revert(),
    draw(p,time,x,y) {
      if (p >= .55 && hidden) return
      hidden = p >= .55
      motion.seek(time*1000 % 90000)
      const fade = clamp(1-p/.55)
      const zoom = 1+p*.65
      const portrait = width < height
      outer.length = 0
      paths.forEach(({line,nodes},index) => {
        const angle = (index ? phase.inner : phase.outer) + p*2.6 + index*.22
        const rx = width * (index ? .369 : compact ? .439 : .465) * zoom
        const ry = height * (index ? .234 : portrait ? .289 : .32) * zoom
        const tilt = (index ? .13 : -.145) + x*.05 + .025*Math.sin(angle)
        const lift = (portrait ? -.054 : -.018) + y*.03
        // Project the unit circle and each upright symbol through the same shear.
        line.setAttribute('transform','matrix('+[2*rx/width,2*tilt*zoom,0,2*ry/height,0,2*lift]+')')
        line.style.opacity = fade*.09
        const count = compact ? [14,10][index] : nodes.length
        for (let i=0;i<count;i++) {
          const a = angle + turn*i/count
          const u = Math.cos(a), v = Math.sin(a)
          const left = rx*u, top = ry*v + height*(lift+tilt*u*zoom)
          const depth = (v+1)/2
          const scale = (.68+.49*depth)*(i%2 ? .76 : 1)*zoom
          const node = nodes[i]
          // Keep the title and controls clear as a symbol crosses their edges.
          const row = top/height+.5
          let clearance = 1
          for (const zone of zones) {
            const distance = Math.max(Math.abs(left)-zone.radius,zone.top-top,top-zone.bottom)
            clearance = Math.min(clearance,(distance-spacing*.42)/spacing)
          }
          let opacity = fade*(.22+.23*depth)*clamp(clearance)*clamp((row-.085)*19)*clamp((.873-row)*18)
          if (index === 0) {
            if (opacity > .12) outer.push({left,top})
          } else {
            // Let the outer track take precedence where the two orbits cross.
            for (const point of outer) {
              const distance = Math.hypot((left-point.left)*.68,top-point.top)
              opacity *= clamp((distance/spacing-.84)*1.9)
            }
          }
          node.style.opacity = opacity
          node.style.zIndex = v<0 ? -1 : 1
          node.style.transform = 'translate3d('+left+'px,'+top+'px,0) scale('+scale+')'
        }
      })
    }
  }
}

// Draw each projection in CSS pixels so digits always retain their upright baseline.
const { sin, cos, PI } = Math
const tau = PI * 2
const fade = t => Math.max(0, Math.min(1, t))
function windowAt(position, centre) {
  const t = fade((.74 - Math.abs(position - centre)) / .46)
  return t * t * (3 - 2 * t)
}

function node(ctx, x, y, r, rose) {
  const g = ctx.createRadialGradient(x - r * .34, y - r * .45, 0, x, y, r)
  g.addColorStop(0, '#f0fffa')
  g.addColorStop(.3, rose ? '#accfba' : '#cee0d5')
  g.addColorStop(.65, rose ? '#a0d2b7' : '#6fa891')
  g.addColorStop(.9, rose ? '#436e57' : '#335445')
  g.addColorStop(1, '#e3f0e9')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, r, 0, tau)
  ctx.fill()
}

function logic(ctx, t, angle) {
  const counts = [3, 5, 6, 4, 2]
  const layers = counts.map((count, i) => Array.from({ length: count }, (_, j) => {
    const u = j - (count - 1) * .5
    const z = sin(j * 1.17 + i * .9 + t * .36)
    return { x: (i - 2) * 88 + z * angle * 42, y: u * 75 + cos(i + j + t * .55) * 9, z }
  }))
  const edge = ctx.createLinearGradient(-192, 0, 192, 0)
  edge.addColorStop(0, '#a0d2b7aa')
  edge.addColorStop(1, '#92c7aaaa')
  layers.forEach((layer, i) => {
    if (!i) return
    layers[i - 1].forEach((a, k) => layer.forEach((b, j) => {
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.lineWidth = .85
      ctx.strokeStyle = edge
      ctx.stroke()
      if ((k + j) % 3 === 0) {
        const s = (t * .43 + 10 + i * .31 + k * .73 + j * .14) % 1
        ctx.beginPath()
        ctx.arc(a.x + (b.x - a.x) * s, a.y + (b.y - a.y) * s, 2.8, 0, tau)
        ctx.fillStyle = '#6cb28c'
        ctx.fill()
      }
    }))
  })
  layers.forEach((layer, i) => layer.forEach(a => node(ctx, a.x, a.y, 16 + 4 * a.z, i < 2)))
}

// Each successive binary turn continues the same eight-bit ASCII message.
const bits = Array.from('Logic meets creativity.', char =>
  char.charCodeAt(0).toString(2).padStart(8, '0')
).join(' ') + '   '

function numberSpiral(ctx, w, h, elapsed, progress, pi) {
  const portrait = w / h < .94
  const compact = w < 680 || h < 480
  const turns = compact ? 6 : 9
  const columns = compact ? 36 : 72
  const travel = progress * turns * .78 + elapsed * .14
  const start = Math.max(0, Math.floor(travel) - 1)
  const center = h * (portrait ? .45 : .49)
  const alpha = ctx.globalAlpha
  const tilt = -PI / 2 - .36 + elapsed * .05 + progress * .65
  const innerWidth = Math.max(.18, 108 / w)
  const maxSize = Math.min(34, w * (compact ? .055 : .021), h * .04)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (let turn = start; turn < travel + turns; turn++) {
    const binary = turn % 2 === 0
    const offset = Math.floor(turn / 2) * columns
    ctx.fillStyle = binary ? '#92c7aa' : '#d6e9dd'
    for (let j = 0; j < columns; j++) {
      const index = offset + j
      const digit = binary ? bits[index % bits.length] : pi[index]
      if (!digit || digit === ' ') continue
      // Radius changes within each revolution, joining the turns into one spiral.
      const fraction = j / columns
      const z = 1 - (turn + fraction - travel) / turns
      if (z <= 0 || z > 1.1) continue
      const radius = innerWidth + (.54 - innerWidth) * z * z
      const angle = tilt + tau * fraction
      const x = w * (.5 + cos(angle) * radius)
      const y = center + h * sin(angle) * (.129 + (portrait ? .18 : .245) * z * z)
      if (x < 0 || x > w || y < h * .1 || y > h * .85) continue
      const size = Math.round(9 + (maxSize - 9) * z * z)
      const edge = fade((y / h - .1) * 15) * fade((.85 - y / h) * 15)
      const lead = !binary && index < 8
      ctx.globalAlpha = alpha * edge * fade(z * 4) * fade((1.1 - z) * 8) * (lead ? 1 : .28 + .54 * z)
      ctx.font = '600 ' + size + 'px Consolas, monospace'
      ctx.fillText(digit, x, y)
    }
  }
  return Math.ceil((travel + turns) / 2) * columns
}

const phi = (1 + Math.sqrt(5)) / 2
const growth = Math.log(phi) / (PI / 2)
const tilt = Math.atan(growth)

// The radius shrinks by 1/phi per inward quarter turn. Parameterize by
// radius so the tracing point travels equal distances per unit of scroll.
function goldenSpiral(ctx, w, h, p, time) {
  const portrait = w / h < .94
  const progress = fade((p - 2.46) / .54)
  const exit = fade(p - 3)
  const smooth = t => t*t*(3-2*t)
  const flight = smooth(fade(exit/.58))
  const drop = smooth(fade(exit/.48))
  const waves = smooth(fade((exit-.48)/.52))
  const settle = smooth(fade((exit-.42)/.25))
  // Work in the rectangle's original axes, then turn its long side upright.
  const width = portrait ? Math.min(.8*w, .39*h) : Math.min(.61*w, .65*h)
  const height = width / phi
  const scale = width / (1 + phi**-2)
  const centerX = w * (portrait ? .5 : .26)
  const centerY = h * (portrait ? .36 : .49)
  const zoom = 1 + .014*sin(time*1.2)
  const poleX = centerX - height/2 + scale * phi**-3
  const poleY = centerY - scale + width/2
  ctx.save()
  ctx.translate(poleX, poleY)
  ctx.rotate(-PI/2)
  ctx.scale(zoom, zoom)
  ctx.translate(-scale, -scale * phi**-3)
  const alpha = ctx.globalAlpha
  const stroke = Math.max(1.7, width/210)
  ctx.globalAlpha = alpha * fade(1 - exit * 2.5)
  ctx.lineWidth = .85/zoom
  ctx.strokeStyle = '#a6cfb955'
  ctx.strokeRect(0, 0, width, height)
  // Subdivide each remaining golden rectangle into a square and its complement.
  let x = 0, y = 0, dx = width, dy = height
  ctx.beginPath()
  for (let i=0; i<9; i++) {
    switch (i%4) {
      case 0: x+=dy; dx-=dy; ctx.moveTo(x,y); ctx.lineTo(x,y+dy); break
      case 1: dy-=dx; ctx.moveTo(x,y+dy); ctx.lineTo(x+dx,y+dy); break
      case 2: dx-=dy; ctx.moveTo(x+dx,y); ctx.lineTo(x+dx,y+dy); break
      case 3: y+=dx; dy-=dx; ctx.moveTo(x,y); ctx.lineTo(x+dx,y); break
    }
  }
  ctx.stroke()

  ctx.restore()
  // Each filament keeps its own points as the coil unfurls into a wave.
  // Draw from the curl (right wave edge) to the lower tip (left wave edge).
  const lines = w < 720 ? 27 : 52
  const steps = w < 720 ? 128 : 256
  const phase = time * .8 + p * 4
  const end = .007 + .973 * progress
  const spread = scale * end * zoom / cos(tilt)
  const gradient = ctx.createLinearGradient(0,0,w,0)
  gradient.addColorStop(0,'#92c7aa')
  gradient.addColorStop(.54,'#c0dacb')
  gradient.addColorStop(1,'#172e26')
  const outer = new Path2D()
  const ribbon = new Path2D()
  const inner = []
  let tipX, tipY
  // Precompute the coiled centerline once per frame for all strands.
  const coil = []
  for (let i=0; i<=steps; i++) {
    const u = i/steps
    const r = u*u
    const angle = -Math.log(Math.max(1e-9, end*r))/growth - tilt
    const theta = PI/2 - angle
    coil.push([spread*r*cos(theta), spread*r*sin(theta)])
  }
  for (let j=0; j<lines; j++) {
    const z = j/(lines-1)
    const path = j === 0 ? outer : new Path2D()
    const radius = 1-.38*z
    for (let i=0; i<=steps; i++) {
      const u = 1-i/steps
      const v = 2*u-1
      const wave = sin(u*10+phase+z*5)*.14 + cos(u*5-phase*.53+z*4)*.12
      // Drop the curl below the headline before spreading the strands vertically.
      const fromX = poleX + coil[i][0]*radius
      const fromY = poleY + coil[i][1]*radius
      const taper = 1 - (1-waves)*u**8
      const level = portrait ? .46 + .22*settle : .765
      const sweepY = h * (level - .085*sin(PI*u) + .045*(z-.5)*taper)
      const waveY = h * (.43 + z*.31 + wave*(.3 + v*v))
      const x = fromX*(1-flight) + w*(u + (1-waves)*(.04*u - .13*(1-u)**3))*flight
      const y = fromY*(1-drop) + sweepY*(drop-waves) + waveY*waves
      path.lineTo(x,y)
      if (j===0 && i===steps) { tipX=x; tipY=y }
      if (j===lines-1) inner.push([x,y])
    }
    ctx.globalAlpha = alpha*((.036+.12*(1-z)**2)*(1-flight)+flight)
    ctx.lineWidth = j%8===0 ? 1.6 : .76
    ctx.strokeStyle = gradient
    ctx.stroke(path)
  }
  if (flight===1) return
  ribbon.addPath(outer)
  for (let i=steps; i>=0; i--) ribbon.lineTo(...inner[i])
  ctx.globalAlpha = alpha*(1-flight)
  const wash = ctx.createLinearGradient(0,0,0,h)
  wash.addColorStop(0,'#52896f08')
  wash.addColorStop(1,'#bce3c94d')
  ctx.fillStyle = wash
  ctx.fill(ribbon)
  ctx.lineWidth = stroke
  ctx.strokeStyle = '#bce6cd'
  ctx.shadowColor = '#92c7aa'
  ctx.shadowBlur = 10
  ctx.stroke(outer)
  ctx.fillStyle = '#effff3'
  ctx.beginPath()
  ctx.arc(tipX,tipY,stroke*2,0,tau)
  ctx.fill()
}

function polygon(ctx, points, fill) {
  ctx.beginPath()
  points.forEach(([x, y]) => ctx.lineTo(x, y))
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
}
function chip(ctx, t, tilt) {
  ctx.scale(1, .74)
  ctx.rotate(-.54 + tilt * .3)
  for (let side = 0; side < 4; side++) {
    ctx.rotate(PI / 2)
    for (let i = -9; i <= 9; i++) {
      const y = i * 11, l = 124 + (9 - Math.abs(i)) * 6
      const end = 208 + 23 * cos(i * 9 + side)
      ctx.lineWidth = 1.2
      ctx.strokeStyle = i % 3 ? '#a5ffd5ae' : '#a0d2b7'
      ctx.beginPath()
      ctx.moveTo(98, y)
      ctx.lineTo(l, y)
      ctx.lineTo(l + Math.abs(y) * .76, y * 1.76)
      ctx.lineTo(end, y * 1.76)
      ctx.stroke()
      ctx.fillStyle = '#ebfff7'
      ctx.fillRect(end - 2, y * 1.76 - 2, 4, 4)
      ctx.fillStyle = '#6cb28c'
      ctx.fillRect(98, y - 3, 19, 6)
      if (i % 2 === 0) {
        const x = 110 + ((t * .44 + side + i * .54 + 40) % 1) * (l - 110)
        ctx.fillStyle = '#fff'
        ctx.fillRect(x, y - 2, 6, 4)
      }
    }
  }
  polygon(ctx, [[-109, -96], [-96, -111], [111, -111], [111, 99], [96, 114], [-109, 114]], '#6e5832')
  const metal = ctx.createLinearGradient(-108, -108, 108, 108)
    ;['#e3f0e9', '#9fcab3', '#386a54', '#bcdecc', '#e3f0e9'].forEach((c, i) => metal.addColorStop(i / 4, c))
  ctx.fillStyle = metal
  ctx.fillRect(-104, -113, 216, 216)
  ctx.fillStyle = '#051912'
  ctx.fillRect(-98, -107, 204, 204)
  ctx.strokeStyle = '#a0d2b7'
  ctx.strokeRect(-86, -95, 180, 180)
  ctx.fillStyle = '#e3f0e9'
  ctx.font = '600 64px Consolas, monospace'
  ctx.textAlign = 'center'
  ctx.fillText('</>', 4, 14)
}

export function createProjection(canvas) {
  const ctx = canvas.getContext('2d')
  let w, h, active = false
  let worker, pi = '', requested = 0, elapsed = 0, lastTime = 0
  function extendPi() {
    if (!worker) {
      worker = new Worker(new URL('./pi.worker.js', import.meta.url), { type: 'module' })
      worker.onmessage = ({ data }) => { pi = data }
    }
    requested = Math.max(1024, requested * 2)
    worker.postMessage(requested)
  }
  function resize() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    const ratio = Math.min(devicePixelRatio, w < 720 ? 1.25 : 1.65)
    canvas.width = w * ratio
    canvas.height = h * ratio
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  }
  resize()
  return {
    dispose() { worker?.terminate() },
    resize, draw(p, time, x, y) {
      if (p > 1 && p < 3 && !worker) extendPi()
      if (Math.abs(p - 2) < .74) elapsed += Math.min(.08, time - lastTime)
      else elapsed = 0
      lastTime = time
      const portrait = w / h < .94
      const now = p > .26 && p < 4.74
      if (!active && !now) return
      active = now
      ctx.clearRect(0, 0, w, h)
      if (!active) return
      for (const i of [1, 2, 3]) {
        const a = i === 3 && p >= 3 ? 1 : windowAt(p, i)
        if (!a) continue
        ctx.save()
        ctx.globalAlpha = a
        if (i === 2) {
          const needed = numberSpiral(ctx, w, h, elapsed, p - 2, pi)
          if (needed + 256 > requested) extendPi()
        }
        if (i === 3) goldenSpiral(ctx, w, h, p, time)
        if (i === 1 || i === 5) {
          const scale = (portrait ? Math.min(w * .86, h * .42) : Math.min(w * .41, h * .69)) / 440
          const zoom = scale * (.58 + .42 * a)
          ctx.translate(w * (portrait ? .5 : .732) + x * 16, h * (portrait ? .52 : .49) + y * 12)
          ctx.scale(zoom, zoom)
          if (i === 1) logic(ctx, time + 3 * p, x + p - 1)
          else chip(ctx, time + 3 * p, x + (p - 5) * 1.7)
        }
        ctx.restore()
      }
    }
  }
}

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
  g.addColorStop(0, '#faf6ee')
  g.addColorStop(.3, rose ? '#f0d494' : '#e6dcc8')
  g.addColorStop(.65, rose ? '#e5a93c' : '#9e8860')
  g.addColorStop(.9, rose ? '#7c581d' : '#473c29')
  g.addColorStop(1, '#f4efe6')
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
  edge.addColorStop(0, '#e5a93caa')
  edge.addColorStop(1, '#a8926baa')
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
        ctx.fillStyle = '#c99330'
        ctx.fill()
      }
    }))
  })
  layers.forEach((layer, i) => layer.forEach(a => node(ctx, a.x, a.y, 16 + 4 * a.z, i < 2)))
}

function binary(ctx, w, h, depth) {
  const mobile = w < 680
  const rays = mobile ? 16 : 38
  const layers = mobile ? 6 : 10
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  // Project successive ellipses of bits. Only their coordinates and size change.
  for(let i=0;i<layers;i++){
    const z=((i+depth+40)%layers)/layers
    const radius=.2+.56*z*z
    const size=Math.max(12,Math.min(36,w*.021))
    ctx.font='600 '+Math.round(12+(size-10)*z*z)+'px Consolas, monospace'
    for(let j=0;j<rays;j++){
      const a=tau*j/rays
      const x=w*(.5+cos(a)*radius)
      const y=h*(.5+sin(a)*radius)
      if(x<0||x>w||y<h*.1||y>h*.83)continue
      const alpha=fade(z*5)*fade((1-z)*8)*.88
      ctx.fillStyle='rgba('+(j%3?'125,147,171':'230,207,163')+','+alpha+')'
      ctx.fillText(sin(27*i+19*j)>.03?'1':'0',x,y)
    }
  }
}

function waveform(ctx,w,h,t) {
  const n=w<720?27:52
  const gradient=ctx.createLinearGradient(0,0,w,0)
  gradient.addColorStop(0,'#e6cfa3')
  gradient.addColorStop(.54,'#7d93ab')
  gradient.addColorStop(1,'#455568')
  ctx.strokeStyle=gradient
  for(let j=0;j<n;j++){
    const z=j/n
    ctx.beginPath()
    for (let x = 0; x <= w + 5; x += 5) {
      const u = x / w
      const v = 2 * u - 1
      const wave = sin(u * 10 + t + z * 5) * .14 + cos(u * 5 - t * .53 + z * 4) * .12
      const y = h * (.43 + z * .31 + wave * (.3 + v * v))
      ctx.lineTo(x, y)
    }
    ctx.lineWidth = j % 8 === 0 ? 1.6 : .76
    ctx.stroke()
  }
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
      ctx.strokeStyle = i % 3 ? '#d8c8abae' : '#e5a93c'
      ctx.beginPath()
      ctx.moveTo(98, y)
      ctx.lineTo(l, y)
      ctx.lineTo(l + Math.abs(y) * .76, y * 1.76)
      ctx.lineTo(end, y * 1.76)
      ctx.stroke()
      ctx.fillStyle = '#ebe1cf'
      ctx.fillRect(end - 2, y * 1.76 - 2, 4, 4)
      ctx.fillStyle = '#c99330'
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
    ;['#f4efe6', '#d8b56c', '#7c5a22', '#e8dcc4', '#f4efe6'].forEach((c, i) => metal.addColorStop(i / 4, c))
  ctx.fillStyle = metal
  ctx.fillRect(-104, -113, 216, 216)
  ctx.fillStyle = '#1a1917'
  ctx.fillRect(-98, -107, 204, 204)
  ctx.strokeStyle = '#e5a93c'
  ctx.strokeRect(-86, -95, 180, 180)
  ctx.fillStyle = '#f4efe6'
  ctx.font = '600 64px Consolas, monospace'
  ctx.textAlign = 'center'
  ctx.fillText('</>', 4, 14)
}

export function createProjection(canvas) {
  const ctx = canvas.getContext('2d')
  let w, h, active = false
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
    resize, draw(p, time, x, y, fallback) {
      const portrait = w / h < .94
      const now = (p > .26 && p < 2.74) || (p > 3.26 && p < 4.74) || fallback
      if (!active && !now) return
      active = now
      ctx.clearRect(0, 0, w, h)
      if (!active) return
      if (fallback && Math.abs(p - 3) < .7) {
        ctx.save()
        ctx.globalAlpha = windowAt(p, 3)
        ctx.translate(portrait ? w / 2 : w * .26, h * (portrait ? .32 : .48))
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillStyle = '#e5c785'
        ctx.font = Math.min(w * .42, h * .53) + 'px serif'
        ctx.fillText('\u2756', 0, 0)
        ctx.restore()
      }
      for (const i of [1, 2, 4]) {
        const a = windowAt(p, i)
        if (!a) continue
        ctx.save()
        ctx.globalAlpha = a
        if (i === 2) binary(ctx, w, h, (p - 2) * 5 + time * .24)
        if (i === 4) waveform(ctx, w, h, time * .8 + p * 4)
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

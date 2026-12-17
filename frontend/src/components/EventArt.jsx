// The ten event posters use different mathematical constructions.
const series = (n, path) => Array.from({length:n},(_,i)=>path(i)).join(' ')
const {sin,cos,PI}=Math
function trace(sample, steps=160) {
  return series(steps+1,i=>{
    const [x,y]=sample(i/steps*2*PI)
    return (i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)
  })
}
const posters = [
  series(16,i=>'M-88 '+(i*9-70)+'a88 31 0 1 0 176 0a88 31 0 1 0 -176 0'),
  trace(t=>[104*cos(4*t),98*sin(5*t)],320),
  series(17,i=>'M'+(-106+i*13)+' -96L'+(106-i*13)+' 96M-106 '+(i*12-96)+'L106 '+(96-i*12)),
  series(28,i=>{
    const a=i*PI/14
    return 'M'+(98*cos(a))+' '+(98*sin(a))+'L'+(98*cos(a+2.48))+' '+(98*sin(a+2.48))
  }),
  series(13,i=>'M-104 62Q0 '+(-275+i*20)+' 104 62'),
  trace(t=>[105*cos(t)**3,105*sin(t)**3]),
  series(10,i=>{
    const r=110-i*10
    return 'M0 -'+r+' L'+r+' 0 0 '+r+' -'+r+' 0Z'
  }),
  trace(t=>[110*cos(t)*cos(7*t),110*sin(t)*cos(7*t)],280),
  trace(t=>[17*t*cos(6*t),17*t*sin(6*t)],240),
  trace(t=>[67*cos(t)+39*cos(8*t),67*sin(t)-39*sin(8*t)],280)
]

export default function EventArt({event}) {
  return (
    <div className="event-art">
      <svg className="curve" viewBox="-120 -120 240 240" fill="none" stroke="currentColor" aria-hidden="true">
        <path d={posters[event.id-1]} data-draw="" strokeWidth="1.45" pathLength="1" strokeDasharray="1"/>
      </svg>
      <event.icon size={48} strokeWidth={1.35} />
      <span>{event.category}</span>
    </div>
  )
}

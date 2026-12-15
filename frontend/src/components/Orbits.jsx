const tracks = [
  ['π','</>','∑','{}','λ','++','∞','&&','∂','=>','√','[]','θ','!=','∫','%','∇','::','Δ','||','α','=='],
  ['∏','#!','φ','<>','∈','+=','β','/* */','⊕','fn','≠','@','σ','&','≈','//']
]

export function Orbits() {
  return tracks.map((symbols,index) => (
    <div className="notation" key={index}>
      <svg viewBox="-1 -1 2 2" preserveAspectRatio="none">
        <circle r="1" fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      </svg>
      {symbols.map(symbol => <i key={symbol}>{symbol}</i>)}
    </div>
  ))
}

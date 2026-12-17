import { useId } from 'react'

const repeat = (n,draw) => Array.from({length:n},(_,i)=>draw(i))

function illustration(page, metal, pearl, shade) {
  switch(page) {
    case 'events':
      return <g transform="translate(192 143) rotate(-11)">
        {repeat(32,i=><path key={i} d="M-6 0 Q-19 -66 0 -133 Q21 -68 6 0Z" fill={metal} transform={'rotate('+i*11.25+') scale('+(1-.24*(i%2))+')'}/>)}
        <circle r="44" fill={pearl}/>
      </g>
    case 'schedule':
      return <g transform="translate(184 143) skewY(-8)">
        <circle r="114" cx="15" cy="9" fill={shade}/>
        <circle r="114" fill={metal}/>
        <circle r="101" fill="#1a1917"/>
        {repeat(60,i=><path key={i} transform={'rotate('+6*i+')'} d={i%5?'M0 -94v6':'M0 -94v15'} stroke="#f4efe6" strokeWidth={i%5?1:4}/>)}
        <path data-draw="" pathLength="1" strokeDasharray="1" d="M-50 -27L0 0 43 -61" fill="none" stroke="#e5a93c" strokeLinecap="round" strokeWidth="9"/>
        <circle r="11" fill={pearl}/>
      </g>
    case 'members':
      return <g>
        {[[70,112, .74],[310,102,.8],[188,57,1.08]].map(([x,y,size],i)=>
          <g key={i} transform={'translate('+x+' '+y+') scale('+size+')'}>
            <path d="M-79 150 C-76 32 76 32 79 150 Q0 202 -79 150Z" fill={i===2?metal:shade}/>
            <circle r="44" fill={pearl}/>
          </g>)}
      </g>
    case 'contact':
      return <g>
        <path d="M5 240 Q200 245 124 176 T3 168 Q-1 213 152 114" fill="none" stroke="#9e7a34" strokeWidth="3" strokeDasharray="8 9"/>
        <path d="M48 110L361 20 255 258 181 184 130 222 123 150Z" fill={metal}/>
        <path d="M130 222L361 20 181 184Z" fill="#5e4720"/>
        <path d="M123 150L361 20 158 163 130 222Z" fill={shade}/>
        <path d="M158 163L361 20 255 258Z" fill={metal}/>
      </g>
    case 'sponsors':
      return <g transform="translate(192 140)">
        {repeat(82,i=>{
          const a=i*2.399963, r=Math.sqrt(i)*14
          return <circle key={i} cx={r*Math.cos(a)} cy={r*Math.sin(a)} r={5+Math.sqrt(i)*1.36} fill={pearl}/>
        })}
      </g>
    case 'workshops':
      return <g transform="translate(190 153)">
        {repeat(9,i=><path key={i} d="M-140 8L0 -54 140 8 0 65Z" transform={'translate(0 '+(65-i*17)+') scale('+(1-i*.043)+')'} fill={i%2?metal:shade} stroke="#f4efe6" strokeWidth="1.5"/>)}
      </g>
    case 'ticket':
      return <g transform="rotate(-14 190 140)">
        <path d="M31 54H349V114a26 26 0 0 0 0 52V226H31V166a26 26 0 0 0 0-52Z" fill={metal}/>
        <path d="M243 54V226" stroke="#1a1917" strokeWidth="2" strokeDasharray="6 6"/>
        {repeat(12,i=><rect key={i} x={265+i*4.2} y="87" width={i%3?1.3:3.5} height="106" fill="#1a1917"/>)}
        <path d="M83 144l33 33 67-76" fill="none" stroke="#1a1917" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round"/>
      </g>
    case 'register':
      return <g transform="translate(190 139) rotate(-12)">
        <rect x="-74" y="-114" width="148" height="234" rx="28" fill={shade}/>
        <rect x="-86" y="-118" width="148" height="234" rx="28" fill="#1e1c18"/>
        {[-76,0,76].map((y,i)=><circle key={i} cx="-12" cy={y} r="29" fill={i===0?pearl:'#433c30'}/>)}
        <path d="M-142 -77H-110M-129 -148L-100 -124M90 -77H121" stroke="#c99330" strokeWidth="8" strokeLinecap="round"/>
      </g>
    case 'admin':
      return <g transform="translate(190 140)">
        <path d="M-54 -8V-48A54 54 0 0 1 54 -48V0" fill="none" stroke={shade} strokeWidth="24"/>
        <rect x="-95" y="-24" width="190" height="138" rx="24" fill={metal}/>
        <path d="M-9 48a18 18 0 1 1 18 0l6 27H-15Z" fill="#1a1917"/>
      </g>
    default: return null
  }
}

export default function PageArt({page}){
  const id=useId()
  const url=name=>'url(#'+id+name+')'
  return (
    <svg className="page-art" viewBox="0 0 380 280" aria-hidden="true" data-reveal="">
      <defs>
        <linearGradient id={id+'metal'} x2=".85" y2=".75">
          {['#7c5a22','#d8b56c','#f4efe6','#e5a93c','#5f4b2a','#e8dcc4','#c99330','#f4efe6','#8c6a32'].map((c,i)=>
            <stop key={i} offset={i/8} stopColor={c}/>)}
        </linearGradient>
        <radialGradient id={id+'pearl'} cx=".33" cy=".28" r=".77">
          <stop stopColor="#faf6ee"/><stop offset=".28" stopColor="#f0dca8"/>
          <stop offset=".61" stopColor="#c99330"/><stop offset=".87" stopColor="#5c4620"/><stop offset="1" stopColor="#b0925c"/>
        </radialGradient>
        <linearGradient id={id+'shade'} x2=".82" y2=".6">
          <stop stopColor="#e5c785"/><stop offset=".4" stopColor="#423522"/>
          <stop offset=".65" stopColor="#9d8350"/><stop offset="1" stopColor="#2e271c"/>
        </linearGradient>
      </defs>
      {illustration(page,url('metal'),url('pearl'),url('shade'))}
    </svg>
  )
}

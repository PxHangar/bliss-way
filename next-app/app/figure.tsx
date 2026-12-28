// The same three line drawings identify the paths on the home page and inside the site.
export function Figure({kind}:{kind:'path'|'journal'|'forum'}){
  return <svg viewBox="0 0 120 100" className={'figure figure-'+kind} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.25">
    {Array.from({length:18},(_,i)=>{
      if(kind==='path')return <ellipse key={i} cx="60" cy="50" rx="50" ry="17" transform={'rotate('+(i*8-90)+' 60 50)'}/>
      if(kind==='journal')return <path key={i} d="M12 66Q30 -17 60 50T108 34" transform={'translate(0 '+(i*2-17)+')'}/>
      return <ellipse key={i} cx={29+i*3.65} cy="50" rx="21" ry={23+18*Math.sin(Math.PI*i/17)} transform={'rotate('+(i*5-42)+' 60 50)'}/>
    })}
  </svg>
}

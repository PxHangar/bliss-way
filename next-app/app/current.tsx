import {useEffect,useRef,useState} from 'react'

type Canvas=CanvasRenderingContext2D
const {cos,sin,PI}=Math
const tau=PI*2
// Build a small colour lookup table. A filament is brighter at a grazing
// angle, where more samples project to the same part of the screen.
function makePalette(colors:number[][]) {
  const values=new Uint8ClampedArray(1024)
  for(let i=0;i<256;i++){
    const u=i/256*(colors.length-1)
    const index=Math.floor(u),ratio=u-index
    for(let k=0;k<3;k++){
      values[4*i+k]=colors[index][k]*(1-ratio)+colors[index+1][k]*ratio
    }
    values[4*i+3]=255
  }
  return new Uint32Array(values.buffer)
}

const spectra=[
  makePalette([[16,16,17],[72,21,19],[152,34,11],[243,57,15],[255,104,30],[255,174,86],[255,232,193],[255,254,239]]),
  makePalette([[16,16,17],[18,30,70],[36,56,180],[39,97,253],[33,149,255],[75,203,255],[164,238,255],[240,252,255]]),
  makePalette([[16,16,17],[63,18,53],[144,21,115],[230,59,132],[255,115,128],[255,169,149],[255,222,193],[255,251,240]])
]

// Project a twisted bundle of closed threads. Separate the moving axis
// from the cross-sections, keeping sine/cosine out of the inner loop.
function renderer(ctx:Canvas){
  const w=ctx.canvas.width,h=ctx.canvas.height
  const steps=Math.round(w*.95),layers=Math.round(w*.47) // threads around the cross-section
  const pixels=ctx.createImageData(w,h)
  const frame=new Uint32Array(pixels.data.buffer)
  const light=new Float32Array(w*h)
  const axis=new Float32Array(steps*8)
  return function paint(time:number,turn:number,mode:number){
    light.fill(0)
    const twist=turn+.6*sin(time*.27)+mode*1.1
    const rotation=-.42+.09*sin(time*.36)+turn*.6
    const ca=cos(rotation),sa=sin(rotation)
    const scale=w/800
    const width=[2,3,4][mode]
    for(let j=0;j<steps;j++){
      const a=tau*j/steps
      const radius=202+17*cos(3*a+time*.21+twist)
      const shape=1+.22*sin(3*a+time*.3)+.08*cos(4*a+time*.5)
      const phase=width*a+twist+.34*sin(3*a+time*.24)
      const x=cos(a),y=sin(a)*.72,z=55*sin(2*a+.5+twist)
      const i=j*8
      axis[i]=(ca*x-sa*y)*scale
      axis[i+1]=(sa*x+ca*y)*scale
      axis[i+2]=w*.48+axis[i]*radius-sa*z*scale
      axis[i+3]=h*.52+axis[i+1]*radius+ca*z*scale
      axis[i+4]=cos(phase)*shape
      axis[i+5]=sin(phase)*shape
      axis[i+6]=shape
      axis[i+7]=1+.64*cos(a-1+twist)
    }
    for(let i=0;i<layers;i++){
      const u=tau*i/layers
      const ux=cos(u),uy=sin(u)
      const offset=14*cos(3*u+time*.3)+1.2*sin(31*u)
      const lum=.45+.21*cos(6*u)+.1*sin(19*u)+(i%9===0 ? .85 : 0)
      for(let j=0;j<axis.length;j+=8){
        const cross=ux*axis[j+4]+uy*axis[j+5]
        const depth=(uy*axis[j+4]-ux*axis[j+5])
        const r=98*cross+axis[j+6]*offset
        const x=axis[j+2]+r*axis[j]-depth*sa*61*scale
        const y=axis[j+3]+r*axis[j+1]+depth*ca*61*scale
        if(x<0||y<0||x>=w-1||y>=h-1)continue
        const dx=x-(x|0),dy=y-(y|0),k=(x|0)+w*(y|0)
        const value=lum*axis[j+7]*(1.1+.63*depth)
        light[k]+=value*(1-dx)*(1-dy)
        light[k+1]+=value*dx*(1-dy)
        light[k+w]+=value*(1-dx)*dy
        light[k+w+1]+=value*dx*dy
      }
    }
    const palette=spectra[mode]
    for(let i=0;i<frame.length;i++){
      const f=light[i]
      frame[i]=palette[(255*f/(f+2.35))|0]
    }
    ctx.putImageData(pixels,0,0)
  }
}

export function Current({mode}:{mode:number}){
  const canvas=useRef<HTMLCanvasElement>(null)
  const [paused,setPaused]=useState(true)
  const [ready,setReady]=useState(false)
  const clock=useRef(0)
  const angle=useRef(0)
  const drag=useRef<{id:number;start:number;from:number}|null>(null)
  const paint=useRef<()=>void>(()=>{})
  useEffect(()=>{
    const reduce=matchMedia('(prefers-reduced-motion: reduce)')
    function sync(){setPaused(reduce.matches)}
    sync()
    reduce.addEventListener('change',sync)
    return ()=>reduce.removeEventListener('change',sync)
  },[])
  useEffect(()=>{
    const node=canvas.current
    const ctx=node?.getContext('2d',{alpha:false})
    if(!node||!ctx)return
    let frame=0,last=0,visible=false,requested=0
    const width=Math.min(paused?1200:840,Math.ceil(node.clientWidth*devicePixelRatio/5)*5)
    node.width=width
    node.height=width*4/5
    const render=renderer(ctx)
    const draw=()=>render(clock.current,angle.current,mode)
    paint.current=()=>{
      if(!requested)requested=requestAnimationFrame(()=>{requested=0;draw()})
    }
    function animate(now:number){
      if(now-last>=50){
        clock.current+=Math.min(.12,(now-last)/1000)
        last=now
        if(!drag.current)draw()
      }
      frame=requestAnimationFrame(animate)
    }
    function sync(){
      cancelAnimationFrame(frame)
      if(!paused&&visible&&!document.hidden)frame=requestAnimationFrame(animate)
    }
    const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync()})
    observer.observe(node)
    document.addEventListener('visibilitychange',sync)
    draw()
    setReady(true)
    return ()=>{
      observer.disconnect()
      cancelAnimationFrame(frame)
      cancelAnimationFrame(requested)
      document.removeEventListener('visibilitychange',sync)
    }
  },[mode,paused])

  return <div className={'sculpture'+(ready?' drawn':'')}>
    <canvas ref={canvas} aria-hidden="true" width="800" height="640"
      onPointerDown={e=>{
        if(!e.isPrimary||e.button!==0)return
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current={id:e.pointerId,start:e.clientX,from:angle.current}
      }}
      onPointerMove={e=>{
        const d=drag.current
        if(!d||d.id!==e.pointerId)return
        angle.current=d.from+tau*(e.clientX-d.start)/e.currentTarget.clientWidth
        paint.current()
      }}
      onLostPointerCapture={()=>{drag.current=null}}/>
    <div className="art-controls">
      <button className="turn" type="button" aria-label="Ruota la forma" title="Ruota la forma"
        onClick={()=>{angle.current+=PI/5;paint.current()}}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M17 7c-9-2-15 1-15 5 0 5 10 7 17 4 4-2 4-5 1-7M13 3l4 4-5 3"/>
        </svg>
      </button>
      <button className="motion" type="button" onClick={()=>setPaused(!paused)}
        aria-label={paused?'Anima la forma':'Ferma la forma'} title={paused?'Anima la forma':'Ferma la forma'}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
          <path d={paused?'M7 4L20 12 7 20Z':'M6 4H10V20H6ZM14 4H18V20H14Z'}/>
        </svg>
      </button>
    </div>
  </div>
}

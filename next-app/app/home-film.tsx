import {useEffect,useRef,useState} from 'react'
import {Current} from './current'

const poster='/assets/film/respiro.webp'
const mp4='/assets/film/respiro.mp4'
const webm='/assets/film/respiro.webm'

function Film(){
  const video=useRef<HTMLVideoElement>(null)
  const [playing,setPlaying]=useState(false)
  const [failed,setFailed]=useState(false)
  const toggle=useRef<()=>void>(()=>{})

  useEffect(()=>{
    const node=video.current!
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    const {connection}=navigator as Navigator & {connection?:{saveData?:boolean}}
    let enabled=!motion.matches&&!connection?.saveData
    let visible=false

    function sync(){
      if(!enabled||!visible||document.hidden){
        node.pause()
        return
      }
      // Only request the film once it can play. The poster is also the first frame.
      if(!node.hasAttribute('src'))node.src=node.canPlayType('video/webm; codecs="vp9"')?webm:mp4
      node.muted=true
      node.play().catch(()=>{
        // WebKit can reject autoplay in Low Power Mode. Keep the play control available.
        if(node.paused)setPlaying(false)
      })
    }
    function preferenceChanged(){
      if(motion.matches){enabled=false;sync()}
    }
    toggle.current=()=>{
      enabled=node.paused
      sync()
    }
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting
      sync()
    })
    observer.observe(node)
    motion.addEventListener('change',preferenceChanged)
    document.addEventListener('visibilitychange',sync)
    return ()=>{
      observer.disconnect()
      motion.removeEventListener('change',preferenceChanged)
      document.removeEventListener('visibilitychange',sync)
      node.pause()
    }
  },[])

  const label=playing?'Metti in pausa il video':'Riproduci il video'
  return <>
    <video ref={video} className="home-film" poster={poster} loop muted playsInline
      disablePictureInPicture preload="none" aria-hidden="true"
      onPlaying={()=>setPlaying(true)} onPause={()=>setPlaying(false)}
      onError={()=>setFailed(true)}/>
    {!failed&&<button type="button" className="film-play" onClick={()=>toggle.current()}
      aria-label={label} title={label}>
      <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">
        <path d={playing?'M6 4H10V20H6ZM14 4H18V20H14Z':'M7 4L20 12 7 20Z'}/>
      </svg>
    </button>}
  </>
}

export function HomeScene({mode}:{mode:number}){
  const [interactive,setInteractive]=useState(false)
  const label=interactive?'Torna al video':'Forma interattiva'
  return <div className={'hero-stage'+(interactive?' interactive':'')} role="group" aria-label="Scena di apertura">
    <button className="scene-switch" type="button" onClick={()=>setInteractive(!interactive)}
      aria-label={label} title={label}>
      <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        {interactive?<><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M10 9L15 12 10 15Z" fill="currentColor"/></>:
          <><ellipse cx="12" cy="12" rx="11" ry="5" transform="rotate(-40 12 12)"/>
            <ellipse cx="12" cy="12" rx="11" ry="5" transform="rotate(40 12 12)"/></>}
      </svg>
      <span>{label}</span>
    </button>
    {interactive?<Current mode={mode}/>:<Film/>}
  </div>
}

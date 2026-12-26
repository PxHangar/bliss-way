'use strict';
(() => {
  const clock=document.getElementById('clock'), start=document.getElementById('start'), reset=document.getElementById('reset');
  if(!clock||!start||!reset)return;
  const choices=[...document.querySelectorAll('input[name="duration"]')], phases=document.getElementById('session-phases'), phaseLabel=document.getElementById('phase-label'), progress=document.getElementById('session-progress');
  const plans={5:[1,1,1,1,1],10:[2,2,2,2,2],20:[3,5,4,4,4]};
  const names=["Body · Centrarsi","Listen · Osservare","Investigate · Comprendere","Select · Accogliere e agire","Sustain · Dimorare e integrare"];
  const instructions=["Siediti comodamente, occhi aperti o chiusi. Senti il contatto con la sedia e il pavimento. Lascia il respiro naturale; se concentrarti su di esso è sgradevole, osserva un oggetto o ascolta i suoni.","Nota pensieri, emozioni, sensazioni e ambiente. Quando ti distrai, ritorna gentilmente. Non devi fermare la mente né distaccarti dal corpo.","Se emerge un pensiero, riconoscilo come pensiero. Distingui quello che percepisci da quello che supponi. Non cercare ricordi dolorosi né risposte definitive sulla tua identità.","Lascia spazio a ciò che provi, senza obbligarti ad accettare situazioni dannose. Scegli un gesto concreto di cura, coraggio o gentilezza da compiere oggi.","Rimani in ascolto senza cercare una sensazione speciale. Guarda intorno, muovi mani e piedi, poi torna alle attività. Ricorda l'azione scelta e verifica più tardi come è andata."];
  const instruction=document.getElementById('phase-instruction');
  let minutes=20, total=1200000, remaining=total, deadline=null, interval=null;
  const status=document.createElement('p');status.setAttribute('role','status');reset.after(status);
  function render(){
    const sec=Math.ceil(remaining/1000);
    clock.textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
    start.textContent=deadline!==null?'Pausa':remaining===0?'Ricomincia':remaining===total?'Avvia':'Riprendi';
    const elapsed=total-remaining;
    if(progress){progress.max=total/1000;progress.value=elapsed/1000;}
    let boundary=0, current=0;for(let i=0;i<plans[minutes].length;i++){boundary+=plans[minutes][i]*60000;if(elapsed<boundary){current=i;break;}}
    if (phases) {
      const active = remaining > 0 && (deadline !== null || elapsed > 0) ? phases.children[current] : null;
      const previous = phases.querySelector('[aria-current]');
      if (previous !== active) {
        previous?.removeAttribute('aria-current');
        active?.setAttribute('aria-current', 'step');
      }
    }
    if(phaseLabel)phaseLabel.textContent=remaining===0?'Sessione conclusa':elapsed===0&&deadline===null?'Pronto per iniziare':names[current];
    if(instruction){const message=remaining===0?'Sessione conclusa. Ritorna alle attività con calma e ricorda la tua azione concreta.':instructions[current];if(instruction.textContent!==message)instruction.textContent=message;}
    choices.forEach(c=>c.disabled=deadline!==null||(remaining>0&&remaining<total));
  }
  function stop(){if(interval!==null)clearInterval(interval);interval=null;deadline=null;}
  function tick(){if(deadline===null)return;remaining=Math.max(0,deadline-performance.now());if(remaining===0){stop();status.textContent='Sessione conclusa.';}render();}
  function configure(value){if(!plans[value])return;stop();minutes=Number(value);total=minutes*60000;remaining=total;if(phases){phases.replaceChildren(...plans[minutes].map((n,i)=>{const li=document.createElement('li');li.textContent=names[i]+' · '+n+' min';return li;}));}status.textContent='Sessione pronta.';render();}
  choices.forEach(c=>c.addEventListener('change',()=>{if(c.checked)configure(c.value);}));
  start.addEventListener('click',()=>{if(deadline!==null){tick();if(remaining===0)return;stop();status.textContent='Sessione in pausa.';}else{if(remaining===0)remaining=total;deadline=performance.now()+remaining;interval=setInterval(tick,200);status.textContent='Sessione in corso.';}render();});
  reset.addEventListener('click',()=>configure(minutes));
  document.addEventListener('visibilitychange',tick);
  configure(choices.find(c=>c.checked)?.value||20);
})();

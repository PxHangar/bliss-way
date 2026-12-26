'use strict';
const library=document.querySelector('.library-grid');
if(library){
 const cards=[...library.querySelectorAll('article')];
 const box=document.createElement('div');box.className='library-search';
 const label=document.createElement('label');label.textContent='Cerca una tradizione o una lettura';label.htmlFor='library-query';
 const input=document.createElement('input');input.type='search';input.id='library-query';input.placeholder='Es. Zen, Epitteto…';
 const status=document.createElement('span');status.setAttribute('role','status');
 box.append(label,input,status);library.before(box);
 const normalize=s=>s.toLocaleLowerCase('it').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const filter=()=>{const q=normalize(input.value.trim());let n=0;cards.forEach(card=>{card.hidden=!normalize(card.textContent).includes(q);if(!card.hidden)n++;});status.textContent=n+' percorsi trovati';};
 input.addEventListener('input',filter);filter();
}
const duration=new URLSearchParams(location.search).get('duration');
if(['5','10','20'].includes(duration)){
 const option=[...document.querySelectorAll('input[name="duration"]')].find(el=>el.value===duration);
 if(option){option.checked=true;option.dispatchEvent(new Event('change',{bubbles:true}));}
}

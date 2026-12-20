/* World Conquest — complete local single-player strategy layer. */
(() => {
  const $ = s => document.querySelector(s);
  const defs = {
    usa:{name:'Estados Unidos',flag:'🇺🇸',cash:920,pop:335,economy:92,industry:88,tech:94,defense:90,stability:82,region:'América del Norte',x:19,y:34},
    canada:{name:'Canadá',flag:'🇨🇦',cash:760,pop:40,economy:78,industry:73,tech:82,defense:65,stability:91,region:'América del Norte',x:20,y:19},
    mexico:{name:'México',flag:'🇲🇽',cash:510,pop:129,economy:65,industry:68,tech:62,defense:58,stability:68,region:'América del Norte',x:23,y:49},
    brazil:{name:'Brasil',flag:'🇧🇷',cash:640,pop:216,economy:72,industry:71,tech:69,defense:70,stability:76,region:'América del Sur',x:31,y:72},
    uk:{name:'Reino Unido',flag:'🇬🇧',cash:840,pop:68,economy:84,industry:72,tech:87,defense:82,stability:79,region:'Europa',x:46,y:26},
    france:{name:'Francia',flag:'🇫🇷',cash:820,pop:68,economy:82,industry:81,tech:85,defense:84,stability:81,region:'Europa',x:49,y:33},
    spain:{name:'España',flag:'🇪🇸',cash:730,pop:48,economy:73,industry:69,tech:76,defense:62,stability:84,region:'Europa',x:46,y:40},
    germany:{name:'Alemania',flag:'🇩🇪',cash:900,pop:84,economy:90,industry:95,tech:91,defense:78,stability:86,region:'Europa',x:53,y:29},
    italy:{name:'Italia',flag:'🇮🇹',cash:700,pop:59,economy:76,industry:75,tech:79,defense:72,stability:80,region:'Europa',x:54,y:40},
    russia:{name:'Rusia',flag:'🇷🇺',cash:700,pop:144,economy:70,industry:84,tech:78,defense:92,stability:76,region:'Europa / Asia',x:68,y:22},
    turkey:{name:'Turquía',flag:'🇹🇷',cash:590,pop:85,economy:67,industry:70,tech:68,defense:77,stability:70,region:'Asia occidental',x:59,y:43},
    egypt:{name:'Egipto',flag:'🇪🇬',cash:430,pop:113,economy:52,industry:48,tech:51,defense:64,stability:63,region:'África',x:55,y:57},
    nigeria:{name:'Nigeria',flag:'🇳🇬',cash:390,pop:223,economy:49,industry:43,tech:45,defense:51,stability:57,region:'África',x:49,y:67},
    india:{name:'India',flag:'🇮🇳',cash:680,pop:1430,economy:74,industry:78,tech:73,defense:81,stability:72,region:'Asia',x:70,y:49},
    china:{name:'China',flag:'🇨🇳',cash:910,pop:1410,economy:91,industry:98,tech:88,defense:85,stability:80,region:'Asia',x:78,y:35},
    japan:{name:'Japón',flag:'🇯🇵',cash:850,pop:124,economy:88,industry:90,tech:96,defense:76,stability:88,region:'Asia',x:87,y:40},
    australia:{name:'Australia',flag:'🇦🇺',cash:720,pop:27,economy:80,industry:68,tech:84,defense:73,stability:92,region:'Oceanía',x:83,y:78}
  };
  const labels={industry:'Industria',research:'Investigación',infrastructure:'Infraestructura',defense:'Defensa',recruit:'Reclutamiento',campaign:'Campaña'};
  const costs={industry:180,research:150,infrastructure:130,defense:160,recruit:210,campaign:250};
  let state=null,day=1,timer=null,log=[],paused=false,speedMultiplier=1;
  const fmt=n=>Math.round(n).toLocaleString('es-ES');
  const clone=o=>JSON.parse(JSON.stringify(o));
  function income(){return Math.max(2,state.economy*.13+state.industry*.09+state.territories.length*3.5)}
  function note(message){log.unshift('Día '+day+' · '+message);log=log.slice(0,7);const el=$('#strategyLog');if(el)el.textContent=log.join('  /  ')}
  function save(){if(!state)return;try{localStorage.setItem('js-world-conquest-v2',JSON.stringify({version:2,day,state,log:log.slice(0,7)}));localStorage.setItem('js-world-conquest-v1',JSON.stringify({version:2,day,state,log:log.slice(0,7)}))}catch(e){note('No se pudo guardar en este navegador.')}}
  function territoryMarkup(){
    const board=$('#mapBoard');if(!board)return;
    board.innerHTML=Object.entries(defs).map(([id,c])=>{const owned=state?.territories.includes(id),home=state?.id===id;return '<button class="territory '+(owned?'owned ':'neutral ')+(home?'capital':'')+'" data-territory="'+id+'" style="--x:'+c.x+'%;--y:'+c.y+'%" title="'+c.name+'"><span>'+c.flag+'</span><small>'+c.name+'</small></button>'}).join('');
    board.querySelectorAll('[data-territory]').forEach(b=>b.addEventListener('click',()=>selectTarget(b.dataset.territory)));
  }
  function selectTarget(id){const select=$('#campaignTarget');if(select)select.value=id;const d=defs[id];const info=$('#targetInfo');if(info)info.textContent=d.name+' · '+d.region+' · Defensa '+d.defense;boardHighlight(id)}
  function boardHighlight(id){document.querySelectorAll('.territory').forEach(el=>el.classList.toggle('selected',el.dataset.territory===id))}
  function paint(){
    if(!state)return;
    const values={ECONOMÍA:state.economy,INDUSTRIA:state.industry,TECNOLOGÍA:state.tech,DEFENSA:state.defense};
    $('#countryStats').innerHTML=Object.entries(values).map(([k,v])=>'<div><span>'+k+'</span><b>'+Math.round(v)+'</b><i style="--v:'+Math.min(100,v)+'%"></i></div>').join('');
    $('#treasury').textContent=fmt(state.cash)+' M';$('#population').textContent=fmt(state.pop)+' M';$('#stability').textContent=Math.round(state.stability)+'%';
    if($('#military'))$('#military').textContent=fmt(state.military);
    if($('#territoryCount'))$('#territoryCount').textContent=state.territories.length;
    if($('#income'))$('#income').textContent='+'+fmt(income())+' M / día';
    $('#worldYear').textContent='AÑO '+(2026+Math.floor(day/365))+' · DÍA '+day;
    $('#simStatus').textContent=(paused?'EN PAUSA · ':'PARTIDA LOCAL · ')+state.name.toUpperCase();
    $('#countryFlag').textContent=state.flag;$('#countryName').textContent=state.name.toUpperCase();
    $('#countryDescription').textContent=state.region+' · '+state.territories.length+' territorios bajo tu control.';
    $('#conquestMessage').textContent='Partida local guardada automáticamente. Día '+day+'.';
    territoryMarkup();
  }
  function tick(){
    if(!state)return;day++;state.cash+=income();state.stability=Math.max(25,Math.min(100,state.stability+(state.economy>70?.025:-.035)));
    if(day%30===0){state.pop+=Math.max(.01,state.pop*.00065);state.cash+=state.territories.length*8;note('Balance mensual: economía +'+fmt(income()*30)+' M.')}
    if(day%90===0){state.economy=Math.min(100,state.economy+.35);state.tech=Math.min(100,state.tech+.15);note('Informe trimestral: producción e investigación actualizadas.')}
    if(day%365===0){state.stability=Math.min(100,state.stability+2);note('Nuevo año: revisión nacional y bonificación de estabilidad.')}
    paint();save();
  }
  function stop(){if(timer)clearInterval(timer);timer=null;save()}\n  function runClock(){if(timer)clearInterval(timer);if(!paused&&state)timer=setInterval(tick,1000/speedMultiplier)}\n  function togglePause(){if(!state)return;paused=!paused;runClock();const b=$('#pauseConquest');if(b)b.textContent=paused?'REANUDAR':'PAUSAR';paint()}\n  function setSpeed(value){speedMultiplier=Math.max(1,Math.min(4,Number(value)||1));if(!paused)runClock()}
  function start(country,continueSaved=true){
    stop();let restored=null;try{restored=JSON.parse(localStorage.getItem('js-world-conquest-v2')||localStorage.getItem('js-world-conquest-v1')||'null')}catch(e){}
    if(continueSaved&&restored?.state?.id===country){state=restored.state;state.territories=state.territories||[country];state.military=state.military??Math.max(10,state.defense);day=restored.day||1;log=restored.log||[];note('Partida recuperada.')}
    else{const d=defs[country]||defs.usa;state={...clone(d),id:country,territories:[country],military:Math.round(d.defense*1.3),cash:d.cash};delete state.x;delete state.y;delete state.region;day=1;log=[];note('Nueva campaña iniciada como '+state.name+'. Los demás territorios son neutrales.')}
    paused=false;$('#pauseConquest').textContent='PAUSAR';paint();const nearest=Object.keys(defs).filter(id=>!state.territories.includes(id)).sort((a,b)=>{const distance=id=>Math.min(...state.territories.map(owned=>Math.abs(defs[owned].x-defs[id].x)+Math.abs(defs[owned].y-defs[id].y)));return distance(a)-distance(b)})[0];if(nearest){$('#campaignTarget').value=nearest;selectTarget(nearest)}runClock();save();
  }
  function act(type,target){
    if(!state){note('Primero crea o continúa una partida.');return}
    const cost=costs[type];if(!cost)return;
    if(state.cash<cost){note('Fondos insuficientes: necesitas '+cost+' M.');return}
    if(type==='campaign'){
      const enemy=defs[target];
      if(!enemy||state.territories.includes(target)){note('Ese territorio ya está bajo tu control o no existe.');return}
      if(!state.territories.some(id=>Math.abs(defs[id].x-enemy.x)+Math.abs(defs[id].y-enemy.y)<48)){note('Solo puedes atacar territorios cercanos a tus fronteras.');return}
      state.cash-=cost;
      const power=state.military+state.tech*.45+state.industry*.22+state.stability*.12;
      const resistance=enemy.defense*1.15+enemy.stability*.18+enemy.industry*.12;
      const chance=Math.max(.08,Math.min(.88,.5+(power-resistance)/230));
      const roll=Math.random();
      if(roll<chance){state.territories.push(target);state.pop+=enemy.pop*.35;state.economy=Math.min(100,state.economy+1.5);state.cash+=120;state.stability=Math.max(20,state.stability-1);state.military=Math.max(0,state.military- Math.round(enemy.defense*.12));note('Victoria: '+enemy.name+' pasa a formar parte de tu nación.')}
      else{state.military=Math.max(0,state.military-Math.round(enemy.defense*.09));state.stability=Math.max(20,state.stability-3);note('La campaña en '+enemy.name+' fracasa. Reorganiza tus fuerzas.')}
    }else{
      state.cash-=cost;
      if(type==='industry'){state.industry=Math.min(100,state.industry+6);state.economy=Math.min(100,state.economy+1.5);note('Nueva planta industrial: producción reforzada.')}
      if(type==='research'){state.tech=Math.min(100,state.tech+6);note('Centro de investigación ampliado: tecnología mejorada.')}
      if(type==='infrastructure'){state.economy=Math.min(100,state.economy+4);state.stability=Math.min(100,state.stability+3);note('Carreteras, puertos y redes nacionales mejorados.')}
      if(type==='defense'){state.defense=Math.min(100,state.defense+5);state.military+=8;note('Defensas modernizadas y ejército reforzado.')}
      if(type==='recruit'){state.military+=22;state.stability=Math.max(20,state.stability-1);note('Nuevas unidades incorporadas al ejército.')}
    }
    paint();save();
  }
  $('#pauseConquest')?.addEventListener('click',togglePause);$('#gameSpeed')?.addEventListener('change',e=>setSpeed(e.target.value));$('#newConquest')?.addEventListener('click',()=>start($('#countrySelect').value,false));\n  document.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',()=>act(b.dataset.action,$('#campaignTarget')?.value)));
  $('#campaignTarget')?.addEventListener('change',e=>selectTarget(e.target.value));
  $('#countrySelect')?.addEventListener('change',e=>{const d=defs[e.target.value];if(!d)return;$('#countryFlag').textContent=d.flag;$('#countryName').textContent=d.name.toUpperCase();$('#countryDescription').textContent=d.region+' · '+d.pop.toLocaleString('es-ES')+' millones de habitantes. Elige esta nación para comenzar.';const vals={ECONOMÍA:d.economy,INDUSTRIA:d.industry,TECNOLOGÍA:d.tech,DEFENSA:d.defense};$('#countryStats').innerHTML=Object.entries(vals).map(([k,v])=>'<div><span>'+k+'</span><b>'+v+'</b><i style=\"--v:'+v+'%\"></i></div>').join('')});
  const saved=(()=>{try{return JSON.parse(localStorage.getItem('js-world-conquest-v2')||'null')}catch(e){return null}})();
  const options=Object.entries(defs).map(([id,c])=>'<option value="'+id+'">'+c.flag+' '+c.name+'</option>').join('');
  $('#countrySelect').innerHTML=options;$('#campaignTarget').innerHTML=options;
  if(saved?.state?.id&&defs[saved.state.id]){$('#countrySelect').value=saved.state.id;$('#conquestMessage').textContent='Partida guardada de '+saved.state.name+'. Pulsa CONTINUAR para retomarla.'}
  window.JSConquestEngine={start,stop,save,act,togglePause,setSpeed,getState:()=>state?clone(state):null};
})();
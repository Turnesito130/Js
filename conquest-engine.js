/* JS World Conquest — local real-time strategy simulation.
   Shared multiplayer is intentionally disabled until a server endpoint is configured. */
(() => {
  const $=s=>document.querySelector(s);
  const defs={
    usa:{name:'Estados Unidos',flag:'🇺🇸',cash:920,pop:335,economy:92,industry:88,tech:94,defense:90,stability:82,territory:['Norteamérica']},
    russia:{name:'Rusia',flag:'🇷🇺',cash:700,pop:144,economy:70,industry:84,tech:78,defense:92,stability:76,territory:['Rusia']},
    china:{name:'China',flag:'🇨🇳',cash:910,pop:1410,economy:91,industry:98,tech:88,defense:85,stability:80,territory:['China']},
    spain:{name:'España',flag:'🇪🇸',cash:730,pop:48,economy:73,industry:69,tech:76,defense:62,stability:84,territory:['España']},
    uk:{name:'Reino Unido',flag:'🇬🇧',cash:840,pop:68,economy:84,industry:72,tech:87,defense:82,stability:79,territory:['Reino Unido']},
    france:{name:'Francia',flag:'🇫🇷',cash:820,pop:68,economy:82,industry:81,tech:85,defense:84,stability:81,territory:['Francia']}
  };
  const costs={industry:180,research:150,infrastructure:130,defense:160,campaign:250};
  let state=null,timer=null,day=1,log=[];
  const fmt=n=>Math.round(n).toLocaleString('es-ES');
  function save(){if(!state)return;const data={version:1,day,state,log:log.slice(-8),savedAt:Date.now()};try{localStorage.setItem('js-world-conquest-v1',JSON.stringify(data))}catch(e){note('No se pudo guardar en este navegador.')}}
  function note(s){log.unshift('Día '+day+': '+s);log=log.slice(0,8);const el=$('#strategyLog');if(el)el.textContent=log.join(' · ')}
  function paint(){
    if(!state)return;
    const values={ECONOMÍA:state.economy,INDUSTRIA:state.industry,TECNOLOGÍA:state.tech,DEFENSA:state.defense};
    $('#countryStats').innerHTML=Object.entries(values).map(([k,v])=>'<div><span>'+k+'</span><b>'+Math.round(v)+'</b><i style="--v:'+Math.min(100,v)+'%"></i></div>').join('');
    $('#treasury').textContent=fmt(state.cash)+' M';$('#population').textContent=fmt(state.pop)+' M';$('#stability').textContent=Math.round(state.stability)+'%';
    $('#worldYear').textContent='AÑO '+(2026+Math.floor(day/365))+' · DÍA '+day;
    $('#simStatus').textContent='SIMULACIÓN ACTIVA · '+state.name.toUpperCase();
    $('#countryFlag').textContent=state.flag;$('#countryName').textContent=state.name.toUpperCase();
    $('#countryDescription').textContent='Tu nación: '+state.territory.join(', ')+'. Ingresos diarios aproximados: '+fmt(income())+' M.';
    $('#conquestMessage').textContent='Partida local activa. Se guarda automáticamente en este navegador. Día '+day+'.';
  }
  function income(){return Math.max(2,state.economy*.13+state.industry*.09+state.territory.length*4)}
  function tick(){
    if(!state||window.JSNet?.connected)return;day++;state.cash+=income();state.stability=Math.max(35,Math.min(100,state.stability+(state.economy>70?.015:-.02)));
    if(day%30===0){state.pop+=Math.max(.01,state.pop*.0007);note('Balance mensual: +'+fmt(income()*30)+' M de ingresos.')}
    if(day%90===0){state.economy=Math.min(100,state.economy+.4);note('Informe trimestral: economía y población actualizadas.')}
    paint();save();
  }
  function stop(){if(timer)clearInterval(timer);timer=null;save()}
  function start(country,continueSaved=true){
    if(timer)clearInterval(timer);
    let restored=null;
    if(continueSaved){try{restored=JSON.parse(localStorage.getItem('js-world-conquest-v1')||'null')}catch(e){}}
    if(restored&&restored.state&&restored.state.id===country){state=restored.state;day=restored.day||1;log=restored.log||[];note('Partida recuperada.')}
    else{const d=defs[country]||defs.usa;state={...d,id:country,territory:[...d.territory],cash:d.cash};day=1;log=[];note('Has iniciado una nueva partida con '+state.name+'.')}
    paint();if(window.JSNet?.connected){window.JSNet.send('conquest:select',{countryId:country,playerKey:window.JSNet.playerKey});}else timer=setInterval(tick,1000);save();
  }
  function act(type,target){
    if(!state){note('Primero crea o continúa una partida.');return}
    if(window.JSNet?.connected){window.JSNet.send('conquest:action',{action:type,targetCountryId:target});note('Acción enviada al servidor de la partida.');return}
    const cost=costs[type];if(!cost)return;if(state.cash<cost){note('Fondos insuficientes para esta acción.');return}
    state.cash-=cost;
    if(type==='industry'){state.industry=Math.min(100,state.industry+5);state.economy=Math.min(100,state.economy+1);note('Inversión industrial completada.')}
    if(type==='research'){state.tech=Math.min(100,state.tech+5);note('Nuevo avance de investigación.')}
    if(type==='infrastructure'){state.economy=Math.min(100,state.economy+3);state.stability=Math.min(100,state.stability+2);note('Infraestructuras nacionales mejoradas.')}
    if(type==='defense'){state.defense=Math.min(100,state.defense+4);note('Capacidad defensiva reforzada.')}
    if(type==='campaign'){const enemy=defs[target];if(!enemy||target===state.id||state.territory.includes(enemy.name)){state.cash+=cost;note('Objetivo no disponible. Se ha devuelto el coste.')}else{const power=state.defense+state.tech*.35+state.industry*.15,resistance=enemy.defense+enemy.stability*.2,chance=Math.max(.1,Math.min(.9,(power-resistance+35)/70));if(Math.random()<chance){state.territory.push(enemy.name);state.economy=Math.min(100,state.economy+2);state.cash+=100;note('Campaña exitosa: '+enemy.name+' se incorpora a tu territorio.')}else{state.stability=Math.max(0,state.stability-4);note('La campaña sobre '+enemy.name+' ha fracasado.')}}}
    paint();save();
  }
  document.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',()=>act(b.dataset.action,$('#campaignTarget')?.value)));
  const saved=(()=>{try{return JSON.parse(localStorage.getItem('js-world-conquest-v1')||'null')}catch(e){return null}})();
  if(saved&&saved.state&&defs[saved.state.id]){$('#countrySelect').value=saved.state.id;$('#countryFlag').textContent=saved.state.flag;$('#countryName').textContent=saved.state.name.toUpperCase();$('#conquestMessage').textContent='Existe una partida guardada de '+saved.state.name+'. Pulsa CONTINUAR para reanudarla.'}
  window.addEventListener('js:welcome',e=>{if(state&&window.JSNet?.connected)window.JSNet.send('conquest:select',{countryId:state.id,playerKey:window.JSNet.playerKey})});
  window.addEventListener('js:network',e=>{const m=e.detail||{};if(m.type==='conquest:state'&&m.payload&&window.JSNet?.playerId){const id=m.payload.players?.[window.JSNet.playerId];if(id&&m.payload.countries?.[id]){state=m.payload.countries[id];state.id=id;day=m.payload.day||day;paint();save()}}if(m.type==='error')note(m.message||'Error de sala')});
  window.JSConquestEngine={start,stop,save,act,getState:()=>state?JSON.parse(JSON.stringify(state)):null};
})();
(() => {
  const $ = (s) => document.querySelector(s);
  const intro = $('#intro'), racing = $('#racingScreen'), conquest = $('#conquestScreen');
  const picker = $('#worldPicker'), progress = $('#pickerProgress');
  let selectedCar = null, activeWorld = 0, currentScreen = 'home', raceRunning = false, raceFrame = 0, raceStart = 0, raceElapsed = 0, speed = 0, steer = 0, roadOffset = 0, lastFrame = 0, simTimer = null, simYear = 2026;
  const keys = new Set();
  const countries = {
    usa:{name:'ESTADOS UNIDOS',flag:'🇺🇸',desc:'Potencia económica y tecnológica con gran capacidad logística.',stats:{ECONOMÍA:92,INDUSTRIA:88,TECNOLOGÍA:94,DEFENSA:90}},
    russia:{name:'RUSIA',flag:'🇷🇺',desc:'Gran extensión territorial, recursos naturales y capacidad industrial.',stats:{ECONOMÍA:70,INDUSTRIA:84,TECNOLOGÍA:78,DEFENSA:92}},
    china:{name:'CHINA',flag:'🇨🇳',desc:'Potencia industrial, población numerosa y enorme capacidad comercial.',stats:{ECONOMÍA:91,INDUSTRIA:98,TECNOLOGÍA:88,DEFENSA:85}},
    spain:{name:'ESPAÑA',flag:'🇪🇸',desc:'Posición estratégica entre Europa y el Mediterráneo, turismo, industria y comercio.',stats:{ECONOMÍA:73,INDUSTRIA:69,TECNOLOGÍA:76,DEFENSA:62}},
    uk:{name:'REINO UNIDO',flag:'🇬🇧',desc:'Red comercial internacional, servicios avanzados y tradición naval.',stats:{ECONOMÍA:84,INDUSTRIA:72,TECNOLOGÍA:87,DEFENSA:82}},
    france:{name:'FRANCIA',flag:'🇫🇷',desc:'Industria diversificada, tecnología, agricultura y posición central en Europa.',stats:{ECONOMÍA:82,INDUSTRIA:81,TECNOLOGÍA:85,DEFENSA:84}}
  };
  function showScreen(name){
    currentScreen=name; intro.classList.toggle('hidden',name!=='home'); racing.classList.toggle('hidden',name!=='racing'); conquest.classList.toggle('hidden',name!=='conquest');
    if(name!=='racing') stopRace();
    if(name!=='conquest'){stopSimulation();window.JSConquestEngine?.stop?.();}
    window.scrollTo({top:0,behavior:'smooth'});
    if(name==='racing') resizeCanvas();
  }
  document.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>showScreen(b.dataset.open)));
  document.querySelectorAll('[data-back]').forEach(b=>b.addEventListener('click',()=>showScreen('home')));
  function setWorld(i){activeWorld=(i+2)%2;picker.scrollTo({left:activeWorld*(picker.querySelector('.world-card').offsetWidth+14),behavior:'smooth'});progress.style.transform=activeWorld?'translateX(100%)':'translateX(0)'}
  $('#prevWorld').addEventListener('click',()=>setWorld(activeWorld-1));$('#nextWorld').addEventListener('click',()=>setWorld(activeWorld+1));
  let touchX=0;picker.addEventListener('touchstart',e=>touchX=e.touches[0].clientX,{passive:true});picker.addEventListener('touchend',e=>{const d=e.changedTouches[0].clientX-touchX;if(Math.abs(d)>45)setWorld(activeWorld+(d<0?1:-1))},{passive:true});
  document.addEventListener('keydown',e=>{if(currentScreen==='racing'&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))e.preventDefault();if(e.code==='Space'&&currentScreen==='racing'){startRace();return}if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))keys.add(e.key.toLowerCase());if(e.key==='ArrowRight'&&currentScreen==='home')setWorld(1);if(e.key==='ArrowLeft'&&currentScreen==='home')setWorld(0);if(e.key==='Escape')showScreen('home')});
  document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  $('#soundToggle').addEventListener('click',e=>{const b=e.currentTarget;b.classList.toggle('muted');b.innerHTML=b.classList.contains('muted')?'♫ <span>SILENCIO</span>':'♫ <span>SONIDO</span>'});
  const clock=()=>{const d=new Date();$('#clock').textContent=d.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})};clock();setInterval(clock,30000);

  const canvas=$('#raceCanvas'),ctx=canvas.getContext('2d');
  function resizeCanvas(){if(!canvas)return;const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.max(1,Math.floor(r.width*d));canvas.height=Math.max(1,Math.floor(r.height*d));ctx.setTransform(d,0,0,d,0,0);drawRace(0)}
  function drawRace(dt){
    if(!canvas||!ctx)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    const night=$('#trackSelect').value==='night',desert=$('#trackSelect').value==='desert';
    const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,night?'#111a35':desert?'#d18d55':'#5c99ad');sky.addColorStop(.58,night?'#293b59':desert?'#e7b77a':'#c6d6c6');sky.addColorStop(.59,night?'#192a35':'#52665d');sky.addColorStop(1,night?'#07111b':'#182c2c');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    const horizon=h*.43, center=w*.5+Math.sin(roadOffset*.006)*w*.08, topW=w*.07, bottomW=w*.9;
    ctx.fillStyle=night?'#202d3b':desert?'#a77b51':'#38534a';ctx.beginPath();ctx.moveTo(center-topW/2,horizon);ctx.lineTo(center+topW/2,horizon);ctx.lineTo(center+bottomW/2,h);ctx.lineTo(center-bottomW/2,h);ctx.closePath();ctx.fill();
    const segments=26;for(let i=0;i<segments;i++){const y=horizon+(h-horizon)*i/segments,yn=horizon+(h-horizon)*(i+1)/segments;const p=(y-horizon)/(h-horizon),pn=(yn-horizon)/(h-horizon);const half=topW/2+(bottomW/2-topW/2)*p,halfN=topW/2+(bottomW/2-topW/2)*pn;const shift=Math.sin((roadOffset+i*19)*.009)*p*w*.12,shiftN=Math.sin((roadOffset+(i+1)*19)*.009)*pn*w*.12;ctx.fillStyle=(Math.floor(i+roadOffset*.04)%2)?'#333b42':'#3c454b';ctx.beginPath();ctx.moveTo(center+shift-half,y);ctx.lineTo(center+shift+half,y);ctx.lineTo(center+shiftN+halfN,yn);ctx.lineTo(center+shiftN-halfN,yn);ctx.closePath();ctx.fill();if(i%2===0){ctx.strokeStyle='#e6e5d5';ctx.lineWidth=Math.max(1,p*5);ctx.beginPath();ctx.moveTo(center+shift-half*.91,y);ctx.lineTo(center+shiftN-halfN*.91,yn);ctx.moveTo(center+shift+half*.91,y);ctx.lineTo(center+shiftN+halfN*.91,yn);ctx.stroke()}}
    for(let i=0;i<10;i++){const p=((i/10+(roadOffset*.001)%1)%1),y=horizon+p*(h-horizon),half=topW/2+(bottomW/2-topW/2)*p,shift=Math.sin((roadOffset+p*900)*.009)*p*w*.12;ctx.fillStyle='#f0eee0';ctx.fillRect(center+shift-half*.04,y,Math.max(1,p*5),Math.max(2,p*18))}
    // Simple stylised GT car, drawn in canvas to keep the ZIP self-contained.
    const carX=w/2+steer*w*.24,carY=h*.79,carW=Math.min(w*.17,112),carH=carW*.55;ctx.save();ctx.translate(carX,carY);
    ctx.fillStyle='#05090d';ctx.beginPath();ctx.roundRect(-carW*.53,-carH*.36,carW*.18,carH*.72,5);ctx.roundRect(carW*.35,-carH*.36,carW*.18,carH*.72,5);ctx.fill();
    const body=ctx.createLinearGradient(0,-carH/2,0,carH/2);body.addColorStop(0,'#e8ffff');body.addColorStop(.3,'#58d8d1');body.addColorStop(1,'#087a83');ctx.fillStyle=body;ctx.beginPath();ctx.moveTo(-carW*.5,carH*.28);ctx.lineTo(-carW*.39,-carH*.2);ctx.lineTo(-carW*.2,-carH*.48);ctx.lineTo(carW*.22,-carH*.48);ctx.lineTo(carW*.43,-carH*.18);ctx.lineTo(carW*.5,carH*.28);ctx.lineTo(carW*.3,carH*.43);ctx.lineTo(-carW*.3,carH*.43);ctx.closePath();ctx.fill();ctx.fillStyle='#142d39';ctx.beginPath();ctx.moveTo(-carW*.23,-carH*.18);ctx.lineTo(-carW*.13,-carH*.39);ctx.lineTo(carW*.13,-carH*.39);ctx.lineTo(carW*.27,-carH*.18);ctx.closePath();ctx.fill();ctx.fillStyle='#f6ffff';ctx.fillRect(-carW*.38,carH*.18,carW*.17,carH*.055);ctx.fillRect(carW*.21,carH*.18,carW*.17,carH*.055);ctx.restore();
    // Offline 2D fallback: draw AI rivals even when Three.js cannot load.
    const botCount=Number($('#botCount')?.value||0), botColors=['#e23b45','#3278df','#f2bd3d','#8c55ce','#eeeeee','#23a66f','#e87832','#55c5d1','#c0c0c0','#9b304f','#77934b'];
    for(let i=0;i<botCount;i++){const phase=((i*.137+roadOffset*.00032*(.7+(i%3)*.13))%1),p=.18+phase*.55,y=horizon+p*(h-horizon),half=topW/2+(bottomW/2-topW/2)*p,shift=Math.sin((roadOffset+phase*900)*.009)*p*w*.12,lane=(i%2?-.48:.48),x=center+shift+lane*half*.62,cw=Math.max(9,Math.min(42,w*.055)*p*2.8),ch=cw*.48;ctx.save();ctx.translate(x,y);ctx.fillStyle='#05090d';ctx.fillRect(-cw*.52,-ch*.18,cw*.16,ch*.7);ctx.fillRect(cw*.36,-ch*.18,cw*.16,ch*.7);ctx.fillStyle=botColors[i%botColors.length];ctx.beginPath();ctx.moveTo(-cw*.5,ch*.25);ctx.lineTo(-cw*.38,-ch*.28);ctx.lineTo(-cw*.2,-ch*.5);ctx.lineTo(cw*.2,-ch*.5);ctx.lineTo(cw*.42,-ch*.2);ctx.lineTo(cw*.5,ch*.25);ctx.closePath();ctx.fill();ctx.fillStyle='#d9faff';ctx.fillRect(-cw*.34,ch*.12,cw*.15,Math.max(1,ch*.06));ctx.fillRect(cw*.19,ch*.12,cw*.15,Math.max(1,ch*.06));ctx.restore()}
    if(raceRunning){roadOffset+=dt*(.4+speed*.04);if(roadOffset>=900){roadOffset-=900;const nextLap=Number($('#lap').textContent||'01')+1;if(nextLap>3){raceRunning=false;window.dispatchEvent(new CustomEvent('js:race-finished',{detail:{elapsed:raceElapsed}}))}else $('#lap').textContent=String(nextLap).padStart(2,'0')}speed=Math.min(260,Math.max(0,speed+(keys.has('arrowup')||keys.has('w')?90:keys.has('arrowdown')||keys.has('s')?-150:-32)*dt/1000));const left=keys.has('arrowleft')||keys.has('a'),right=keys.has('arrowright')||keys.has('d');steer+=(right?1:left?-1:0)*dt*.002;steer*=.985;steer=Math.max(-1,Math.min(1,steer));}
  }
  function raceLoop(t){if(!raceRunning)return;raceElapsed=t-raceStart;$('#raceTime').textContent=(raceElapsed/60000|0).toString().padStart(2,'0')+':'+((raceElapsed/1000|0)%60).toString().padStart(2,'0')+'.'+((raceElapsed%1000/100)|0);if(!window.JSRacing3D?.ready)drawRace(16);raceFrame=requestAnimationFrame(raceLoop)}
  function startRace(){raceRunning=true;speed=0;steer=0;roadOffset=0;raceElapsed=0;raceStart=performance.now();lastFrame=raceStart;$('#raceOverlay').querySelector('h3').innerHTML='THE ROAD<br>IS YOURS.';$('#raceOverlay').querySelector('.eyebrow').textContent='READY TO DRIVE?';$('#startRace').innerHTML='INICIAR CARRERA <span>↗</span>';$('#raceOverlay').classList.add('hidden');if(window.JSRacing3D?.ready)window.JSRacing3D.start();cancelAnimationFrame(raceFrame);raceFrame=requestAnimationFrame(raceLoop)}
  function stopRace(){raceRunning=false;cancelAnimationFrame(raceFrame);if(window.JSRacing3D?.ready)window.JSRacing3D.stop();$('#raceOverlay')?.classList.remove('hidden')}
  $('#startRace').addEventListener('click',startRace);
  window.addEventListener('js:race-finished',e=>{raceRunning=false;cancelAnimationFrame(raceFrame);const ms=e.detail?.elapsed??raceElapsed;const time=(ms/60000|0).toString().padStart(2,'0')+':'+((ms/1000|0)%60).toString().padStart(2,'0')+'.'+((ms%1000/100)|0);$('#raceOverlay').classList.remove('hidden');$('#raceOverlay').querySelector('h3').innerHTML='RACE<br>COMPLETE';$('#raceOverlay').querySelector('.eyebrow').textContent='¡HAS TERMINADO! · '+time;$('#startRace').innerHTML='VOLVER A CORRER <span>↗</span>'});$('#trackSelect').addEventListener('change',()=>{if(window.JSRacing3D?.ready)window.JSRacing3D.setTrack($('#trackSelect').value);else drawRace(0)});window.addEventListener('resize',resizeCanvas);if(window.ResizeObserver)new ResizeObserver(resizeCanvas).observe(canvas);

  function renderCarCatalog(){
    const select=$('#carSelect'), specs=$('#carSpecs');
    if(!select||!window.JSCars)return;
    select.innerHTML=window.JSCars.map(c=>'<option value="'+c.id+'">'+c.brand+' '+c.model+' ('+c.year+')</option>').join('');
    function showCar(){
      selectedCar=window.JSCars.find(c=>c.id===select.value)||window.JSCars[0];
      $('#selectedCarName').textContent=selectedCar.brand+' '+selectedCar.model;
      $('#selectedCarClass').textContent=selectedCar.type.toUpperCase()+' · '+selectedCar.drive;
      const rows=[
        ['POTENCIA',selectedCar.power?selectedCar.power.toLocaleString('es-ES')+' '+(selectedCar.powerUnit||'CV'):'Sin dato'],
        ['PAR MOTOR',selectedCar.torque?selectedCar.torque.toLocaleString('es-ES')+' Nm':'Sin dato'],
        ['PESO',selectedCar.weight?selectedCar.weight.toLocaleString('es-ES')+' kg ('+(selectedCar.weightLabel||'peso declarado')+')':'Sin dato'],
        ['0–100 KM/H',selectedCar.zero100?selectedCar.zero100+' s':'Sin dato oficial'],
        ['0–200 KM/H',selectedCar.zero200?selectedCar.zero200+' s':'Sin dato oficial'],
        ['0–300 KM/H',selectedCar.zero300?selectedCar.zero300+' s':'Sin dato oficial'],
        ['VELOCIDAD MÁX.',selectedCar.topSpeed?(selectedCar.topSpeedLabel||selectedCar.topSpeed+' km/h'):'No publicada'],
        ['FRENADA',selectedCar.braking||'Sin medición comparable'],
        ['MOTOR',selectedCar.engine],['TRACCIÓN',selectedCar.drive],['CAMBIO',selectedCar.gearbox]
      ];
      specs.innerHTML=rows.map(([k,v])=>'<div class="car-spec"><small>'+k+'</small><b>'+v+'</b></div>').join('');
      $('#carSource').innerHTML='Fuente: <a href="'+selectedCar.source+'" target="_blank" rel="noopener">'+selectedCar.sourceLabel+'</a>. Los campos sin dato no se inventan.';
      if(window.JSRacing3D?.setCar)window.JSRacing3D.setCar(selectedCar.id);
    }
    select.addEventListener('change',showCar);showCar();
  }
  renderCarCatalog();

  function renderCountry(id){const c=countries[id];if(!c)return;$('#countryFlag').textContent=c.flag;$('#countryName').textContent=c.name;$('#countryDescription').textContent=c.desc;$('#countryStats').innerHTML=Object.entries(c.stats).map(([k,v])=>'<div><span>'+k+'</span><b>'+v+'</b><i style="--v:'+v+'%"></i></div>').join('')}
  $('#countrySelect').addEventListener('change',e=>renderCountry(e.target.value));renderCountry('usa');
  function stopSimulation(){if(simTimer)clearInterval(simTimer);simTimer=null}
  $('#startConquest').addEventListener('click',()=>{if(window.JSConquestEngine)window.JSConquestEngine.start($('#countrySelect').value);else $('#conquestMessage').textContent='El motor de estrategia no se ha cargado.';});
  try{const saved=JSON.parse(localStorage.getItem('js-conquest-save')||'null');if(saved&&countries[saved.country]){simYear=saved.year||2026;$('#countrySelect').value=saved.country;renderCountry(saved.country);$('#conquestMessage').textContent='Guardado local encontrado: '+countries[saved.country].name+' · Año '+simYear+'. Pulsa CREAR PARTIDA para continuar la simulación.';$('#worldYear').textContent='AÑO '+simYear}}catch(e){}
  resizeCanvas();
})();
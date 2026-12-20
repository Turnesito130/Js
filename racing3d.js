/* JS Racing 3D — Three.js client engine. */
(() => {
  if (!window.THREE) { console.warn('Three.js no está disponible; se mantiene el modo de reserva.'); return; }
  const THREE=window.THREE, host=document.getElementById('threeStage');
  if(!host) return;
  let renderer,scene,camera,car,road,clock,raf=0,running=false,speed=0,steer=0,distance=0,lap=1,netClock=0,raceStartedAt=0;const remoteCars=new Map(),botCars=[];let botDifficulty='normal';
  const keys=new Set();let selectedCarSpec=window.JSCars?.[0]||null;let trackKey='coast',curve,roadLength=0,carProgress=0;
  const presets={
    coast:{sky:0x9ab9c5,ground:0x31534a,road:0x303940,accent:0x6edbd3,side:0x557c70,curve:[[-55,0,0],[-35,0,-85],[25,0,-145],[75,0,-75],[35,0,5],[-25,0,90]]},
    desert:{sky:0xd9a77a,ground:0x9b704d,road:0x39383a,accent:0xf0c27b,side:0xb78a5a,curve:[[-55,0,0],[-75,0,-90],[-5,0,-155],[75,0,-110],[60,0,-20],[0,0,65]]},
    night:{sky:0x101a35,ground:0x182b36,road:0x202a34,accent:0x70e4df,side:0x263e50,curve:[[-55,0,0],[-25,0,-95],[65,0,-135],[80,0,-35],[15,0,65],[-50,0,85]]}
  };
  function material(color,roughness=.8,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness})}
  function buildCar(){
    const g=new THREE.Group(),paint=material(selectedCarSpec?.paint||0x20c8c4,.28,.55),glass=material(0x142b3a,.16,.5),rubber=material(0x080b0f),light= new THREE.MeshBasicMaterial({color:0xffffff});
    const body=new THREE.Mesh(new THREE.BoxGeometry(2.15,.55,4.2),paint);body.position.y=.72;g.add(body);g.userData.paint=paint;
    const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.55,.62,1.9),glass);cabin.position.set(0,1.22,-.25);g.add(cabin);
    const hood=new THREE.Mesh(new THREE.BoxGeometry(1.85,.18,1.15),paint);hood.position.set(0,.98,1.28);g.add(hood);
    for(const x of [-1,1])for(const z of [-1.35,1.35]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.25,20),rubber);w.rotation.z=Math.PI/2;w.position.set(x*1.04,.48,z);g.add(w)}
    for(const x of [-.67,.67]){const lamp=new THREE.Mesh(new THREE.BoxGeometry(.35,.13,.06),light);lamp.position.set(x,.79,2.13);g.add(lamp)}
    const spoiler=new THREE.Mesh(new THREE.BoxGeometry(2.05,.12,.35),material(0x111820,.35,.4));spoiler.position.set(0,1.16,-2);g.add(spoiler);
    return g;
  }
  function init(){
    try{
      renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.setSize(host.clientWidth||800,host.clientHeight||450);renderer.shadowMap.enabled=false;
      renderer.outputColorSpace=THREE.SRGBColorSpace;host.appendChild(renderer.domElement);
      scene=new THREE.Scene();scene.background=new THREE.Color(0x9ab9c5);scene.fog=new THREE.Fog(0x9ab9c5,90,330);
      camera=new THREE.PerspectiveCamera(65,(host.clientWidth||800)/(host.clientHeight||450),.1,600);
      scene.add(new THREE.HemisphereLight(0xe5f5ff,0x35463d,2));
      const sun=new THREE.DirectionalLight(0xffffff,2.1);sun.position.set(-45,90,35);scene.add(sun);
      clock=new THREE.Clock();car=buildCar();scene.add(car);buildTrack(trackKey);car.position.set(0,0,0);camera.position.set(0,7,12);camera.lookAt(0,0,0);
      window.addEventListener('resize',resize);window.addEventListener('keydown',onDown);window.addEventListener('keyup',onUp);
      host.dataset.ready='true';
      const canvas=document.getElementById('raceCanvas');if(canvas)canvas.style.visibility='hidden';
      tick();
    }catch(e){console.error('No se pudo iniciar Racing 3D',e)}
  }
  function clearBots(){for(const bot of botCars){scene.remove(bot.mesh);bot.mesh.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()})}botCars.length=0}
  function setupBots(){clearBots();const count=Number(document.getElementById('botCount')?.value||0);botDifficulty=document.getElementById('botDifficulty')?.value||'normal';const colors=[0xe23b45,0x3278df,0xf2bd3d,0x8c55ce,0xeeeeee,0x23a66f,0xe87832,0x55c5d1,0xc0c0c0,0x9b304f,0x77934b];const pace={easy:.72,normal:.86,hard:.97}[botDifficulty]||.86;for(let i=0;i<count;i++){const mesh=buildCar();mesh.userData.paint.color.setHex(colors[i%colors.length]);mesh.scale.setScalar(.82);scene.add(mesh);botCars.push({mesh,progress:(1-(i+1)*.025+1)%1,lane:(i%2?1:-1)*(1.2+(i%3)*.65),pace:pace+(Math.random()-.5)*.09,phase:Math.random()*6.28})}}
  function buildTrack(key){
    trackKey=presets[key]?key:'coast';const p=presets[trackKey];scene.background.setHex(p.sky);scene.fog.color.setHex(p.sky);
    if(road){scene.remove(road);road.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()})}
    const old=scene.getObjectByName('trackDecor');if(old){scene.remove(old);old.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()})}
    const decor=new THREE.Group();decor.name='trackDecor';scene.add(decor);
    const ground=new THREE.Mesh(new THREE.PlaneGeometry(700,700),material(p.ground));ground.rotation.x=-Math.PI/2;ground.position.y=-.18;decor.add(ground);
    const points=p.curve.map(v=>new THREE.Vector3(v[0],0,v[2]));curve=new THREE.CatmullRomCurve3(points,true,'catmullrom',.35);roadLength=curve.getLength();
    const roadMat=material(p.road,.94),roadMesh=new THREE.Mesh(new THREE.TubeGeometry(curve,260,8,8,true),roadMat);roadMesh.scale.y=.035;roadMesh.position.y=.03;decor.add(roadMesh);
    const lineMat=new THREE.MeshBasicMaterial({color:0xe9e9df});
    for(let i=0;i<180;i+=3){const t=i/180,pt=curve.getPointAt(t),tan=curve.getTangentAt(t),side=new THREE.Vector3(-tan.z,0,tan.x).normalize();for(const s of [-1,1]){const dash=new THREE.Mesh(new THREE.BoxGeometry(.16,.035,1.6),lineMat);dash.position.copy(pt).addScaledVector(side,s*4.9);dash.position.y=.1;dash.rotation.y=Math.atan2(tan.x,tan.z);decor.add(dash)}}
    const edgeMat=material(p.accent,.5,.2),treeMat=material(p.side);
    for(let i=0;i<70;i++){const t=i/70,pt=curve.getPointAt(t),tan=curve.getTangentAt(t),side=new THREE.Vector3(-tan.z,0,tan.x).normalize();for(const s of [-1,1]){const pos=pt.clone().addScaledVector(side,13+Math.random()*9);if(trackKey==='night'){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.08,.12,5,6),treeMat);pole.position.set(pos.x,2.4,pos.z);decor.add(pole);const bulb=new THREE.Mesh(new THREE.SphereGeometry(.35,8,8),new THREE.MeshBasicMaterial({color:p.accent}));bulb.position.set(pos.x,5,pos.z);decor.add(bulb)}else{const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12,.2,2,6),treeMat);trunk.position.set(pos.x,1,pos.z);decor.add(trunk);const top=new THREE.Mesh(new THREE.ConeGeometry(trackKey==='desert'?1.8:2.5,trackKey==='desert'?2.4:5,7),edgeMat);top.position.set(pos.x,trackKey==='desert'?2.8:4,pos.z);decor.add(top)}}}
    road=decor;carProgress=0;distance=0;lap=1;clearBots();
  }
  function resize(){if(!renderer)return;const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
  function onDown(e){const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d'].includes(k))keys.add(k)}
  function onUp(e){keys.delete(e.key.toLowerCase())}
  function update(dt){
    if(!running)return;
    const throttle=keys.has('arrowup')||keys.has('w'),brake=keys.has('arrowdown')||keys.has('s'),left=keys.has('arrowleft')||keys.has('a'),right=keys.has('arrowright')||keys.has('d');
    const accel=selectedCarSpec?.zero100?THREE.MathUtils.clamp((27.7778/selectedCarSpec.zero100)*1.15,5,16):8.5;const maxSpeed=(selectedCarSpec?.topSpeed||320)/3.6;speed=THREE.MathUtils.clamp(speed+(throttle?accel:brake?-24:-5.5)*dt,0,maxSpeed);
    steer=THREE.MathUtils.damp(steer,(right?1:left?-1:0),5,dt);
    carProgress=(carProgress+speed*dt/roadLength)%1;distance+=speed*dt;
    const p=curve.getPointAt(carProgress),t=curve.getTangentAt(carProgress),side=new THREE.Vector3(-t.z,0,t.x).normalize();
    const lateral=steer*2.9;car.position.copy(p).addScaledVector(side,lateral);car.position.y=.05;car.rotation.y=Math.atan2(t.x,t.z)-steer*.28;car.rotation.z=-steer*.035;
    const behind=p.clone().addScaledVector(t,-10).add(new THREE.Vector3(0,5.2,0));camera.position.lerp(behind,1-Math.exp(-4*dt));const look=p.clone().addScaledVector(t,7);look.y+=1;camera.lookAt(look);
    netClock+=dt;if(netClock>.12){netClock=0;if(window.JSNet?.send)window.JSNet.send('racing:state',{track:trackKey,progress:carProgress,steer,speed})}
    for(const bot of botCars){const bp=curve.getPointAt(bot.progress),bt=curve.getTangentAt(bot.progress),bs=new THREE.Vector3(-bt.z,0,bt.x).normalize();bot.mesh.position.copy(bp).addScaledVector(bs,bot.lane);bot.mesh.position.y=.05;bot.mesh.rotation.y=Math.atan2(bt.x,bt.z);bot.progress=(bot.progress+speed*dt/roadLength*bot.pace+0.0007*dt)%1}
    for(const [id,data] of remoteCars){if(data.track!==trackKey)continue;const rp=curve.getPointAt(data.progress||0),rt=curve.getTangentAt(data.progress||0),rs=new THREE.Vector3(-rt.z,0,rt.x).normalize();data.mesh.position.copy(rp).addScaledVector(rs,(data.steer||0)*2.7);data.mesh.position.y=.05;data.mesh.rotation.y=Math.atan2(rt.x,rt.z)-(data.steer||0)*.22}
    if(distance>roadLength){distance-=roadLength;lap++;if(lap>3){running=false;speed=0;window.dispatchEvent(new CustomEvent('js:race-finished',{detail:{elapsed:performance.now()-raceStartedAt}}));lap=3}}
    const speedEl=document.getElementById('speed');if(speedEl)speedEl.textContent=String(Math.round(speed*3.6)).padStart(3,'0');
    const lapEl=document.getElementById('lap');if(lapEl)lapEl.textContent=String(lap).padStart(2,'0');
  }
  function tick(){raf=requestAnimationFrame(tick);const dt=Math.min(clock.getDelta(),.05);update(dt);renderer.render(scene,camera)}
  function start(){if(!renderer)init();resize();running=true;speed=0;steer=0;distance=0;lap=1;carProgress=0;raceStartedAt=performance.now();setupBots();const lapEl=document.getElementById('lap');if(lapEl)lapEl.textContent='01';const speedEl=document.getElementById('speed');if(speedEl)speedEl.textContent='000';}
  function stop(){running=false;speed=0;keys.clear()}
  function setTrack(key){if(!renderer)init();buildTrack(key)}
  function setCar(id){selectedCarSpec=window.JSCars?.find(c=>c.id===id)||window.JSCars?.[0]||null;if(car&&selectedCarSpec?.paint)car.userData.paint?.color.setHex(selectedCarSpec.paint);}
  document.querySelectorAll('[data-drive]').forEach(button=>{const key=button.dataset.drive;const down=e=>{e.preventDefault();keys.add(key)};const up=e=>{e.preventDefault();keys.delete(key)};button.addEventListener('pointerdown',down);button.addEventListener('pointerup',up);button.addEventListener('pointerleave',up);button.addEventListener('pointercancel',up)});
  window.addEventListener('js:network',e=>{const m=e.detail||{};if(m.type==='racing:state'&&m.playerId&&m.payload){if(m.payload.track&&m.payload.track!==trackKey)buildTrack(m.payload.track);let item=remoteCars.get(m.playerId);if(!item){const mesh=buildCar();mesh.scale.setScalar(.92);scene.add(mesh);item={mesh};remoteCars.set(m.playerId,item)}Object.assign(item,m.payload)}if(m.type==='player:left'&&m.playerId){const item=remoteCars.get(m.playerId);if(item){scene.remove(item.mesh);remoteCars.delete(m.playerId)}}});
  window.JSRacing3D={start,stop,setTrack,setCar,get ready(){return !!renderer}};
  init();
})();
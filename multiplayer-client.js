(() => {
  let socket=null,playerId=null,roomCode=null;let playerKey=localStorage.getItem('js-player-key');if(!playerKey){playerKey=(crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)+Date.now());localStorage.setItem('js-player-key',playerKey)}
  const panels=[...document.querySelectorAll('.network-panel')];
  const setStatus=(s)=>panels.forEach(p=>{const el=p.querySelector('.network-status');if(el)el.textContent=s});
  function send(type,payload={}){if(socket&&socket.readyState===WebSocket.OPEN)socket.send(JSON.stringify({type,payload}));}
  function connect(code){
    const base=window.JS_SERVER_URL;
    if(!base){setStatus('Servidor pendiente de desplegar: la conexión online aún no está activa.');return false}
    const url=base.replace(/^https:/,'wss:').replace(/^http:/,'ws:').replace(/\/$/,'')+'/room/'+code;
    try{socket=new WebSocket(url)}catch(e){setStatus('No se pudo iniciar la conexión.');return false}
    roomCode=code;setStatus('Conectando a la sala '+code+'…');
    socket.onopen=()=>{setStatus('CONECTADO · SALA '+code);panels.forEach(p=>{const el=p.querySelector('.room-code');if(el)el.value=code})};
    socket.onmessage=e=>{let msg;try{msg=JSON.parse(e.data)}catch{return}if(msg.type==='welcome'){playerId=msg.playerId;send('conquest:resume',{playerKey});window.dispatchEvent(new CustomEvent('js:welcome',{detail:msg}))}if(msg.type==='player:joined'||msg.type==='player:left')setStatus('CONECTADO · '+(msg.players||1)+' JUGADORES · '+code);window.dispatchEvent(new CustomEvent('js:network',{detail:msg}))};
    socket.onclose=()=>setStatus('Desconectado de la sala.');socket.onerror=()=>setStatus('Error de conexión. Comprueba el servidor.');
    return true;
  }
  function randomCode(){const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let out='';for(let i=0;i<5;i++)out+=chars[Math.floor(Math.random()*chars.length)];return out}
  panels.forEach(panel=>{
    panel.querySelector('[data-room-create]')?.addEventListener('click',()=>{const code=randomCode();panel.querySelector('.room-code').value=code;connect(code)});
    panel.querySelector('[data-room-join]')?.addEventListener('click',()=>{const code=(panel.querySelector('.room-code').value||'').trim().toUpperCase();if(!/^[A-Z0-9]{4,8}$/.test(code)){setStatus('Introduce un código válido de 4–8 caracteres.');return}if(socket)socket.close();connect(code)});
    panel.querySelector('[data-room-copy]')?.addEventListener('click',async()=>{const code=panel.querySelector('.room-code').value;if(!code)return;try{await navigator.clipboard.writeText(code);setStatus('Código copiado: '+code)}catch{setStatus('Código de sala: '+code)}});
  });
  window.JSNet={send,connect,get roomCode(){return roomCode},get playerId(){return playerId},get playerKey(){return playerKey},get connected(){return !!socket&&socket.readyState===WebSocket.OPEN}};
})();
// Breakwater · menu, modal stack and match HUD. Leave simulation state to match.js.
((root)=>{
  'use strict';
  const languages=['en','es','fr','de'];
  const table={
    play:['Play','Jugar','Jouer','Spielen'],
    loadout:['Loadout','Equipo','Équipement','Ausrüstung'],
    controls:['Controls','Controles','Commandes','Steuerung'],
    place:['Navarra, Spain','Navarra, España','Navarre, Espagne','Navarra, Spanien'],
    mode:['Team Deathmatch','Duelo por equipos','Match par équipe','Team-Deathmatch'],
    best:['Best of 3','Al mejor de 3','En 3 manches','Best of 3'],
    bots:['Bot difficulty','Dificultad','Difficulté des bots','Bot-Stärke'],
    easy:['Easy','Fácil','Facile','Leicht'],
    normal:['Normal','Normal','Normal','Normal'],
    hard:['Hard','Difícil','Difficile','Schwer'],
    start:['Start match','Jugar partida','Lancer le match','Spiel starten'],
    explore:['Explore Villafranca','Explora Villafranca','Explorer Villafranca','Villafranca entdecken'],
    full:['Fullscreen','Pantalla completa','Plein écran','Vollbild'],
    windowed:['Exit fullscreen','Salir de pantalla completa','Quitter le plein écran','Vollbild beenden'],
    volume:['Sound','Sonido','Son','Ton'],
    settings:['Settings','Ajustes','Réglages','Einstellungen'],
    language:['Language','Idioma','Langue','Sprache'],
    sensitivity:['Look sensitivity','Sensibilidad de la cámara','Sensibilité de la caméra','Blickempfindlichkeit'],
    quality:['Visual quality','Calidad visual','Qualité visuelle','Bildqualität'],
    high:['High','Alta','Élevée','Hoch'],
    low:['Low','Baja','Basse','Niedrig'],
    level:['Master volume','Volumen general','Volume général','Gesamtlautstärke'],
    lobby:['Main menu','Menú principal','Menu principal','Hauptmenü'],
    loading:['Entering the arena','Entrando en la arena','Entrée dans l’arène','Arena wird geladen'],
    error:['Unable to load the arena','No se ha podido cargar la arena','Chargement de l’arène impossible','Arena konnte nicht geladen werden'],
    retry:['Try again','Reintentar','Réessayer','Erneut versuchen'],
    support:['Enable WebGL and check that the local assets are available.','Activa WebGL y comprueba los archivos locales.','Activez WebGL et vérifiez les fichiers locaux.','Aktiviere WebGL und überprüfe die lokalen Dateien.'],
    pick:['Starting loadout','Equipo inicial','Équipement de départ','Startausrüstung'],
    save:['Equip','Equipar','Équiper','Ausrüsten'],
    damage:['Power','Potencia','Puissance','Stärke'],
    rate:['Speed','Cadencia','Cadence','Tempo'],
    mag:['Capacity','Capacidad','Capacité','Kapazität'],
    back:['Back','Volver','Retour','Zurück'],
    close:['Close','Cerrar','Fermer','Schließen'],
    victory:['Victory','Victoria','Victoire','Sieg'],
    defeat:['Defeat','Derrota','Défaite','Niederlage'],
    won:['Round won','Ronda ganada','Manche gagnée','Runde gewonnen'],
    lost:['Round lost','Ronda perdida','Manche perdue','Runde verloren'],
    rematch:['Play again','Volver a jugar','Rejouer','Noch mal spielen'],
    paused:['Match paused','Partida en pausa','Match en pause','Spiel pausiert'],
    pause:['Pause','Pausa','Pause','Pause'],
    resume:['Resume','Continuar','Reprendre','Fortsetzen'],
    round:['Round','Ronda','Manche','Runde'],
    overtime:['Sudden death','Muerte súbita','Mort subite','Sudden Death'],
    next:['Next round','Siguiente ronda','Manche suivante','Nächste Runde'],
    score:['Scoreboard','Marcador','Classement','Punktestand'],
    kills:['Eliminations','Bajas','Éliminations','Abschüsse'],
    deaths:['Deaths','Muertes','Morts','Tode'],
    player:['Player','Jugador','Joueur','Spieler'],
    you:['You','Tú','Vous','Du'],
    reload:['Reload','Recargar','Recharger','Nachladen'],
    reloading:['Reloading','Recargando','Rechargement','Lädt nach'],
    respawn:['Respawn in','Reapareces en','Retour dans','Zurück in'],
    eliminated:['Eliminated','Eliminado','Éliminé','Eliminiert'],
    health:['Health','Salud','Santé','Gesundheit'],
    fire:['Fire','Disparar','Tirer','Feuern'],
    aim:['Aim','Apuntar','Viser','Zielen'],
    move:['Move','Moverse','Se déplacer','Bewegen'],
    sprint:['Sprint','Correr','Courir','Sprinten'],
    crouch:['Crouch','Agacharse','S’accroupir','Ducken'],
    jump:['Jump','Saltar','Sauter','Springen'],
    look:['Look','Mirar','Regarder','Umsehen'],
    mouse:['Mouse','Ratón','Souris','Maus'],
    left:['Left click','Clic izquierdo','Clic gauche','Linksklick'],
    right:['Right click','Clic derecho','Clic droit','Rechtsklick'],
    drag:['Drag','Arrastrar','Glisser','Ziehen'],
    switch:['Switch weapon','Cambiar arma','Changer d’arme','Wechseln'],
    goal:['First to 12 eliminations or ahead at 90 seconds. Win two rounds to take the match.','Gana la ronda con 12 bajas o más puntos en 90 segundos. Gana dos rondas para vencer.','Atteignez 12 éliminations ou menez au bout de 90 secondes. Remportez deux manches pour gagner.','Erreiche 12 Abschüsse oder führe nach 90 Sekunden. Zwei gewonnene Runden entscheiden das Spiel.'],
    touch:['Drag left to move, right to look. Push the stick to the edge to sprint.','Arrastra a la izquierda para moverte y a la derecha para mirar. Lleva el mando al borde para correr.','Glissez à gauche pour bouger et à droite pour regarder. Poussez le stick à fond pour courir.','Ziehe links zum Bewegen, rechts zum Umsehen. Für den Sprint den Stick ganz nach außen ziehen.']
  };
  const translate=(key,lang)=>table[key][languages.indexOf(lang)]||table[key][0];
  const clock=t=>{
    const s=Math.max(0,Math.ceil(t));
    return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
  };
  const result=s=>s.phase==='finished'?(s.winner?'defeat':'victory'):(s.winner?'lost':'won');
  root.BW_UI={table,translate,clock,result};
  if(typeof document==='undefined')return;
  const $=id=>document.getElementById(id);
  const modal=$('modal'),lobby=$('lobby'),battle=$('battle'),hud=$('hud');
  const opts={lang:'en',difficulty:1,weapon:0,sensitivity:1,volume:.7,sound:true,quality:'high'};
  const key='breakwater.prefs.v1';
  try{Object.assign(opts,JSON.parse(localStorage.getItem(key)));}catch{}
  if(!languages.includes(opts.lang))opts.lang='en';
  if(opts.quality!=='low')opts.quality='high';
  // A corrupted numeric pref must degrade to its default, never crash init or
  // hand a NaN to setTargetAtTime (which would mute audio for the whole session).
  const clampPref=(v,min,max,def)=>{
    v=Number(v);
    return Number.isFinite(v)?Math.min(max,Math.max(min,v|0)):def;
  };
  opts.difficulty=clampPref(opts.difficulty,0,2,1);
  opts.weapon=clampPref(opts.weapon,0,2,0);
  const sens=Number(opts.sensitivity);
  opts.sensitivity=Number.isFinite(sens)?Math.min(5,Math.max(.08,sens)):1;
  const vol=Number(opts.volume);
  opts.volume=Number.isFinite(vol)?Math.min(1,Math.max(0,vol)):.7;
  opts.sound=!!opts.sound;
  const t=key=>translate(key,opts.lang);
  const names=p=>p.id?p.name:t('you');
  const weapons=root.BW_WEAPONS;
  const touch=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0;
  let match,panel='',loading=false,preview=null,selected=opts.weapon,loadingGeneration=0;
  let opener;
  const text=(id,v)=>{
    const node=$(id);
    if(node.textContent!==String(v))node.textContent=v;
  };
  function title(el,name){el.title=name;el.setAttribute('aria-label',name);}
  function save(){
    try{localStorage.setItem(key,JSON.stringify(opts));}catch{}
    match?.settings(opts);
    $('volume').setAttribute('aria-pressed',String(opts.sound));
  }
  function translateMenu(){
    document.documentElement.lang=opts.lang;
    for(const node of document.querySelectorAll('[data-t]'))node.textContent=t(node.dataset.t);
    for(const id of ['volume','settings','language'])title($(id),t(id));
    title($('difficulty'),t('bots'));
    text('lang',opts.lang.toUpperCase());
    text('level',t(['easy','normal','hard'][opts.difficulty]));
    $('difficulty').value=opts.difficulty;$('language').value=opts.lang;
    $('volume').setAttribute('aria-pressed',String(opts.sound));
    fullLabel();
  }
  function fullLabel(){
    const label=t(document.fullscreenElement?'windowed':'full');
    document.querySelector('.expandText').textContent=label;
    title($('expand'),label);
  }
  function switchLang(next){
    opts.lang=next;save();translateMenu();
    if(panel==='settings')showSettings();
  }
  async function fullscreen(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{$('expand').hidden=true;}
  }
  if(!document.documentElement.requestFullscreen)$('expand').hidden=true;
  document.addEventListener('fullscreenchange',fullLabel);
  $('expand').onclick=fullscreen;
  $('language').onchange=e=>switchLang(e.target.value);
  $('difficulty').onchange=e=>{opts.difficulty=Number(e.target.value);save();translateMenu();};
  $('volume').onclick=()=>{
    opts.sound=!opts.sound;
    if(!opts.volume&&opts.sound)opts.volume=.7;
    save();
  };
  $('settings').onclick=()=>showSettings();
  $('controls').onclick=()=>controls();
  $('armory').onclick=()=>{selected=opts.weapon;loadout();};
  $('deploy').onclick=()=>start();
  translateMenu();

  function hide(){
    preview?.();preview=null;
    modal.hidden=true;modal.innerHTML='';panel='';
    battle.inert=lobby.inert=false;
    if(!lobby.hidden&&opener?.isConnected)opener.focus({preventScroll:true});
  }
  function dialog(type,titleText,content,canClose=true){
    if(!panel)opener=document.activeElement;
    preview?.();preview=null;panel=type;
    lobby.inert=true;
    // Keep pointer lock valid while the arena is entering its first frame.
    battle.inert=type!=='loading';
    modal.hidden=false;
    modal.innerHTML=`<section role="dialog" aria-modal="true" aria-labelledby="dialogTitle" class="sheet sheet-${type}">
      <div class="eyebrow">Breakwater <i></i> Villafranca</div>
      <h2 id="dialogTitle">${titleText}</h2>
      ${canClose?`<button class="close" id="close" aria-label="${t('close')}">×</button>`:''}
      ${content}</section>`;
    if(canClose)$('close').onclick=back;
    modal.querySelector('.prime, .close')?.focus({preventScroll:true});
  }
  function back(){
    if(panel==='loading'){leave();return;}
    if(panel==='pause'){resume();return;}
    if(panel==='finished'||panel==='error'){leave();return;}
    if(match?.state.phase==='paused')paused();else hide();
  }
  function leave(){
    loadingGeneration++;loading=false;
    match?.stop();
    battle.hidden=true;lobby.hidden=false;
    $('deploy').disabled=false;hide();
  }
  function controls(){
    const rows=[
      ['move','W A S D'],['look',t('mouse')+' / ← ↑ ↓ →'],
      ['fire',t('left')+' / F'],['aim',t('right')],['sprint','Shift'],
      ['jump','Space'],['crouch','C'],['reload','R'],['switch','1   2   3'],
      ['score','Tab'],['pause','Esc']
    ];
    dialog('controls',t('controls'),`<p>${t('goal')}</p>
    ${touch?`<p>${t('touch')}</p>`:''}
    <div class="keymap">${rows.map(([a,b])=>`<div>${t(a)}<kbd>${b}</kbd></div>`).join('')}</div>`);
  }
  function showSettings(){
    const sliders=[
      ['sensitivity','sensitivity',.2,2.8,.05,opts.sensitivity],
      ['level','volume',0,1,.01,opts.sound?opts.volume:0]
    ];
    dialog('settings',t('settings'),`
      ${sliders.map(([a,b,min,max,step,n])=>`<label class="slider"><span>${t(a)}</span>
        <output id="out${b}">${Math.round(n*100)}%</output>
        <input type="range" value="${n}" min="${min}" max="${max}" step="${step}" id="set${b}"></label>`).join('')}
      <label class="setting-lang">${t('quality')}<select id="setQuality" aria-label="${t('quality')}"><option value="high">${t('high')}</option><option value="low">${t('low')}</option></select></label>
      <label class="setting-lang">${t('language')}<select id="setLang">${$('language').innerHTML}</select></label>
      <button class="prime" id="return">${t('back')}</button>`);
    for(const [,b] of sliders)$('set'+b).oninput=e=>{
      opts[b]=Number(e.target.value);
      if(b==='volume')opts.sound=!!opts.volume;
      text('out'+b,Math.round(opts[b]*100)+'%');save();
    };
    $('setQuality').value=opts.quality;
    $('setQuality').onchange=e=>{opts.quality=e.target.value==='low'?'low':'high';save();};
    $('setLang').value=opts.lang;
    $('setLang').onchange=e=>switchLang(e.target.value);
    $('return').onclick=back;
  }

  function loadout(){
    const w=weapons[selected];
    dialog('loadout',t('loadout'),`
      <div class="slots">${weapons.map((item,i)=>`<button id="choice${i}" aria-pressed="${selected===i}"><small>0${i+1}</small> ${item.name}</button>`).join('')}</div>
      <div class="inspect"><canvas id="preview"></canvas><div>${w.name}</div></div>
      <div class="stats">${[['damage',40],['rate',15],['mag',45]].map(([id,max])=>`<div>${t(id)} <b>${w[id]}</b><i style="--fill:${w[id]/max*100}%"></i></div>`).join('')}</div>
      <button class="prime" id="equip">${t('save')} · ${w.name}</button>`);
    weapons.forEach((_,i)=>$('choice'+i).onclick=()=>{selected=i;loadout();});
    $('equip').onclick=()=>{opts.weapon=selected;save();hide();};
    try{preview=inspect($('preview'),selected);}
    catch(error){console.error(error);$('preview').hidden=true;}
  }
  let rig;
  function inspect(node,index) {
    const T=root.THREE;
    if(!rig){
      const renderer=new T.WebGLRenderer({canvas:node,alpha:true,antialias:true});
      renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
      renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
      const camera=new T.PerspectiveCamera(45,1,.01,10);
      const scene=new T.Scene();
      const key=new T.DirectionalLight(0xffead5,2.4),rim=new T.DirectionalLight(0xa4ceff,3.1);
      key.position.set(-2,5,1);rim.position.set(4,2,-3);
      scene.add(key,rim,new T.HemisphereLight(0xeaf6ff,0x7f6e5e,2.2));
      rig={scene,camera,renderer,models:[]};
    }
    const {scene,camera,renderer,models}=rig;
    if(node!==renderer.domElement)node.replaceWith(renderer.domElement);
    const model=models[index]??=root.BW_WEAPON_MODEL(index);
    scene.add(model);
    let frame;
    const paint=ms=>{
      const {clientWidth:w,clientHeight:h}=renderer.domElement;
      renderer.setSize(w,h,false);
      camera.aspect=w/h;
      camera.position.set(-Math.max(.69,1.04/camera.aspect),.16,.17);
      camera.lookAt(0,-.025,0);camera.updateProjectionMatrix();
      model.rotation.y=Math.sin(ms*.0009)*.18;
      renderer.render(scene,camera);
      frame=requestAnimationFrame(paint);
    };
    paint(performance.now());
    return ()=>{cancelAnimationFrame(frame);scene.remove(model);};
  }
  const rows=s=>[0,1].map(team=>
    s.players.filter(p=>p.team===team).sort((a,b)=>b.kills-a.kills).map(p=>`<div class="team${team}"><b>${names(p)}</b><span>${p.kills}</span><span>${p.deaths}</span></div>`).join('')
  ).join('');
  const board=s=>`<section class="board"><div><b>${t('player')}</b><b>${t('kills')}</b><b>${t('deaths')}</b></div>${rows(s)}</section>`;
  function paused(){
    dialog('pause',t('paused'),`<p>${t('goal')}</p><div class="pause-actions">
      <button id="resume" class="prime">${t('resume')}</button>
      <button id="pauseSettings">${t('settings')}</button><button id="help">${t('controls')}</button>
      <button id="leave">${t('lobby')}</button></div>`);
    $('resume').onclick=resume;$('leave').onclick=leave;
    $('pauseSettings').onclick=showSettings;$('help').onclick=controls;
  }
  function resume(){ hide();buildHud();match.resume(); }
  function finished(s) {
    dialog('finished',t(result(s))+' &nbsp; '+s.wins.join(' : '),board(s)+`
    <div class="final-actions"><button id="again" class="prime">${t('rematch')}</button>
    <button id="leave">${t('lobby')}</button></div>`,false);
    $('again').onclick=start;$('leave').onclick=leave;
  }

  async function start(){
    if(loading)return;
    loading=true;
    const current=++loadingGeneration;
    $('deploy').disabled=true;
    lobby.hidden=true;battle.hidden=false;
    buildHud();
    dialog('loading',t('loading'),`<div class="progress"></div><p>${t('goal')}</p>`,false);
    try{
      match??=root.createMatch($('screen'),{hud:update,event:effects});
      await match.start(opts);
      if(current!==loadingGeneration)return;
      hide();$('screen').focus({preventScroll:true});
    }catch(error){
      if(current!==loadingGeneration)return;
      console.error(error);match?.dispose();match=null;
      dialog('error',t('error'),`<p>${t('support')}</p><button class="prime" id="retry">${t('retry')}</button>`);
      $('retry').onclick=start;
    }finally{if(current===loadingGeneration)loading=false;}
  }
  document.addEventListener('keydown',e=>{
    if(e.repeat||e.defaultPrevented)return;
    if(e.key==='Escape'&&panel){e.preventDefault();back();return;}
    if(e.key==='Enter'&&!panel&&!lobby.hidden&&!e.target.closest('select,button,a')){
      e.preventDefault();start();
    }
  });

  let feed=[],noticeUntil=0,hitUntil=0,hurtUntil=0,notice='',hintUntil=0;
  const active=(id,v)=>$(id).hidden=!v;
  function buildHud(){
    hud.innerHTML=`
      <canvas id="radar" width="360" height="322"></canvas>
      <div id="topline"><div><b class="team0" id="blue"></b><strong id="clock"></strong><b class="team1" id="red"></b></div><small id="round"></small></div>
      <button id="pause" aria-label="${t('pause')}">Ⅱ</button>
      <div id="feed"></div><div id="damage"></div><div id="reticle"></div><div id="hit">×</div>
      <div id="notice"></div><div id="msg"></div>
      <div id="vitals" aria-label="${t('health')}"><b>+</b> <strong id="life"></strong><i id="hp"></i></div>
      <div id="kit"><div id="bank"></div><div id="charge"><strong id="ammo"></strong> / <span id="spare"></span></div></div>
      <div id="tips"></div><div id="scores"></div>
      ${touch?`<div id="stick"><i></i></div><div id="pads">${[['Mouse0','fire'],['Mouse2','aim'],['KeyR','reload'],['Space','jump'],['KeyC','crouch'],['Next','switch'],['Tab','score']].map(([code,label])=>`<button data-code="${code}">${t(label)}</button>`).join('')}</div>`:''}`;
    $('pause').onclick=()=>match.pause();
    if(touch){
      for(const button of hud.querySelectorAll('button[data-code]')){
        button.onpointerdown=e=>{
          e.preventDefault();button.setPointerCapture(e.pointerId);
          match.action(button.dataset.code,true);
        };
        button.onlostpointercapture=()=>match.action(button.dataset.code,false);
      }
      const stick=$('stick');
      const stickMove=e=>{
        const box=stick.getBoundingClientRect();
        const dx=(e.clientX-box.left)/box.width*2-1,dy=(e.clientY-box.top)/box.height*2-1;
        const length=Math.max(1,Math.hypot(dx,dy));
        stick.firstChild.style.transform=`translate(${dx/length*80}%,${dy/length*80}%)`;
        ['KeyW','KeyA','KeyS','KeyD','ShiftLeft'].forEach((code,i)=>match.action(code,[dy<-.28,dx<-.28,dy>.28,dx>.28,dy<-.79][i]));
      };
      stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stickMove(e);};
      stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))stickMove(e);};
      stick.onlostpointercapture=()=>{
        stick.firstChild.style.transform='';
        for(const code of ['KeyW','KeyA','KeyS','KeyD','ShiftLeft'])match.action(code,false);
      };
    }
  }
  function effects(e,s) {
    if(e.type==='start'){
      feed=[];noticeUntil=hitUntil=hurtUntil=0;hintUntil=s.round===1?s.time+7:0;
    }
    if(e.type==='kill'){
      feed.unshift({time:s.time,actor:e.actor,target:e.target,weapon:e.weapon});
      feed.length=Math.min(feed.length,3);
      if(e.actor===s.player){notice=t('eliminated')+' · '+names(e.target);noticeUntil=s.time+1.6;}
    }
    if(e.type==='hurt'){
      if(e.actor===s.player)hitUntil=s.time+.15;
      if(e.target===s.player)hurtUntil=s.time+.28;
    }
  }
  function radar(s){
    const c=$('radar').getContext('2d'),m=root.BW_MAP;
    const [x0,z0,x1,z1]=m.bounds;
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,360,322);
    c.scale(360/(x1-x0),322/(z1-z0));c.translate(-x0,-z0);
    c.fillStyle='#71838a';
    for(const b of m.blocks){
      c.fillStyle=b.h>3?'#82949b':'#495b62';c.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d);
    }
    for(const p of s.players)if(p.hp){
      c.save();c.translate(p.x,p.z);c.rotate(p.yaw);
      c.fillStyle=p===s.player?'white':p.team?'#ff7432':'#70f7ff';
      c.strokeStyle='#071219';c.lineWidth=.33;
      c.beginPath();
      if(p===s.player){c.moveTo(0,-2.5);c.lineTo(1.85,1.85);c.lineTo(0,1.05);c.lineTo(-1.85,1.85);c.closePath();}
      else c.arc(0,0,1.32,0,Math.PI*2);
      c.fill();c.stroke();c.restore();
    }
  }
  function html(id,v){if($(id)._last!==v){$(id).innerHTML=v;$(id)._last=v;}}
  function update(s){
    if(s.phase==='paused'){if(!panel)paused();return;}
    if(s.phase==='finished'){if(panel!=='finished')finished(s);return;}
    const p=s.player,dead=!p.hp,inter=s.phase==='round';
    radar(s);
    text('clock',s.overtime?'OT':clock(s.remaining));
    $('clock').classList.toggle('urgent',s.remaining<10);
    text('blue',s.score[0]);text('red',s.score[1]);
    text('round',s.overtime?t('overtime'):`${s.wins[0]}  ·  ${t('round')} ${s.round}  ·  ${s.wins[1]}`);
    text('life',p.hp);$('hp').style.setProperty('--fill',p.hp+'%');
    $('vitals').classList.toggle('urgent',p.hp<30);
    text('ammo',p.ammo);text('spare',p.reserve);
    html('bank',weapons.map((w,i)=>`<span class="${p.weapon===i?'selected':''}">${i+1} ${w.name}</span>`).join(''));
    html('feed',feed.filter(f=>s.time-f.time<4.6).map(f=>`<div><b class="team${f.actor.team}">${names(f.actor)}</b> <small>${weapons[f.weapon].name}</small> <b class="team${f.target.team}">${names(f.target)}</b></div>`).join(''));
    active('reticle',!dead&&!inter&&p.ads<.5);
    active('hit',s.time<hitUntil&&!inter);
    active('damage',s.time<hurtUntil||dead);
    active('notice',!dead&&!inter&&(p.reload||noticeUntil>s.time||p.ammo===0));
    text('notice',p.reload?`${t('reloading')} · ${p.reload.toFixed(1)}`:noticeUntil>s.time?notice:'R · '+t('reload'));
    active('msg',dead||inter);
    if(inter)html('msg',`${t(result(s))}<small>${t('next')} · ${Math.ceil(s.roundTime)}</small>`);
    else if(dead)text('msg',t('respawn')+' '+Math.ceil(p.respawn));
    active('scores',s.tab);
    if(s.tab)html('scores',board(s));
    active('tips',s.time<hintUntil&&!dead&&!inter);
    text('tips',touch?t('touch'):`WASD  ${t('move')}   ·   ${s.locked?t('mouse'):t('drag')}  ${t('look')}   ·   F  ${t('fire')}   ·   ESC  ${t('pause')}`);
  }
})(window);

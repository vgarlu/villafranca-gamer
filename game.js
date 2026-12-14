(() => {
  'use strict';
  const copy = {
    language: ['Idioma', 'Language', 'Langue', 'Sprache'],
    country: ['España', 'Spain', 'Espagne', 'Spanien'],
    subtitle: ['La Yincana', 'The Hunt', 'La Quête', 'Die Rallye'],
    play: ['Jugar', 'Play', 'Jouer', 'Spielen'],
    resume: ['Continuar', 'Resume', 'Reprendre', 'Weiter'],
    map: ['Mapa', 'Map', 'Carte', 'Karte'],
    help: ['Cómo jugar', 'How to play', 'Règles', 'Spielhilfe'],
    credits: ['Créditos', 'Credits', 'Crédits', 'Credits'],
    full: ['Pantalla completa', 'Full screen', 'Plein écran', 'Vollbild'],
    exit: ['Salir de pantalla completa', 'Exit full screen', 'Quitter le plein écran', 'Vollbild verlassen'],
    sound: ['Activar sonido', 'Turn sound on', 'Activer le son', 'Ton an'],
    mute: ['Silenciar', 'Mute', 'Couper le son', 'Ton aus'],
    close: ['Cerrar', 'Close', 'Fermer', 'Schließen'],
    home: ['Menú principal', 'Main menu', 'Menu principal', 'Hauptmenü'],
    pause: ['Pausa', 'Pause', 'Pause', 'Pause'],
    restart: ['Nueva partida', 'New game', 'Nouvelle partie', 'Neues Spiel'],
    confirm: ['¿Borrar tus avances y volver a empezar?', 'Erase your progress and start again?', 'Effacer ta progression et recommencer ?', 'Fortschritt löschen und von vorn beginnen?'],
    cancel: ['Cancelar', 'Cancel', 'Annuler', 'Abbrechen'],
    goal: ['Paradas', 'Stops', 'Étapes', 'Stationen'],
    objective: ['Tu destino', 'Your destination', 'Ta destination', 'Dein Ziel'],
    inspect: ['Descubrir', 'Discover', 'Découvrir', 'Entdecken'],
    turn: ['Girar', 'Turn', 'Tourner', 'Drehen'],
    move: ['Moverse', 'Move', 'Se déplacer', 'Bewegen'],
    run: ['Correr', 'Sprint', 'Courir', 'Rennen'],
    guide: ['Seguir ruta', 'Follow route', 'Suivre le tracé', 'Route folgen'],
    stop: ['Detener', 'Stop', 'Arrêter', 'Anhalten'],
    touch: ['Usa el mando para moverte y desliza el dedo para girar.', 'Use the stick to move and swipe to turn.', 'Utilise le joystick pour avancer et glisse le doigt pour tourner.', 'Mit dem Stick bewegst du dich, mit Wischen drehst du dich.'],
    how: [
      'Sigue el rastro dorado hasta cada parada. Lee la pista y acierta la pregunta para descubrir las diez historias de Villafranca.',
      'Follow the golden trail to each stop. Read the clue and solve the riddle to unlock all ten stories of Villafranca.',
      'Suis la piste dorée à chaque étape. Lis l’indice et réponds à la question pour découvrir les dix histoires de Villafranca.',
      'Folge der goldenen Spur. Lies an jeder Station den Hinweis und löse das Rätsel, um alle zehn Geschichten von Villafranca zu entdecken.'
    ],
    tip: [
      'Pulsa la flecha de rumbo para correr en automático. Toca el mapa para elegir otro destino.',
      'Tap the direction arrow to run automatically. Open the map to choose a different stop.',
      'Touche la flèche pour courir automatiquement. Choisis une autre étape sur la carte.',
      'Tippe auf den Richtungspfeil, um automatisch zu laufen. Auf der Karte kannst du ein anderes Ziel wählen.'
    ],
    choose: ['Elige una parada o revisa tus hallazgos.', 'Choose a stop or revisit a discovery.', 'Choisis une étape ou relis tes découvertes.', 'Wähle ein Ziel oder sieh dir deine Funde an.'],
    visited: ['Descubierto', 'Discovered', 'Découverte', 'Entdeckt'],
    challenge: ['Reto', 'Challenge', 'Défi', 'Rätsel'],
    quiz: ['Reto', 'Quiz', 'Défi', 'Rätsel'],
    wrong: ['¡Casi! Vuelve a leer la pista.', 'Not quite! Read the clue again.', 'Presque ! Relis l’indice.', 'Fast! Lies den Hinweis noch mal.'],
    solved: ['¡Acertaste!', 'You got it!', 'Bravo !', 'Richtig!'],
    next: ['Siguiente parada', 'Next stop', 'Étape suivante', 'Nächste Station'],
    finish: ['¡Ruta completa!', 'Trail complete!', 'Parcours terminé !', 'Ziel erreicht!'],
    result: ['Conoces las diez historias de Villafranca. Vuelve al mapa para releerlas.', 'You found all ten stories of Villafranca. Revisit them on the map.', 'Tu as découvert les dix histoires de Villafranca. Retrouve-les sur la carte.', 'Du kennst alle zehn Geschichten von Villafranca. Auf der Karte kannst du sie nachlesen.'],
    info: ['Más información', 'Learn more', 'En savoir plus', 'Mehr erfahren'],
    caveat: [
      'Recreación artística del pueblo. Edificios y rutas aproximados, no aptos para la navegación real.',
      'An artistic interpretation of the town. Buildings and routes are approximate, not for real-world navigation.',
      'Reconstitution artistique du village. Bâtiments et trajets approximatifs, à ne pas utiliser pour se repérer sur place.',
      'Künstlerische Darstellung des Ortes. Gebäude und Wege sind angenähert und nicht zur Navigation vor Ort geeignet.'
    ],
    adapted: ['Adaptación', 'Adapted from', 'Adapté de', 'Bearbeitet nach'],
    position: ['Volver al inicio de la ruta', 'Return to starting point', 'Retour au point de départ', 'Zurück zum Startpunkt'],
    saved: ['Progreso guardado', 'Progress saved', 'Progression enregistrée', 'Fortschritt gespeichert'],
    temporary: ['Partida temporal', 'Session only', 'Partie temporaire', 'Nur für diese Sitzung']
  };

  // An invalid save, stale checkpoint or repeated answer can never lock a run.
  function restore(value, stops) {
    const ids = stops.map(s=>s.id);
    const done = Array.from(new Set(Array.isArray(value?.done) ? value.done.filter(id=>ids.includes(id)) : []));
    const open = ids.filter(id=>!done.includes(id));
    const p = value?.pose;
    const valid = p && [p.x,p.z,p.yaw].every(n=>Number.isFinite(n) && Math.abs(n)<1e5);
    return {done, target:open.includes(value?.target) ? value.target : open[0] || null,
      pose:valid ? {x:p.x,z:p.z,yaw:p.yaw} : null};
  }

  function answer(save, stops, index) {
    const stop = stops.find(s=>s.id===save.target);
    if(!stop || stop.correct!==index || save.done.includes(stop.id)) return false;
    save.done.push(stop.id);
    // Keep the player's chosen order: continue past the solved stop and wrap
    // around, instead of snapping back to the canonical first unvisited stop.
    const at = stops.indexOf(stop);
    save.target = (stops.find((s,j)=>j>at && !save.done.includes(s.id))
      ?? stops.find(s=>!save.done.includes(s.id)))?.id || null;
    return true;
  }

  // The map's Back button remembers whether it was opened from the pause or
  // finish panel. Reviewing a solved stop on the map must not erase that origin.
  function returnOrigin(previous, next, origin) {
    if(next!=='map') return origin;
    if(previous==='pause'||previous==='finish') return previous;
    if(previous==='visited'||previous==='solved') return origin;
    return '';
  }

  const distance = (p,[x,z])=>Math.hypot(x-p.x,z-p.z);
  const nearby = (p,end)=>distance(p,end)<=6;
  // One shared waypoint choice for the visible arrow and the auto-runner, so
  // they can never disagree between waypoints (and no per-frame slice copy).
  function nextWaypoint(p,path,end) {
    for(let i=1;i<path.length;i++) if(distance(p,path[i])>.65) return path[i];
    return end;
  }
  function steering(p,path,end) {
    const [x,z] = nextWaypoint(p,path,end);
    return Math.atan2(x-p.x,p.z-z) - p.yaw;
  }

  if(typeof module !== 'undefined' && module.exports) {
    module.exports = {restore, answer, copy, steering, nearby, returnOrigin, nextWaypoint};
    return;
  }
  const $ = id=>document.getElementById(id);
  const {VF_MAP:map,VF_NAV:nav,VF_AUDIO:audio,VF_STOPS:stops} = window;
  // A missing dependency file must not kill the page before the first listener.
  if(!map||!nav||!stops) {
    $('play').disabled=true;
    console.warn('Tour data unavailable; check map-data.js, navigation.js and culture.js.');
    return;
  }
  const home=$('home'), game=$('game'), overlay=$('overlay');
  const languages = ['es','en','fr','de'];
  const storageKey='villafranca.rally.v1';
  let persist=true;
  function load() {
    try {return JSON.parse(localStorage.getItem(storageKey)) || {};}
    catch {return {};}
  }
  const initial=load();
  let save=restore(initial,stops);
  let lang=languages.includes(initial.lang) ? initial.lang : 'es';
  let sound=false, running=false, world=null, worldFailed=false, modal='', focusBefore=null;
  let pose=save.pose, path=[], selected, guided=false, near=false;
  const t=key=>copy[key][languages.indexOf(lang)];
  const stopById=id=>stops.find(s=>s.id===id);
  const number=id=>String(1+stops.findIndex(s=>s.id===id)).padStart(2,'0');
  const count=()=>save.done.length+' / '+stops.length;
  const effect=name=>{ if(sound) audio?.play(name); };
  function store() {
    if(pose) save.pose={x:pose.x,z:pose.z,yaw:pose.yaw};
    try {localStorage.setItem(storageKey,JSON.stringify({...save,lang}));}
    catch {persist=false;}
  }

  const icons={
    map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3z M9 2v17M15 5v17',
    pause:'M8 5v14M16 5v14',
    arrow:'M12 2 3 21l9-5 9 5z',
    close:'M5 5l14 14M19 5 5 19',
    right:'M5 12h14m-7-7 7 7-7 7',
    check:'M4 12l5 5L20 6',
    star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
    music:'M9 18V4l12-2v14M9 8l12-2M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    palace:'M2 8l10-6 10 6H2zM5 11v7m5-7v7m4-7v7m5-7v7M2 21h20',
    leaf:'M3 21l13-13M5 19C-2 4 12 6 21 2c0 14-2 21-16 17Z',
    church:'M12 2v6m-3-4h6M5 13l7-5 7 5v8H5zM10 21v-4a2 2 0 0 1 4 0v4',
    train:'M5 5q0-3 3-3h8q3 0 3 3v11l-2 2H7l-2-2zM5 11h14M12 2v9M8 15h.5m7 0h.5M8 18l-3 4m11-4 3 4'
  };
  const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[name]+'"/></svg>';
  const link=(url,label)=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+label+'</a>';
  const attribution=()=>'<small class="gv-attrib">'+link('https://www.openstreetmap.org/copyright','© OpenStreetMap contributors · ODbL')+' · '+t('adapted')+': '+link('https://geoportal.navarra.es/es/inspire','Gobierno de Navarra · SITNA')+' ('+link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')+')</small>';
  const button=(action,label,style='')=>'<button type="button" class="gv-btn '+style+'" data-action="'+action+'">'+label+'</button>';
  const label=(id,s)=>{$(id).title=s;$(id).setAttribute('aria-label',s);};

  function menu() {
    document.documentElement.lang=lang;
    $('language').value=lang;
    $('language').setAttribute('aria-label', t('language'));
    $('langLabel').textContent=['Español','English','Français','Deutsch'][languages.indexOf(lang)];
    $('country').textContent=t('country').toLocaleUpperCase(lang);
    $('subtitle').textContent=t('subtitle');
    for(const key of ['map','help','credits']) $(key+'Label').textContent=t(key);
    $('playLabel').textContent=t(save.target && (save.pose||save.done.length) ? 'resume'
      : save.done.length ? 'restart' : 'play');
    label('fullscreen',t(document.fullscreenElement?'exit':'full'));
    label('sound',t(sound?'mute':'sound'));
    $('sound').setAttribute('aria-pressed',String(sound));
  }
  $('language').onchange=e=>{lang=e.target.value;store();menu();};
  $('fullscreen').hidden=!document.documentElement.requestFullscreen;
  $('fullscreen').onclick=async()=>{
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { /* a denial is not permanent; menu() resyncs on fullscreenchange */ }
  };
  document.addEventListener('fullscreenchange',menu);
  function toggleSound() {
    sound=!sound;
    audio?.set(sound);
    effect('click');
    menu();
  }
  $('sound').onclick=toggleSound;
  // A finished run keeps its progress: Play must offer the confirm panel, not wipe it.
  const replay=()=>{ if(!save.target){ save.done.length?show('confirm'):reset(); } else start(); };
  $('play').onclick=replay;
  $('help').onclick=()=>show('help');
  $('credits').onclick=()=>show('credits');
  $('map').onclick=()=>show('map');
  menu();

  game.innerHTML = `
    <canvas id="gvView"></canvas>
    <div class="gv-objective">
      <div class="gv-kicker"><span id="gvIcon"></span><span id="gvGoal"></span>
        <span id="gvProgress"></span></div>
      <h2 id="gvName"></h2><div id="gvClue"></div>
      <div id="gvMeter"></div>
    </div>
    <div class="gv-tools">
      <button id="gvMap">${icon('map')}</button>
      <button id="gvPause">${icon('pause')}</button>
    </div>
    <button id="gvMini"><canvas id="gvRadar"></canvas><span>M</span></button>
    <div id="gvGuideWrap">
      <button id="gvGuide">
        <span id="gvArrow">${icon('arrow')}</span><span id="gvDist"></span>
        <span id="gvAuto"></span>
      </button>
      <button class="gv-btn primary" id="gvInspect" hidden><kbd>E</kbd><span></span></button>
    </div>
    <div id="gvTips"></div>
    <div id="gvStick"><span></span></div>
    `;
  const keys=new Set();
  let drag=null, joystick=null, turn=0, forward=0, right=0;
  let previous=0,lastStore=0, lastRadar=0, frameId, stuck=0, walked=0;
  const movementKeys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowRight','ArrowLeft'];
  const controls=()=>`<kbd>WASD</kbd> ${t('move')} <kbd>← →</kbd> ${t('turn')} <kbd>Shift</kbd> ${t('run')} <kbd>M</kbd> ${t('map')}`;

  function setGuide(on) {
    guided=on; stuck=0;
    $('gvGuide').setAttribute('aria-pressed',String(on));
    $('gvAuto').textContent=t(on?'stop':'guide');
    label('gvGuide',t(on?'stop':'guide')+' (F)');
  }
  function resetStick(){
    joystick=null;forward=right=0;
    $('gvStick').firstElementChild.style.transform='';
  }
  function clearInput(){
    keys.clear(); drag=null; turn=0; resetStick(); setGuide(false);
  }
  $('gvStick').onpointerdown=e=>{
    joystick=e.pointerId;
    e.currentTarget.setPointerCapture(joystick);
    setGuide(false);
    moveStick(e);
  };
  function moveStick(e){
    if(e.pointerId!==joystick) return;
    const b=$('gvStick').getBoundingClientRect(), r=b.width*.34;
    const dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2;
    const size=Math.max(r,Math.hypot(dx,dy));
    forward=-dy/size;right=dx/size;
    $('gvStick').firstElementChild.style.transform='translate('+right*r+'px,'+(-forward*r)+'px)';
  }
  $('gvStick').onpointermove=moveStick;
  $('gvStick').onlostpointercapture=resetStick;
  function camera(canvas) {
    canvas.onpointerdown=e=>{
      setGuide(false);drag={id:e.pointerId,x:e.clientX};
      canvas.setPointerCapture(drag.id);
    };
    canvas.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return;
      turn+=(e.clientX-drag.x)*(e.pointerType==='touch'?.009:.006);
      drag.x=e.clientX;
    };
    canvas.onlostpointercapture=()=>{drag=null;};
  }
  $('gvGuide').onclick=()=>{
    if(near) return;
    if(!guided) refreshRoute();
    setGuide(!guided);
  };
  $('gvInspect').onclick=()=>{if(near) show('quiz',selected);};
  $('gvMini').onclick=$('gvMap').onclick=()=>show('map');
  $('gvPause').onclick=()=>show('pause');

  function refreshRoute(){
    path=save.target?nav.route(map,[pose.x,pose.z],map.pois[save.target]):[];
    if(!path.length && save.target) path=[[pose.x,pose.z],map.pois[save.target]];
  }
  function objective(){
    selected=stopById(save.target);
    if(!selected) return;
    clearInput();
    refreshRoute();
    $('gvGoal').textContent=t('objective');
    $('gvProgress').textContent=t('goal')+' '+count();
    $('gvIcon').innerHTML=icon(selected.icon);
    $('gvName').textContent=selected.name;
    $('gvClue').textContent=selected[lang].clue;
    $('gvMeter').innerHTML=stops.map(s=>'<i class="'+(save.done.includes(s.id)?'cleared':s.id===save.target?'active':'')+'"></i>').join('');
    $('gvInspect').lastElementChild.textContent=t('inspect');
    $('gvTips').innerHTML=controls();
    label('gvMini',t('map')+' (M)');
    label('gvPause',t('pause')+' (Esc)');
    label('gvMap',t('map')+' (M)');
    label('gvView',t('move'));
    near=null;
    status();
  }
  function status(){
    const goal=map.pois[save.target];
    const reached=nearby(pose,goal);
    if(near!==reached){
      if(reached) {effect('found');setGuide(false);}
      near=reached;
      $('gvGuide').hidden=near;
      $('gvInspect').hidden=!near;
    }
    if(near) return;
    $('gvArrow').style.transform='rotate('+steering(pose,path,goal)+'rad)';
    const metres=Math.ceil(distance(pose,goal))+' m';
    if($('gvDist').textContent!==metres) $('gvDist').textContent=metres;
  }
  function reset(){
    save=restore(null,stops);pose=null;
    store();start();
  }
  function start(){
    effect('start');
    running=true;
    home.hidden=true;game.hidden=false;
    pose=save.pose||nav.spawn(map);
    if(!world&&!worldFailed) {
      try {
        world=window.createWorld($('gvView'),map,pose);
      } catch(error) {
        worldFailed=true;
        console.warn('3D unavailable; switching to map mode.',error);
        $('gvView').replaceWith($('gvView').cloneNode());
      }
      camera($('gvView'));
    } else {
      world.resize();
      world.teleport(pose);
    }
    objective();
    close();
    // Enter the scene with focus on a control instead of dropping it on body.
    if(document.activeElement===document.body) $('gvPause').focus({preventScroll:true});
  }
  function goHome(){
    running=false;
    cancelAnimationFrame(frameId);
    game.hidden=true;home.hidden=false;
    clearInput();store();menu();close();
    $('play').focus({preventScroll:true});
  }
  const key=k=>Number(keys.has(k));
  function readInput(dt) {
    if(guided) {
      const [x,z]=nextWaypoint(pose,path,map.pois[save.target]);
      const angle=Math.atan2(x-pose.x,pose.z-z)-pose.yaw;
      const delta=Math.atan2(Math.sin(angle),Math.cos(angle));
      const step=Math.max(-5*dt,Math.min(5*dt,delta));
      return {turn:step,right:0,forward:Math.abs(delta-step)<.04?1:0,sprint:true};
    }
    const input={
      forward:forward+key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown'),
      right:right+key('KeyD')-key('KeyA'),
      turn:turn+2.45*dt*(key('ArrowRight')-key('ArrowLeft')-key('KeyQ')),
      sprint:keys.has('ShiftLeft')||keys.has('ShiftRight')||Math.hypot(forward,right)>.87
    };
    turn=0;
    return input;
  }
  function tick(now){
    if(!running||modal||!save.target) return;
    const dt=Math.max(.001,Math.min(.04,(now-previous)/1000||.016));
    previous=now;
    const input=readInput(dt);
    const prev=[pose.x,pose.z];
    if(world){
      world.update(dt,input,map.pois[save.target],path);
      pose=world.pose();
      world.render();
    } else {
      pose=nav.move(map,pose,dt,input);
      nav.draw($('gvView'),map,pose,save.target,save.done,path,'play');
    }
    const moved=distance(pose,prev);
    if(moved>.0005){
      walked+=moved;
      if(walked>=(input.sprint?2.05:1.55)){walked=0;effect('step');}
    }
    if(guided) {
      if(path.length>2&&distance(pose,path[1])<.3) path.shift();
      stuck=input.forward && distance(pose,prev)<dt*.25?stuck+dt:0;
      if(stuck>.55){refreshRoute();setGuide(false);}
    } else if(distance(pose,path[0])>2.6 || (path.length>2 && distance(pose,path[1])<.8)) refreshRoute();
    status();
    if(now-lastRadar>65||!lastRadar) {
      nav.draw($('gvRadar'),map,pose,save.target,save.done,path,'mini');
      lastRadar=now;
    }
    if(now-lastStore>3000){store();lastStore=now;}
    frameId=requestAnimationFrame(tick);
  }

  function close(){
    modal='';
    game.inert=home.inert=false;
    overlay.hidden=true;
    overlay.innerHTML='';
    if(focusBefore?.isConnected && !focusBefore.closest('[hidden]')) focusBefore.focus({preventScroll:true});
    focusBefore=null;
    if(running && save.target) {
      previous=performance.now();lastRadar=0;
      cancelAnimationFrame(frameId);
      frameId=requestAnimationFrame(tick);
    }
  }

  function mapPanel(){
    const list=stops.map(s=>{
      const done=save.done.includes(s.id);
      const active=save.target===s.id;
      return `<button data-point="${s.id}" class="${done?'cleared':active?'active':''}">
        <span>${number(s.id)}</span>${s.name}
        ${done?icon('check'):active?icon('arrow'):''}</button>`;
    }).join('');
    return `<p>${t('choose')}</p><div class="gv-chart">
      <div id="gvBoard"><canvas id="gvFull"></canvas><div id="gvPoints"></div></div>
      <div id="gvIndex">${list}</div>
      </div>${attribution()}`;
  }
  function drawMap(){
    const start=pose||nav.spawn(map);
    const trail=save.target?nav.route(map,[start.x,start.z],map.pois[save.target]):[];
    const markers=nav.draw($('gvFull'),map,start,save.target,save.done,trail,'full');
    $('gvPoints').innerHTML=Object.entries(markers).map(([id,[x,y]])=>
      `<button data-point="${id}" aria-label="${stopById(id).name}" title="${stopById(id).name}" style="left:${x}px;top:${y}px"></button>`).join('');
  }

  let returnTo='';
  function show(type,s) {
    if(!modal) focusBefore=document.activeElement;
    returnTo=returnOrigin(modal,type,returnTo);
    cancelAnimationFrame(frameId);
    clearInput();
    if(running) store();
    modal=type;
    home.inert=game.inert=true;
    overlay.hidden=false;
    let title=t(type),badge='Villafranca · '+t('subtitle'),body='';
    const story=s?.[lang];
    switch(type){
      case 'map':
        badge=t('goal')+' · '+count();
        body=mapPanel();
        break;
      case 'pause':
        badge=count()+' · '+t(persist?'saved':'temporary');
        body='<div class="gv-stack">'+button('resume',t('resume')+icon('right'),'primary')+
          button('map',t('map'))+button('help',t('help'))+button('sound',t(sound?'mute':'sound'))+
          button('position',t('position'))+button('home',t('home'))+button('confirm',t('restart'),'danger')+'</div>';
        break;
      case 'confirm':
        title=t('restart');
        body='<p>'+t('confirm')+'</p><div class="gv-stack">'+button('cancel',t('cancel'),'primary')+button('reset',title,'danger')+'</div>';
        break;
      case 'help':
        body=`<p>${t('how')}</p>
          <div class="gv-keys">${controls()}
          <kbd>E</kbd> ${t('inspect')} <kbd>F</kbd> ${t('guide')} <kbd>Esc</kbd> ${t('pause')}</div>
          <p class="gv-touch">${t('touch')}</p><p>${t('tip')}</p>
          ${button('resume',t(running||save.pose&&save.target?'resume':save.done.length?'restart':'play')+icon('right'),'primary')}`;
        break;
      case 'credits':
        body=`<p>${t('caveat')}</p>
          <p>${link('https://www.villafranca.es/conoce-villafranca/monumentos/','Ayuntamiento de Villafranca')} ·
          ${link('https://www.vivevillafranca.es/','Vive Villafranca')} ·
          ${link('https://www.navarchivo.com/eu/villafranca','Navarchivo')}</p>
          ${attribution()}
          <small>${link('vendor/three.LICENSE','Three.js')} ·
          ${link('assets/OFL-anton.txt','Anton')} · ${link('assets/OFL-barlow.txt','Barlow Condensed')} ·
          ${link('assets/OFL-dafoe.txt','Mr Dafoe')}</small>
          <small>${link('assets/tour/LICENSE-nathan.txt','Nathan Animated 003 · Renderpeople')} (CC BY 4.0) ·
          ${link('assets/tour/LICENSE-hiking-pack.txt','Grey hiking backpack · Scenario')} (CC BY 4.0) ·
          ${link('https://polyhaven.com/license','Poly Haven textures & sky')} (CC0)</small>`;
        break;
      case 'quiz':
        title=s.name;badge=icon(s.icon)+t('challenge')+' '+number(s.id);
        body=`<p>${story.story}</p><h3>${story.question}</h3>
          <div class="gv-stack">${story.answers.map((choice,i)=>
            button('choice'+i,'<span>'+String.fromCharCode(65+i)+'</span>'+choice,'choice')).join('')}</div>
          <div id="gvFeedback" role="status"></div>`;
        break;
      case 'solved':
      case 'visited':
        badge=icon('check')+t(type)+' · '+count();
        title=s.name;
        body=(type==='visited'?'<p>'+story.story+'</p>':'')+
          '<p class="gv-fact">'+story.fact+'</p><p class="gv-source">'+link(s.source,t('info')+' ↗')+'</p>'+
          (type==='visited'?button('map',t('map'),'primary'):button('next',t(save.target?'next':'finish')+icon('right'),'primary'));
        break;
      case 'finish':
        badge=icon('star')+count();
        body='<p>'+t('result')+'</p><div class="gv-stack">'+button('map',t('map'),'primary')+
          button('home',t('home'))+button('confirm',t('restart'))+'</div>';
        break;
    }
    overlay.innerHTML=`<section role="dialog" aria-modal="true" aria-labelledby="gvHeading" tabindex="-1" class="gv-panel gv-${type}">
      <button class="gv-close" data-action="close" aria-label="${t('close')}">${icon('close')}</button>
      <div class="gv-kicker">${badge}</div><h2 id="gvHeading">${title}</h2>${body}</section>`;
    if(type==='map') drawMap();
    overlay.firstElementChild.focus({preventScroll:true});
    overlay.firstElementChild.scrollTop=0;
  }
  function next(){
    if(!save.target) {effect('finish');show('finish');}
    else {objective();close();}
  }
  function back(){
    if(modal==='solved') return next();
    if(modal==='finish') return goHome();
    if(modal==='visited') return show('map');
    if(modal==='map' && returnTo) return show(returnTo);
    if(modal==='help' && running) return show('pause');
    if(modal==='confirm') return show(save.target?'pause':'finish');
    close();
  }
  function choosePoint(id){
    const stop=stopById(id);
    if(save.done.includes(id)) return show('visited',stop);
    save.target=id;
    store();
    if(running){objective();close();}
    else start();
  }
  function respond(index,buttonEl){
    if(!answer(save,stops,index)){
      effect('wrong');
      buttonEl.classList.add('miss');
      buttonEl.disabled=true;
      $('gvFeedback').textContent=t('wrong');
      return;
    }
    effect('correct');store();show('solved',selected);
  }
  overlay.onclick=e=>{
    const b=e.target.closest('button');
    if(!b){ if(e.target===overlay) back();return; }
    if(b.dataset.point) return choosePoint(b.dataset.point);
    const action=b.dataset.action;
    if(action.startsWith('choice')) return respond(Number(action.at(-1)),b);
    if(action!=='sound') effect('click');
    switch(action){
      case 'close':case 'cancel':back();break;
      case 'sound':toggleSound();show('pause');break;
      case 'resume':if(running) close(); else replay(); break;
      case 'map':case 'help':case 'confirm':show(action);break;
      case 'home':goHome();break;
      case 'next':next();break;
      case 'reset':reset();break;
      case 'position':
        pose=nav.spawn(map);world?.teleport(pose);store();objective();close();break;
    }
  };
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey) return;
    if(modal) {
      if(e.key==='Escape' || (e.code==='KeyM' && modal==='map')) {
        e.preventDefault();if(!e.repeat)back();
      } else if(modal==='quiz' && ['1','2','3'].includes(e.key) && !e.repeat) {
        overlay.querySelectorAll('.choice')[Number(e.key)-1]?.click();
      } else if(e.key==='Tab'){
        const els=overlay.querySelectorAll('button:not([disabled]),a');
        if(e.shiftKey && (document.activeElement===els[0]||document.activeElement===overlay.firstElementChild)){
          e.preventDefault();els[els.length-1].focus();
        } else if(!e.shiftKey && document.activeElement===els[els.length-1]) {
          e.preventDefault();els[0].focus();
        }
      }
      return;
    }
    if(!running) return;
    if(movementKeys.includes(e.code)||e.code==='KeyQ'||e.key==='Shift'){
      if(e.key!=='Shift') e.preventDefault();
      if(guided) setGuide(false);
      keys.add(e.code);
      return;
    }
    if(e.repeat) return;
    if(e.code==='KeyM') show('map');
    if(e.code==='KeyF') $('gvGuide').click();
    if(e.key==='Escape') show('pause');
    if(near && (e.code==='KeyE'||(e.key==='Enter'&&document.activeElement.tagName!=='BUTTON'))){
      e.preventDefault();show('quiz',selected);
    }
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',()=>{clearInput();if(running)store();});
  window.addEventListener('pagehide',store);
  window.addEventListener('resize',()=>{
    if(running)world?.resize();
    if(modal==='map') drawMap();
  });
})();

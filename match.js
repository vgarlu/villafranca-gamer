// Breakwater · independent, fixed-step arena simulation + browser input/render bridge.
((root) => {
  'use strict';
  const {abs, atan2, cos, exp, hypot, min, max, PI, sin, sqrt} = Math;
  const step = 1/120, radius=.34;
  const clamp = (v,lo,hi)=>max(lo,min(hi,v));
  const approach = (from,to,amt)=>from+(to-from)*(1-exp(-amt));
  const wrap = a=>atan2(sin(a),cos(a));
  const distance = (a,b)=>hypot(a.x-b.x,a.z-b.z);
  const weapons = root.BW_WEAPONS = [
    {name:'VOLT',mag:30,damage:24,rate:10,reload:1.6,reserve:120},
    {name:'ECHO',mag:18,damage:40,rate:5,reload:1.8,reserve:90},
    {name:'NOVA',mag:45,damage:17,rate:15,reload:2,reserve:180}
  ];

  // Slab intersection. The same map geometry governs vision, movement and effects.
  function trace(map,x,y,z,dx,dy,dz,limit,pad=0) {
    const ix=1/(dx||1e-10),iy=1/(dy||1e-10),iz=1/(dz||1e-10);
    if(dy<0)limit=min(limit,-y*iy);
    for (const b of map.blocks) {
      const w=b.w*.5+pad,d=b.d*.5+pad;
      const ax=(b.x-w-x)*ix,bx=(b.x+w-x)*ix;
      const az=(b.z-d-z)*iz,bz=(b.z+d-z)*iz;
      const ay=-y*iy,by=(b.h-y)*iy;
      const enter=max(0,min(ax,bx),min(az,bz),min(ay,by));
      if(enter<limit && enter<=min(max(ax,bx),max(az,bz),max(ay,by)))limit=enter;
    }
    return limit;
  }

  // Precompute a clearance-aware graph once. A bot only requests a fresh route on a think tick.
  function navigation(map) {
    const [x0,z0,x1,z1]=map.bounds, cell=.8;
    const cols=Math.floor((x1-x0)/cell),rows=Math.floor((z1-z0)/cell);
    const nodes=Array(cols*rows).fill(null);
    const free=(a,b)=>trace(map,a.x,.25,a.z,b.x-a.x,0,b.z-a.z,1,radius+.008)>=1;
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const x=x0+(i+.5)*cell,z=z0+(j+.5)*cell,k=i+j*cols;
      if(map.blocks.some(b=>abs(b.x-x)<=b.w/2+radius+.03 && abs(b.z-z)<=b.d/2+radius+.03))continue;
      const n=nodes[k]={x,z,k,next:[]};
      for(const a of [i&&nodes[k-1],nodes[k-cols],i&&nodes[k-cols-1],i<cols-1&&nodes[k-cols+1]]){
        if(a&&free(n,a)){n.next.push(a);a.next.push(n);}
      }
    }
    function nearest(p) {
      const i=Math.floor((p.x-x0)/cell),j=Math.floor((p.z-z0)/cell);
      let best=Infinity,node;
      for(let z=j-2;z<=j+2;z++)for(let x=i-2;x<=i+2;x++){
        const n=nodes[x+z*cols];if(!n)continue;
        const d=distance(p,n);
        if(d<best){best=d;node=n;}
      }
      return node;
    }
    const parent=new Int32Array(nodes.length),queue=[];
    return function waypoint(p,goal){
      if(free(p,goal))return goal;
      const start=nearest(p),end=nearest(goal);
      if(!start||!end||start===end)return goal;
      queue.length=0;queue.push(start);parent.fill(-1);parent[start.k]=start.k;
      for(let i=0;i<queue.length&&parent[end.k]<0;i++){
        const n=queue[i];
        for(const next of n.next)if(parent[next.k]<0){
          parent[next.k]=n.k;queue.push(next);
        }
      }
      if(parent[end.k]<0)return start;
      let next=end;
      while(next!==start&&!free(p,next))next=nodes[parent[next.k]];
      return next;
    };
  }

  function simulation(map,notify=()=>{}) {
    const waypoint=navigation(map);
    const s={phase:'idle',players:[],locked:false}, keys=new Set();
    const [left,top,right,bottom]=map.bounds;
    let lag=0,seed=0,settings={},shotQueued=false;
    function random(){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    }
    function send(type,actor,extra={}){
      notify({type,actor,weapon:actor?.weapon,...extra},s);
    }
    function clear(){
      keys.clear();s.tab=false;shotQueued=false;
    }
    function place(p,first) {
      const points=map.spawns[p.team];
      let start=points[p.id%3];
      if(!first){
        let best=-Infinity;
        for(const candidate of points){
          const [x,z]=candidate;
          let safety=60;
          for(const q of s.players)if(p!==q&&q.hp>0){
            const d=hypot(q.x-x,q.z-z);
            if(q.team===p.team&&d<1.5)safety=-2;
            if(q.team!==p.team)safety=min(safety,d);
          }
          safety+=random()*3;
          if(safety>best){best=safety;start=candidate;}
        }
      }
      const gun=weapons[p.weapon];
      Object.assign(p,{
        x:start[0],y:0,z:start[1],yaw:start[2],pitch:0,eye:1.63,vx:0,vy:0,vz:0,
        speed:0,stride:0,grounded:true,crouch:0,sprint:0,ads:0,kick:0,
        hp:100,respawn:0,guard:first?0:1,ammo:gun.mag,reserve:gun.reserve,
        banks:weapons.map(w=>[w.mag,w.reserve]),cooldown:0,reload:0,swap:0,
        ai:{next:random()*.12,move:null,target:null,react:0,strife:1,change:0,pace:0,burst:0,rest:0}
      });
      if(!first)send('spawn',p);
    }
    function begin(){
      clear();
      Object.assign(s,{phase:'playing',round:s.round+1,roundTime:0,remaining:90,
        overtime:false,winner:null,score:[0,0]});
      for(const p of s.players)place(p,true);
      send('start',s.player);
    }
    function start(options={}){
      lag=0;
      settings={difficulty:1,weapon:0,bots:true,...options};
      seed=options.seed??(Math.random()*4294967296>>>0);
      const names=['YOU','IRIS','SOL','CERO','NIX','ROCA'];
      s.players=names.map((name,id)=>({name,id,team:id<3?0:1,kills:0,deaths:0,
        weapon:id===0?clamp(settings.weapon|0,0,2):id%3}));
      Object.assign(s,{player:s.players[0],time:0,round:0,wins:[0,0]});
      begin();
    }
    function finish(side) {
      clear();
      s.winner=side;s.wins[side]++;
      s.phase=s.wins[side]===2?'finished':'round';
      s.roundTime=s.phase==='round'?3.8:0;
      send(s.phase,s.player,{winner:side});
    }
    function pause(){
      if(s.phase!=='playing')return;
      clear();s.phase='paused';send('pause',s.player);
    }
    function resume(){
      if(s.phase!=='paused')return;
      clear();s.phase='playing';send('resume',s.player);
    }
    function stop(){s.phase='idle';clear();}
    function select(p,id){
      if(p.weapon===id || !weapons[id])return;
      p.banks[p.weapon]=[p.ammo,p.reserve];
      p.weapon=id;[p.ammo,p.reserve]=p.banks[id];
      p.reload=0;p.swap=.36;
      send('switch',p);
    }
    function reload(p){
      const w=weapons[p.weapon];
      if(p.swap || p.reload || p.ammo===w.mag || !p.reserve)return;
      p.reload=w.reload;
      send('reload',p);
    }
    function timers(p){
      p.cooldown=max(0,p.cooldown-step);
      p.guard=max(0,p.guard-step);
      p.swap=max(0,p.swap-step);
      p.kick*=exp(-15*step);
      if(p.reload>0){
        p.reload=max(0,p.reload-step);
        if(!p.reload){
          const n=min(weapons[p.weapon].mag-p.ammo,p.reserve);
          p.ammo+=n;p.reserve-=n;send('charged',p);
        }
      }
    }
    function action(code,down=true) {
      if(!down){keys.delete(code);if(code==='Tab')s.tab=false;return;}
      if(s.phase!=='playing'||keys.has(code))return;
      keys.add(code);
      if(code==='Tab')s.tab=true;
      const p=s.player;
      if(!p.hp)return;
      if(code==='Mouse0'||code==='KeyF')shotQueued=true;
      if(code==='KeyR')reload(p);
      if(code==='Space'&&p.grounded){
        p.vy=6.3;p.grounded=false;send('jump',p);
      }
      if(/^Digit[123]$/.test(code))select(p,Number(code[5])-1);
      if(code==='Next'||code==='Prev')select(p,(p.weapon+(code==='Next'?1:2))%3);
    }
    function rotate(dx,dy) {
      const p=s.player;
      if(s.phase!=='playing'||!p.hp)return;
      p.yaw=wrap(p.yaw+dx);
      p.pitch=clamp(p.pitch-dy,-1.33,1.33);
    }

    function move(p,vx,vz,crouch,sprint,aim){
      p.ads=approach(p.ads,aim?1:0,step*19);
      p.sprint=approach(p.sprint,sprint?1:0,step*12);
      p.crouch=approach(p.crouch,crouch?1:0,step*14);
      p.eye=1.63-.58*p.crouch;
      const accel=step*(p.grounded?22:6);
      p.vx=approach(p.vx,vx,accel);p.vz=approach(p.vz,vz,accel);
      // Sweep X and Z separately to slide along walls. All cover is taller than the jump.
      let x=clamp(p.x+p.vx*step,left+radius,right-radius);
      for(const b of map.blocks){
        const w=radius+b.w/2,d=radius+b.d/2;
        if(abs(x-b.x)<w&&abs(p.z-b.z)<d-1e-6)x=b.x+(p.x<b.x?-w:w);
      }
      let z=clamp(p.z+p.vz*step,top+radius,bottom-radius);
      for(const b of map.blocks){
        const w=radius+b.w/2,d=radius+b.d/2;
        if(abs(z-b.z)<d&&abs(x-b.x)<w-1e-6)z=b.z+(p.z<b.z?-d:d);
      }
      p.speed=hypot(x-p.x,z-p.z)/step;
      p.x=x;p.z=z;
      if(!p.grounded){
        p.vy-=21*step;p.y+=p.vy*step;
        if(p.y<=0){p.y=p.vy=0;p.grounded=true;send('land',p);}
      } else {
        const old=p.stride;
        p.stride+=step*p.speed*(2.48-.52*p.sprint+.45*p.crouch);
        if(Math.floor(old/PI)!==Math.floor(p.stride/PI))send('step',p);
      }
    }

    function shoot(p,dx,dy,dz) {
      if(p.cooldown>1e-6||p.reload>0||p.swap>0)return false;
      if(!p.ammo){
        if(p.reserve)reload(p);
        else {
          const index=p.banks.findIndex(([a,b],i)=>i!==p.weapon&&(a||b));
          if(index>=0)select(p,index);
          else {
            // Prevent a clock stalemate when every tagger in the match is empty.
            p.reserve=weapons[p.weapon].mag;reload(p);
          }
        }
        return false;
      }
      const config=weapons[p.weapon],y=p.y+p.eye;
      p.ammo--;p.cooldown=1/config.rate;
      p.kick=min(1,p.kick+[.45,.86,.28][p.weapon]);p.guard=0;
      let end=trace(map,p.x,y,p.z,dx,dy,dz,75);
      let target=null;
      // Intersect upright avatar volumes, bounded by the nearest opaque surface.
      for(const q of s.players){
        if(q.team===p.team||!q.hp||q.guard>0)continue;
        const x=q.x-p.x,z=q.z-p.z,horizontal=dx*dx+dz*dz;
        const centre=(x*dx+z*dz)/horizontal;
        const radial2=(x-dx*centre)**2+(z-dz*centre)**2;
        const r=.43;
        if(radial2>r*r)continue;
        const margin=sqrt((r*r-radial2)/horizontal);
        const ya=(q.y-y)/(dy||1e-9),yb=(q.y+q.eye+.22-y)/(dy||1e-9);
        const hit=max(0,centre-margin,min(ya,yb));
        if(hit<=min(centre+margin,max(ya,yb))&&hit<end){
          target=q;end=hit;
        }
      }
      const point=[p.x+dx*end,y+dy*end,p.z+dz*end];
      send('shot',p,{target,point});
      if(!target)return;
      target.hp=max(0,target.hp-config.damage);
      send('hurt',p,{target,point,damage:config.damage});
      if(target.hp===0){
        target.respawn=2.65;target.deaths++;target.reload=0;
        target.ads=0;target.sprint=0;target.speed=0;target.swap=0;
        p.kills++;s.score[p.team]++;
        send('kill',p,{target,point});
        if(s.score[p.team]>=12||s.overtime)finish(p.team);
      }
      return true;
    }

    function controls(p) {
      const held=code=>Number(keys.has(code));
      const f=held('KeyW')-held('KeyS'),r=held('KeyD')-held('KeyA');
      const low=held('KeyC')||held('ControlLeft');
      const aim=held('Mouse2')&&!p.reload&&!p.swap;
      const sprint=!aim&&!low&&!held('Mouse0')&&(held('ShiftLeft')||held('ShiftRight'))&&f>0;
      const speed=(low?2.05:sprint?7.2:aim?2.9:4.7)/max(1,hypot(f,r));
      const turn=step*(aim?.92:2.25);
      rotate(turn*(held('ArrowRight')-held('ArrowLeft')),turn*.72*(held('ArrowDown')-held('ArrowUp')));
      const sn=sin(p.yaw),cs=cos(p.yaw);
      move(p,(sn*f+cs*r)*speed,(sn*r-cs*f)*speed,low,sprint,aim);
      // A queued semi-auto click survives cooldown/reload/swap and fires on the
      // first tick that can actually discharge a round. Held fire keeps the
      // old drop-on-cooldown behaviour, so an automatic never fires after release.
      if(shotQueued)shotQueued=!shoot(p,sn*cos(p.pitch),sin(p.pitch),-cs*cos(p.pitch));
      else if(held('Mouse0')||held('KeyF'))shoot(p,sn*cos(p.pitch),sin(p.pitch),-cs*cos(p.pitch));
    }

    function visible(p,q) {
      const y=p.y+p.eye;
      return trace(map,p.x,y,p.z,q.x-p.x,q.y+q.eye-.11-y,q.z-p.z,1)>=1;
    }

    function think(p) {
      const a=p.ai,level=p.team===1?settings.difficulty:1;
      const now=s.time;
      a.next=now+.135+random()*.075;
      let enemy=null,nearest=null,best=Infinity,near=Infinity;
      for(const q of s.players){
        if(q.team===p.team||!q.hp)continue;
        const d=distance(p,q);
        if(d<near){near=d;nearest=q;}
        if(q.guard || d>35 || !visible(p,q))continue;
        const diff=abs(wrap(atan2(q.x-p.x,p.z-q.z)-p.yaw));
        if(diff>1.45&&q!==a.target&&d>7)continue;
        const rating=d*(q===a.target?.66:1);
        if(rating<best){enemy=q;best=rating;}
      }
      if(enemy!==a.target){
        a.react=now+.58+random()*.32-level*.13;
        a.target=enemy;a.burst=0;
      }
      if(now>=a.change){
        a.strife=random()<.5?-1:1;
        a.pace=random();
        a.change=now+.65+random()*.9;
      }
      if(!enemy&&nearest){
        // Each runner initially occupies a different corridor, then regroups.
        const lane=(p.id%3===1?-1:1)*(p.team===0?1:-1);
        const firstLane=s.remaining>84&&p.id%3!==0;
        const goal=firstLane?{x:21*lane,z:0}:nearest;
        a.move=waypoint(p,goal);
      } else a.move=null;
      if(!enemy && p.ammo<weapons[p.weapon].mag*.32)reload(p);
    }

    function bot(p) {
      const a=p.ai,now=s.time,level=p.team===1?settings.difficulty:1;
      if(now>=a.next || a.target&&!a.target.hp)think(p);
      const q=a.target||a.move;
      if(!q){move(p,0,0,0,0,0);return;}
      const dx=q.x-p.x,dz=q.z-p.z,d=max(.01,hypot(dx,dz));
      const y=a.target?q.y+q.eye-.21-(p.y+p.eye):0;
      const angle=atan2(dx,-dz),pitch=atan2(y,d);
      p.yaw=wrap(p.yaw+clamp(wrap(angle-p.yaw),-step*5,step*5));
      p.pitch=approach(p.pitch,pitch,step*10);
      const advance=a.target?(d>14?2.7:d<4?-1.7:.26):4.15;
      const strafe=a.target?(1+a.pace)*a.strife:0;
      let vx=(dx*advance-dz*strafe)/d,vz=(dz*advance+dx*strafe)/d;
      for(const other of s.players)if(other!==p&&other.hp>0){
        const space=distance(p,other);
        if(space<1.25){
          const force=3*(1.25-space)/max(.1,space);
          vx+=(p.x-other.x)*force;vz+=(p.z-other.z)*force;
        }
      }
      move(p,vx,vz,a.target&&a.pace<.16&&d>5,false,a.target);
      if(!a.target || now<a.react || now<a.rest || abs(wrap(angle-p.yaw))>.18 || p.cooldown>1e-6)return;
      if(!visible(p,q))return;
      if(!a.burst)a.burst=3+Math.floor(random()*4);
      const miss=(.97-.21*level)*(1+d/37);
      const x=dx+(random()*2-1)*miss,z=dz+(random()*2-1)*miss;
      const dy=y+(random()*2-1)*miss*.85;
      const len=hypot(x,dy,z)||1;
      shoot(p,x/len,dy/len,z/len);
      if(!--a.burst)a.rest=now+.5+random()*.55-.12*level;
    }

    function tick(){
      if(s.phase==='round'){
        s.roundTime=max(0,s.roundTime-step);
        if(!s.roundTime)begin();
        return;
      }
      if(s.phase!=='playing')return;
      s.time+=step;
      const prev=s.remaining;
      s.remaining=max(0,s.remaining-step);
      if(s.remaining<=1e-8){
        s.remaining=0;
        if(s.score[0]!==s.score[1]){finish(s.score[0]>s.score[1]?0:1);return;}
        if(!s.overtime){s.overtime=true;send('overtime',s.player);}
      } else if(s.remaining<=10 && Math.ceil(s.remaining)<Math.ceil(prev))send('tick',s.player);
      for(const p of s.players) {
        if(!p.hp){
          p.respawn-=step;
          if(p.respawn<=0)place(p,false);
          continue;
        }
        timers(p);
        if(p.id===0)controls(p);
        else if(settings.bots)bot(p);
        if(s.phase!=='playing')return;
      }
    }
    function advance(dt){
      lag+=dt;
      while(lag>=step-1e-10){lag-=step;tick();}
    }
    return {state:s,start,stop,pause,resume,advance,action,rotate,clear};
  }
  root.BW_SIM=simulation;

  // One canvas, renderer and set of listeners survive restarts. No work is
  // scheduled while a menu is visible; simulation and rendering run separately.
  root.createMatch=function createMatch(canvas,{hud=()=>{},event=()=>{}}={}) {
    const map=root.BW_MAP, arena=root.createArena(canvas);
    const audio=root.createMatchAudio?.(map);
    const options={sensitivity:1,sound:true,volume:.7,quality:'high'};
    const cleanup=[];
    let actors,frameId,previous=0,lastHud=-Infinity,generation=0,loading=false;
    let drag=null,kick=0,tilt=0,bob=0,drop=0;
    const ready=Promise.all([arena.ready,root.preloadActors?.()]).then(async()=>{
      actors=root.createActors(arena);
      await actors.ready;
    });
    // The parent can preload the map before clicking play and handle load errors at start().
    ready.catch(()=>{});
    const sim=simulation(map,dispatch);
    const s=sim.state;
    function dispatch(e,state) {
      if(e.type==='start'||(e.actor===s.player&&e.type==='spawn'))kick=tilt=bob=drop=0;
      if(e.type==='hurt'&&e.target===s.player)tilt=(Math.random()-.5)*.07;
      if(e.type==='land'&&e.actor===s.player)drop=-.075;
      actors?.event(e,state);
      audio?.event(e,state);
      event(e,state);
      if(e.type==='finished')unlock();
    }
    function settings(next={}){
      Object.assign(options,next);
      options.sensitivity=clamp(Number(options.sensitivity)||1,.08,5);
      options.quality=options.quality==='low'?'low':'high';
      audio?.settings(options);
      arena.setQuality?.(options.quality);
    }
    function lock(){
      if(!canvas.requestPointerLock||document.pointerLockElement===canvas)return;
      try{canvas.requestPointerLock()?.catch(()=>{});}catch{ /* Embedded browsers can forbid locking. */ }
    }
    function unlock(){
      drag=null;
      if(document.pointerLockElement===canvas)document.exitPointerLock?.();
      s.locked=false;
    }
    async function start(next={}){
      stop();
      const current=generation;
      loading=true;
      settings({weapon:0,difficulty:1,...next});
      audio?.start();
      lock();
      try {
        await ready;
        if(current!==generation)return;
        loading=false;
        arena.resize();
        sim.start(options);
        previous=0;lastHud=-Infinity;
        draw(0);
        hud(s);
        frameId=root.requestAnimationFrame(frame);
      } catch(error) {
        stop();throw error;
      }
    }
    function pause(){
      if(s.phase!=='playing')return;
      sim.pause();unlock();
      root.cancelAnimationFrame(frameId);
      audio?.pause();
      hud(s);
    }
    function resume(){
      if(s.phase!=='paused')return;
      audio?.start();
      lock();sim.resume();
      previous=0;lastHud=-Infinity;
      hud(s);
      frameId=root.requestAnimationFrame(frame);
    }
    function stop(){
      generation++;
      loading=false;root.cancelAnimationFrame(frameId);
      sim.stop();unlock();audio?.pause();
    }
    function draw(dt) {
      const p=s.player,camera=arena.camera;
      const gait=p.grounded?min(1,p.speed/4):0;
      bob=approach(bob,gait*(1-.73*p.ads)*(1-.65*p.crouch),dt*12);
      drop=approach(drop,p.hp?0:-.91,dt*(p.hp?12:3));
      const breathing=sin(s.time*2.35)*.004;
      const height=p.y+p.eye+drop+breathing+sin(p.stride*2)*bob*.024;
      const sway=sin(p.stride)*bob*.022;
      camera.position.set(p.x+sway*cos(p.yaw),height,p.z+sway*sin(p.yaw));
      kick=approach(kick,p.kick,dt*39);
      tilt*=exp(-9*dt);
      camera.rotation.set(p.pitch+kick*.015*(1-.55*p.ads),-p.yaw,
        tilt+sway*.22+(p.hp?0:drop*.25),'YXZ');
      const fov=72-p.ads*19+5*p.sprint;
      if(!Number.isFinite(camera.fov)||abs(fov-camera.fov)>.002){
        camera.fov=fov;camera.updateProjectionMatrix();
      }
      actors.update(dt,s);
      // The arena owns the post pipeline; the viewmodel is drawn as an overlay
      // into the same HDR target so both share the cinematic grade.
      arena.render(dt,s.time,()=>actors.render());
      audio?.update(s);
    }
    function frame(now){
      const dt=previous?clamp((now-previous)*.001,0,.1):1/120;
      previous=now;
      sim.advance(dt);
      draw(dt);
      if(now-lastHud>=33||s.phase!=='playing'){
        lastHud=now;
        hud(s);
      }
      if(s.phase==='playing'||s.phase==='round')frameId=root.requestAnimationFrame(frame);
      else if(s.phase==='finished')audio?.finish();
    }
    function look(dx,dy){
      if(!Number.isFinite(dx+dy)||!s.player)return;
      const factor=.0023*options.sensitivity*(1-.34*s.player.ads);
      sim.rotate(dx*factor,dy*factor);
    }
    function listen(host,type,fn,opts){
      host.addEventListener(type,fn,opts);
      cleanup.push(()=>host.removeEventListener(type,fn,opts));
    }
    const allowed=new Set(['KeyW','KeyA','KeyS','KeyD','KeyC','ControlLeft','KeyF','KeyR',
      'ShiftLeft','ShiftRight','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Space','Tab',
      'Digit1','Digit2','Digit3']);
    listen(root,'keydown',e=>{
      if(e.defaultPrevented||e.metaKey||e.altKey)return;
      // Tab must never move focus into the inert battle DOM during a round break.
      if(e.code==='Tab'&&(s.phase==='playing'||s.phase==='round')){
        e.preventDefault();
        if(s.phase==='playing'&&!e.repeat)sim.action('Tab');
        return;
      }
      if(s.phase!=='playing')return;
      if(e.code==='Escape'){e.preventDefault();pause();return;}
      if(!allowed.has(e.code))return;
      e.preventDefault();
      if(!e.repeat)sim.action(e.code);
    });
    listen(root,'keyup',e=>sim.action(e.code,false));
    listen(root,'blur',pause);
    listen(document,'visibilitychange',()=>{if(document.hidden)pause();});
    listen(document,'pointerlockchange',()=>{
      const was=s.locked;
      s.locked=document.pointerLockElement===canvas;
      if(s.locked&&!loading&&s.phase!=='playing'&&s.phase!=='round')unlock();
      if(was&&!s.locked)pause();
    });
    listen(canvas,'contextmenu',e=>e.preventDefault());
    listen(canvas,'pointerdown',e=>{
      if(s.phase!=='playing')return;
      e.preventDefault();
      if(!s.locked){
        drag={x:e.clientX,y:e.clientY,id:e.pointerId,touch:e.pointerType==='touch'};
        try{canvas.setPointerCapture?.(e.pointerId);}catch{}
      }
      if(e.pointerType!=='touch'){
        sim.action('Mouse'+e.button);
        if(!s.locked)lock();
      }
    });
    // Pointer lock re-targets movement to the document. Drag is the fallback
    // for touchscreens and embedded contexts that disallow pointer lock.
    listen(document,'mousemove',e=>{if(s.locked)look(e.movementX,e.movementY);});
    listen(root,'pointermove',e=>{
      if(!s.locked&&drag&&drag.id===e.pointerId){
        const k=drag.touch?2.2:1.5;
        look((e.clientX-drag.x)*k,(e.clientY-drag.y)*k);
        drag.x=e.clientX;drag.y=e.clientY;
      }
    });
    function release(e) {
      if(drag?.id===e.pointerId)drag=null;
      if(e.pointerType!=='touch')sim.action('Mouse'+e.button,false);
    }
    listen(root,'pointerup',release);
    listen(root,'pointercancel',release);
    // Some engines only forward compatibility events under pointer lock.
    listen(canvas,'mousedown',e=>{if(s.locked)sim.action('Mouse'+e.button);});
    listen(root,'mouseup',e=>sim.action('Mouse'+e.button,false));
    listen(canvas,'wheel',e=>{
      if(!e.deltaY||s.phase!=='playing')return;
      e.preventDefault();
      const code=e.deltaY>0?'Next':'Prev';
      sim.action(code);sim.action(code,false);
    },{passive:false});
    listen(root,'resize',()=>{
      if(s.phase!=='idle')arena.resize();
      if(actors&&['paused','finished'].includes(s.phase))draw(0);
    });
    function dispose(){
      stop();cleanup.forEach(fn=>fn());
      actors?.dispose();arena.dispose?.();audio?.dispose();
    }
    return {start,pause,resume,stop,settings,dispose,action:sim.action,look,state:s,ready};
  };
})(window);

// Original synthetic cues. No network, external audio, or activation until Start.
((root)=>{
  'use strict';
  root.createMatchAudio=function(map){
    let ctx,master,echo,noise,air,room,active=false,on=true,volume=.7,beatAt=0;
    // Local CC0 recorded shots (assets/audio/shots/README.md); synthesis stays as fallback.
    const sampleFiles={0:['volt_0.wav','volt_1.wav'],1:['echo_0.wav','echo_1.wav'],2:['nova_0.wav','nova_1.wav','nova_2.wav']};
    const samples={};
    function loadSample(name){
      return root.fetch('assets/audio/shots/'+name,{cache:'force-cache'})
        .then(res=>res.ok?res.arrayBuffer():null)
        .then(bytes=>bytes?ctx.decodeAudioData(bytes):null)
        .catch(()=>null);
    }
    function loadSamples(){
      if(!ctx||!ctx.decodeAudioData||!root.fetch)return;
      for(const weapon of Object.keys(sampleFiles)){
        Promise.all(sampleFiles[weapon].map(loadSample))
          .then(buffers=>{if(buffers.every(Boolean))samples[weapon]=buffers;})
          .catch(()=>{});
      }
    }
    const gain=(amount,dest)=>{
      const node=ctx.createGain();node.gain.value=amount;node.connect(dest);return node;
    };
    function mix(){
      if(master)master.gain.setTargetAtTime(active&&on?Math.min(1,Math.max(0,volume)):0,ctx.currentTime,.035);
    }
    function settings(o){
      if(o.sound!==undefined)on=o.sound;
      if(o.volume!==undefined)volume=o.volume;
      mix();
    }
    function start(){
      active=true;
      if(!on)return;
      const Context=root.AudioContext||root.webkitAudioContext;
      if(!Context)return;
      try{
        if(!ctx){
          ctx=new Context();
          master=gain(0,ctx.destination);
          echo=ctx.createDelay();echo.delayTime.value=.105;
          echo.connect(gain(.13,master));
          // Short procedural room tail; no sampled impulse response is shipped.
          if(ctx.createConvolver&&ctx.createBuffer){
            const len=Math.floor(ctx.sampleRate*1.7);
            room=ctx.createConvolver();
            const impulse=ctx.createBuffer(2,len,ctx.sampleRate);
            for(let ch=0;ch<2;ch++){
              const data=impulse.getChannelData(ch);
              for(let i=0;i<len;i++){
                const fade=Math.pow(1-i/len,2.7)*(i<180?i/180:1);
                data[i]=(Math.random()*2-1)*fade;
              }
            }
            room.buffer=impulse;room.connect(gain(.17,master));
          }
          noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
          const data=noise.getChannelData(0);
          for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
          const wind=ctx.createBufferSource();wind.buffer=noise;wind.loop=true;
          air=ctx.createBiquadFilter();air.type='lowpass';air.frequency.value=340;
          wind.connect(air);air.connect(gain(.055,master));wind.start();
          loadSamples();
        }
        ctx.resume()?.catch(()=>{});mix();
      }catch(e){console.warn('arena audio disabled:',e);on=false;}
    }
    function pause(){active=false;mix();try{ctx?.suspend?.();}catch{}}
    function finish(){
      active=false;
      if(master)master.gain.setTargetAtTime(0,ctx.currentTime+.62,.2);
    }
    function listener(s){
      if(!ctx||!ctx.listener||!s?.player)return;
      const l=ctx.listener,p=s.player,f=Math.cos(p.pitch||0);
      try{
        const fx=Math.sin(p.yaw)*f,fy=Math.sin(p.pitch||0),fz=-Math.cos(p.yaw)*f;
        const x=p.x,y=p.y+(p.eye||1.63),z=p.z;
        if(l.positionX){
          // Smoothed writes: raw .value= makes every HRTF panner click at 60 fps.
          const t=ctx.currentTime;
          l.positionX.setTargetAtTime(x,t,.02);l.positionY.setTargetAtTime(y,t,.02);l.positionZ.setTargetAtTime(z,t,.02);
          l.forwardX.setTargetAtTime(fx,t,.02);l.forwardY.setTargetAtTime(fy,t,.02);l.forwardZ.setTargetAtTime(fz,t,.02);
          l.upX.setTargetAtTime(0,t,.02);l.upY.setTargetAtTime(1,t,.02);l.upZ.setTargetAtTime(0,t,.02);
        }else if(l.setPosition){
          l.setPosition(x,y,z);l.setOrientation(fx,fy,fz,0,1,0);
        }
      }catch{}
    }
    function update(s){
      listener(s);
      if(active&&on&&air)air.frequency.setTargetAtTime(360+Math.sin(s.time*.4)*70+s.player.speed*18,ctx.currentTime,.2);
      // A faint double thump under low health, original synthesis and silent when muted.
      if(active&&on&&ctx&&master&&s.player&&s.player.hp>0&&s.player.hp<32&&ctx.currentTime>beatAt){
        beatAt=ctx.currentTime+(s.player.hp<16?.62:.86);
        for(const [freq,level,delay] of [[78,.075,0],[62,.05,.17]]){
          const t=ctx.currentTime+delay;
          const osc=ctx.createOscillator(),env=gain(level,master);
          osc.type='sine';
          osc.frequency.setValueAtTime(freq,t);
          osc.frequency.exponentialRampToValueAtTime(freq*.58,t+.2);
          env.gain.setValueAtTime(level,t);
          env.gain.exponentialRampToValueAtTime(.0001,t+.24);
          osc.connect(env);osc.start(t);osc.stop(t+.26);
        }
      }
    }
    function event(e,s){
      if(!master||!active||!on)return;
      const p=s.player,q=e.actor,own=q===p;
      const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);
      if(!own&&d>32&&e.type!=='kill')return;
      const local=e.type==='hurt'&&e.target===p;
      const dry=own||local;
      let tail=master,attenuated=dry?1:1/(1+d*.21);
      if(!dry){
        // Positional tail: HRTF panner when available, stereo pan fallback otherwise.
        let space=null;
        if(ctx.createPanner){
          space=ctx.createPanner();
          space.panningModel='HRTF';space.distanceModel='inverse';
          space.refDistance=2.2;space.maxDistance=80;space.rolloffFactor=.85;
          const x=q.x,y=(q.y||0)+(q.eye||1.55),z=q.z;
          if(space.positionX){space.positionX.value=x;space.positionY.value=y;space.positionZ.value=z;}
          else if(space.setPosition)space.setPosition(x,y,z);
          space.connect(master);
          attenuated*=.9;
        }else if(ctx.createStereoPanner){
          space=ctx.createStereoPanner();
          space.pan.value=Math.min(1,Math.max(-1,(dx*Math.cos(p.yaw)+dz*Math.sin(p.yaw))/Math.max(1,d)));
          space.connect(master);
        }
        if(space){
          if(ctx.createBiquadFilter){
            const distance=ctx.createBiquadFilter();
            distance.type='lowpass';if(distance.Q)distance.Q.value=.35;
            distance.frequency.value=Math.min(8500,Math.max(700,8500-d*220));
            distance.connect(space);tail=distance;
          }else tail=space;
        }
      }
      const out=gain(attenuated,tail);
      cues(out);
      function cues(bus){
        if(e.type==='shot'){out.connect(echo);if(room)out.connect(room);}
        function note(freq,end,level,duration,delay=0,type='sine'){
          const now=ctx.currentTime+delay;
          const env=gain(level,bus);
          env.gain.setValueAtTime(level,now);
          env.gain.exponentialRampToValueAtTime(.0001,now+duration);
          let source;
          if(type==='noise'){
            source=ctx.createBufferSource();source.buffer=noise;
            const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=freq;
            source.connect(filter);filter.connect(env);
          }else{
            source=ctx.createOscillator();source.type=type;
            source.frequency.setValueAtTime(freq,now);
            source.frequency.exponentialRampToValueAtTime(end,now+duration);
            source.connect(env);
          }
          source.start(now);source.stop(now+duration+.005);
        }
        const hiss=(hz,amt,dur,delay)=>note(hz,hz,amt,dur,delay,'noise');
        switch(e.type){
          case 'shot': {
            // Primary layer: the local CC0 recording for this emitter, pitch-jittered;
            // the synth below stays as fallback while samples are absent.
            const takes=samples[e.weapon];
            if(takes&&takes.length){
              const src=ctx.createBufferSource();
              src.buffer=takes[(Math.random()*takes.length)|0];
              if(src.playbackRate&&src.playbackRate.value!==undefined)src.playbackRate.value=1+(Math.random()-.5)*.07;
              src.connect(out);
              src.start(ctx.currentTime);
              if(src.stop)src.stop(ctx.currentTime+(src.buffer.duration||0)+.05);
              if(own)note(118,44,.07,.14);
              break;
            }
            // Three emitter profiles: light and crisp, heavy and short, rapid and bright.
            const profile=[{body:170,drop:58,low:820,air:6600,thump:.17},
              {body:112,drop:42,low:470,air:4700,thump:.23},
              {body:228,drop:76,low:1150,air:8000,thump:.13}][e.weapon]||{body:112,drop:42,low:470,air:4700,thump:.23};
            const rnd=1+(Math.random()-.5)*.06;
            note(profile.body*2.6*rnd,profile.drop*1.25,.105,.09,0,'triangle');
            note(profile.body*rnd,profile.drop,profile.thump,.16);
            hiss(profile.low,.32,.11);
            hiss(profile.air,.2,.042);
            hiss(profile.low*.62,.16,.3,.045);
            hiss(1800,.07,.2,.02);
            break;
          }
          case 'step':case 'land':case 'jump':{
            const dirt=map.ground?.(q.x,q.z)==='dirt';
            const gain=e.type==='land'?1.6:q.crouch>.5?.4:1;
            hiss(dirt?1500:840,.29*gain,.145);hiss(dirt?3000:4200,.07*gain,.08,.025);
            hiss(dirt?700:520,gain*.09,.2,.02);
            note((dirt?115:168)+Math.random()*22,54,.09*gain,.08);break;
          }
          case 'switch':
            hiss(4100,.12,.045);note(760,520,.046,.05,.04,'triangle');
            hiss(2700,.1,.06,.15);note(320,260,.04,.08,.17,'triangle');
            break;
          case 'reload': {
            hiss(3300,.12,.05);note(520,240,.042,.07,.03,'triangle');
            const span=root.BW_WEAPONS?.[e.weapon]?.reload||1.7;
            hiss(2500,.14,.06,span*.5);note(190,120,.048,.1,span*.5);
            hiss(3800,.12,.04,span*.82);note(620,390,.044,.06,span*.82,'triangle');
            break;
          }
          case 'charged':
            hiss(3600,.12,.05);note(720,430,.048,.07,.02,'triangle');
            break;
          case 'hurt':
            if(own){note(1420,1020,.08,.07);note(900,1380,.042,.09,.055,'triangle');}
            if(local){note(91,33,.23,.28);hiss(950,.24,.16);}
            break;
          case 'kill':if(own){note(880,880,.085,.12);note(1320,1320,.07,.16,.055);note(122,46,.11,.27);}break;
          case 'tick':note(850,840,.055,.1);break;
          case 'round':case 'finished':case 'start':case 'overtime':
            (e.winner===1?[392,330,262]:[330,494,659]).forEach((f,i)=>note(f,f,.095,.5,i*.12));
        }
      }
    }
    return {start,pause,finish,event,update,settings,dispose(){ctx?.close();}};
  };
})(window);

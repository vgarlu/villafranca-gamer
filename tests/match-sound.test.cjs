const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window={};
require('../sound.js');

test('pause suspends the context, the listener pose is smoothed and steps stay dry',()=>{
  let suspends=0,resumes=0,smoothed=0;
  const P=()=>({value:0,setValueAtTime(){},setTargetAtTime(){smoothed++;},exponentialRampToValueAtTime(){}});
  function node(){return {connect(){},start(){},stop(){},gain:P(),frequency:P(),delayTime:P(),pan:{value:0},type:''};}
  window.AudioContext=class{
    sampleRate=8000;currentTime=0;
    constructor(){
      this.listener={positionX:P(),positionY:P(),positionZ:P(),forwardX:P(),forwardY:P(),forwardZ:P(),upX:P(),upY:P(),upZ:P()};
    }
    createBuffer(ch,len){return {getChannelData(){return new Float32Array(len)}}}
    createBufferSource(){return {...node(),buffer:null}}
    createOscillator(){return node()}
    createDelay(){return node()}
    createBiquadFilter(){return node()}
    createGain(){return node()}
    createStereoPanner(){return node()}
    createPanner(){return node()}
    createConvolver(){return {buffer:null,connect(){}}}
    resume(){resumes++;return Promise.resolve()}
    suspend(){suspends++;return Promise.resolve()}
    close(){}
  };
  const sound=window.createMatchAudio({ground:()=>'stone'});
  sound.settings({sound:true,volume:.6});sound.start();
  const player={x:1,z:2,yaw:0,pitch:0,eye:1.63,id:0,speed:2,hp:100,crouch:0};
  const s={time:0,player};
  const before=smoothed;
  sound.update(s);
  assert.ok(smoothed-before>=9,'listener pose written with setTargetAtTime');
  sound.event({type:'step',actor:player},s);
  sound.pause();
  assert.equal(suspends,1,'pause suspends the context');
  sound.dispose();
});

test('Silent and unsupported devices never interrupt play',()=>{
  const sound=window.createMatchAudio({});
  sound.settings({sound:false});sound.start();
  sound.event({type:'shot'});sound.update({});sound.pause();sound.finish();sound.dispose();
});
test('Spatial cues and fades are bounded on activation and mute',()=>{
  let plays=0,lastpan=0;
  const param={value:0,setValueAtTime(){},setTargetAtTime(){},exponentialRampToValueAtTime(){}};
  function node(){
    const pan={set value(p){lastpan=p}};
    return {connect(){},start(){plays++;},stop(){},gain:param,frequency:param,delayTime:param,pan};
  }
  window.AudioContext=class{
    sampleRate=8000;currentTime=0;
    createBuffer(){return {getChannelData(){return new Float32Array(8000)}}}
    createBufferSource=node;createOscillator=node;createDelay=node;
    createBiquadFilter=node;createGain=node;createStereoPanner=node;
    resume(){} close(){}
  };
  const s={time:0,player:{x:0,z:0,yaw:0,id:0}};
  const e={type:'shot',actor:{x:3,z:0,id:1},weapon:1};
  const sound=window.createMatchAudio({});
  sound.settings({sound:true,volume:.6});sound.start();sound.event(e,s);
  assert.ok(lastpan>0&&lastpan<=1);
  assert.ok(plays>1);
  const before=plays;
  sound.settings({sound:false});sound.event(e,s);
  assert.equal(plays,before);
  sound.dispose();
});

test('Three emitter profiles layer cues and the low-health heartbeat honours mute',()=>{
  let plays=0;
  const param={value:0,setValueAtTime(){},setTargetAtTime(){},exponentialRampToValueAtTime(){}};
  function node(){
    return {connect(){},start(){plays++;},stop(){},gain:param,frequency:param,delayTime:param,pan:{value:0},type:''};
  }
  window.AudioContext=class{
    sampleRate=8000;currentTime=1;
    createBuffer(){return {getChannelData(){return new Float32Array(8000)}}}
    createBufferSource=node;createOscillator=node;createDelay=node;
    createBiquadFilter=node;createGain=node;createStereoPanner=node;
    resume(){} close(){}
  };
  const sound=window.createMatchAudio({ground:()=> 'stone'});
  const player={x:0,z:0,yaw:0,id:0,speed:0,hp:100,crouch:0};
  const s={time:0,player,players:[player]};
  sound.settings({sound:true,volume:.6});sound.start();
  const before=plays;
  for(const weapon of [0,1,2])sound.event({type:'shot',actor:player,weapon},s);
  assert.ok(plays-before>=18,'each emitter profile layers several nodes');
  const healthy=plays;
  sound.update(s);assert.equal(plays,healthy,'no heartbeat at full health');
  sound.update({...s,player:{...player,hp:20}});
  assert.ok(plays>healthy,'low health adds two heartbeat notes');
  const low=plays;
  sound.settings({sound:false});sound.update({...s,player:{...player,hp:10}});
  assert.equal(plays,low,'mute suppresses the heartbeat');
  sound.dispose();
});

test('Non-local cues use HRTF panning, a distance low-pass and a procedural room tail',()=>{
  const panners=[], lowpass=[], convolvers=[];
  const P=()=>({value:0,setValueAtTime(){},setTargetAtTime(){},exponentialRampToValueAtTime(){}});
  function node(){
    return {connect(){},start(){},stop(){},gain:P(),frequency:P(),delayTime:P(),pan:{value:0},type:'',
      positionX:P(),positionY:P(),positionZ:P(),Q:P()};
  }
  window.AudioContext=class{
    sampleRate=8000;currentTime=0;
    constructor(){
      this.listener={positionX:P(),positionY:P(),positionZ:P(),forwardX:P(),forwardY:P(),forwardZ:P(),upX:P(),upY:P(),upZ:P()};
    }
    createBuffer(ch,len){return {getChannelData(){return new Float32Array(len)}}}
    createBufferSource(){return {...node(),buffer:null}}
    createOscillator(){return node()}
    createDelay(){return node()}
    createBiquadFilter(){const n=node();if(n.type==='')lowpass.push(n);return n}
    createGain(){return node()}
    createStereoPanner(){return node()}
    createPanner(){const n=node();panners.push(n);return n}
    createConvolver(){const n={buffer:null,connect(){}};convolvers.push(n);return n}
    resume(){return Promise.resolve()}close(){}
  };
  const sound=window.createMatchAudio({ground:()=> 'stone'});
  sound.settings({sound:true,volume:.6});sound.start();
  assert.equal(convolvers.length,1);
  assert.ok(convolvers[0].buffer,'a generated impulse response is attached');
  const player={x:0,y:0,z:0,yaw:0,pitch:0,eye:1.63,id:0,speed:0,hp:100,crouch:0};
  const far={x:30,y:0,z:0,eye:1.63,id:3};
  const s={time:0,player,players:[player,far]};
  sound.event({type:'shot',actor:far,weapon:0},s);
  assert.equal(panners.length,1);
  assert.equal(panners[0].panningModel,'HRTF');
  assert.equal(panners[0].distanceModel,'inverse');
  const distance=lowpass.find(n=>n.Q.value===.35);
  assert.ok(distance,'distance filter created');
  assert.ok(distance.frequency.value<5000,'far sources are low-passed: '+distance.frequency.value);
  sound.event({type:'shot',actor:player,weapon:0},s);
  assert.equal(panners.length,1,'own shots stay centred');
  sound.update(s);
  assert.equal(s.player.x,0);
  assert.equal(s.player.pitch,0);
  sound.dispose();
});

test('Recorded CC0 shots play from local buffers and synthesis remains the fallback',async()=>{
  let bufferSources=0,plays=0,decoded=0;
  const P=()=>({value:0,setValueAtTime(){},setTargetAtTime(){},exponentialRampToValueAtTime(){}});
  function node(){
    return {connect(){},start(){plays++;},stop(){},gain:P(),frequency:P(),delayTime:P(),pan:{value:0},type:''};
  }
  window.fetch=async url=>{
    if(String(url).includes('assets/audio/shots/'))return {ok:true,arrayBuffer:()=>Promise.resolve(new ArrayBuffer(4))};
    return {ok:false,arrayBuffer:()=>Promise.resolve(new ArrayBuffer(0))};
  };
  window.AudioContext=class{
    sampleRate=8000;currentTime=0;
    createBuffer(){return {getChannelData(){return new Float32Array(8000)}}}
    decodeAudioData(){decoded++;return Promise.resolve({duration:.3,getChannelData(){return new Float32Array(8000)}})}
    createBufferSource(){bufferSources++;return {...node(),buffer:null}}
    createOscillator=node;createDelay=node;
    createBiquadFilter=node;createGain=node;createStereoPanner=node;
    resume(){} close(){}
  };
  const sound=window.createMatchAudio({});
  sound.settings({sound:true,volume:.6});sound.start();
  await new Promise(r=>setTimeout(r,0));
  assert.equal(decoded,7,'all recorded shots decoded: volt/echo/nova');
  const player={x:0,z:0,yaw:0,id:0};
  const s={time:0,player};
  const before=bufferSources;
  sound.event({type:'shot',actor:player,weapon:0},s);
  sound.event({type:'shot',actor:player,weapon:2},s);
  assert.equal(bufferSources,before+2,'each recorded shot plays one sample buffer');
  sound.dispose();
  // A device without decoding never loads samples and keeps the synth profiles.
  let synthPlays=0;
  function synthNode(){return {connect(){},start(){synthPlays++;},stop(){},gain:P(),frequency:P(),delayTime:P(),pan:{value:0},type:''};}
  window.AudioContext=class{
    sampleRate=8000;currentTime=1;
    createBuffer(){return {getChannelData(){return new Float32Array(8000)}}}
    createBufferSource=synthNode;createOscillator=synthNode;createDelay=synthNode;
    createBiquadFilter=synthNode;createGain=synthNode;createStereoPanner=synthNode;
    resume(){} close(){}
  };
  const fallback=window.createMatchAudio({});
  fallback.settings({sound:true,volume:.6});fallback.start();
  await new Promise(r=>setTimeout(r,0));
  const beforeSynth=synthPlays;
  fallback.event({type:'shot',actor:{x:0,z:0,yaw:0,id:0},weapon:1},s);
  assert.ok(synthPlays-beforeSynth>=5,'synth profiles still layer the shot');
  fallback.dispose();
  delete window.fetch;
});

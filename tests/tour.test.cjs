const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8');
test('tour stage and full map layers have absolute, viewport-filling dimensions',()=>{
  const css=read('game.css');
  for(const sel of ['#gvView','#gvFull','#gvRadar']){
    assert.match(css,new RegExp(sel+'[^{}]*\\{[^}]*width:\\s*100%[^}]*height:\\s*100%'));
  }
  assert.match(css,/#gvPoints button\s*\{[^}]*position:\s*absolute/);
  assert.match(css,/#gvStick\s*\{[^}]*touch-action:\s*none/);
});
test('tour cue playback is silent by default and only schedules music once',()=>{
  const calls=[];
  const param={setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}};
  class AudioContext {
    constructor(){this.currentTime=10;}
    createGain(){return {gain:param,connect(){}};}
    createOscillator(){return {frequency:param,connect(){},start(t){calls.push(t);},stop(){}};}
    resume(){return Promise.resolve();}
  }
  let timers=0;
  const browser={AudioContext,setInterval(){return ++timers;},clearInterval(){timers--;}};
  vm.runInNewContext(read('audio.js'),browser);
  const a=browser.VF_AUDIO;
  a.play('click');assert.equal(calls.length,0);
  a.set(true);a.set(true);assert.equal(timers,1);
  for(const cue of ['start','click','wrong','correct','finish','found']){
    const before=calls.length;a.play(cue);assert.ok(calls.length>before,cue);
  }
  assert.ok(calls.every(Number.isFinite));
  const before=calls.length;a.set(false);a.play('correct');assert.equal(calls.length,before);
  assert.equal(timers,0);
});
test('tour footsteps stay silent until sound is on and reuse one synthesised noise buffer',()=>{
  const made={sources:0,buffers:0};
  const param={setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){},set value(v){}};
  class AudioContext {
    constructor(){this.currentTime=0;this.sampleRate=8000;}
    createGain(){return {gain:param,connect(){}};}
    createOscillator(){return {frequency:param,type:'',connect(){},start(){},stop(){}};}
    createBuffer(ch,len){made.buffers++;return {getChannelData(){return new Float32Array(len);}};}
    createBufferSource(){return {buffer:null,connect(){},start(){made.sources++;},stop(){}};}
    createBiquadFilter(){return {type:'',frequency:param,connect(){}};}
    resume(){return Promise.resolve();}
  }
  let timers=0;
  const browser={AudioContext,setInterval(){return ++timers;},clearInterval(){timers--;}};
  vm.runInNewContext(read('audio.js'),browser);
  const a=browser.VF_AUDIO;
  a.play('step');assert.equal(made.sources,0);
  a.set(true);assert.equal(made.buffers,1,'ambient wind buffer');
  a.play('step');assert.equal(made.sources,2,'ambient wind plus one footstep');assert.equal(made.buffers,2);
  a.play('step');assert.equal(made.buffers,2);
  a.set(false);a.play('step');assert.equal(made.sources,3);
});

test('toggling the ambience never leaves looping wind sources behind',()=>{
  let sources=0,stopped=0;
  const param={setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){}};
  class AudioContext{
    constructor(){this.currentTime=0;this.sampleRate=8000;}
    createGain(){return {gain:param,connect(){}};}
    createOscillator(){return {frequency:param,type:'',connect(){},start(){},stop(){}};}
    createBuffer(ch,len){return {getChannelData(){return new Float32Array(len);}};}
    createBufferSource(){sources++;return {buffer:null,connect(){},start(){},stop(){stopped++;}};}
    createBiquadFilter(){return {type:'',frequency:param,connect(){}};}
    resume(){return Promise.resolve();}
  }
  let timers=0;
  const browser={AudioContext,setInterval(){return ++timers;},clearInterval(){timers--;}};
  vm.runInNewContext(read('audio.js'),browser);
  const a=browser.VF_AUDIO;
  a.set(true);a.set(false);a.set(true);a.set(false);a.set(true);
  assert.equal(sources,3,'one wind source per ambience cycle');
  assert.equal(stopped,2,'each mute stops the previous wind loop');
  assert.equal(timers,1,'only one scheduler runs at the end');
});

test('the skinned tour assets, licence files and local loader are present',()=>{
  for(const file of ['assets/tour/nathan.glb','assets/tour/hiking_pack.glb',
    'assets/tour/leaf-sprig.jpg','assets/tour/leaf-sprig-alpha.jpg',
    'assets/tour/LICENSE-nathan.txt','assets/tour/LICENSE-hiking-pack.txt','TOUR_ART.md']) {
    const full=path.resolve(__dirname,'..',file);
    assert.ok(fs.existsSync(full),file+' exists');
    assert.ok(fs.statSync(full).size>0,file+' is not empty');
  }
  const html=read('yincana.html');
  assert.ok(!/<script\b[^>]*\bsrc=["'](?:https?:)?\/\//i.test(html),'no remote script');
  const three=html.indexOf('vendor/three.min.js');
  const gltf=html.indexOf('vendor/actor-gltf.js');
  const post=html.indexOf('vendor/bw-post.js');
  const world=html.indexOf('world.js');
  assert.ok(three>=0&&gltf>three&&world>gltf,'three -> local GLTF loader -> world.js');
  assert.ok(post>three&&post<world,'shared BWPost loads before world.js');
  const source=read('world.js');
  for(const asset of ['assets/tour/nathan.glb','assets/tour/hiking_pack.glb',
    'sky.jpg','brick_wall_04.jpg','leaf-sprig.jpg']){
    assert.ok(source.includes(asset),'world.js requests '+asset);
  }
  assert.ok(!/https?:\/\//.test(source),'world.js has no runtime network URL');
});

test('tour art credits keep the exact CC BY 4.0 attribution and shared CC0 provenance',()=>{
  const art=read('TOUR_ART.md');
  for(const needle of [
    'Nathan Animated 003 - Walking 3D Man',
    'https://sketchfab.com/3d-models/nathan-animated-003-walking-3d-man-143a2b1ea5eb4385ae90a73657aca3bc',
    'Renderpeople',
    'CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)',
    'Grey hiking backpack',
    'https://huggingface.co/datasets/scenario-labs/3d-collection/tree/main/assets/scenario_asset_3Hv78JNNRWdya69C4MnjG4Rs',
    'Scenario',
    'licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)',
    'Poly Haven assets under CC0',
    'assets/arena/',
    'assets/tour/leaf-sprig.jpg',
    'GEOGRAPHY.md',
  ]) assert.ok(art.includes(needle),'TOUR_ART.md missing: '+needle);
  for(const file of ['assets/tour/LICENSE-nathan.txt','assets/tour/LICENSE-hiking-pack.txt']){
    const licence=read(file);
    assert.ok(licence.includes('CC BY 4.0')||licence.includes('CC-BY-4.0'));
  }
  const game=read('game.js');
  assert.ok(game.includes('assets/tour/LICENSE-nathan.txt'),'in-game credits link Renderpeople licence');
  assert.ok(game.includes('assets/tour/LICENSE-hiking-pack.txt'),'in-game credits link Scenario licence');
  assert.ok(game.includes('polyhaven.com/license'),'in-game credits link Poly Haven CC0');
});

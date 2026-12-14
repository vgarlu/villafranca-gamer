const assert = require('node:assert/strict');
const { test } = require('node:test');
global.window = {};
require('../arena.js');
require('../match.js');

const flat = {
  bounds: [-15,-15,15,15],
  blocks: [],
  spawns: [[[0,10,0],[-5,10,0],[5,10,0]], [[0,-10,Math.PI],[5,-10,Math.PI],[-5,-10,Math.PI]]]
};
function run(map=flat, options={}) {
  const events=[];
  const sim = window.BW_SIM(map,e=>events.push(e));
  sim.start({seed:7331,bots:false,...options});
  return {sim,s:sim.state,p:sim.state.player,events};
}

test('Match starts as 3v3, accepts loadout, moves smoothly, jumps, crouches and freezes',()=>{
  const {sim,s,p}=run(flat,{weapon:1});
  assert.equal(s.players.length,6);
  assert.equal(p.weapon,1);
  sim.action('KeyW');sim.advance(.5);
  const walk = 10-p.z;
  assert.ok(walk>1 && walk<3);
  sim.action('ShiftLeft');sim.advance(.5);
  assert.ok(10-p.z>walk*2);
  sim.action('Space');sim.advance(.24);
  assert.ok(p.y>.5);
  sim.action('Space',false);sim.advance(.45);
  assert.equal(p.y,0);
  sim.action('KeyC');sim.advance(.4);
  assert.ok(p.eye<1.2);
  sim.pause();const t=s.time,z=p.z;sim.advance(1);
  assert.equal(s.time,t);assert.equal(p.z,z);
  sim.resume();sim.advance(.4);assert.ok(p.eye>1.55);
  sim.action('Mouse2');sim.advance(.24);
  assert.ok(p.ads>.95);
  sim.action('Tab');assert.equal(s.tab,true);
  sim.action('Tab',false);assert.equal(s.tab,false);
});

test('a queued semi-auto click survives cooldown instead of being dropped',()=>{
  const {sim,s,p}=run(flat,{weapon:1}); // ECHO: rate 5 → 0.2 s cooldown
  sim.action('Mouse0');sim.advance(.1);
  assert.equal(p.ammo,17);
  sim.action('Mouse0');sim.advance(.05);
  assert.equal(p.ammo,17,'cooldown swallows the tick but keeps the click');
  sim.advance(.2);
  assert.equal(p.ammo,16,'the buffered click fires on the first available tick');
  sim.action('Mouse0',false);
});
test('Team scoring, respawn, switching charge banks, and replenishing a partly spent bank',()=>{
  const {sim,s,p,events}=run();
  const target=s.players[3];
  sim.action('Mouse0');sim.advance(.48);sim.action('Mouse0',false);
  assert.equal(target.hp,0);assert.equal(p.kills,1);
  assert.equal(events.filter(e=>e.type==='kill').length,1);
  assert.equal(target.deaths,1);assert.equal(s.score[0],1);
  assert.equal(p.ammo,25);
  sim.action('Digit2');sim.advance(.45);
  assert.equal(p.weapon,1);assert.equal(p.ammo,18);
  sim.action('Digit1');sim.advance(.45);
  assert.equal(p.ammo,25);
  sim.action('KeyR');sim.advance(.25);
  assert.ok(p.reload>0);assert.equal(p.ammo,25);
  sim.advance(2);assert.equal(p.ammo,30);assert.equal(p.reserve,115);
  assert.equal(target.hp,100);
});

test('Walls stop movement and rays, low cover varies with camera height',()=>{
  const wall={x:0,z:3,w:10,d:2,h:4};
  const {sim,s,p}=run({...flat,blocks:[wall]});
  sim.action('Mouse0');sim.action('KeyW');sim.advance(2.5);
  assert.ok(p.z>=4.25&&p.z<4.45);assert.equal(s.players[3].hp,100);
  const low = run({...flat,blocks:[{...wall,h:1.35}]});
  low.sim.action('KeyC');low.sim.advance(.5);
  low.sim.action('Mouse0');low.sim.advance(.4);
  assert.equal(low.s.players[3].hp,100);
  low.sim.action('KeyC',false);low.sim.advance(.4);
  assert.ok(low.s.players[3].hp<100);
});

test('A timed tie enters sudden death; second win ends match and restart clears scores',()=>{
  const {sim,s,p}=run();
  sim.advance(90.1);
  assert.equal(s.overtime,true);
  sim.action('Mouse0');sim.advance(.5);
  assert.equal(s.phase,'round');assert.equal(s.wins[0],1);
  sim.advance(5);
  assert.equal(s.round,2);assert.equal(s.score[0],0);assert.equal(p.kills,1);
  s.score[0]=11;
  sim.action('Mouse0');sim.advance(.5);
  assert.equal(s.phase,'finished');assert.equal(s.winner,0);
  sim.start();assert.equal(sim.state.wins[0],0);assert.equal(sim.state.player.kills,0);
});

test('A timed round can end in defeat, with no score leakage',()=>{
  const {sim,s}=run();
  s.score[1]=2;s.remaining=.01;sim.advance(.1);
  assert.equal(s.winner,1);assert.equal(s.wins[1],1);
  sim.advance(5);assert.deepEqual(s.score,[0,0]);
  s.score[1]=1;s.remaining=.01;sim.advance(.1);
  assert.equal(s.phase,'finished');assert.equal(s.winner,1);
});

test('Bots traverse actual connected Mercado lanes and finish whole matches without tunnelling',()=>{
  const map=window.BW_MAP;
  const {sim,s,events}=run(map,{bots:true});
  let crossed=false;
  for(let i=0;i<3000&&s.phase!=='finished';i++) {
    sim.advance(.1);
    for(const p of s.players) {
      if(p.team===1 && p.z>-4)crossed=true;
      assert.ok(Number.isFinite(p.x+p.y+p.z+p.yaw+p.pitch));
      assert.ok(!map.blocks.some(b=>Math.abs(p.x-b.x)<b.w/2+.29 && Math.abs(p.z-b.z)<b.d/2+.29));
    }
  }
  assert.ok(crossed);
  assert.ok(events.filter(e=>e.type==='kill').length>6);
  assert.equal(s.phase,'finished');
  assert.equal(s.wins[s.winner],2);
});

test('Short input taps between frames still propel one tag',()=>{
  const {sim,p}=run();
  sim.action('Mouse0');sim.action('Mouse0',false);sim.advance(.06);
  assert.equal(p.ammo,29);
});

test('Browser adapter starts with no pointer lock or Web Audio and restores input on resume/restart',async()=>{
  const canvas = new EventTarget();
  global.document = new EventTarget();
  const host=new EventTarget();
  const callbacks = new Map();
  let seq=0,hud=0,frames=0,loads=0,viewFov;
  Object.assign(window,{
    addEventListener:host.addEventListener.bind(host),removeEventListener:host.removeEventListener.bind(host),
    requestAnimationFrame(cb){callbacks.set(++seq,cb);return seq;},
    cancelAnimationFrame(id){callbacks.delete(id);},
    preloadActors:async()=>loads++,
    createArena(){return {
      render(){frames++},resize(){},ready:Promise.resolve(),
      camera:{position:{set(){}},rotation:{set(){}},updateProjectionMatrix(){viewFov=this.fov;}}
    }},
    createActors(){return {update(){},ready:Promise.resolve(),event(){},render(){},dispose(){}}}
  });
  const game=window.createMatch(canvas,{hud(){hud++;}});
  function advance(ms){const pending=Array.from(callbacks.values());callbacks.clear();for(const cb of pending)cb(ms);}
  await game.start({bots:false,weapon:2});
  assert.equal(loads,1);
  assert.ok(hud>0);
  game.action('Mouse2');game.action('KeyW');
  for(let i=0;i<18;i++)advance(i*16);
  assert.ok(game.state.player.z<22);
  assert.ok(viewFov<63);
  game.pause();const t=game.state.time;
  advance(480);assert.equal(game.state.time,t);
  game.resume();advance(490);advance(520);assert.ok(game.state.time>t);
  const esc=Object.assign(new Event('keydown',{cancelable:true}),{code:'Escape'});
  esc.preventDefault();host.dispatchEvent(esc);
  assert.equal(game.state.phase,'playing','Escape handled by the dialog must not re-pause');
  game.stop();assert.equal(game.state.phase,'idle');
  assert.equal(callbacks.size,0);
  await game.start({bots:false});
  assert.equal(loads,1);
  assert.equal(game.state.player.weapon,0);
  assert.equal(callbacks.size,1);
  game.stop();
  assert.ok(frames>0);
});

test('Bot difficulty is wired to the simulation while deterministic seeds stay reproducible',()=>{
  const play=difficulty=>{
    const events=[];
    const sim=window.BW_SIM(window.BW_MAP,e=>events.push(e));
    sim.start({seed:7331,bots:true,difficulty,weapon:0});
    sim.advance(45);
    const s=sim.state;
    return {score:s.score.join(':'),wins:s.wins.join(':'),deaths:s.player.deaths,
      kills:events.filter(e=>e.type==='kill').length,phase:s.phase};
  };
  const easyA=play(0),easyB=play(0),hard=play(2);
  assert.deepEqual(easyA,easyB,'same seed and difficulty reproduce');
  assert.notDeepEqual(easyA,hard,'difficulty changes the seeded match');
});

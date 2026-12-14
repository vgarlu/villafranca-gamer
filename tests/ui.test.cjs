const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
global.window={};
require('../ui.js');
const {translate,clock,table,result}=window.BW_UI;
test('All menu strings and HUD, accessibility labels have four translations',()=>{
  const menu=fs.readFileSync(__dirname+'/../index.html','utf8');
  for(const [,key] of menu.matchAll(/data-t="(\w+)"/g))assert.ok(table[key],key);
  for(const [key,row] of Object.entries(table)){
    assert.equal(row.length,4,key);
    for (const lang of ['en','es','fr','de'])assert.ok(translate(key,lang).length>0,key);
  }
  assert.equal(translate('play','de'),'Spielen');
  assert.equal(translate('play','es'),'Jugar');
  assert.equal(translate('play','fr'),'Jouer');
});
test('Round time and victory progress remain unambiguous at timeout and overtime',()=>{
  assert.equal(clock(90),'1:30');assert.equal(clock(.5),'0:01');
  assert.equal(clock(0),'0:00');assert.equal(clock(-2),'0:00');
  assert.equal(result({winner:0,phase:'round'}),'won');
  assert.equal(result({winner:0,phase:'finished'}),'victory');
  assert.equal(result({winner:1,phase:'finished'}),'defeat');
});

test('DOM smoke: starts, renders first radar / HUD, pauses and resumes through visible buttons',async()=>{
  const vm=require('node:vm');
  const nodes={},radar=new Proxy({},{get:()=>()=>{}});
  function register(markup){
    for(const [,id] of markup.matchAll(/\bid="([^"]+)"/g)){
      nodes[id]={
        id,setAttribute(){},focus(){},querySelector(){return null;},classList:{toggle(){}},
        style:{setProperty(){}},getContext(){return radar;},
        set innerHTML(v){register(v);},
        set textContent(v){this._text=String(v);},get textContent(){return this._text;}
      };
    }
  }
  register(fs.readFileSync(__dirname+'/../index.html','utf8'));
  const document={documentElement:{},getElementById:id=>nodes[id],querySelector:()=>({}),
    querySelectorAll:()=>[],addEventListener(){}};
  const env={window:{},document,navigator:{},matchMedia:()=>({matches:false})};
  const run=file=>vm.runInNewContext(fs.readFileSync(__dirname+'/../'+file,'utf8'),env);
  run('arena.js');run('match.js');
  env.window.createMatch=(_,handlers)=>{
    const sim=env.window.BW_SIM(env.window.BW_MAP,handlers.event);
    return {...sim,start(opts){sim.start(opts);handlers.hud(sim.state);},
      pause(){sim.pause();handlers.hud(sim.state);},resume(){sim.resume();handlers.hud(sim.state);}};
  };
  run('ui.js');
  await nodes.deploy.onclick();
  assert.equal(nodes.modal.hidden,true);
  assert.equal(nodes.clock.textContent,'1:30');assert.equal(nodes.life.textContent,'100');
  assert.equal(nodes.ammo.textContent,'30');
  nodes.pause.onclick();assert.equal(nodes.modal.hidden,false);
  nodes.resume.onclick();assert.equal(nodes.modal.hidden,true);
});

test('corrupted preferences degrade to defaults instead of crashing the lobby',()=>{
  const vm=require('node:vm');
  const nodes={},radar=new Proxy({},{get:()=>()=>{}});
  function register(markup){
    for(const [,id] of markup.matchAll(/\bid="([^"]+)"/g)){
      nodes[id]={
        id,setAttribute(){},focus(){},querySelector(){return null;},classList:{toggle(){}},
        style:{setProperty(){}},getContext(){return radar;},
        set innerHTML(v){register(v);},
        set textContent(v){this._text=String(v);},get textContent(){return this._text;}
      };
    }
  }
  register(fs.readFileSync(__dirname+'/../index.html','utf8'));
  const document={documentElement:{},getElementById:id=>nodes[id],querySelector:()=>({}),
    querySelectorAll:()=>[],addEventListener(){}};
  const env={window:{},document,navigator:{},matchMedia:()=>({matches:false}),
    localStorage:{getItem:()=>JSON.stringify({difficulty:'high',weapon:null,volume:'loud',sound:0,sensitivity:'x',lang:'zz'})}};
  const run=file=>vm.runInNewContext(fs.readFileSync(__dirname+'/../'+file,'utf8'),env);
  run('arena.js');run('match.js');
  env.window.createMatch=(_,handlers)=>{
    const sim=env.window.BW_SIM(env.window.BW_MAP,handlers.event);
    return {...sim,start(opts){sim.start(opts);handlers.hud(sim.state);},
      pause(){sim.pause();handlers.hud(sim.state);},resume(){sim.resume();handlers.hud(sim.state);}};
  };
  run('ui.js');
  assert.equal(nodes.level.textContent,'Normal','corrupt difficulty falls back to normal');
});

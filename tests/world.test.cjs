const test = require('node:test');
const assert = require('node:assert/strict');
const { movement, obstacles, cadence, safeLoad } = require('../world.js');

const wall = [[-10,-5], [10,-5], [10,-3], [-10,-3]];
const origin = {x:0,z:0,yaw:0};
const game = (points = [])=>movement(obstacles(points.map(points=>({points}))), origin);
const near = (v,w)=>assert.ok(Math.abs(v-w)<0.001, v+' should be near '+w);

test('positive turn faces east; a diagonal travels at the same speed as forward',()=>{
  const a=game(), b=game(), c=game();
  a.step(.1,{forward:1}); b.step(.1,{forward:1,right:1}); c.step(.1,{turn:Math.PI/2,forward:1});
  near(a.z,-.5); near(a.x,0); near(Math.hypot(b.x,b.z),-a.z);
  near(c.x,.5); near(c.z,0);
  a.step(.1,{sprint:true,right:1});
  assert.ok(a.x>=1);
});

test('player slides along either polygon winding without tunnelling or getting stuck',()=>{
  for(const points of [wall,wall.slice().reverse()]){
    const s=game([points]);
    for(let i=0;i<6;i++) s.step(.1,{forward:1,sprint:true});
    assert.ok(s.z>-3 && s.z<-2.4);
    for(let i=0;i<5;i++) s.step(.1,{forward:1,right:1,sprint:true});
    assert.ok(s.x>3 && s.z>-3 && s.z<-2.4);
    s.step(.1,{forward:-1});
    assert.ok(s.z>-2.35);
  }
});

test('camera ray stops in front of buildings, not behind them, on chunk boundaries',()=>{
  const index=obstacles([{points:wall}]);
  assert.ok(index.solid(0,-4));
  assert.ok(!index.solid(0,-2));
  assert.ok(index.clearance(0,0,0,-1,6)<=3);
  assert.equal(index.clearance(0,0,0,1,6),6);
  assert.equal(index.clearance(0,0,0,-1,2),2);
});

test('teleport is safe near a wall and resets facing',()=>{
  const s=game([wall]);
  s.teleport({x:2,z:-2.95,yaw:.7});
  near(s.yaw,.7); near(s.x,2);
  assert.ok(s.z>-2.8);
  s.step(.1,{});
  assert.ok(Number.isFinite(s.x));
});

test('a village and a blank map render and move with only local resources',()=>{
  const THREE=require('../vendor/three.min.js');
  let draws=0;
  class Surface {
    constructor(){this.shadowMap={};}
    setPixelRatio(){}
    setSize(){}
    render(scene,camera) {
      scene.updateMatrixWorld();
      camera.updateMatrixWorld();
      let visible=0;
      scene.traverse(m=>{
        if(!m.isMesh) return;
        const p=m.geometry.getAttribute('position');
        assert.ok(p.array.every(Number.isFinite));
        assert.ok(m.matrixWorld.elements.every(Number.isFinite));
        visible++;
      });
      assert.ok(visible>10);
      draws++;
    }
  }
  globalThis.THREE={...THREE,WebGLRenderer:Surface};
  const ctx=new Proxy({}, {get:(obj,k)=>obj[k]||(()=>ctx)});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  const canvas={clientWidth:700,clientHeight:450};
  const village={
    roads:[{kind:'service',points:[[-5,0],[2,0],[10,2]],width:4}],
    buildings:['santa','carmen','bobadilla','plaza','portal',''].map((landmark,i)=>({
      points:[[-20,-20],[5,-20],[5,-7],[-20,-7]].map(([x,z])=>[x+30*i,z]),landmark,height:9
    })),
    pois:{santa:[0,-4],carmen:[30,-4],plaza:[90,-4]}
  };
  for(const map of [{},village]) {
    const w=globalThis.createWorld(canvas,map,origin);
    assert.equal(w.avatar.state,'fallback','no GLTF loader: procedural runner stays');
    assert.equal(w.avatar.ready,false);
    assert.equal(w.avatar.fallbackVisible,true);
    w.update(.04,{forward:1},[0,-4],[[0,0],[0,-4]]);
    w.render();
    assert.ok(w.pose().z < 0);
    w.teleport({x:2,z:1,yaw:.5});
    near(w.pose().z,1);
    w.update(.1,{},null);
    w.resize();
    w.render();
  }
  assert.equal(draws,4);
});

test('the 2D API obeys the same limits as the renderer',()=>{
  const {movement,obstacles}=globalThis.VF_WORLD;
  const s=movement(obstacles([],{left:-1,right:1,top:-1,bottom:1}),origin);
  for(let i=0;i<10;i++)s.step(.1,{forward:1});
  near(s.z,-1);
});

test('walk cadence follows speed, stops at idle and optional loads never throw',()=>{
  assert.equal(cadence(0),0);
  assert.equal(cadence(.1),0);
  assert.ok(cadence(1)>0);
  assert.ok(cadence(5)>cadence(1));
  assert.ok(cadence(10.5)>cadence(5));
  assert.equal(cadence(100),3.05);
  let loaded=0, failed=0;
  assert.equal(safeLoad({load(url,onLoad){ onLoad('ok'); }},'a',()=>loaded++,()=>failed++),true);
  assert.equal(safeLoad({load(url,onLoad,onProgress,onError){ onError(new Error('blocked')); }},'b',()=>loaded++,()=>failed++),true);
  assert.equal(safeLoad(null,'c',()=>loaded++,()=>failed++),false);
  assert.equal(safeLoad({load(){ throw new Error('boom'); }},'d',()=>loaded++,()=>failed++),false);
  assert.equal(loaded,1);
  assert.equal(failed,3);
});

function optionalAssetsWorld(loader) {
  const THREE=require('../vendor/three.min.js');
  class Surface {
    constructor(){this.shadowMap={};this.draws=0;}
    setPixelRatio(){}
    setSize(){}
    render(scene,camera){ scene.updateMatrixWorld(); camera.updateMatrixWorld(); this.draws++; }
  }
  const T={...THREE,WebGLRenderer:Surface};
  T.GLTFLoader=class { load(url,onLoad,onProgress,onError){ loader(T,url,onLoad,onError); } };
  T.TextureLoader=class { load(url,onLoad,onProgress,onError){ setTimeout(()=>onError(new Error('texture blocked: '+url)),0); } };
  const previous={THREE:globalThis.THREE,Image:globalThis.Image,document:globalThis.document};
  const ctx=new Proxy({}, {get:(obj,key)=>obj[key]||(()=>ctx)});
  globalThis.THREE=T;
  globalThis.Image=function Image(){};
  globalThis.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({})};
  const w=globalThis.createWorld({clientWidth:700,clientHeight:450},{roads:[],buildings:[],pois:{}},origin);
  return {w,restore(){ globalThis.THREE=previous.THREE; globalThis.Image=previous.Image; globalThis.document=previous.document; }};
}

test('a failed avatar and failed photo textures keep the fallback world rendering', async()=>{
  const {w,restore}=optionalAssetsWorld((T,url,onLoad,onError)=>{
    setTimeout(()=>onError(new Error('blocked: '+url)),0);
  });
  try {
    assert.equal(w.avatar.state,'loading');
    assert.equal(w.avatar.fallbackVisible,true);
    await new Promise(resolve=>setTimeout(resolve,40));
    w.update(.016,{},null);
    assert.equal(w.avatar.state,'failed');
    assert.equal(w.avatar.ready,false);
    assert.equal(w.avatar.fallbackVisible,true);
    assert.equal(w.avatar.source,'procedural');
    assert.equal(w.assets.pbr.brick,false);
    assert.equal(w.assets.pbr.paving,false);
    assert.equal(w.assets.sky,false);
    assert.equal(w.assets.environment,false);
    assert.ok(w.assets.failed>0);
    w.render();
    w.dispose();
  } finally { restore(); }
});

test('a loaded avatar hides the runner, advances the mixer and tolerates a missing pack', async()=>{
  const {w,restore}=optionalAssetsWorld((T,url,onLoad,onError)=>{
    setTimeout(()=>{
      if(/nathan\.glb$/.test(url)) {
        const group=new T.Group();
        group.add(new T.Mesh(new T.BoxGeometry(.4,1.8,.3),new T.MeshStandardMaterial()));
        onLoad({scene:group,animations:[new T.AnimationClip('walk',1,[])]});
      } else onError(new Error('pack blocked: '+url));
    },0);
  });
  try {
    await new Promise(resolve=>setTimeout(resolve,50));
    assert.equal(w.avatar.state,'ready');
    assert.equal(w.avatar.source,'nathan');
    assert.ok(Math.abs(w.avatar.height-1.78)<1e-6);
    assert.equal(w.avatar.animations,1);
    assert.equal(w.avatar.backpack,'failed');
    w.update(.1,{forward:1},null);
    assert.equal(w.avatar.visible,true);
    assert.equal(w.avatar.fallbackVisible,false);
    assert.ok(w.avatar.mixerTime>0,'animation mixer advanced');
    assert.ok(w.avatar.cadence>0,'walk cadence follows ground speed');
    w.render();
    w.dispose();
    assert.equal(w.avatar.fallbackVisible,false,'teardown leaves no avatar state running');
  } finally { restore(); }
});

test('shared postfx renders when available, resizes, and falls back without throwing', async()=>{
  const {w,restore}=optionalAssetsWorld((T,url,onLoad,onError)=>onError(new Error('blocked: '+url)));
  const previous=globalThis.BWPost;
  const calls={create:0,renders:0,sizes:0,disposed:0};
  let instance=null;
  globalThis.BWPost={
    supported:()=>true,
    create:(renderer,input)=>{
      calls.create++;
      calls.options=input;
      instance={enabled:true,options:input,render(){calls.renders++;},setSize(){calls.sizes++;},dispose(){calls.disposed++;}};
      return instance;
    }
  };
  try {
    w.render();
    assert.equal(calls.create,1);
    assert.equal(calls.renders,1);
    assert.equal(w.postState().active,true);
    assert.equal(calls.options.msaa,2);
    assert.equal(calls.options.bloomScale,.25);
    assert.ok(calls.options.exposure>=1&&calls.options.exposure<=1.04);
    assert.ok(calls.options.bloom>=.2&&calls.options.bloom<=.3);
    w.resize();
    assert.ok(calls.sizes>=1);
    w.render();
    assert.equal(calls.create,1);
    assert.equal(calls.renders,2);
    instance.render=()=>{ throw new Error('post unavailable'); };
    w.render();
    assert.equal(w.postState().active,false);
    w.render();
    assert.equal(w.postState().active,false);
    w.dispose();
    assert.equal(calls.disposed,1);
    await new Promise(resolve=>setTimeout(resolve,20));
  } finally {
    globalThis.BWPost=previous;
    restore();
  }
});

test('without BWPost the tour skips the post composer and renders directly',()=>{
  const {w,restore}=optionalAssetsWorld((T,url,onLoad,onError)=>onError(new Error('blocked: '+url)));
  const previous=globalThis.BWPost;
  globalThis.BWPost=undefined;
  try {
    w.render();
    assert.equal(w.postState().supported,false);
    assert.equal(w.postState().available,false);
    assert.equal(w.postState().active,false);
    w.render();
    w.dispose();
  } finally {
    globalThis.BWPost=previous;
    restore();
  }
});

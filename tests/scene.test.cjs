// CPU smoke test only. Real assets, simulation and scene graphs; no rasterization.
const test = require('node:test');
const assert = require('node:assert/strict');
const three = require('../vendor/three.min.js');

test('match loads Mercado and five animated rigs and advances both render passes', async () => {
  let next, world, overlay, frames=0;
  const events = new EventTarget();
  const gradient=()=>({addColorStop(){}});
  const context = new Proxy({createLinearGradient:gradient,createRadialGradient:gradient},
    {get:(o,k)=>o[k]||(()=>{})});
  global.window=global.self=global;
  global.document=Object.assign(new EventTarget(), {createElement:()=>({getContext:()=>context})});
  global.addEventListener=events.addEventListener.bind(events);
  global.removeEventListener=events.removeEventListener.bind(events);
  global.Image=class { set src(url){ this.height=1; queueMicrotask(()=>this.onload()); } };
  global.createImageBitmap=async()=>({width:512,height:512});
  global.requestAnimationFrame=callback=>{next=callback;return 1;};
  global.cancelAnimationFrame=()=>{next=null;};
  global.THREE={...three,
    TextureLoader: class {
      load(url,done){ const map=new three.Texture(); queueMicrotask(()=>done(map)); return map; }
    },
    WebGLRenderer: class {
      autoClear=true;shadowMap={};capabilities={getMaxAnisotropy:()=>4};
      setPixelRatio(){} setSize(){} clearDepth(){}
      render(scene,camera){
        scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
        assert.ok(camera.matrixWorld.elements.every(Number.isFinite));
        if(this.autoClear) {world=scene;frames++;} else overlay=scene;
      }
    }
  };
  require('../assets/actors/model.js');
  require('../vendor/actor-gltf.js');
  require('../arena.js');
  require('../actors.js');
  require('../match.js');
  const canvas=Object.assign(new EventTarget(),{clientWidth:1280,clientHeight:720});
  const match=global.createMatch(canvas);
  await match.start({seed:31330,sound:false});
  const z=match.state.player.z;
  match.action('KeyW');
  for(let i=1;i<=12;i++) next(i*1000/60);
  assert.equal(frames,13);
  assert.ok(match.state.player.z<z);
  assert.ok(overlay.getObjectByName('VOLT').visible);
  assert.ok(world.background.isTexture);
  const rigs=new Set();
  world.traverse(o=>{
    assert.ok(o.matrixWorld.elements.every(Number.isFinite));
    if(o.isSkinnedMesh)rigs.add(o.skeleton.bones[0]);
  });
  assert.equal(rigs.size,5);
  match.pause();
  assert.equal(next,null);
  match.dispose();
});

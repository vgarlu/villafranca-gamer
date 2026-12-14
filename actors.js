/* Breakwater | original sports emitters, first person rig, team players, light trails.
 * All shot geometry is cosmetic. The match owns simulation and contact.
 * Third-party suit credit and modifications: ACTORS.md.
 */
(function (root) {
  'use strict';
  const T = root.THREE;
  const { PI, sin, cos, abs, max, min, exp, sqrt } = Math;
  const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
  const Q = () => new T.Quaternion();
  const clamp = (x,l=0,h=1)=>max(l,min(x,h));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
  const approach=(a,b,s,dt)=>a+(b-a)*(1-exp(-dt*s));
  const TAGS = ['VOLT','ECHO','NOVA'];
  const TINT = [0x36ecff,0xff7127];
  const colors = [0xff612b,0x54e4f7,0xffbf35];
  const length = [36,44,29];

  // All viewmodel dimensions below are in local art units, rescaled at the root.
  function group(parent,x=0,y=0,z=0) {
    const g=new T.Group();
    g.position.set(x,y,z);
    if(parent)parent.add(g);
    return g;
  }
  function add(parent,geometry,material,x=0,y=0,z=0) {
    const m=new T.Mesh(geometry,material);
    m.position.set(x,y,z); parent.add(m);
    return m;
  }
  function texture(w,h,paint,srgb=true) {
    const c=document.createElement('canvas'); c.width=w;c.height=h;
    const ctx=c.getContext('2d');paint(ctx,w,h);
    const map=new T.CanvasTexture(c);
    map.anisotropy=4;
    if(srgb) map.colorSpace=T.SRGBColorSpace;
    return map;
  }
  // Cross hatch textile, brushed metal grain and edge wear. A seeded pattern
  // keeps the previews and the in-game art in agreement.
  function surface(cloth) {
    const map=texture(256,256,(c,w,h)=>{
      let n=717;const rnd=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
      c.fillStyle=cloth?'#dbdbdb':'#ededed';c.fillRect(0,0,w,h);
      for(let j=0;j<6800;j++){
        c.fillStyle='rgba(20,20,20,'+(rnd()*.22)+')';
        c.fillRect(rnd()*w,rnd()*h,cloth?1:1+rnd()*3,1);
      }
      if(cloth){
        for(let j=0;j<w;j+=4) {
          c.fillStyle='rgba(16,16,16,.30)';c.fillRect(j,0,2,h);c.fillRect(0,j,w,1);
          for(let i=0;i<h;i+=8) {
            c.fillStyle='rgba(255,255,255,.58)';c.fillRect(j,i+(j%8),2,4);
          }
        }
      } else {
        c.strokeStyle='rgba(53,53,53,.20)'; c.lineWidth=.6;
        for(let j=0;j<240;j++){
          const u=rnd()*w,v=rnd()*h;
          c.beginPath();c.moveTo(u,v);c.lineTo(u+rnd()*26,v+rnd()*7-3);c.stroke();
        }
      }
    });
    map.wrapS=map.wrapT=T.RepeatWrapping;
    return map;
  }
  function finish(color,roughness=.6,metalness=.1,map=null) {
    return new T.MeshStandardMaterial({color,roughness,metalness,map,bumpMap:map,bumpScale:map?.002:0});
  }
  function lit(color) {return new T.MeshBasicMaterial({color,toneMapped:false});}
  let paints;
  function palette() {
    if(paints)return paints;
    const grain=surface(false),weave=surface(true);
    paints={
      carbon:finish(0x242931,.52,.32,grain), ink:finish(0x0e141c,.61,.17,grain),
      edge:finish(0x89909a,.33,.6,grain), zinc:finish(0x535964,.46,.47,grain),
      pearl:finish(0xf0e9d9,.41,.25,grain),rubber:finish(0x181b1e,.79,.08,weave),
      grip:finish(0x363e43,.7,.07,weave),fabric:finish(0x4b5250,.88,.04,weave),
      glove:finish(0x363636,.86,.05,weave),palm:finish(0x242321,.86,.09,weave),
      strap:finish(0x151a20,.70,.01,weave),seam:finish(0xaca88f,.7,.1),
      orange:finish(0xf15a24,.45,.25,grain), hot:lit(0xffede0),ivory:lit(0xe5e2d9),
      glow:colors.map(lit),color:colors.map(c=>finish(c,.48,.2,grain))
    };
    return paints;
  }

  // Profiled mouldings. Coordinates are [longitudinal, height].
  function shell(parent,mat,outline,width,x=0,bevel=.17) {
    const s=new T.Shape(outline.map(([a,b])=>new T.Vector2(a,b)));
    const g=new T.ExtrudeGeometry(s,{depth:width,bevelThickness:bevel,
      bevelSize:bevel,bevelSegments:2,bevelEnabled:bevel>0});
    g.translate(0,0,-width/2);g.rotateY(-PI/2);
    const p=g.attributes.position,u=g.attributes.uv;
    for(let i=0;i<p.count;i++)u.setXY(i,(p.getZ(i)+.5*p.getX(i))/10,(p.getY(i)+.4*p.getX(i))/10);
    return add(parent,g,mat,x);
  }
  function panel(parent,mat,x,y,z,w,h,d,f=.16,b=.06) {
    const a=z-d/2,e=z+d/2,l=y-h/2,t=y+h/2;
    f=min(f,d*.45,h*.45);
    return shell(parent,mat,[[a+f,l],[e-f,l],[e,l+f],[e,t-f],[e-f,t],[a+f,t],[a,t-f],[a,l+f]],w,x,b);
  }
  function disc(parent,mat,x,y,z,r,depth,side=false,segments=28) {
    const m=add(parent,new T.CylinderGeometry(r,r,depth,segments),mat,x,y,z);
    if(side)m.rotation.z=PI/2;else m.rotation.x=PI/2;
    return m;
  }
  function hoop(parent,mat,x,y,z,r,t,side=false) {
    const m=add(parent,new T.TorusGeometry(r,t,7,40),mat,x,y,z);
    if(side)m.rotation.y=PI/2;
    return m;
  }
  // Static details are baked together by material. One draw per finish rather
  // than hundreds of draw calls per prop. No dependence on module-only utilities.
  function batches(parent) {
    parent.updateMatrixWorld(true);
    const inv=parent.matrixWorld.clone().invert(), parts=new Map(),remove=[];
    parent.traverse(o=>{
      if(!o.isMesh)return;
      const g=o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
      g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));
      const bucket=parts.get(o.material)||[];
      bucket.push(g);parts.set(o.material,bucket);remove.push(o);
    });
    for(const m of remove){m.removeFromParent();m.geometry.dispose();}
    for(const [material,pieces] of parts) {
      const geom=new T.BufferGeometry();
      for(const key of ['position','normal','uv']){
        const count=pieces.reduce((n,g)=>n+g.attributes[key].array.length,0);
        const data=new Float32Array(count);
        let offset=0;
        for(const g of pieces) {
          const a=g.attributes[key].array;data.set(a,offset);offset+=a.length;
        }
        geom.setAttribute(key,new T.BufferAttribute(data,key==='uv'?2:3));
      }
      add(parent,geom,material);
    }
    for(const child of [...parent.children])if(child.isGroup)child.removeFromParent();
    return parent;
  }
  function decal(index) {
    const map=texture(768,196,(c,w,h)=>{
      c.fillStyle='#111820';c.fillRect(0,0,w,h);
      c.fillStyle='#fbf5df';
      c.font='italic 900 110px sans-serif';c.fillText(TAGS[index],30,114);
      c.font='bold 29px sans-serif';c.fillText('B R E A K W A T E R    //   0'+(index+1),33,162);
      c.fillStyle='#'+colors[index].toString(16).padStart(6,'0');
      c.save();c.translate(443,24);c.transform(1,0,-.38,1,0,0);
      for(let i=0;i<3;i++)c.fillRect(34*i,0,21,103);c.restore();
      c.fillRect(570,0,5,h);
      c.fillStyle='#ebebda';c.font='bold 84px monospace';c.fillText('0'+(index+1),611,121);
      for(let j=0;j<25;j++)c.fillRect(606+5*j,146,1+(j%3),20);
    });
    // Per-instance canvas texture: tag it so dispose() frees the GL texture,
    // unlike the module-cached palette paints which must survive a restart.
    map.userData.bwDisposable=true;
    return new T.MeshBasicMaterial({map,toneMapped:false});
  }

  // Closed, asymmetric carbon shells, inlaid light channels, core carousel,
  // raised ceramic cheeks and a translucent open alignment ring.
  function emitter(index,detail=true) {
    const g=group(),m=palette(),L=length[index],accent=m.color[index],glow=m.glow[index];
    const casing=[m.pearl,m.zinc,m.carbon][index];
    const front=L-4;
    g.name=TAGS[index];
    shell(g,m.carbon,[[-front,-2.7],[-front,2.8],[-front+2,4.4],
      [11,5.3],[16,2.7],[17,-3.5],[12,-5],[-12,-5.3],[-18,-3.2]],6.25,0,.38);
    shell(g,m.ink,[[3,-4],[10,-4],[14,-15],[12,-17],[6,-16],[8,-14]],4.4,0,.36);
    shell(g,m.grip,[[3.2,-5],[8.8,-5],[12,-14],[7.3,-14]],4.95,0,.22);
    shell(g,casing,[[10,2.8],[16,4.7],[21,3.7],[22,-3.1],[19,-5],[11,-3.1]],6.5,0,.36);
    panel(g,m.rubber,0,.4,22.6,6.85,8,1.2,.75,.16);
    panel(g,accent,0,-.4,20.7,7.27,7.9,.52,.22,.11);
    shell(g,casing,[[-front+1,3],[-front+3,5.1],[-10,5.5],[-3,3.8],[-8,1.9],[-front+1,1.2]],7.1,0,.25);
    shell(g,m.ink,[[-front+2,-3.9],[-19,-6.1],[-15,-5.2],[-11,-3.1],[-front+3,-1.4]],7,0,.17);
    panel(g,m.zinc,0,4.9,4,5.25,1.1,15,.39,.13);
    const profile=[
      [[-14,-2.8],[-10,2.7],[-4,4],[10,4.4],[14,2.6],[12,-2],[4,-3.6]],
      [[-9,-3.9],[-13,.4],[-8,4.6],[11,5],[14,2.2],[10,-3]],
      [[-15,-1.5],[-12,4],[5,4.4],[9,2.2],[14,1.5],[13,-3],[-9,-3.6]]
    ][index];
    for(const a of [-1,1]){
      shell(g,casing,profile,.8,a*3.57,.18);
      shell(g,accent,[[-front+3,-1.6],[-front+4,.42],[-13,.64],[-16,-1.43]],.29,a*3.42,.08);
      panel(g,glow,3.65*a,.05,-(front+12)*.5,.16,.46,front-17,.15,.02);
      panel(g,m.ink,4.2*a,.5,2.6,.25,3.8,12.5,.52,.05);
      if(detail){
        const sign=add(g,new T.PlaneGeometry(11.4,2.92),decal(index),4.345*a,.5,2.6);
        sign.rotation.y=a*PI/2;
        for(const [z,y] of [[-8,2.1],[10,2],[10,-1.47],[16,.12],[-front+4,3.5]]){
          disc(g,m.ink,a*4.11,y,z,.39,.31,true,8);
          disc(g,m.edge,a*4.29,y,z,.19,.1,true,6);
        }
        for(let j=0;j<5+index*2;j++){
          const z=-front+5+j*1.77;
          if(z>-11)break;
          shell(g,m.ink,[[z,2.2],[z+1.1,2.2],[z+2,4.3],[z+.97,4.3]],.1,a*3.846,.026);
        }
        for(let j=0;j<3;j++){
          const z=14+j*1.34;
          shell(g,m.ink,[[z,-2.2],[z+.5,-2.2],[z+1.41,1.94],[z+.7,1.94]],.08,a*3.655,.03);
        }
      }
    }
    disc(g,m.ink,0,.21,-L+2,3.04,5.25);
    disc(g,m.zinc,0,.21,-L,3.32,1.86);
    hoop(g,glow,0,.21,-L+1.53,3.18,.28);
    hoop(g,m.ink,0,.21,-L-.91,2.72,.46);
    disc(g,glow,0,.21,-L-.98,2.07,.4);
    disc(g,m.ink,0,.21,-L-1.29,1.58,.2);
    if(index===1){
      for(const a of [-1,1])panel(g,m.pearl,a*3.2,1,-L+4,1.75,5.9,13,1.4,.28);
      panel(g,accent,0,4.8,-L+9,8.1,1.2,7,.38,.1);
      panel(g,m.ink,0,5.4,-L+17,2.72,1,15,.25,.12);
      panel(g,glow,0,6,-L+18,1.3,.05,11,.02,.02);
    } else if(index===2) {
      disc(g,m.zinc,0,-3.5,-8.4,5.65,9.1,true,24);
      for(const a of [-1,1]) {
        disc(g,m.ink,a*4.6,-3.5,-8.4,5,.34,true);
        hoop(g,glow,a*4.77,-3.5,-8.4,3.9,.28,true);
        disc(g,m.carbon,a*4.85,-3.5,-8.4,3.4,.4,true,10);
        disc(g,accent,a*5.1,-3.5,-8.4,1.84,.39,true,7);
      }
      panel(g,accent,0,5.2,-16,6.9,1.6,12,.51,.12);
    } else {
      shell(g,m.carbon,[[-6,-4],[-2,-4],[1,-10],[0,-11.5],[-6,-11.5]],6.3);
      panel(g,accent,0,-10.7,-2.7,6.6,1.6,7.65,.44,.16);
      panel(g,m.ink,0,4.96,-19,2.48,.95,17,.27,.15);
      panel(g,glow,0,5.51,-20,1.2,.01,12,.18,.03);
    }
    // A hollow hexagonal loop remains clear at ADS. Keep its centre at y=10.
    panel(g,m.ink,0,6.1,1.4,6.7,.84,8,.21,.13);
    const rr=index===1?3.88:3.48;
    hoop(g,m.ink,0,10,.6,rr,.59);
    hoop(g,m.carbon,0,10,1.35,rr,.5);
    hoop(g,m.edge,0,10,1.71,rr,.18);
    hoop(g,glow,0,10,1.84,rr-.33,.08);
    for(const a of [-1,1]){
      panel(g,accent,a*(rr+.27),9.7,1,.8,2.65,2.48,.32,.12);
      panel(g,glow,a*(rr+.27),9.8,2.38,.38,1.2,.06,.11,.02);
    }
    if(detail) {
      for(let i=0;i<8;i++){
        panel(g,i===6?accent:m.zinc,0,5.76,-8+1.94*i,5.67,.74,1.22,.14,.05);
      }
      for(let i=-2;i<=2;i++)panel(g,m.grip,0,-.14+i*1.23,23.35,6.6,.47,.32,.1,.04);
      for(const a of [-1,1]){
        panel(g,glow,a*2.54,3.08,23.26,1.06,.46,.16,.12,.026);
      }
    }
    return batches(g);
  }
  // Real local first-person rigs (DJMaesen, CC BY 4.0 — see ACTORS.md). Each
  // entry maps a weapon slot to its GLB and a tuned placement inside the
  // viewmodel hand group (art units = centimetres). The raw GLBs were exported
  // with the barrel along Z (after their internal FBX axis nodes), so the rig is
  // turned 180 degrees about Y to point down camera -Z. Length is the target
  // world length of the gun mesh; each file is normalised separately because
  // the exports do not share a unit scale.
  const FPS = [
    {file:'assets/fps/carbine.glb',tag:'VOLT',length:.74,preview:.58,pos:[11,-6,10],rot:[0,PI,0],adsPos:[-8,-2,14.3],adsScale:.88},
    {file:'assets/fps/sniper.glb',tag:'ECHO',length:.66,preview:.58,pos:[0,4,20],rot:[0,PI,0],adsPos:[-8,7,24.3],adsScale:.88},
    {file:'assets/fps/smg.glb',tag:'NOVA',length:.60,preview:.58,pos:[10,-8,6],rot:[0,PI,0],adsPos:[-8,-5,10.3],adsScale:.88}
  ];
  let fpsAssets=null,fpsLoading=null;
  const fpsCanLoad=()=>!!(T&&T.GLTFLoader&&typeof root.fetch==='function'&&root.location&&/^https?:/.test(root.location.protocol));
  function cloneSkinned(source){
    const clone=source.clone(true),src=[],dst=[];
    source.traverse(o=>src.push(o));clone.traverse(o=>dst.push(o));
    const nodes=new Map();src.forEach((o,i)=>nodes.set(o,dst[i]));
    const bones=new Map();src.forEach(o=>{if(o.isBone)bones.set(o,nodes.get(o));});
    src.forEach(o=>{
      if(!o.isSkinnedMesh)return;
      const copy=nodes.get(o);if(!copy)return;
      const list=o.skeleton.bones.map(b=>bones.get(b));
      if(list.length&&list.every(Boolean))copy.bind(new T.Skeleton(list,o.skeleton.boneInverses.map(m=>m.clone())),o.bindMatrix.clone());
    });
    return clone;
  }
  function poseFPS(gltf,cfg){
    const model=gltf.scene;
    if(gltf.animations&&gltf.animations.length){
      // Freeze the showcase reel at frame 0 (the aim pose used by the
      // reference project). The mixer is only needed to apply that pose.
      const mixer=new T.AnimationMixer(model);
      mixer.clipAction(gltf.animations[0]).play();
      mixer.setTime(0);
    }
    model.updateMatrixWorld(true);
    let minZ=Infinity,maxZ=-Infinity;
    model.traverse(o=>{
      if(!o.isMesh||o.isSkinnedMesh)return;
      if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
      const box=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
      minZ=Math.min(minZ,box.min.z);maxZ=Math.max(maxZ,box.max.z);
    });
    // A rig with only skinned meshes has no static bounds: fall back to a sane
    // default instead of exploding fpsInstance's scale to ~7e7.
    const span=maxZ-minZ;
    const length=Number.isFinite(span)?Math.max(span,1e-6):.35;
    model.traverse(o=>{if(o.isMesh)o.frustumCulled=false;});
    return {model,length,file:cfg.file};
  }
  function fetchFPS(cfg){
    if(!fpsCanLoad())return Promise.resolve(null);
    return root.fetch(cfg.file).then(response=>{
      if(!response.ok)throw new Error('HTTP '+response.status);
      return response.arrayBuffer();
    }).then(buffer=>new T.GLTFLoader().parseAsync(buffer,cfg.file.slice(0,cfg.file.lastIndexOf('/')+1)))
      .then(gltf=>poseFPS(gltf,cfg))
      .catch(error=>{console.warn('Breakwater: first-person model unavailable ('+cfg.file+')',error);return null;});
  }
  root.preloadFPS=function(){
    if(fpsLoading)return fpsLoading;
    fpsLoading=Promise.all(FPS.map(fetchFPS)).then(list=>{fpsAssets=list;return list;});
    return fpsLoading;
  };
  function hideFPSArms(root,show){
    root.traverse(o=>{if(o.isMesh&&o.material&&/^(arms|arms.*)$/i.test(o.material.name||''))o.visible=show;});
  }
  function fpsInstance(index,arms){
    const asset=fpsAssets&&fpsAssets[index],cfg=FPS[index];
    if(!asset||!cfg)return null;
    const rig=group();
    rig.position.set(cfg.pos[0],cfg.pos[1],cfg.pos[2]);
    rig.rotation.set(cfg.rot[0],cfg.rot[1],cfg.rot[2]);
    rig.scale.setScalar(cfg.length/asset.length*100);
    const clone=cloneSkinned(asset.model);
    clone.traverse(o=>{if(o.isMesh){o.userData.bwFPS=true;o.frustumCulled=false;}});
    hideFPSArms(clone,arms);
    rig.add(clone);
    rig.userData.bwFPS=true;
    rig.userData.bwScale=rig.scale.x;
    return rig;
  }
  function fpsPreview(index){
    const asset=fpsAssets&&fpsAssets[index],cfg=FPS[index];
    if(!asset||!cfg)return null;
    const wrap=group();wrap.name=(cfg.tag||TAGS[index])+'_preview';
    const clone=cloneSkinned(asset.model);
    clone.traverse(o=>{if(o.isMesh){o.userData.bwFPS=true;o.frustumCulled=false;}});
    hideFPSArms(clone,false);
    clone.rotation.y=Math.PI;
    clone.scale.multiplyScalar(cfg.preview/asset.length);
    clone.updateMatrixWorld(true);
    const box=new T.Box3();
    clone.traverse(o=>{
      if(!o.isMesh||o.material&&/^arms/i.test(o.material.name||''))return;
      if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
      box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
    });
    if(!box.isEmpty())clone.position.sub(box.getCenter(new T.Vector3()));
    wrap.add(clone);
    return wrap;
  }
  function fpsMuzzle(hand,rig){
    hand.updateMatrixWorld(true);
    const inverse=new T.Matrix4().copy(hand.matrixWorld).invert();
    const points=[];let minZ=Infinity,maxZ=-Infinity;
    const v=new T.Vector3();
    rig.traverse(o=>{
      if(!o.isMesh||!/^base/i.test(o.name))return;
      const position=o.geometry.attributes.position;
      for(let i=0;i<position.count;i++){
        v.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld).applyMatrix4(inverse);
        points.push(v.clone());minZ=Math.min(minZ,v.z);maxZ=Math.max(maxZ,v.z);
      }
    });
    if(!points.length)return {point:new T.Vector3(rig.position.x,rig.position.y,rig.position.z-40),length:0};
    const band=Math.max(.6,(maxZ-minZ)*.012);
    const center=new T.Vector3();let n=0;
    for(const point of points)if(point.z<minZ+band){center.add(point);n++;}
    center.multiplyScalar(1/Math.max(n,1));
    return {point:center,length:maxZ-minZ};
  }
  function fpsLensCenter(hand,rig){
    hand.updateMatrixWorld(true);
    const inverse=new T.Matrix4().copy(hand.matrixWorld).invert();
    const box=new T.Box3();
    rig.traverse(o=>{
      if(!o.isMesh||/arm/i.test(o.name)||!/lens|reticle/i.test(o.name))return;
      if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
      box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
    });
    if(box.isEmpty())return null;
    return box.getCenter(new T.Vector3()).applyMatrix4(inverse);
  }
  function fallbackWeapon(index){
    const model=emitter(index);model.scale.setScalar(.01);return model;
  }
  root.BW_WEAPON_MODEL=function(index) {
    if(!Number.isInteger(index)||index<0||index>=TAGS.length){
      console.warn('Breakwater: unknown weapon index',index);
      return group();
    }
    const wrap=group();wrap.name=TAGS[index]+'_card';
    const withFallback=()=>{if(!wrap.children.length)wrap.add(fallbackWeapon(index));};
    if(!fpsCanLoad()){withFallback();return wrap;}
    if(fpsAssets){
      const preview=fpsPreview(index);
      if(preview)wrap.add(preview);else withFallback();
      return wrap;
    }
    root.preloadFPS().then(()=>{
      const preview=fpsPreview(index);
      if(preview){wrap.clear();wrap.add(preview);}else withFallback();
    });
    return wrap;
  };
  function disposeFPSCache(){
    if(!fpsAssets)return;
    const seen=new Set();
    for(const asset of fpsAssets){
      if(!asset)continue;
      asset.model.traverse(o=>{
        if(o.geometry&&!seen.has(o.geometry)){seen.add(o.geometry);o.geometry.dispose();}
        if(o.skeleton&&!seen.has(o.skeleton)){seen.add(o.skeleton);o.skeleton.dispose();}
        const materials=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];
        for(const material of materials){
          if(seen.has(material))continue;seen.add(material);
          for(const key of ['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap','alphaMap']){
            if(material[key]&&!seen.has(material[key])){seen.add(material[key]);material[key].dispose();}
          }
          material.dispose();
        }
      });
    }
    fpsAssets=null;fpsLoading=null;
  }
  root.BW_FPS={
    files:FPS.map(f=>f.file),
    tags:TAGS.slice(),
    mapping:FPS.map(f=>({tag:f.tag,file:f.file})),
    supported:fpsCanLoad,
    preload:root.preloadFPS,
    assets:()=>fpsAssets,
    dispose:disposeFPSCache
  };
  if(fpsCanLoad())root.preloadFPS();

  // A swept cross section with a parallel-transport frame. Each row controls
  // centre, major/minor radius, twist and puckering over a tailoring seam.
  function loft(parent,material,rows,count=18) {
    const positions=[],uv=[],indices=[];
    const centres=rows.map(r=>V(r[0],r[1],r[2]));
    let side=V(1,0,0);
    for(let r=0;r<rows.length;r++){
      const z=centres[min(rows.length-1,r+1)].clone().sub(centres[max(0,r-1)]).normalize();
      if(abs(side.dot(z))>.96)side=V(0,1,0);
      const y=z.clone().cross(side).normalize();
      side=y.clone().cross(z).normalize();
      const [,,,rx,ry,twist=0,wrinkle=0]=rows[r];
      for(let j=0;j<=count;j++) {
        const a=j*PI*2/count,t=a+twist;
        const k=1+wrinkle*(sin(t*3+.4*r)+.61*sin(5*t-.36*r));
        const p=centres[r].clone().addScaledVector(side,k*rx*cos(t)).addScaledVector(y,k*ry*sin(t));
        positions.push(p.x,p.y,p.z); uv.push(2*j/count,r*.165);
        if(j<count&&r>0){
          const i=(count+1)*r+j;
          indices.push(i-count-1,i-count,i,i,i-count,i+1);
        }
      }
    }
    const g=new T.BufferGeometry();g.setIndex(indices);
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
    add(parent,g,material);
  }
  function pipe(parent,material,points,r,segments=15) {
    const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)));
    return add(parent,new T.TubeGeometry(curve,segments,r,7,false),material);
  }
  function offhand(){
    const g=group(),m=palette();
    const sleeve=[];
    for(let j=0;j<=24;j++){
      const a=j/24;
      const r=4.7+a*3.7+.33*sin(j*1.62)+.19*sin(j*2.74);
      sleeve.push([-17-31*a,-8.4-7*a,-9+30*a,r,r*1.01,.05*sin(j),.038+.06*sin(j*.7)]);
    }
    loft(g,m.fabric,sleeve,28);
    loft(g,m.glove,[[-4,-2,-22,2.2,3.1],[-5,-3.1,-20,3.1,4.4,.03],
      [-7,-3.85,-18,3.16,4.6,.1],[-8,-5.4,-16,3.76,4.17],[-11.4,-6.46,-13.8,3.86,4],
      [-14,-7.78,-11,3.74,4.4],[-17,-8,-9,4.26,4.47],[-19,-9,-6,3.5,4]]);
    // Segmented knuckles curled around the underside, padded thumb on the flank.
    for(let i=0;i<4;i++) {
      const z=-23.25+2.04*i,y=-6.25-.22*i,r=1.04-.056*i;
      loft(g,m.palm,[[-6.5,y+1,z,r,r],[-4.76,y,z,r,r],[-2,y-.44,z,r*.89,r],
        [.6,y-.3,z,r*.9,r],[3.29,y+.13,z-.3,r*.94,r],[4.16,y+1.1,z-.8,r*.9,r],
        [4.24,y+2.5,z-1,r*.83,r*.78],[3.98,y+3,z-1,.15,.09]]);
    }
    loft(g,m.glove,[[-8.9,-3.8,-15,1.7,2.33],[-7,-1.6,-16.75,1.65,2.13],
      [-5.6,-.38,-19.6,1.56,1.8],[-5.6,.27,-21.4,1.37,1.54],
      [-5.23,.48,-23.5,1.36,1.39],[-5.14,.55,-24.34,.82,.98],[-5.06,.55,-24.62,.23,.22]]);
    pipe(g,m.palm,[[-5.48,.98,-24],[-6.33,1.22,-21.6],[-7.57,-.3,-18.53],[-10,-2.55,-16.1]],.18);
    pipe(g,m.grip,[[-7.8,-1.8,-15.5],[-10.42,-2.84,-15.28],[-13.25,-4.69,-12.95]],.67);
    pipe(g,m.strap,[[-8.8,-2.11,-14.9],[-10.32,-2.9,-14.2],[-12.25,-3.98,-12.52]],.51);
    loft(g,m.strap,[[-14,-7.44,-11.91,4.17,4.5],[-14.7,-7.7,-11.4,4.32,4.93],
      [-17.5,-8.5,-8.75,5.14,5.36],[-18.4,-8.7,-7.9,5.26,5.28]]);
    loft(g,m.orange,[[-16.77,-8.2,-9.8,5.2,5.36],[-17.23,-8.44,-9.4,5.22,5.4]]);
    for(let i=0;i<2;i++) {
      pipe(g,m.strap,[[-18-i,-3.66,-7.76],[-24-i,-2.93,-.94],[-31-i,-2.94,5.8],[-40,-4,13]],.25);
    }
    const display=group(g,-15.4,-3.18,-10.1);
    display.rotation.set(.19,-.9,.07);
    panel(display,m.ink,0,0,0,6.53,1.48,4.21,.6,.29);
    panel(display,m.zinc,0,.91,0,5.84,.53,3.76,.5,.12);
    panel(display,m.ink,0,1.27,0,4.74,.28,3.08,.35,.12);
    for(let j=0;j<5;j++)panel(display,m.glow[1],-1.6+j*.79,1.46,.2,.43,.06,1.6,.03,.02);
    return batches(g);
  }
  function forehand(){
    const m=palette(),g=group(),rows=[];
    for(let j=0;j<13;j++){
      const r=4.7+j*.24+.48*sin(j*1.33);
      rows.push([10+j*1.2,-12-j*.41,15+j*1.84,r,r,.03*j,.075]);
    }
    loft(g,m.fabric,rows);
    loft(g,m.glove,[[4.22,-9.44,5,2.7,3.1],[3.64,-9.76,8.6,3,4.71],[4.35,-9.9,11,3.52,4.6],
      [6.6,-11,14.7,4.25,4.65],[10.5,-12.2,17,4.6,4.62]]);
    loft(g,m.strap,[[8,-11.75,14.4,4.57,4.84],[10.27,-12,16.25,5,5.21],[11.92,-12.71,17,5.44,5.52]]);
    for(let i=0;i<4;i++){
      const y=-6.2-i*1.99,z=4.5+i*.68;
      loft(g,m.palm,[[4,y,8,1.06,1.2],[3.4,y,z,1.08,1.17],[1,y,z-2,1.09,1.3],
        [-2.02,y,z-1,.97,1.17],[-2.81,y,z,.92,1.10],[-3.06,y,z+1.3,.83,.81],[-3.14,y,z+2.5,.27,.14]]);
    }
    loft(g,m.glove,[[-2.34,-6,6.38,1.22,1.22],[-3.61,-6.2,8.37,1.42,1.45],
      [-3.14,-6.7,10.84,1.7,1.73],[-2.09,-7.75,12.66,2.26,1.84],[2,-8.79,13.84,2.5,2.59],[5.5,-9.9,14.6,1.71,2]]);
    return batches(g);
  }

  function glowMap() {
    return texture(128,128,(c,w,h)=>{
      const grad=c.createRadialGradient(64,64,1,64,64,64);
      for(const [r,a] of [[0,1],[.16,.95],[.27,.43],[.46,.17],[.68,.08],[1,0]])
        grad.addColorStop(r,'rgba(255,255,255,'+a+')');
      c.fillStyle=grad;c.fillRect(0,0,w,h);
    });
  }
  let smokeTexture;
  function smokeMap() {
    if(smokeTexture)return smokeTexture;
    smokeTexture=texture(64,64,(c,w,h)=>{
      const grad=c.createRadialGradient(w/2,h/2,1,w/2,h/2,w/2);
      for(const [r,a] of [[0,.9],[.3,.55],[.62,.2],[1,0]])grad.addColorStop(r,'rgba(255,255,255,'+a+')');
      c.fillStyle=grad;c.fillRect(0,0,w,h);
    },false);
    return smokeTexture;
  }
  function sparkle(parent,map,color,x=0,y=0,z=0) {
    const s=new T.Sprite(new T.SpriteMaterial({map,color,transparent:true,depthWrite:false,
      blending:T.AdditiveBlending,toneMapped:false}));
    s.position.set(x,y,z);s.visible=false;parent.add(s);return s;
  }

  function viewmodel(arena,map) {
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.015,4);
    scene.environment=arena.scene.environment||null;
    const hand=group(scene);hand.scale.setScalar(.01);
    const fpsModels=[null,null,null],muzzles=[null,null,null];
    const models=TAGS.map((name,i)=>{
      const g=emitter(i);hand.add(g);return g;
    });
    const left=offhand(),right=forehand();hand.add(left,right);
    const flash=sparkle(hand,map,0xff8f39),core=sparkle(hand,map,0xffede2);
    const puff=new T.Sprite(new T.SpriteMaterial({map:smokeMap(),color:0xdccbb4,transparent:true,depthWrite:false,opacity:0}));
    puff.visible=false;hand.add(puff);
    const light=new T.PointLight(0xff7722,0,1.36);
    hand.add(light);
    const ambient=new T.HemisphereLight(0xc6dbfc,0xcd9d83,1.8);
    const key=new T.DirectionalLight(0xffefcd,3.25);
    key.position.set(-2,4,-.3);
    const rim=new T.DirectionalLight(0xa4ddff,2.24);
    rim.position.set(1,.4,1.4);
    scene.add(ambient,key,rim);
    let kick=0,twist=0,lightTime=0,air=0,lower=0,rest=0,roll=0,sway=0,forward=0,land=0,puffTtl=0;
    let lastYaw,lastPitch,previous=-1;
    function event(e){
      if(e.actor?.id!==0)return;
      if(e.type==='shot'){
        kick=min(.99,kick+[.68,.87,.5][e.actor.weapon]);
        lightTime=.073;twist=(Math.random()-.5)*.058;puffTtl=.34;
      }
      if(e.type==='land')land=.042;
      if(e.type==='spawn'){kick=0;air=0;lightTime=0;puffTtl=0;lastYaw=undefined;}
    }
    function attachFPS(){
      let changed=false;
      for(let i=0;i<FPS.length;i++){
        if(fpsModels[i]||!fpsAssets||!fpsAssets[i])continue;
        const rig=fpsInstance(i,true);
        if(!rig)continue;
        hand.add(rig);fpsModels[i]=rig;
        muzzles[i]=fpsMuzzle(hand,rig);
        const cfg=FPS[i],lens=fpsLensCenter(hand,rig),k=cfg.adsScale||1;
        if(lens){
          // Align the optic centre with the camera axis at full ADS. The hand
          // group itself moves to (0,-10,-50.9) at full ADS, so the target
          // hand-local lens position is x=0, y=+10 (world 0,0).
          rig.userData.bwAdsPos=[
            -(cfg.pos[0]+(lens.x-cfg.pos[0])*k),
            10-(cfg.pos[1]+(lens.y-cfg.pos[1])*k),
            (cfg.adsZ||4.3)
          ];
        }
        changed=true;
      }
      if(changed)previous=-1;
      return changed;
    }
    function disposeFPS(){
      fpsModels.forEach((rig,i)=>{
        if(!rig)return;
        hand.remove(rig);
        rig.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton)o.skeleton.dispose();});
        fpsModels[i]=null;muzzles[i]=null;
      });
    }
    function update(dt,s){
      const p=s.player, id=p.weapon, t=s.time;
      // The arena environment loads asynchronously: refresh instead of the
      // permanent null captured at construction, so PBR arms get IBL.
      scene.environment=arena.scene.environment||null;
      hand.visible=p.hp>0 && s.phase!=='finished';
      const useFPS=!!fpsModels[id];
      if(previous!==id){
        models.forEach((g,i)=>g.visible=!fpsModels[i]&&i===id);
        fpsModels.forEach((g,i)=>{if(g)g.visible=i===id;});
        left.visible=right.visible=!useFPS;
        light.color.set(colors[id]); flash.material.color.set(colors[id]);
        if(useFPS&&muzzles[id]){
          const muzzle=muzzles[id].point;
          flash.position.copy(muzzle);core.position.copy(muzzle);
          light.position.set(muzzle.x-4,muzzle.y+8,muzzle.z+4);
          puff.position.set(muzzle.x,muzzle.y+.5,muzzle.z+1.5);
        }else{
          flash.position.set(0,.32,-length[id]-4.2);core.position.copy(flash.position);light.position.set(-7,4,-length[id]-1);
          puff.position.set(0,.26,-length[id]-3.2);
        }
        previous=id;
      }
      const ads=smooth(p.ads),sprint=p.sprint*(1-ads),walk=clamp(p.speed/4)*(1-ads*.76),step=p.stride;
      if(useFPS&&fpsModels[id]){
        const cfg=FPS[id],rig=fpsModels[id],k=1-(1-(cfg.adsScale||1))*ads;
        const adsPos=rig.userData.bwAdsPos||cfg.adsPos||[0,0,0];
        const px=cfg.pos[0]+adsPos[0]*ads,py=cfg.pos[1]+adsPos[1]*ads,pz=cfg.pos[2]+adsPos[2]*ads;
        rig.position.set(px,py,pz);
        rig.scale.setScalar(rig.userData.bwScale*k);
        if(muzzles[id]){
          const muzzle=muzzles[id].point;
          const mx=px+(muzzle.x-cfg.pos[0])*k,my=py+(muzzle.y-cfg.pos[1])*k,mz=pz+(muzzle.z-cfg.pos[2])*k;
          flash.position.set(mx,my,mz);core.position.copy(flash.position);
          light.position.set(mx-4,my+8,mz+4);
          puff.position.set(mx,my+.5,mz+1.5);
        }
      }
      const leftSec=p.reload/(root.BW_WEAPONS?.[id]?.reload || [1.6,1.8,2][id]);
      const change=smooth(p.swap/.36),reload=sin(clamp(leftSec)*PI);
      const yaw=lastYaw==null?0:Math.atan2(sin(p.yaw-lastYaw),cos(p.yaw-lastYaw));
      const pitch=lastPitch==null?0:p.pitch-lastPitch;
      lastYaw=p.yaw;lastPitch=p.pitch;
      const rightSpeed=cos(p.yaw)*p.vx+sin(p.yaw)*p.vz;
      const ease=1-ads*.85;
      roll=approach(roll,clamp(-rightSpeed*.016,-.12,.12)*ease,10,dt);
      sway=approach(sway,clamp(yaw/max(dt,.001)*-.008,-.036,.036)*ease,12,dt);
      forward=approach(forward,clamp(pitch/max(dt,.001)*-.007,-.03,.03)*ease,14,dt);
      rest=approach(rest,s.phase==='round'?1:0,9,dt);
      lower=approach(lower,sprint*.045+change*.32+rest*.24,21,dt);
      air=approach(air,clamp(-p.vy*.005,-.031,.033),12,dt);
      const breath=sin(t*2.7)*.0024*ease;
      hand.position.set(
        (.157-.157*ads)+walk*sin(step)*.009+breath+sway-.042*reload-.059*sprint,
        -.177+.077*ads+breath+walk*cos(step*2)*.005+air+forward-land-lower+.012*reload,
        -.466-.043*ads+kick*.046+.033*reload+.04*change);
      hand.rotation.set(.026*(1-ads)+kick*(.079-.045*ads)-lower*.64-.20*sprint+.28*reload+.16*air,
        .204*(1-ads)+walk*.014*sin(step)+.66*sprint+.31*reload+sway*.7,
        -.034*(1-ads)+roll-.34*sprint+twist*kick-.83*reload-.29*change,'YXZ');
      left.position.set(6*reload,-24*reload*reload,24*reload+2*(id-1));
      left.rotation.set(-.22*reload,.12*reload,.38*reload);
      kick*=exp(-dt*17);land*=exp(-dt*16);
      const k=lightTime/.073;
      light.intensity=k*1.04;flash.visible=core.visible=k>0;
      flash.scale.setScalar(k*(ads?16:28));core.scale.setScalar(k*10);
      lightTime=max(0,lightTime-dt);
      const puffK=puffTtl/.34;
      puff.visible=puffK>0&&hand.visible;
      if(puff.visible){
        puff.material.opacity=.34*puffK*puffK;
        puff.scale.setScalar(2.5+(1-puffK)*6);
        puffTtl=max(0,puffTtl-dt);
      }
      camera.aspect=arena.camera.aspect;
      camera.fov=61-4*ads;
      camera.updateProjectionMatrix();
    }
    function render(){
      if(!hand.visible)return;
      const r=arena.renderer,old=r.autoClear;
      r.autoClear=false;
      try{r.clearDepth();r.render(scene,camera);}
      finally{r.autoClear=old;}
    }
    return {scene,render,update,event,attachFPS,dispose:disposeFPS,status:()=>({active:fpsModels.map(Boolean),visible:fpsModels.map(g=>!!g&&g.visible),fallbackVisible:models.map(g=>g.visible)})};
  }

  // One cached glTF parse. A separate skeleton for each player, shared geometry
  // and texture maps. No CDN, WebGL extension or decoder required by the model.
  let template;
  root.preloadActors=function(){
    if(!template){
      try{
        const str=atob(root.BW_SUIT64);
        const bin=new Uint8Array(str.length);
        for(let i=0;i<str.length;i++)bin[i]=str.charCodeAt(i);
        template=new T.GLTFLoader().parseAsync(bin.buffer,'').then(result=>{
          // Every cloned rig shares this geometry and these materials: tag them
          // so dispose() never deletes GL buffers the cache still owns.
          result.scene.traverse(o=>{
            if(o.geometry)o.geometry.userData.bwShared=true;
            if(o.material)(Array.isArray(o.material)?o.material:[o.material])
              .forEach(m=>m.userData.bwShared=true);
          });
          return result.scene;
        }).catch(error=>{
          console.warn('Breakwater: suit model unavailable; bots will not render',error);
          return null;
        });
      }catch(error){
        console.warn('Breakwater: suit model unavailable; bots will not render',error);
        template=Promise.resolve(null);
      }
    }
    return template;
  };
  function copyRig(source,team) {
    const rig=source.clone(true), original=[],copy=[],bones={};
    source.traverse(node=>original.push(node));
    rig.traverse(node=>copy.push(node));
    const map=new Map(original.map((v,i)=>[v,copy[i]])), skins=new Map();
    const tint=new T.Color(TINT[team]);
    original.forEach((o,i)=>{
      const b=copy[i];
      if(o.isBone)bones[o.name.replace(/^mixamorig/,'').replace(/_0\d+$/,'')]=b;
      if(!b.isSkinnedMesh)return;
      // The source headset is offset above the cap in this export.
      if(b.material.name==='HeadphonesT'){b.removeFromParent();return;}
      let sk=skins.get(o.skeleton);
      if(!sk){
        sk=new T.Skeleton(o.skeleton.bones.map(v=>map.get(v)),o.skeleton.boneInverses);
        skins.set(o.skeleton,sk);
      }
      b.bind(sk,o.bindMatrix);
      b.frustumCulled=false;
      b.castShadow=b.receiveShadow=true;
      b.material=b.material.clone();
      b.material.side=T.FrontSide;
      if(/Plate|GreenCap|Pads/.test(b.material.name)){
        b.material.color.lerp(tint,.64);
        b.material.emissive.copy(tint).multiplyScalar(.17);
      }
    });
    return {rig,bones};
  }

  // Two-link IK. All targets and bend hints are in the avatar's unrotated
  // local frame. Match the end joints to authored foot positions and grips.
  const point=o=>o.getWorldPosition(V());
  function aimJoint(joint,end,target) {
    const start=point(joint),from=point(end).sub(start).normalize();
    const delta=Q().setFromUnitVectors(from,target.clone().sub(start).normalize());
    const rot=joint.parent.getWorldQuaternion(Q());
    joint.quaternion.premultiply(rot.clone().invert().multiply(delta).multiply(rot));
  }
  function chain(a,b,c,hint) {
    const l1=point(a).distanceTo(point(b)),l2=point(b).distanceTo(point(c));
    const qa=a.quaternion.clone(),qb=b.quaternion.clone();
    const neutral=c.getWorldQuaternion(Q());
    return function solve(target){
      a.quaternion.copy(qa);b.quaternion.copy(qb);
      const start=point(a),dir=target.clone().sub(start);
      const len=clamp(dir.length(),abs(l1-l2)+.001,l1+l2-.001);
      dir.normalize();
      const across=hint.clone().addScaledVector(dir,-hint.dot(dir)).normalize();
      const reach=(l1*l1+len*len-l2*l2)/(2*len);
      const mid=start.addScaledVector(dir,reach).addScaledVector(across,sqrt(max(.00001,l1*l1-reach*reach)));
      aimJoint(a,b,mid);aimJoint(b,c,target);
      c.quaternion.copy(b.getWorldQuaternion(Q()).invert().multiply(neutral));
    };
  }
  function avatar(source,parent,team,props,map) {
    const holder=group(parent),local=group(holder);
    const {rig,bones:b}=copyRig(source,team);local.add(rig);
    rig.position.set(-.176,0,.042);
    const hips=b.Hips.position.clone(),spine=b.Spine.quaternion.clone(),head=b.Head.quaternion.clone();
    const limbs=['Left','Right'].map((side,i)=>{
      const k=i===0?1:-1;
      return {
        k,
        leg:chain(b[side+'UpLeg'],b[side+'Leg'],b[side+'Foot'],V(k*.18,0,1)),
        arm:chain(b[side+'Arm'],b[side+'ForeArm'],b[side+'Hand'],V(k*.45,-1,-.08))
      };
    });
    const prop=group(local);prop.scale.setScalar(.01);
    const models=props.map(o=>{const copy=o.clone();prop.add(copy);return copy;});
    const flash=sparkle(prop,map,TINT[team]);
    const teamMat=lit(TINT[team]);
    const patch=add(local,new T.RingGeometry(.07,.087,6),teamMat);
    patch.rotation.z=PI/6;teamMat.side=T.DoubleSide;
    let recoil=0,fall=0,flinch=0;
    const event=e=>{
      if(e.type==='shot')recoil=1;
      if(e.type==='hurt')flinch=1;
      if(e.type==='spawn')fall=flinch=recoil=0;
    };
    function update(dt,p,time) {
      // Reset for local-space IK, then apply the shared world transform.
      holder.position.set(0,0,0);holder.rotation.set(0,0,0);
      fall=p.hp<=0?min(1,fall+dt*2.68):0;
      holder.visible=fall<1;
      if(!holder.visible)return;
      const crouch=p.crouch,step=p.stride,walk=clamp(p.speed/3.6),breath=sin(time*2.9+p.id);
      const drop=.47*crouch+(.016+.043*walk)*(1-.36*cos(2*step))+.1*fall;
      const sway=sin(step)*walk;
      b.Hips.position.copy(hips);b.Hips.position.z-=drop/.914;
      b.Hips.position.y+=(.16*crouch+.034*walk)/.914;
      b.Spine.quaternion.copy(spine);
      b.Spine.rotateX(.31*crouch+.09*walk+.012*breath-.19*flinch-.46*p.pitch);
      b.Spine.rotateY(sway*.13);
      b.Head.quaternion.copy(head);b.Head.rotateX(-.26*crouch-.44*p.pitch);
      const bob=.01*breath+.009*walk*cos(2*step);
      const reload=sin(PI*clamp(p.reload/(root.BW_WEAPONS?.[p.weapon]?.reload||1.6)));
      prop.position.set(-.077+sway*.015,1.454-drop+bob+p.pitch*.22-reload*.17,.285-recoil*.05);
      prop.rotation.set(p.pitch+.08*recoil-.21*reload,PI+.13+.13*sway,.075+reload*.61,'YXZ');
      models.forEach((g,i)=>{g.visible=i===p.weapon;});
      flash.position.set(0,0,-length[p.weapon]-3);
      flash.visible=recoil>.5;flash.scale.setScalar(35*recoil);
      const fw=clamp((sin(p.yaw)*p.vx-cos(p.yaw)*p.vz)/max(.1,p.speed),-1,1);
      const side=clamp((-cos(p.yaw)*p.vx-sin(p.yaw)*p.vz)/max(.1,p.speed),-1,1);
      for(const {k,arm,leg} of limbs){
        const s=k*sway*(.215-.067*crouch);
        const lift=p.grounded?max(0,k*cos(step))*walk*.145:.105+k*.071;
        leg(V(.155*k+side*s,.128+lift,.076*k+s*fw));
        const grip=prop.localToWorld(k>0?V(-6,-8,-13):V(7,-12,9));
        arm(grip);
      }
      patch.visible=p.hp>0;
      patch.position.set(0,2.01-drop,0);
      holder.position.set(p.x,p.y,p.z);
      holder.rotation.set(-1.49*smooth(fall),PI-p.yaw,flinch*.09,'YXZ');
      flinch*=exp(-dt*8);recoil*=exp(-dt*13);
    }
    return {update,event};
  }

  function trails(parent,map) {
    const pool=[],casings=[],puffs=smokeMap();
    const shellGeometry=new T.CylinderGeometry(.014,.017,.055,6);
    const shellMaterial=new T.MeshStandardMaterial({color:0xb9863d,metalness:.85,roughness:.3,emissive:0x2a1603});
    for(let i=0;i<18;i++){
      const mesh=new T.Mesh(shellGeometry,shellMaterial);
      mesh.visible=false;parent.add(mesh);
      casings.push({mesh,ttl:0,v:V(),spin:V()});
    }
    let next=0;
    function fire(e){
      const p=e.actor;if(!p||!e.point)return;
      let o=pool.find(x=>x.ttl<=0);
      if(!o){
        const g=group(parent),geometry=new T.BufferGeometry().setFromPoints([V(),V()]);
        const mat=new T.LineBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
        const line=new T.Line(geometry,mat);line.frustumCulled=false;g.add(line);
        const impact=sparkle(g,map,0xffffff);
        const puff=new T.Sprite(new T.SpriteMaterial({map:puffs,color:0xd9cbb4,transparent:true,depthWrite:false,opacity:0}));
        puff.visible=false;g.add(puff);
        o={g,line,impact,puff,ttl:0,puffTtl:0};pool.push(o);
      }
      const color=TINT[p.team],pos=o.line.geometry.attributes.position;
      const a=p.id===0?.17:0,f=p.id===0?.79:.46;
      pos.setXYZ(0,p.x+sin(p.yaw)*f+a*cos(p.yaw),p.y+p.eye-.17+sin(p.pitch)*f,p.z-cos(p.yaw)*f+a*sin(p.yaw));
      pos.setXYZ(1,...e.point);pos.needsUpdate=true;
      o.line.material.color.set(color);o.impact.material.color.set(color);
      o.line.material.opacity=.73;o.line.visible=true;
      o.impact.visible=true;o.impact.material.opacity=1;o.impact.position.fromArray(e.point);
      o.ttl=.125;o.g.visible=true;
      o.puffTtl=.55;o.puff.visible=true;
      o.puff.material.opacity=.3;o.puff.scale.setScalar(.4);
      o.puff.position.set(e.point[0]+(Math.random()-.5)*.07,e.point[1]+.05,e.point[2]+(Math.random()-.5)*.07);
      // A spent energy cell arcs away from the emitter; purely cosmetic.
      const c=casings[next=(next+1)%casings.length];
      const rx=cos(p.yaw),rz=sin(p.yaw),fx=sin(p.yaw),fz=-cos(p.yaw);
      c.mesh.position.set(p.x+rx*.2+fx*.05,p.y+(p.id===0?(p.eye||1.63)-.12:1.3),p.z+rz*.2+fz*.05);
      c.v.set(rx*(1.4+Math.random()*.8)+fx*(-.25+Math.random()*.2),1.05+Math.random()*.45,rz*(1.4+Math.random()*.8)+fz*(-.25+Math.random()*.2));
      c.spin.set((Math.random()-.5)*22,(Math.random()-.5)*16,(Math.random()-.5)*22);
      c.ttl=1.15;c.mesh.visible=true;
    }
    function animate(dt){
      for(const o of pool){
        if(o.ttl>0){
          const a=o.ttl/.125;
          o.line.material.opacity=a*a*.73;o.impact.material.opacity=a;
          o.impact.scale.setScalar(.54*(1.8-a));
          o.ttl-=dt;
          if(o.ttl<=0){o.impact.visible=false;o.line.visible=false;}
        }
        if(o.puffTtl>0){
          const k=o.puffTtl/.55;
          o.puff.material.opacity=.3*k*k;
          o.puff.scale.setScalar(.4+(1-k)*.75);
          o.puff.position.y+=dt*.16;
          o.puffTtl-=dt;
          if(o.puffTtl<=0)o.puff.visible=false;
        }
        o.g.visible=o.ttl>0||o.puffTtl>0;
      }
      for(const c of casings)if(c.ttl>0){
        c.v.y-=9.2*dt;
        c.mesh.position.addScaledVector(c.v,dt);
        if(c.mesh.position.y<.025){c.mesh.position.y=.025;c.v.y*=-.32;c.v.x*=.55;c.v.z*=.55;c.spin.multiplyScalar(.4);}
        c.mesh.rotation.x+=c.spin.x*dt;c.mesh.rotation.y+=c.spin.y*dt;c.mesh.rotation.z+=c.spin.z*dt;
        c.ttl-=dt;if(c.ttl<=0)c.mesh.visible=false;
      }
    }
    return {fire,animate};
  }
  root.createActors=function(arena){
    const parent=group(arena.scene),map=glowMap(),fp=viewmodel(arena,map);
    const fx=trails(parent,map),bots=[];
    let released=false;
    const ready=Promise.all([root.preloadActors(),root.preloadFPS?root.preloadFPS():Promise.resolve(null)]).then(([source])=>{
      if(released)return;
      fp.attachFPS?.();
      // A missing suit degrades to the procedural emitters instead of an
      // unhandled rejection that would leave the bots unspawned silently.
      if(!source){console.warn('Breakwater: bot avatars unavailable');return;}
      const props=TAGS.map((_,i)=>emitter(i,false));
      for(let id=1;id<=5;id++)bots[id]=avatar(source,parent,id<3?0:1,props,map);
    });
    function update(dt,s) {
      for(const p of s.players)if(p.id!==0)bots[p.id]?.update(dt,p,s.time);
      fx.animate(dt);fp.update(dt,s);
    }
    function event(e) {
      const who=e.type==='hurt'?e.target:e.actor;
      if(who)bots[who.id]?.event(e);
      if(e.type==='shot')fx.fire(e);
      fp.event(e);
    }
    function dispose(){
      released=true;fp.dispose?.();parent.removeFromParent();
      // Shared suit geometry/materials and the cached palette paints survive a
      // restart; per-match textures (tagged bwDisposable) are freed.
      const resources=new Set([map]);
      for(const item of [parent,fp.scene])item.traverse(o=>{
        if(o.geometry&&!o.isSkinnedMesh&&!o.isSprite&&!o.geometry.userData?.bwShared)resources.add(o.geometry);
        if(o.material&&!o.material.userData?.bwShared)resources.add(o.material);
        if(o.material?.map?.userData?.bwDisposable)resources.add(o.material.map);
        if(o.skeleton)resources.add(o.skeleton);
      });
      for(const item of resources)item.dispose();
    }
    return {ready,update,event,render:fp.render,dispose,viewmodel:fp};
  };
})(globalThis);

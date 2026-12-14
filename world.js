// Villafranca • ground units: metres east (x), metres south (z). No external I/O.
(function (root) {
  'use strict';
  const { PI, sin, cos, hypot, floor, abs, atan2, max, min } = Math;
  const TAU = PI*2, clamp = (x,a,b)=>max(a,min(b,x));
  const district = (x,z,size)=>floor(x/size)+','+floor(z/size);
  const angleDiff = (a,b)=>atan2(sin(a-b),cos(a-b));
  const mix = (a,b,t)=>a+(b-a)*t;
  const dist = ([x,z],[a,b])=>hypot(x-a,z-b);
  function random(seed) {
    return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  }
  // The Renderpeople walk cycle is a slow 2.23 s loop. Map ground speed to a
  // believable cadence: walk 5 m/s -> ~1.05 s cycle, sprint 10.5 m/s -> ~0.73 s.
  function cadence(speed) {
    if(!(speed>.15)) return 0;
    return clamp(speed/2.35,.55,3.05);
  }
  // Optional assets must never be able to stop the tour or escape as an
  // unhandled rejection. A missing loader behaves like a failed request.
  function safeLoad(loader,url,onLoad,onError) {
    try {
      if(!loader || typeof loader.load!=='function') throw new Error('loader unavailable');
      loader.load(url,onLoad,undefined,error=>{ if(onError) onError(error||new Error('load failed')); });
      return true;
    } catch(error) {
      if(onError) onError(error);
      return false;
    }
  }

  // Collision polygons are indexed separately from graphics: exact even when a street is out of view.
  function obstacles(buildings=[],bounds) {
    const cells = new Map(), empty = [];
    for (const {points} of buildings) {
      if (!points || points.length<3) continue;
      const X=points.map(p=>p[0]), Z=points.map(p=>p[1]);
      const left=min(...X)-7,right=max(...X)+7,top=min(...Z)-7,bottom=max(...Z)+7;
      for (let i=floor(left/18);i<=floor(right/18);i++) {
        for (let j=floor(top/18);j<=floor(bottom/18);j++) {
          const key=i+','+j;
          if (!cells.has(key)) cells.set(key,[]);
          cells.get(key).push(points);
        }
      }
    }
    const near=(x,z)=>cells.get(district(x,z,18))||empty;
    function nearest(x,z,points) {
      let inside=false, d=Infinity, dx=0,dz=0;
      for(let i=0,j=points.length-1;i<points.length;j=i++) {
        const [a,b]=points[j],[c,e]=points[i], u=c-a,v=e-b;
        if ((b>z)!==(e>z) && x < a+(z-b)*u/v) inside=!inside;
        const t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1);
        const rx=x-a-u*t, rz=z-b-v*t, squared=rx*rx+rz*rz;
        if(squared<d) {d=squared; dx=rx;dz=rz;}
      }
      return {inside,dx,dz,d:Math.sqrt(d)};
    }
    function solid(x,z,r=0) {
      for(const points of near(x,z)) {
        const {inside,d}=nearest(x,z,points);
        if(inside||d<r) return true;
      }
      return false;
    }
    function resolve(p,r) {
      if(bounds) {
        p.x=clamp(p.x,bounds.left,bounds.right);
        p.z=clamp(p.z,bounds.top,bounds.bottom);
      }
      for(let n=0;n<3;n++) {
        let changed=false;
        for(const points of near(p.x,p.z)) {
          const {inside,d,dx,dz}=nearest(p.x,p.z,points);
          if(!inside&&d>=r) continue;
          if(d<1e-6) {p.x+=.0001;p.z+=.0001;}
          else {
            const push=(inside?-r:r)/d-1;
            p.x+=dx*push; p.z+=dz*push;
          }
          changed=true;
        }
        if(!changed) break;
      }
    }
    function clearance(x,z,u,v,limit) {
      let clear=limit;
      for(const points of near(x,z)) {
        for(let i=0,j=points.length-1;i<points.length;j=i++) {
          const [a,b]=points[j],[c,e]=points[i], dx=c-a,dz=e-b,det=u*dz-v*dx;
          if(abs(det)<.000001) continue;
          const t=((a-x)*dz-(b-z)*dx)/det, s=((a-x)*v-(b-z)*u)/det;
          if(t>=0&&t<=clear+.26&&s>=0&&s<=1) clear=max(.1,t-.26);
        }
      }
      return clear;
    }
    return {solid,resolve,clearance};
  }

  function movement(index,spawn) {
    const body={
      teleport({x=0,z=0,yaw=0}={}) {
        Object.assign(body,{x,z,yaw,face:yaw,stride:0,run:0,speed:0});
        index.resolve(body,.33);
      },
      step(dt,input={}) {
        body.yaw+=input.turn||0;
        const f=input.forward||0, r=input.right||0, c=cos(body.yaw), s=sin(body.yaw);
        const speed=(input.sprint?10.5:5)*dt/max(1,hypot(f,r));
        const dx=(f*s+r*c)*speed,dz=(r*s-f*c)*speed;
        const count=Math.ceil(hypot(dx,dz)/.19);
        const {x,z}=body;
        for(let i=0;i<count;i++) {
          body.x+=dx/count; body.z+=dz/count;
          index.resolve(body,.33);
        }
        const moved=hypot(body.x-x,body.z-z);
        body.speed=dt>0?moved/dt:0;
        body.stride+=moved*(input.sprint?1.88:2.56);
        body.run=mix(body.run,min(1,moved/(dt*4||1)),1-Math.exp(-14*dt));
        const desired=count ? atan2(dx,-dz):body.yaw;
        body.face+=angleDiff(desired,body.face)*(1-Math.exp(-14*dt));
      }
    };
    body.teleport(spawn);
    return body;
  }
  if(typeof module!=='undefined'&&module.exports) module.exports={obstacles,movement,cadence,safeLoad};
  root.createWorld=createWorld;
  root.VF_WORLD={obstacles,movement};

  // Tiled surfaces and cutout details are hand-drawn at startup, not streamed.
  function materials(T, renderer) {
    const rand=random(769);
    function texture(size,paint) {
      const sheet=document.createElement('canvas');
      sheet.width=sheet.height=size;
      const g=sheet.getContext('2d');
      paint(g,size);
      const tex=new T.CanvasTexture(sheet);
      tex.colorSpace=T.SRGBColorSpace;
      tex.wrapS=tex.wrapT=T.RepeatWrapping;
      tex.anisotropy=4;
      return tex;
    }
    function masonry(cols,rows,grout,edge) {
      return texture(256,(g,w)=>{
        const dx=w/cols,dy=w/rows;
        g.fillStyle=grout;g.fillRect(0,0,w,w);
        for(let j=0;j<rows;j++) for(let i=-1;i<cols;i++) {
          const x=(i+(j%2)/2)*dx, y=j*dy, tone=floor(212+rand()*43);
          g.fillStyle='rgb('+tone+','+tone+','+tone+')';
          g.fillRect(x+edge,y+edge,dx-edge,dy-edge);
          g.fillStyle='rgba(255,255,255,.35)';
          g.fillRect(x+edge,y+edge,dx-edge,1);
          g.fillStyle='rgba(24,16,8,.11)';
          g.fillRect(x+edge,y+dy-1,dx-edge,1);
        }
        for(let i=0;i<4000;i++) {
          g.fillStyle=rand()>.5?'#ffffff20':'#30201010';
          g.fillRect(rand()*w,rand()*w,1.5,1.5);
        }
      });
    }
    // 4 × 4 atlas. Slots 1–4: windows; 5–8: doors; 9–12: sacred architecture.
    const atlas=texture(1024,g=>{
      const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
      const disc=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=c;g.fill();};
      const frame=(x,y,w,h,c)=>{
        g.beginPath();g.arc(x+w/2,y+w/2,w/2,PI,TAU);
        g.lineTo(x+w,y+h);g.lineTo(x,y+h);g.closePath();g.fillStyle=c;g.fill();
      };
      for(let n=0;n<16;n++) {
        g.save();g.translate(n%4*256,floor(n/4)*256);
        if(n===0) rect(0,0,256,256,'#ffffff');
        else if(n<=8) {
          const shutter=['#37675d','#495c6d','#9c503c','#72453b'][n%4];
          const surround=['#f8dfb4','#dbb694','#ffeac3','#b58365'][n%4];
          if(n<5) {
            rect(5,8,246,240,'#8b5c49');
            rect(5,5,246,233,surround);
            rect(41,20,174,206,'#263542');
            const glass=g.createLinearGradient(0,24,0,205);
            glass.addColorStop(0,'#182538');glass.addColorStop(.78,'#426075');glass.addColorStop(1,'#2c3542');
            rect(51,30,154,186,glass);
            rect(55,31,35,180,'#eed3ad55');rect(179,31,23,180,'#fff9de44');
            rect(124,24,8,196,surround);rect(48,92,160,6,surround);
            for(const x of [9,209]) {
              rect(x,15,38,212,shutter);
              for(let y=25;y<218;y+=10) rect(x+4,y,30,3,'#131e2860');
            }
            rect(4,228,248,12,'#ffe0b8');rect(5,10,246,36,'#16091833');
            if(n===3) {
              rect(52,194,152,25,'#ae5036');
              for(let i=0;i<54;i++) disc(54+rand()*148,170+rand()*24,5+rand()*9,i%3?'#467145':'#d83231');
            }
          } else {
            rect(5,4,246,248,surround);rect(22,17,212,235,'#342429');
            rect(36,41,184,206,shutter);
            for(let x of [45,137]) for(let y of [51,150]) {
              rect(x,y,74,85,'#1b182944');rect(x+6,y+4,62,76,shutter);
              rect(x+6,y+76,62,4,'#fff6c435');
            }
            rect(127,41,3,206,'#282021');
            disc(114,142,6,'#e6a644');disc(142,142,6,'#ffcb70');
          }
        } else if(n<=11) {
          frame(6,4,244,248,n===9?'#9f5639':'#f8cd96');
          frame(14,9,228,243,n===9?'#e3925e':'#ac6b4a');
          frame(26,18,204,234,'#37252a');
          if(n===10) {
            frame(37,28,182,224,'#674439');
            for(let x=48;x<218;x+=16) rect(x,116,3,136,'#47292a');
            rect(125,40,6,212,'#352329');
            for(let y of [113,192]) rect(31,y,194,7,'#272531');
            disc(110,163,6,'#e7af59');disc(146,163,6,'#e7af59');
          } else if(n===11) {
            frame(42,33,172,208,'#537b82');rect(121,34,14,202,'#342832');
            for(let y=107;y<232;y+=53) rect(40,y,178,8,'#342832');
          }
          for(let side of [3,222]) rect(side,115,31,11,'#ffcf90');
        } else if(n===12) {
          for(const [r,c] of [[123,'#784736'],[116,'#f9cc8d'],[100,'#744b36'],[97,'#fff1d2']]) disc(128,128,r,c);
          g.translate(128,128);
          for(let i=0;i<12;i++) {g.rotate(PI/6);rect(-4,-86,8,19,'#49383a');}
          g.rotate(-.8);rect(-5,-51,10,60,'#483238');g.rotate(2.8);rect(-4,-72,8,84,'#483238');
        } else if(n===13) {
          rect(0,0,256,256,'#bb2632');rect(0,64,256,128,'#ffcc41');
        } else if(n===14) {
          rect(0,0,256,256,'#be2633');rect(92,77,72,88,'#f8cb64');rect(104,86,48,65,'#be2633');
          disc(128,121,15,'#f4c555');
        } else {
          rect(0,0,256,256,'#254c91');
          for(let i=0;i<12;i++) disc(128+58*sin(i*PI/6),128+78*cos(i*PI/6),7,'#ffde68');
        }
        g.restore();
      }
    });
    const material=(map,extra={})=>new T.MeshStandardMaterial({map,vertexColors:true,side:T.DoubleSide,roughness:.86,metalness:0,envMapIntensity:.55,...extra});
    // First-frame leaf-sprig pair for the foreground tree cards. The shared
    // leaf.jpg / leaf-alpha.jpg (CC0, same files as the arena) replace it.
    function leafFallback() {
      const r=random(431), leaves=[];
      for(let i=0;i<56;i++) {
        leaves.push({x:8+r()*240,y:8+r()*240,a:r()*PI,len:16+r()*28,wid:7+r()*10,tone:r()});
      }
      const paint=(g,alpha)=>{
        g.fillStyle='#000000'; g.fillRect(0,0,256,256);
        for(const l of leaves) {
          g.save(); g.translate(l.x,l.y); g.rotate(l.a);
          g.beginPath(); g.ellipse(0,0,l.len/2,l.wid/2,0,0,TAU);
          if(alpha) g.fillStyle='#ffffff';
          else {
            const v=floor(110+l.tone*70);
            g.fillStyle='rgb('+floor(v*.5)+','+v+','+floor(v*.36)+')';
          }
          g.fill(); g.restore();
        }
      };
      const map=texture(256,g=>paint(g,false));
      const alpha=texture(256,g=>paint(g,true));
      alpha.colorSpace=T.NoColorSpace;
      return {map,alpha};
    }
    const leafPair=leafFallback();
    // Generated sheets are only the immediate first-frame fallback. The
    // photographic CC0 maps below replace them asynchronously when available.
    const mats={
      plain:material(atlas,{alphaTest:.48}),
      brick:material(masonry(8,22,'#fff8df',1)),
      tile:material(masonry(16,8,'#a39791',1.3)),
      plaster:new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.92,metalness:0,envMapIntensity:.5}),
      plaster2:new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.95,metalness:0,envMapIntensity:.45}),
      paving:material(masonry(8,10,'#b6a795',1.5)),
      ground:new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.97,metalness:0,envMapIntensity:.35}),
      leaves:new T.MeshStandardMaterial({map:leafPair.map,alphaMap:leafPair.alpha,alphaTest:.38,vertexColors:true,side:T.DoubleSide,roughness:.84,metalness:0,envMapIntensity:.35})
    };
    const state={pbr:{brick:false,plaster:false,plaster2:false,tile:false,paving:false,leaves:false},sky:false,environment:false,failed:0,started:false};
    // In Node only the CanvasTexture fallbacks are exercised; the browser has Image.
    const canLoad=typeof root.Image==='function' && !!root.document && typeof root.document.createElementNS==='function' && !!T.TextureLoader;
    let loader=null;
    try { if(canLoad) loader=new T.TextureLoader(); } catch { loader=null; }
    const anisotropy=min(4,(renderer&&renderer.capabilities&&renderer.capabilities.getMaxAnisotropy?renderer.capabilities.getMaxAnisotropy():1)||1);
    let closed=false;
    function load(file,srgb=true,folder='arena') {
      return new Promise(resolve=>{
        if(!loader||!file) { resolve(null); return; }
        let done=false;
        safeLoad(loader,'assets/'+folder+'/'+file,tex=>{
          if(done) return; done=true;
          if(closed) { tex.dispose?.(); resolve(null); return; }
          tex.wrapS=tex.wrapT=T.RepeatWrapping;
          if(srgb) tex.colorSpace=T.SRGBColorSpace;
          tex.anisotropy=anisotropy;
          resolve(tex);
        },error=>{
          if(done) return; done=true;
          state.failed++;
          console.warn('La Yincana: texture unavailable ('+file+').',error?.message||error);
          resolve(null);
        });
      });
    }
    // Poly Haven CC0 sets shared with the Mercado arena. `.n` is the OpenGL
    // normal map and `.arm` packs AO/roughness/metalness.
    const specs={
      brick:{map:'brick_wall_04.jpg',normal:'brick_wall_04.n.jpg',arm:'brick_wall_04.arm.jpg',normalScale:.85},
      plaster:{map:'white_stucco.jpg',normal:'white_stucco.n.jpg',normalScale:.7,roughness:.92},
      plaster2:{map:'rough_plaster_brick_04.jpg',normal:'rough_plaster_brick_04.n.jpg',normalScale:.6,roughness:.95},
      tile:{map:'clay_roof_tiles_02.jpg',normalScale:.7,roughness:.86},
      paving:{map:'cobblestone_floor_08.jpg',normal:'cobblestone_floor_08.n.jpg',arm:'cobblestone_floor_08.arm.jpg',normalScale:.85},
      leaves:{map:'leaf-sprig.jpg',alpha:'leaf-sprig-alpha.jpg',folder:'tour'}
    };
    function apply(kind,maps,spec) {
      const mat=mats[kind]; if(!mat) return;
      if(maps.map) {
        const old=mat.map; mat.map=maps.map;
        if(old&&old.isCanvasTexture) old.dispose();
      }
      if(maps.alpha) {
        const old=mat.alphaMap; mat.alphaMap=maps.alpha;
        if(old&&old.isCanvasTexture) old.dispose();
      }
      if(maps.normal) {
        mat.normalMap=maps.normal;
        mat.normalScale=new T.Vector2(spec.normalScale||.7,spec.normalScale||.7);
      }
      if(maps.arm) {
        mat.aoMap=maps.arm; mat.roughnessMap=maps.arm; mat.aoMapIntensity=.85; mat.roughness=1;
      } else if(maps.map&&spec.roughness) mat.roughness=spec.roughness;
      mat.needsUpdate=true;
      state.pbr[kind]=!!(maps.map||maps.normal||maps.arm);
    }
    function upgrade() {
      if(!loader||state.started) return;
      state.started=true;
      for(const [kind,spec] of Object.entries(specs)) {
        const folder=spec.folder||'arena';
        Promise.all([load(spec.map,true,folder),load(spec.normal,false,folder),load(spec.arm,false,folder),load(spec.alpha,false,folder)])
          .then(([map,normal,arm,alpha])=>{
            if(closed) { map?.dispose?.(); normal?.dispose?.(); arm?.dispose?.(); alpha?.dispose?.(); return; }
            if(!map&&!normal&&!arm) return;
            apply(kind,{map,normal,arm,alpha},spec);
          })
          .catch(error=>{ state.failed++; console.warn('La Yincana: material upgrade skipped ('+kind+').',error?.message||error); });
      }
    }
    function dispose() {
      closed=true;
      for(const mat of Object.values(mats)) {
        for(const key of ['map','normalMap','roughnessMap','aoMap','alphaMap']) {
          const tex=mat[key]; if(tex&&tex.isTexture) tex.dispose();
        }
        mat.dispose();
      }
    }
    return {mats,state,load,upgrade,dispose,canLoad:!!loader};
  }

  // A batch collects many little surfaces into one GPU draw, in metre space.
  function batch(T,scene,mats) {
    let batches={};
    const palette=new Map();
    function face(kind,color,a,b,c,d,tile=0,uv=null,shade=1) {
      const out=batches[kind]||(batches[kind]={p:[],c:[],uv:[],indices:[]});
      if(!palette.has(color)) palette.set(color,new T.Color(color));
      const {r,g,b:blue}=palette.get(color), base=out.p.length/3;
      const left=tile%4*.25+.002, bottom=.75-floor(tile/4)*.25+.002;
      for(let i=0;i<(d?4:3);i++) {
        const v=i===0?a:i===1?b:i===2?c:d;
        out.p.push(v[0],v[1],v[2]);
        const m=i<2?shade:1;
        out.c.push(r*m,g*m,blue*m);
        if(uv) out.uv.push(uv[i*2],uv[i*2+1]);
        else out.uv.push(left+(i===1||i===2?.246:0),bottom+(i>1?.246:0));
      }
      out.indices.push(base,base+1,base+2);
      if(d) out.indices.push(base,base+2,base+3);
    }
    function solid(a,b,c,d,color) {face('plain',color,a,b,c,d);}
    // The local x axis points right and local z projects towards the observer.
    function wall(x,z,u=1,v=0) {
      const point=(a,y,b=0)=>[x+u*a-v*b,y,z+v*a+u*b];
      function panel(a,y,w,h,b,color,tile=0) {
        face('plain',color,point(a-w/2,y,b),point(a+w/2,y,b),point(a+w/2,y+h,b),point(a-w/2,y+h,b),tile);
      }
      function block(a,y,w,h,b,d,color) {
        const A=point(a-w/2,y,b),B=point(a+w/2,y,b),C=point(a+w/2,y,b+d),D=point(a-w/2,y,b+d);
        const E=point(a-w/2,y+h,b),F=point(a+w/2,y+h,b),G=point(a+w/2,y+h,b+d),H=point(a-w/2,y+h,b+d);
        solid(D,C,G,H,color);solid(B,A,E,F,color);solid(A,D,H,E,color);
        solid(C,B,F,G,color);solid(E,H,G,F,color);solid(A,B,C,D,color);
      }
      return {point,panel,block};
    }
    function prism(x,y,z,r0,r1,h,N,color,rotation=0,material='plain') {
      const top=[x,y+h,z];
      for(let i=0;i<N;i++) {
        const a=rotation+TAU*(i-.5)/N,b=a+TAU/N;
        const A=[x+sin(a)*r0,y,z+cos(a)*r0],B=[x+sin(b)*r0,y,z+cos(b)*r0];
        const C=[x+sin(b)*r1,y+h,z+cos(b)*r1],D=[x+sin(a)*r1,y+h,z+cos(a)*r1];
        const uv=material==='plain'?null:[0,0,hypot(B[0]-A[0],B[2]-A[2])/2,0,hypot(B[0]-A[0],B[2]-A[2])/2,h/2,0,h/2];
        face(material,color,A,B,C,r1?D:null,0,uv,.79);
        if(r1) solid(D,C,top,null,color);
      }
    }
    function finish(casts=true) {
      const group=new T.Group();
      for(const [kind,b] of Object.entries(batches)) {
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
        geo.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
        geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
        geo.setIndex(b.indices);
        geo.computeVertexNormals();geo.computeBoundingSphere();
        const item=new T.Mesh(geo,mats[kind]);item.receiveShadow=true;item.castShadow=casts;
        group.add(item);
      }
      scene.add(group);batches={};
      return group;
    }
    return {face,solid,wall,prism,finish};
  }
  
  function centre(points) {
    const c=[0,0];
    for(const [x,z] of points) {c[0]+=x; c[1]+=z;}
    return c.map(n=>n/points.length);
  }
  const iron=0x283541, cream=0xffdaa1, brickRed=0xe69a63, wood=0x68352a;
  function facade(b,w,h,rand,mark,isFront) {
    if(w<2) return;
    const {block,panel}=b;
    const arched=mark==='plaza'||mark==='bobadilla';
    const church=mark==='santa'||mark==='carmen'||mark==='portal';
    const levels=clamp(Math.round(h/3.3),1,6);
    const count=clamp(floor(w/(church?4:3.2)),1,12);
    const step=w/count, dy=h/levels;
    const motif=floor(rand()*4);
    const portal=floor(count/2);
    function balcony(a,y,width) {
      block(a,y-.14,width+.2,.15,0,.62,cream);
      block(a,y+.65,width,.055,.55,.05,iron);
      block(a,y+.18,width,.035,.55,.05,iron);
      const n=Math.ceil(width/.22);
      for(let j=0;j<=n;j++) panel(a-width/2+width*j/n,y,.033,.68,.57,iron);
      for(let s of [-1,1]) block(a+s*width/2,y+.65,.055,.055,0,.59,iron);
      if(rand()>.4) {
        block(a,y+.48,.88,.18,.48,.23,0xb24a32);
        for(let i=0;i<6;i++) {
          const x=a-.4+i*.16;
          block(x,y+.63,.15,.12,.5,.2,0x496830);
          block(x,y+.71,.12,.12,.6,.1,i%2?0xf94139:0xff9443);
        }
      }
    }
    if(church) {
      block(w/2,.01,w,1.07,0,.09,0xdca978);
      block(w/2,h-.56,w,.25,0,.23,cream);
      block(w/2,h-.98,w,.14,0,.18,0x9b5236);
      if(isFront) {
        const arcades=mark==='carmen'?3:1;
        for(let k=0;k<arcades;k++) {
          const center=w/2+(k-(arcades-1)/2)*3.5;
          const size=mark==='portal'?3.1:mark==='santa'?5.2:3.6;
          panel(center,.01,size,size*1.36,.14,0xffffff,k===1||arcades===1?10:9);
          for(let s of [-1,1]) {
            block(center+s*(size*.5-.12),0,.37,size*.8,.06,.3,cream);
            block(center+s*(size*.5-.12),size*.8,.64,.2,.06,.4,cream);
          }
        }
        if(mark==='carmen') {
          block(w/2,5.25,12,.34,0,.52,cream);
          panel(w/2,5.9,2.25,2.7,.16,0xffffff,9);
          panel(w/2,9.1,2.16,2.74,.16,0xffffff,11);
          for(const x of [-5,5]) block(w/2+x,.1,.54,h,.03,.3,0xf4b174);
        }
      }
      for(let i=0;i<count;i++) {
        const x=(i+.5)*step;
        if(isFront&&abs(x-w/2)<(mark==='carmen'?5.9:3.5)) continue;
        panel(x,h*.49,1.52,h*.27,.07,0xffe6c3,11);
        if(step>3) {
          block(x-step*.47,0,.69,h-.4,.02,.32,brickRed);
          block(x-step*.47,h*.56,.82,.24,.03,.41,cream);
        }
      }
      return;
    }
    block(w/2,.015,w,.48,0,.05,arched?0xbc8052:0xb39073);
    block(w/2,h-.16,w,.18,.01,.25,wood);
    if(arched) {
      for(let i=0;i<count*2;i++) panel((i+.5)*step/2,h-2.61,min(1.34,step*.44),1.82,.06,0xffdeaf,9);
      block(w/2,h-2.75,w,.18,0,.22,cream);
      block(w/2,h-.52,w,.14,0,.34,0xa36544);
    }
    for(let i=0;i<count;i++) {
      const x=(i+.5)*step;
      const windowSize=min(1.76,step*.65);
      const door=i===portal;
      if(mark==='plaza') panel(x,.02,step+.04,3.4,.085,0xffe6bf,9);
      else if(door) panel(x,.03,min(step*.89,arched?2.85:1.76),min(dy*.94,arched?3.62:2.7),.08,0xffffff,arched?10:5+motif);
      else panel(x,.89,windowSize,min(1.58,dy*.56),.075,0xfef1df,1+motif);
      for(let j=1;j<levels-(arched?1:0);j++) {
        const balconyHere=j===1&&(arched||rand()>.67);
        const y=j*dy+(balconyHere?.33:.7);
        const high=min(dy*.67,balconyHere?2.32:1.74);
        panel(x,y,windowSize,high,.06,0xffffff,1+motif);
        if(balconyHere) balcony(x,y,min(step-.25,arched?2.49:1.97));
        else panel(x,y-.11,windowSize+.08,.12,.08,cream);
      }
    }
    if(mark==='plaza'&&isFront) {
      for(let i=0;i<3;i++) {
        const x=w/2+(i-1)*2.04;
        block(x,4.2,.055,3.65,.28,.06,iron);
        panel(x+.82,6.67,1.64,1.11,.35,0xffffff,13+i);
      }
    }
  }

  function houses(T,b,buildings,pois) {
    const plaster=[0xffefce,0xffce8e,0xffdcaa,0xffe6c1,0xfff3d3,0xeaa379,0xffba77,0xf8c68f];
    const tiles=[0xc7754b,0xee8856,0xb7553e,0xda6744,0xe6844c];
    for(const house of buildings) {
      if(house.points.length<3) continue;
      const mark=house.landmark;
      const points=house.points.slice();
      const [cx,cz]=centre(points);
      const rand=random(floor(cx*127853+cz*34713));
      // With the +z outward frame, a negative signed area means the walls already face out.
      const poly=points.map(([x,z])=>new T.Vector2(x,z));
      if(T.ShapeUtils.area(poly)>0) points.reverse();
      const h=clamp(house.height||7,2.8,22), brick=!!mark||rand()<.34;
      const color=brick?(mark?brickRed:rand()>.5?0xf1a070:0xf2b685):plaster[floor(rand()*plaster.length)];
      // A quarter of the rendered plaster houses use the weathered Map 04
      // set, so the reused photographic stock does not repeat identically.
      const wallKind=brick?'brick':floor(abs(cx*.37+cz*.53))%4===0?'plaster2':'plaster';
      const roof=tiles[floor(rand()*tiles.length)];
      const sides=points.map(([x,z],i)=>{
        const [xx,zz]=points[(i+1)%points.length];
        const w=hypot(xx-x,zz-z),u=(xx-x)/(w||1),v=(zz-z)/(w||1);
        const target=pois[mark];
        const score=target&&w>4?dist([(x+xx)/2,(z+zz)/2],target):Infinity;
        return {x,z,xx,zz,u,v,w,score};
      });
      const front=sides.reduce((a,s)=>s.score<a.score?s:a);
      const length=sides.reduce((a,s)=>max(a,s.w),0);
      const ridge=clamp(length*.11,.45,2.35);
      for(const side of sides) {
        const {x,z,xx,zz,u,v,w}=side;
        if(w<.01) continue;
        const frame=b.wall(x,z,u,v);
        const A=[x,h,z], B=[xx,h,zz];
        b.face(wallKind,color,[x,-.2,z],[xx,-.2,zz],B,A,0,
          [0,0,w/2.4,0,w/2.4,h/2.4,0,h/2.4],.59);
        // Low tiled hips with flat crown. Inset edges follow the actual cadastral outline.
        const inset=(x,z)=>[mix(x,cx,.59),h+ridge,mix(z,cz,.59)];
        b.face('tile',roof,A,B,inset(xx,zz),inset(x,z),0,[0,0,w/2,0,w*.35,ridge,0,ridge]);
        if(w>1.85) facade(frame,w,h,rand,mark,front===side);
      }
      if(points.length>=3) {
        const tris=T.ShapeUtils.triangulateShape(poly,[]);
        for(const f of tris) {
          const top=f.map(i=>[mix(poly[i].x,cx,.59),h+ridge,mix(poly[i].y,cz,.59)]);
          b.solid(...top,null,roof);
        }
      }
      if(!mark&&rand()>.57&&length>4) {
        b.prism(cx,h+ridge,cz,.41,.38,1.1,4,0xffe7bd);
        b.prism(cx,h+ridge+1.04,cz,.52,.52,.16,4,wood);
      }
    }
  }

  function landmarks(b,pois) {
    function cross(x,y,z,scale) {
      const {block}=b.wall(x,z);
      block(0,y,.105*scale,1.95*scale,-.05,.1,iron);
      block(0,y+1.14*scale,1.13*scale,.095*scale,-.05,.1,iron);
    }
    function tower(x,z,y,k,offset) {
      const prism=(h,r,s,l,n,c,brick=false)=>b.prism(x,y+h*k,z,r*k,s*k,l*k,n,c,offset,brick?'brick':'plaster');
      const drum=(h,r,s,t,n,octagon)=>{
        prism(h,r,r,t,n,brickRed,true);
        const edge=r*cos(PI/n);
        for(let i=0;i<n;i++) {
          const a=offset+i*TAU/n,u=cos(a),v=sin(a);
          const f=b.wall(x+(edge+.04)*k*v,z+(edge+.04)*k*u,u,-v);
          f.panel(0,y+(h+.63)*k,s*k,(t-1.31)*k,.02,0xffdaac,9);
          if(!octagon) {
            const [X,,Z]=f.point(0,y,(.13)*k);
            b.prism(X,y+(h+1.82)*k,Z,.9*k,.45*k,1.22*k,8,0x875134);
            b.prism(X,y+(h+1.68)*k,Z,1.04*k,1.04*k,.2*k,8,0xce8743);
            f.block(0,y+(h+3)*k,.09*k,1.64*k,.09,.12,iron);
          }
          for(const sign of [-1,1]) {
            const a=(octagon?1.18:2.73)*sign*k;
            f.block(a,y+h*k,.35*k,t*k,.03,.22,0xf7b579);
            f.block(a,y+(h+t-.7)*k,.61*k,.29*k,0,.37,cream);
          }
        }
        prism(h+t-.37,r+.19,r+.24,.34,n,cream);
        prism(h+t-.06,r+.37,r+.32,.18,n,wood);
        prism(h+t+.11,r+.4,r+.47,.19,n,cream);
        for(let i=0;i<n*6;i++) {
          const angle=offset+TAU*(i+.5)/(n*6);
          const radius=k*(r+.19)*cos(PI/n)/cos((i%6-2.5)*TAU/(n*6));
          const main=i%6===0;
          b.prism(x+radius*sin(angle),y+(h+t+.3)*k,z+radius*cos(angle),k*(main?.21:.075),k*(main?.19:.075),k*(main?1.23:.72),5,cream);
        }
        prism(h+t+.96,r+.38,r+.38,.19,n,cream);
      };
      if(k===1) {
        prism(0,4.55,4.55,15.5,4,brickRed,true);
        prism(15.5,4.77,4.77,.43,4,cream);
        drum(15.9,4.52,3.48,6.9,4,false);
      }
      const crown=k===1?23.1:0;
      drum(crown,3.35,2.18,5.55,8,true);
      prism(crown+6.41,3.41,.4,3.47,8,0x3e4957);
      prism(crown+9.8,.44,.18,.58,8,0xe19742);
      cross(x,y+(crown+10.19)*k,z,k);
    }
    if(pois.santa) {
      tower(-3,11.5,0,1,.28);
      b.prism(10,15,1,8.65,8.65,3.54,8,brickRed,.28,'brick');
      b.prism(10,18.53,1,9.13,9.13,.37,8,cream,.28);
      b.prism(10,18.9,1,9.28,1.43,3.64,8,0xb4583b,.28);
      b.prism(10,22.46,1,1.5,1.5,1.67,8,brickRed);
      b.prism(10,24.1,1,1.84,0,1.17,8,0x384955);
      cross(10,25.18,1,.8);
      // Clock on the south face of the principal tower.
      b.wall(-2.05,14.8,.961,-.277).panel(0,11.71,2.83,2.83,.23,0xffffff,12);
    }
    if(pois.portal) tower(272,118,7.71,.72,-.65);
    if(pois.carmen) {
      const f=b.wall(63.55,68.75,-.775,.632);
      f.block(0,13,12,2.65,-1.6,1.9,brickRed);
      f.block(0,15.47,13,.32,-1.74,2.16,cream);
      for(let i=-7;i<=7;i++) f.block(i*.8,15.7,.84,Math.sqrt(1-(i/7.5)**2)*3,-1.5,1.62,brickRed);
      f.panel(0,13.53,1.76,1.76,.34,0xffffff,12);
      cross(63.55,18.55,68.75,1.1);
      f.block(-8,14,4.1,3.48,-3,1,brickRed);
      f.block(-8,17.38,4.54,.3,-3.2,1.35,cream);
      for(const x of [-7.1,-8.9])f.panel(x,14.69,1.53,2.44,-1.94,0xffffff,9);
    }
  }

  function ground(b,roads,pois) {
    const PAVE_SCALE=2.25;
    function pave(corners,h,color,size,kind='paving') {
      // Photographic paving uses a real-world metre tiling; the distant base
      // terrain stays a flat vertex-coloured lawn.
      const uv=corners.flatMap(([x,z])=>kind==='paving'?[x/PAVE_SCALE,z/PAVE_SCALE]:[x/size,z/size]);
      const p=corners.map(([x,z])=>[x,h,z]);
      b.face(kind,color,p[0],p[1],p[2],p[3],0,uv);
    }
    pave([[-2000,1800],[2200,1800],[2200,-1800],[-2000,-1800]],-.12,0xb9bc73,50,'ground');
    pave([[-170,-245],[365,-380],[580,-205],[250,405]],-.06,0xe2be93,4.1);
    pave([[-140,-80],[70,-50],[420,580],[-12,315]],-.059,0xe6c498,4.1);
    for(const {points,width=5,kind,name} of roads) {
      const wide=['primary','tertiary'].includes(kind);
      const walk=['pedestrian','footway','steps'].includes(kind)||/^Plaza|^Paseo/.test(name);
      const r=width*.5;
      for(let i=1;i<points.length;i++) {
        const [x,z]=points[i-1],[xx,zz]=points[i];
        const w=dist(points[i],points[i-1]);
        if(w<.01) continue;
        const u=(xx-x)/w,v=(zz-z)/w;
        const at=(d,s)=>[x+u*d-v*s,z+v*d+u*s];
        const band=(radius)=>
          [at(-.45*radius,radius),at(w+.45*radius,radius),at(w+.45*radius,-radius),at(-.45*radius,-radius)];
        pave(band(r+1.26),-.034,0xe4c399,4.85);
        pave(band(r+.13),-.02,0xffdaab,3.78);
        const color=walk?0xefcea3:wide?0x998e88:kind==='track'?0xcc9b64:0xc5afa2;
        pave(band(r),walk?.008:wide?.004:0,color,wide?1.3:2.78);
        if(wide) {
          for(let d=1;d<w-2;d+=5) {
            const p=at(d,0);
            b.wall(p[0],p[1],u,v).block(.97,.009,1.94,.003,-.062,.124,0xffefcb);
          }
        }
      }
    }
    if(pois.santa) {
      pave([[-39,1],[21,-17],[40,22],[-10,45]],.012,0xffd7a5,3.18);
      pave([[-13,41],[22,14],[59,66],[38,64]],.013,0xffdaa9,3.18);
      pave([[17,-15],[56,-62],[98,-36],[45,1]],.014,0xffd5a9,3.2);
      pave([[25,7],[49,-19],[107,35],[53,84]],.01,0xf7cb95,3.3);
      for(let i=-2;i<4;i++) {
        const x=-3+i*6;
        pave([[x,10],[x+.17,10],[x-7.1,41],[x-7.27,41]],.018,0xbd9271,3);
      }
    }
    if(pois.tren) {
      // Rails oriented along the Madríd–Zaragoza corridor at the eastern edge of town.
      const {block}=b.wall(434,-181,.282,-.959);
      for(const s of [0,5]) {
        block(0,.015,640,.025,s-1.85,3.7,0x847774);
        block(0,.042,640,.035,s-.86,.09,iron);
        block(0,.042,640,.035,s+.77,.09,iron);
      }
    }
    b.finish(false);
  }

  function outdoors(b,roads,pois,index) {
    const rand=random(916);
    function lamp(x,z,h=3.44) {
      b.prism(x,0,z,.24,.13,.54,6,iron);
      b.prism(x,.49,z,.074,.05,h-.49,7,iron);
      b.prism(x,h-.85,z,.1,.11,.2,8,iron);
      b.prism(x,h,z,.11,.28,.14,6,iron);
      b.prism(x,h+.12,z,.2,.27,.45,6,0xffffc4);
      b.prism(x,h+.57,z,.34,.07,.23,6,iron);
      b.prism(x,h+.8,z,.05,.04,.13,6,iron);
      for(let j=0;j<4;j++) b.prism(x+.21*cos(j*PI/2),h+.11,z+.21*sin(j*PI/2),.023,.023,.5,4,iron);
    }
    function tree(x,z,scale=1,cypress=false) {
      b.prism(x,.02,z,.68*scale,.71*scale,.18,8,0xc79166);
      b.prism(x,.2,z,.62*scale,.59*scale,.06,8,0x8a6443);
      b.prism(x,0,z,.21*scale,.12*scale,3.85*scale,7,0x694738);
      if(cypress) {
        b.prism(x,1,z,.56*scale,.95*scale,1.8*scale,7,0x295942);
        b.prism(x,1+1.78*scale,z,.95*scale,0,4.2*scale,7,0x376742);
        return;
      }
      // Broadleaf canopies are alpha-cut leaf-sprig cards using the same CC0
      // leaf maps as the Mercado arena, with a seeded local RNG so the street
      // furniture layout does not depend on canopy card count.
      const leafUV=[0,0,1,0,1,1,0,1];
      const r=random(floor(abs(x*131+z*57))+17);
      const greens=[0xdfe8c6,0xc9d8aa,0xf0eeda,0xc0d39c,0xe6e2c6];
      for(let i=0;i<36;i++) {
        const a=r()*TAU,v=r()*2-1,rr=Math.sqrt(1-v*v),shell=.55+.45*r();
        const cx=x+cos(a)*rr*1.58*scale*shell;
        const cy=(4.15+v*1.15*shell)*scale;
        const cz=z+sin(a)*rr*1.58*scale*shell;
        const yaw=r()*TAU,tilt=(r()-.5)*1.5;
        const h=(1.2+r()*.65)*scale*.5;
        const R=[cos(yaw),0,sin(yaw)],U=[-sin(yaw)*sin(tilt),cos(tilt),cos(yaw)*sin(tilt)];
        const corner=(u,w)=>[cx+R[0]*h*u+U[0]*h*w,cy+R[1]*h*u+U[1]*h*w,cz+R[2]*h*u+U[2]*h*w];
        b.face('leaves',greens[floor(r()*greens.length)],
          corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1),0,leafUV,.88);
      }
    }
    function bench(x,z,angle) {
      const {block}=b.wall(x,z,cos(angle),sin(angle));
      for(let s of [-.91,.91]) {
        block(s,0,.11,.47,-.3,.62,iron);block(s,.41,.083,.74,-.28,.08,iron);
      }
      for(let i=0;i<3;i++){
        block(0,.44,2.44,.09,-.28+i*.21,.19,0xaa5c33);
        block(0,.66+i*.16,2.44,.13,-.25,.07,0xaf6035);
      }
    }
    function fiesta(a,c,h) {
      const count=max(6,Math.round(dist(a,c)/.97));
      const coord=(n,d)=>[mix(a[0],c[0],n/count),h-sin(PI*n/count)*1.24-d,mix(a[1],c[1],n/count)];
      for(let i=0;i<count;i++) {
        b.solid(coord(i,.02),coord(i+1,.02),coord(i+1,0),coord(i,0),wood);
        const red=i%3===0?0xfff0c6:i%3===1?0xfb3640:0xffb51e;
        b.solid(coord(i+.13,0),coord(i+.88,0),coord(i+.5,.76),null,red);
      }
    }
    if(pois.santa) {
      for(const [x,z] of [[-27,24],[-18,35],[-13,38],[10,38],[16,35],[33,54],
          [35,-4],[31,-12],[59,-35],[78,-37],[75,-30],[64,65],[57,69],[-41,8]]) {
        if(!index.solid(x,z,.6)) tree(x,z,1.06+rand()*.25);
      }
      for(const [x,z] of [[-21,30],[-7,39],[10,35],[24,51],[50,61],[42,-11],[59,-31],[75,-41]])
        lamp(x,z);
      for(const [x,z,a] of [[-14,36,-2.67],[-9,38,-2.67],[11,36,-.58],[22,50,-2.65],[36,-7,-.89],[61,-34,.78]])
        bench(x,z,a);
      fiesta([-21,22],[5,34],6.37);
      fiesta([17,34],[2,21],6.42);
      fiesta([-26,13],[-41,16],7);
      fiesta([33,8],[49,23],7.21);
      fiesta([50,-27],[70,-48],7.6);
      fiesta([48,42],[63,69],7.5);
    }
    for(const r of roads) {
      const {width=4,points}=r;
      for(let i=1;i<points.length;i++) {
        const [x,z]=points[i-1],[xx,zz]=points[i];
        const w=hypot(xx-x,zz-z);
        const u=(xx-x)/w,v=(zz-z)/w;
        if(w<6 || !Number.isFinite(u)) continue;
        for(let d=4+rand()*6;d<w;d+=13+rand()*7) {
          const side=(rand()>.5?-1:1)*(width/2+.61);
          const X=x+u*d-v*side,Z=z+v*d+u*side;
          if((X>-43&&X<90&&Z>-55&&Z<72)||index.solid(X,Z,.61))continue;
          if(rand()<.4) lamp(X,Z);
          else if(!index.solid(X,Z,1.09)) tree(X,Z,.7+rand()*.47,rand()>.75);
        }
      }
    }
    b.finish();
  }

  function horizon(T,scene,b,mats) {
    // Saturated upper sky, pale atmospheric horizon, warm distant ochre hills.
    const sky=new T.Mesh(new T.SphereGeometry(1020,32,20),new T.ShaderMaterial({
      side:T.BackSide,depthWrite:false,
      vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec3 dir;
        void main(){
          vec3 p=normalize(dir);float t=pow(clamp(p.y*1.55,0.,1.),0.53);
          vec3 c=mix(vec3(1.,.82,.56),vec3(.025,.434,.73),t);
          float k=clamp(dot(p,normalize(vec3(-.74,.46,.45))),0.,1.);
          c+=vec3(1.,.64,.25)*(pow(k,8.)*.44+pow(k,160.)*.7+smoothstep(.999,.9993,k));
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`
    }));
    sky.renderOrder=-20;scene.add(sky);
    const rand=random(721);
    for(let j=0;j<3;j++) {
      const radius=360+j*114;
      const ridge=n=>{
        const a=TAU*n/64;
        return [radius*sin(a),8+j*17+9*sin(a*9+j*.7)+4*cos(a*13+j*2)+13*rand(),radius*cos(a)];
      };
      let previous=ridge(0);
      const first=previous;
      for(let i=1;i<=64;i++) {
        const next=i===64?first:ridge(i);
        b.solid([previous[0],-10,previous[2]],[next[0],-10,next[2]],next,previous,[0x9caa62,0xd8ad71,0x938da4][j]);
        previous=next;
      }
    }
    // Flat-shaded rolling clouds for the fallback sky. They live in their own
    // group so the photographic sky can retire them without touching the ridges.
    const clouds=batch(T,scene,mats);
    for(let i=0;i<19;i++) {
      const a=i*2.4,h=45+rand()*137;
      for(let j=0;j<7;j++) {
        const r=8+rand()*17;
        const x=sin(a)*330+cos(a)*j*15,z=cos(a)*330-sin(a)*j*15;
        clouds.prism(x,h,z,r*.9,r,5,8,0xffd8b6);
        clouds.prism(x,h+4.99,z,r,r*.36,r*.76,8,0xffefc6);
      }
    }
    const distance=b.finish(false);
    // One shared paint for every horizon/cloud prism: they never diverge.
    const haze=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false});
    for(const mesh of distance.children) {
      mesh.material=haze;
      mesh.renderOrder=-19;
    }
    const cloudGroup=clouds.finish(false);
    for(const mesh of cloudGroup.children) {
      mesh.material=haze;
      mesh.renderOrder=-19;
    }
    return {
      follow(x,z){ sky.position.set(x,0,z); distance.position.set(x,0,z); cloudGroup.position.set(x,0,z); },
      photo(on){ sky.visible=!on; cloudGroup.visible=!on; }
    };
  }

  function runner(T,scene) {
    const white=0xfff5dc, red=0xe83027, skin=0xcf8051, navy=0x294361, teal=0x166067, hair=0x281d20;
    function joint(parent,x,y,z) {
      const o=new T.Group();parent.add(o);o.position.set(x,y,z);return o;
    }
    const mats=new Map(),cube=new T.BoxGeometry(),sphere=new T.DodecahedronGeometry(.5);
    function piece(parent,color,x,y,z,w,h,d,g=cube) {
      if(!mats.has(color)) mats.set(color,new T.MeshLambertMaterial({color,flatShading:true}));
      const mesh=new T.Mesh(g,mats.get(color));
      mesh.position.set(x,y,z);mesh.scale.set(w,h,d);
      mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
    }
    const model=joint(scene,0,0,0),hips=joint(model,0,.92,0),body=joint(hips,0,.01,0);
    const limbs=[];
    piece(hips,navy,0,.01,0,.39,.23,.27);
    piece(hips,wood,0,.105,0,.395,.062,.277);
    piece(body,white,0,.376,0,.48,.57,.304,new T.CylinderGeometry(.59,.45,1,8));
    piece(body,skin,0,.7,0,.17,.17,.17,sphere);
    const head=joint(body,0,.855,-.024);
    piece(head,skin,0,0,0,.395,.437,.389,sphere);
    piece(head,hair,0,.108,.022,.433,.322,.446,sphere);
    piece(head,hair,0,.019,.106,.35,.238,.191,sphere);
    for(let i=0;i<10;i++) {
      const a=TAU*i/10;
      const tuft=piece(head,hair,.147*sin(a),.156+.03*sin(a*3),.144*cos(a),.162,.185,.159,sphere);
      tuft.rotation.z=a*1.78;
    }
    piece(head,skin,0,-.031,-.181,.062,.083,.061,sphere);
    piece(head,hair,0,-.119,-.136,.091,.017,.015);
    piece(body,red,0,.656,0,.416,.119,.44,sphere);
    piece(body,red,.16,.671,.118,.11,.1,.11,sphere);
    const scarf=joint(body,.16,.676,.119);
    piece(scarf,red,.119,0,.175,.146,.055,.391).rotation.y=.55;
    piece(scarf,0xce2120,.22,-.02,.14,.11,.045,.426).rotation.y=.95;
    // Adventure pack: leather straps, front pocket and little brass compass clasp.
    piece(body,0x0e3740,0,.367,.205,.439,.536,.23);
    piece(body,teal,0,.438,.29,.422,.352,.164);
    piece(body,0x1b7275,0,.187,.319,.405,.151,.12);
    piece(body,0xd69845,0,.235,.388,.392,.017,.014);
    piece(body,0xffc458,0,.483,.387,.116,.111,.03,sphere);
    piece(body,0x904429,0,.485,.409,.024,.076,.015).rotation.z=-.42;
    for(const side of [-1,1]) {
      piece(head,skin,side*.166,-.031,.01,.095,.139,.099,sphere);
      piece(head,hair,side*.076,-.003,-.163,.031,.033,.021,sphere);
      piece(body,wood,side*.153,.442,0,.064,.439,.399);
      piece(body,0x854726,side*.139,.394,.382,.044,.342,.024);
      piece(body,0xffcb6d,side*.139,.328,.398,.064,.05,.02);
      const arm=joint(body,side*.286,.548,0);
      piece(arm,white,0,-.047,0,.208,.272,.248,sphere);
      piece(arm,skin,0,-.202,0,.128,.225,.14);
      const forearm=joint(arm,0,-.29,0);
      piece(forearm,skin,0,-.125,0,.118,.286,.132);
      piece(forearm,skin,0,-.296,-.018,.141,.182,.157,sphere);
      if(side<0)piece(forearm,iron,0,-.221,0,.131,.056,.147);
      const leg=joint(hips,side*.109,0,0);
      piece(leg,navy,0,-.205,0,.179,.45,.209);
      const shin=joint(leg,0,-.399,0);
      piece(shin,0x355476,0,-.198,0,.154,.42,.173);
      piece(shin,0x5e7288,0,-.35,0,.163,.068,.186);
      piece(shin,white,0,-.425,-.054,.184,.121,.324);
      piece(shin,0xca5942,0,-.438,.106,.139,.043,.02);
      piece(shin,0xe3be81,0,-.49,-.058,.191,.036,.327);
      limbs.push({side,arm,forearm,leg,shin});
    }
    const shadow=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x452332,transparent:true,opacity:.28,depthWrite:false}));
    shadow.rotation.x=-PI/2;shadow.scale.set(.37,.3,1);scene.add(shadow);
    return (bodyState,time,visible,shadowVisible=visible)=>{
      const {x,z,face,run,stride}=bodyState;
      model.visible=visible;
      shadow.visible=shadowVisible;
      // Hidden runner: keep the visibility writes (they hide it when the skinned
      // avatar takes over) but skip ~50 per-frame limb transform updates.
      if(!visible) return;
      model.position.set(x,.039,z);model.rotation.y=-face;
      shadow.position.set(x,.068,z);
      hips.position.y=.918+.051*abs(sin(stride))*run;
      body.rotation.x=-.043-run*.234;
      body.rotation.y=.133*sin(stride)*run;
      head.rotation.x=.041+run*.188;head.position.y=.853+.009*sin(time*2.8);
      scarf.rotation.x=.51-.64*run+.17*sin(time*6.2);
      scarf.rotation.y=-.094+.14*cos(time*5.1);
      for(const l of limbs) {
        const wave=l.side*sin(stride);
        l.leg.rotation.x=(wave*.87+.17)*run;
        l.shin.rotation.x=-.04-max(0,l.side*cos(stride)+.22)*run*1.07;
        l.arm.rotation.x=(-wave*.855-.23)*run;
        l.arm.rotation.z=l.side*.101;
        l.forearm.rotation.x=.114+run*(1.13+.19*wave);
      }
    };
  }

  // Skinned Renderpeople avatar with its own procedural runner as fallback.
  // Everything optional lives here: a missing loader, a failed download or a
  // bad clip only ever means the fallback stays visible.
  function avatar(T,scene,fallback) {
    const info={state:'loading',ready:false,source:'procedural',reason:'loading',height:0,scale:0,
      bones:0,triangles:0,animations:0,clip:'',duration:0,mixerTime:0,cadence:0,speed:0,
      x:0,z:0,face:0,visible:false,fallbackVisible:true,backpack:'none',backpackAttached:false,backpackBone:''};
    const root=new T.Group(); root.name='tour-avatar'; root.visible=false; scene.add(root);
    let model=null,mixer=null,action=null,packHolder=null,packModel=null,smooth=0,started=false,closed=false;
    function disposeNode(node) {
      if(!node) return;
      node.traverse(o=>{
        if(o.geometry) o.geometry.dispose();
        const list=Array.isArray(o.material)?o.material:[o.material];
        for(const mat of list) {
          if(!mat) continue;
          for(const key of ['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap','alphaMap']) {
            const tex=mat[key]; if(tex&&tex.isTexture) tex.dispose();
          }
          mat.dispose?.();
        }
      });
    }
    function fail(error) {
      info.state='failed'; info.ready=false; info.source='procedural';
      info.reason=String(error&&error.message||error||'load failed');
      console.warn('La Yincana: 3D avatar unavailable; keeping the procedural runner.',info.reason);
    }
    function onModel(gltf) {
      if(closed) { disposeNode(gltf&&gltf.scene); return; }
      let object=null;
      try {
        object=gltf.scene;
        const box=new T.Box3().setFromObject(object);
        const height=box.max.y-box.min.y;
        if(!(height>.1)) throw new Error('avatar has no measurable height');
        const scale=1.78/height;
        // The source walks toward +Z; the tour faces -Z at yaw 0.
        object.scale.setScalar(scale);
        object.rotation.y=PI;
        object.position.set(0,-box.min.y*scale,0);
        let bones=0,triangles=0;
        object.traverse(node=>{
          if(node.isBone) bones++;
          if(!node.isMesh) return;
          node.castShadow=true; node.receiveShadow=true;
          if(node.isSkinnedMesh) node.frustumCulled=false;
          if(node.material&&node.material.isMeshStandardMaterial) node.material.envMapIntensity=.55;
          const geo=node.geometry,index=geo&&geo.index;
          triangles+=(index?index.count:(geo&&geo.attributes&&geo.attributes.position?geo.attributes.position.count:0))/3;
        });
        root.add(object);
        const clip=gltf.animations&&gltf.animations[0];
        if(clip) {
          mixer=new T.AnimationMixer(object);
          action=mixer.clipAction(clip);
          action.play();
          mixer.timeScale=0;
        }
        model=object;
        Object.assign(info,{state:'ready',ready:true,source:'nathan',reason:'',height:height*scale,scale,
          bones,triangles:Math.round(triangles),animations:(gltf.animations||[]).length,clip:clip?clip.name:'',
          duration:clip?clip.duration:0});
        loadPack();
      } catch(error) {
        try { if(object&&object.parent) object.parent.remove(object); disposeNode(object); } catch {}
        if(mixer) { mixer.stopAllAction(); mixer=null; action=null; model=null; }
        fail(error);
      }
    }
    function loadPack() {
      if(closed) return;
      if(!T.GLTFLoader) { info.backpack='unavailable'; return; }
      info.backpack='loading';
      let loader;
      try { loader=new T.GLTFLoader(); } catch(error) { info.backpack='failed'; return; }
      safeLoad(loader,'assets/tour/hiking_pack.glb',gltf=>{
        if(closed) { disposeNode(gltf&&gltf.scene); return; }
        try {
          const pack=gltf.scene;
          const holder=new T.Group(); holder.name='tour-backpack';
          holder.add(pack);
          const box=new T.Box3().setFromObject(pack);
          pack.position.sub(box.getCenter(new T.Vector3()));
          pack.traverse(node=>{
            if(!node.isMesh) return;
            node.castShadow=true; node.receiveShadow=true;
            const mat=node.material;
            if(mat&&mat.isMeshStandardMaterial) {
              // The scan is neutral grey; tint it into the teal explorer pack.
              mat.color.set(0x2f978f);
              mat.envMapIntensity=.5;
            }
          });
          holder.scale.setScalar(.225);
          holder.position.set(0,1.27,.265);
          // Pose it in avatar space, then attach to the torso bone so it
          // inherits the walk cycle instead of sliding independently.
          root.add(holder);
          root.updateMatrixWorld(true);
          let spine=null;
          model.traverse(node=>{ if(!spine&&node.isBone&&/spine_0[23]_/.test(node.name)) spine=node; });
          if(spine&&spine.attach) {
            spine.attach(holder);
            info.backpackBone=spine.name;
          } else info.backpackBone='avatar-root';
          packHolder=holder; packModel=pack;
          info.backpack='attached'; info.backpackAttached=true;
        } catch(error) {
          info.backpack='failed';
          console.warn('La Yincana: backpack unavailable; continuing without it.',error&&error.message||error);
          disposeNode(gltf&&gltf.scene);
        }
      },error=>{
        info.backpack='failed';
        console.warn('La Yincana: backpack unavailable; continuing without it.',error&&error.message||error);
      });
    }
    function start() {
      if(started) return; started=true;
      if(!T.GLTFLoader) { info.state='fallback'; info.reason='gltf-loader-not-loaded'; return; }
      let loader;
      try { loader=new T.GLTFLoader(); } catch(error) { fail(error); return; }
      safeLoad(loader,'assets/tour/nathan.glb',onModel,fail);
    }
    function update(bodyState,time,visible,dt) {
      const useFallback=visible&&info.state!=='ready';
      fallback(bodyState,time,useFallback,visible);
      info.fallbackVisible=useFallback;
      if(!model||info.state!=='ready') { root.visible=false; info.visible=false; return; }
      root.position.set(bodyState.x,.012,bodyState.z);
      root.rotation.y=-bodyState.face;
      root.visible=visible;
      info.visible=visible;
      const speed=bodyState.speed||0;
      smooth+=(cadence(speed)-smooth)*(1-Math.exp(-12*dt));
      if(mixer) {
        mixer.timeScale=smooth;
        mixer.update(dt);
        info.mixerTime=action?action.time:0;
      }
      // Raw floats: rounding here allocated two strings per frame for telemetry.
      info.cadence=smooth;
      info.speed=speed;
      info.x=bodyState.x; info.z=bodyState.z; info.face=bodyState.face;
    }
    function dispose() {
      closed=true;
      if(mixer) {
        mixer.stopAllAction();
        if(model) mixer.uncacheRoot(model);
        mixer=null; action=null;
      }
      if(model) { disposeNode(model); root.remove(model); model=null; }
      packHolder=null; packModel=null;
      scene.remove(root);
    }
    return {start,update,dispose,info};
  }

  function quest(T,scene) {
    function make(geo,color,opacity=1) {
      const m=new T.Mesh(geo,new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,side:T.DoubleSide,depthWrite:opacity===1}));
      scene.add(m);return m;
    }
    const marker=make(new T.OctahedronGeometry(.53),0xffbd20);
    const halo=make(new T.OctahedronGeometry(.65),0xffe891,.39);
    const point=make(new T.OctahedronGeometry(.18),0xfff5c8);
    const rim=make(new T.RingGeometry(1.31,1.47,52),0xffc123);
    const wave=make(new T.RingGeometry(1,1.04,52),0xfff094,.65);
    const beam=make(new T.CylinderGeometry(.25,1.29,1.88,32,1,true),0xffcc33,.15);
    const chevron=new T.Shape();
    for(const [i,p] of [[0,.38],[.39,-.05],[.39,-.28],[0,.06],[-.39,-.28],[-.39,-.05]].entries())
      i?chevron.lineTo(...p):chevron.moveTo(...p);
    const arrow=new T.ShapeGeometry(chevron);
    const trail=Array.from({length:21},()=>make(arrow,0xffc126,.89));
    rim.rotation.x=wave.rotation.x=-PI/2;
    return (target,path,time,player)=>{
      for(const part of [marker,point,halo,rim,wave,beam]) part.visible=!!target;
      for(const part of trail) part.visible=false;
      if(!target) return;
      const [x,z]=target, y=2.43+.16*sin(time*3);
      const k=clamp(hypot(x-player.x,z-player.z)*.045,.85,2);
      marker.position.set(x,y,z);marker.rotation.y=time*1.5;marker.scale.set(k,k*1.44,k);
      halo.position.copy(marker.position);halo.rotation.copy(marker.rotation);halo.scale.copy(marker.scale);
      point.position.set(x,y-1.13*k,z);
      beam.position.set(x,1,z);
      rim.position.set(x,.083,z);wave.position.set(x,.091,z);wave.scale.setScalar(1.52+time%1.5*.67);
      wave.material.opacity=1-time%1.5/1.5;
      if(!path || !path.length) return;
      let d=1.81,j=0, a=[player.x,player.z];
      for(const next of path) {
        const len=dist(a,next);
        if(!len) continue;
        while(d<len&&j<trail.length) {
          const X=mix(a[0],next[0],d/len),Z=mix(a[1],next[1],d/len);
          if(hypot(X-x,Z-z)>1.8) {
            const v=trail[j++];v.visible=true;
            v.position.set(X,.1,Z);v.rotation.set(-PI/2,0,-atan2(next[0]-a[0],a[1]-next[1]));
            v.material.opacity=.73+.25*cos(j*.59-time*3.7);
          }
          d+=2.06;
        }
        if(j===trail.length)break;
        d-=len;a=next;
      }
    };
  }

  function createWorld(canvas,map={},spawn) {
    const T=root.THREE;
    const {roads=[],buildings=[],pois={},bounds}=map;
    const index=obstacles(buildings,bounds), player=movement(index,spawn);
    let disposed=false;
    const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1;
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(68,1,.072,1150);
    scene.background=new T.Color(0x9fd0e5);
    scene.fog=new T.FogExp2(0xffe7d0,.008);
    scene.add(new T.HemisphereLight(0xf2f6ff,0xb8a58e,1.28));
    const sun=new T.DirectionalLight(0xffe2b4,3.05);
    sun.castShadow=true;
    const mobile=(canvas.clientWidth||root.innerWidth||960)<680;
    const shadowSize=mobile?1024:2048;
    sun.shadow.mapSize.set(shadowSize,shadowSize);
    Object.assign(sun.shadow.camera,{left:-46,right:46,top:46,bottom:-46,near:.5,far:212});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias=.035;
    sun.shadow.bias=-.00024;
    scene.add(sun,sun.target);
    // Optional shared cinematic post (vendor/bw-post.js): linear HDR target,
    // bloom, ACES/grading, vignette and fine grain. A missing module, a
    // non-WebGL2 renderer or a throwing pass keeps the direct render path.
    let post=null,postTried=false;
    function ensurePost() {
      if(post||postTried) return post;
      postTried=true;
      try {
        const api=root.BWPost;
        if(api&&api.supported(renderer))
          post=api.create(renderer,{exposure:1.02,bloom:.25,threshold:.9,knee:.4,vignette:.24,grain:.014,saturation:1.05,contrast:1.02,msaa:2,bloomScale:.25});
      } catch(error) {
        console.warn('La Yincana: post-processing disabled.',error&&error.message||error);
        post=null;
      }
      return post;
    }
    const photo=materials(T,renderer);
    const b=batch(T,scene,photo.mats);
    const sky=horizon(T,scene,b,photo.mats);
    // Photographic sky + image-based lighting. Until they resolve the
    // synthetic gradient sky and the generated fallback maps remain.
    let skyMap=null,envTarget=null;
    if(photo.canLoad) {
      photo.load('sky.jpg',true).then(tex=>{
        if(!tex) return;
        if(disposed) { tex.dispose?.(); return; }
        skyMap=tex;
        tex.mapping=T.EquirectangularReflectionMapping;
        scene.background=tex;
        photo.state.sky=true;
        sky.photo(true);
        if(T.PMREMGenerator) {
          try {
            const pmrem=new T.PMREMGenerator(renderer);
            envTarget=pmrem.fromEquirectangular(tex);
            scene.environment=envTarget.texture;
            photo.state.environment=true;
            pmrem.dispose();
          } catch(error) {
            console.warn('La Yincana: environment lighting unavailable.',error&&error.message||error);
          }
        }
      }).catch(error=>{
        photo.state.failed++;
        console.warn('La Yincana: sky unavailable; keeping the painted fallback.',error&&error.message||error);
      });
      photo.upgrade();
    }
    ground(b,roads,pois);
    outdoors(b,roads,pois,index);
    landmarks(b,pois);
    b.finish();
    // A district retains its full facade geometry only near the camera.
    const quarters=new Map(),size=68;
    for(const building of buildings) {
      const [x,z]=centre(building.points);
      const key=district(x,z,size);
      if(!quarters.has(key)) quarters.set(key,{x:(floor(x/size)+.5)*size,z:(floor(z/size)+.5)*size,items:[]});
      quarters.get(key).items.push(building);
    }
    let oldX=Infinity,oldZ=Infinity;
    function refresh(x,z) {
      if(hypot(x-oldX,z-oldZ)<8)return;
      oldX=x;oldZ=z;
      for(const q of quarters.values()) {
        const d=hypot(q.x-x,q.z-z);
        if(d<230&&!q.group) {
          houses(T,b,q.items,pois);
          q.group=b.finish();
        }
        if(q.group&&d>320) {
          scene.remove(q.group);
          for(const mesh of q.group.children) mesh.geometry.dispose();
          q.group=null;
        }
        if(q.group) q.group.visible=d<226;
      }
    }
    const rig=avatar(T,scene,runner(T,scene));
    rig.start();
    const hint=quest(T,scene);
    let time=0, distance=5.05, look=0;
    function resize() {
      const w=canvas.clientWidth||root.innerWidth||800,h=canvas.clientHeight||root.innerHeight||500;
      renderer.setPixelRatio(min(root.devicePixelRatio||1,1.6,Math.sqrt(2550000/(w*h))));
      renderer.setSize(w,h,false);
      camera.aspect=w/h;
      camera.fov=w/h<.87?76:68;
      camera.updateProjectionMatrix();
      post?.setSize();
    }
    function update(dt=0,input={},target=null,trail=null) {
      dt=clamp(dt,0,.12);time+=dt;player.step(dt,input);
      const {x,z,yaw,run}=player;
      refresh(x,z);sky.follow(x,z);
      const s=sin(yaw),c=cos(yaw);
      look=mix(look,run,1-Math.exp(-2.77*dt));
      // A swept, retractable boom prevents the camera going through an adjacent building.
      const maxLength=5.05-look*.6;
      const allowed=index.clearance(x,z,-s,c,maxLength);
      distance=min(allowed,mix(distance,allowed,1-Math.exp(-7*dt)));
      const stand=clamp((distance-1.05)/3.12,0,1);
      camera.position.set(x-s*distance,1.75+stand*(.34+look*.56),z+c*distance);
      camera.rotation.set((.058-look*.201)*stand,-yaw,0,'YXZ');
      sun.target.position.set(x,0,z);
      sun.position.set(x-51,72,z+44);
      rig.update(player,time,distance>2.17,dt);
      hint(target,trail,time,player);
    }
    function dispose() {
      if(disposed) return;
      disposed=true;
      rig.dispose();
      if(post) { try { post.dispose?.(); } catch {} post=null; }
      if(skyMap) skyMap.dispose();
      if(envTarget) envTarget.dispose();
      photo.dispose();
      renderer.dispose?.();
      // Everything world-owned left in the graph: procedural runner pieces,
      // quest markers, horizon/cloud prisms, sky sphere and photo geometries.
      // Materials photo.dispose() already freed are disposed again harmlessly.
      scene.traverse(o=>{
        o.geometry?.dispose?.();
        const m=o.material;
        if(!m) return;
        (Array.isArray(m)?m:[m]).forEach(x=>x?.dispose?.());
      });
      if(scene.background?.isTexture) scene.background.dispose();
      if(scene.environment?.isTexture&&scene.environment!==scene.background) scene.environment.dispose();
    }
    function render() {
      const p=ensurePost();
      if(p&&p.enabled) {
        try { p.render(scene,camera,null,time); return; }
        catch(error) {
          console.warn('La Yincana: post-processing failed; using direct render.',error&&error.message||error);
          postTried=true;
          if(p) p.enabled=false;
        }
      }
      if(typeof renderer.setRenderTarget==='function') renderer.setRenderTarget(null);
      renderer.autoClear=true;
      renderer.render(scene,camera);
    }
    resize();update(0);
    return {
      update,resize,render,
      dispose,avatar:rig.info,assets:photo.state,
      postState:()=>({supported:!!(root.BWPost&&root.BWPost.supported&&root.BWPost.supported(renderer)),
        available:!!post,active:!!post&&post.enabled!==false,options:post?post.options:null}),
      pose:()=>({x:player.x,z:player.z,yaw:player.yaw}),
      teleport(pose){player.teleport(pose);look=0;distance=5.05;update(0);}
    };
  }
})(globalThis);

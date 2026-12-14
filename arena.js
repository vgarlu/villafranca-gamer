// Breakwater · Mercado. Fictional arena; not a street map. See ARENA.md.
((root) => {
  'use strict';
  const blocks = [];
  const add = (kind,x,z,w,d,h) => blocks.push({kind,x,z,w,d,h});
  // The two wings use half-turn symmetry. All measurements are metres.
  for (const s of [1,-1]) {
    const block = (kind,x,z,w,d,h) => add(kind,s*x,s*z,w,d,h);
    block('house',-13,12,12,10,8.9);
    block('house',13,12,13,9,7.1);
    block('house',-25,19,6,12,6.8);
    block('house',21,3,6,6,9.4);
    block('house',-5.5,-22,6,6,7.4);
    block('crate',-5.4,13,2.4,1.6,1.34);
    block('crate',5.1,15.5,1.7,1.7,2.52);
    block('crate',9.1,18.3,2.8,1.5,1.44);
    block('crate',-11,4,3.2,1.8,2.26);
    block('crate',22.7,10,1.8,2.6,1.55);
    block('crate',-25.8,4.2,1.8,1.6,1.22);
    block('planter',12.5,1.7,2.3,2.3,1.08);
    block('wall',4.5,6,3.8,1.25,1.22);
    block('pier',5.95,6,1.15,1.38,3.57);
  }
  add('fountain',0,0,3.9,3.9,1.14);
  add('basin',0,0,.72,.72,2.65);
  const map = root.BW_MAP = {
    bounds: [-28,-25,28,25], blocks,
    spawns: [
      [[0,22,0],[-12,22,.22],[13,21,-.24],[-18,20,.12]],
      [[0,-22,Math.PI],[12,-22,Math.PI+.22],[-13,-21,Math.PI-.24],[18,-20,Math.PI+.12]]
    ],
    ground(x,z) {return Math.abs(x)>19.3 ? 'dirt' : 'stone';}
  };
  root.createArena = createArena;
  const {PI,sin,cos,min,max,abs,floor,hypot} = Math;
  const tau=PI*2;
  function createArena(canvas){
    const T=root.THREE;
    const scene=new T.Scene();
    const camera=new T.PerspectiveCamera(74,1,.035,165);
    const renderer=new T.WebGLRenderer({canvas, antialias:true,alpha:false,powerPreference:'high-performance'});
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;

    // Optional cinematic post (HDR target, bloom, ACES, grade, vignette, grain).
    // No BWPost in tests/old browsers => the original direct render path below.
    let post=null,postTried=false,quality='high';
    function ensurePost(){
      if(post||postTried||quality==='low')return post;
      postTried=true;
      try{
        if(root.BWPost&&root.BWPost.supported(renderer))
          post=root.BWPost.create(renderer,{exposure:.90,bloom:.26,threshold:.95,knee:.4,vignette:.32,grain:.016,saturation:1.06,contrast:1.04,msaa:2,bloomScale:.25});
      }catch(error){console.warn('Breakwater: post-processing disabled',error);post=null;}
      return post;
    }
    function setQuality(value){
      quality=value==='low'?'low':'high';
      if(post)post.enabled=quality!=='low';
    }

    const sun = new T.DirectionalLight(0xffe0b4,3.48);
    sun.position.set(26,41,14);
    sun.castShadow=true;
    const frustum=39;
    Object.assign(sun.shadow.camera,{left:-frustum,right:frustum,bottom:-frustum,top:frustum,near:1,far:102});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(2048,2048);
    sun.shadow.bias=-.00024;
    sun.shadow.normalBias=.035;
    scene.add(sun,new T.HemisphereLight(0xc8dbff,0xe9bc9a,1.28));
    scene.fog=new T.FogExp2(0xffecd3,.0087);
    scene.background=new T.Color(0xafd1ed);

    const loaded=[];
    const loader=new T.TextureLoader();
    const maxAnisotropy=min(6,renderer.capabilities.getMaxAnisotropy());
    function texture(name,srgb=true){
      let tex;
      loaded.push(new Promise(resolve=>{
        tex=loader.load('assets/arena/'+name+'.jpg',resolve,undefined,()=>{
          console.warn('Mercado: texture unavailable',name);
          // An imageless texture renders black and warns every frame; install a
          // 1x1 neutral placeholder so a missing file degrades gracefully.
          const canvas=root.document?.createElement?.('canvas');
          if(canvas){
            canvas.width=canvas.height=1;
            const ctx=canvas.getContext&&canvas.getContext('2d');
            if(ctx){ctx.fillStyle='#8a7f72';ctx.fillRect(0,0,1,1);}
            tex.image=canvas;tex.needsUpdate=true;
          }
          resolve(null);
        });
      }));
      tex.wrapS=tex.wrapT=T.RepeatWrapping;
      if(srgb)tex.colorSpace=T.SRGBColorSpace;
      tex.anisotropy=maxAnisotropy;
      return tex;
    }
    const sky=texture('sky');
    sky.mapping=T.EquirectangularReflectionMapping;
    // Capture the sky promise itself: relying on loaded[0] silently re-points
    // the environment if any texture call is ever added before it.
    const skyReady=loaded[loaded.length-1];
    skyReady.then(tex=>{
      if(!tex) return;
      scene.background=scene.environment=tex;
      scene.backgroundIntensity=1.25;
    });
    let seed=31330;
    const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    const pick=a=>a[floor(rand()*a.length)];

    // One indexed draw per surface. Vertex tints vary local plaster, timber and stone
    // without duplicating the underlying 1K maps or allocating materials per facade.
    const batches=[];
    function surface(name,scale=1,normal=0,arm=false,opts={}){
      const params={vertexColors:true,roughness:.88,metalness:.02,envMapIntensity:.48,...opts};
      if(name)params.map=texture(name);
      if(normal){
        params.normalMap=texture(name+'.n',false);
        params.normalScale=new T.Vector2(normal,normal);
      }
      if(arm){
        params.aoMap=params.roughnessMap=texture(name+'.arm',false);
        params.aoMapIntensity=.85;
      }
      const b={material:new T.MeshStandardMaterial(params),scale,p:[],uv:[],col:[],idx:[]};
      batches.push(b);return b;
    }
    const cobble=surface('cobblestone_floor_08',2.25,.86,true,{roughness:1});
    const earth=surface('sandy_gravel',3.1,.52);
    const brick=surface('brick_wall_04',1.81,.62,true);
    const tile=surface('clay_roof_tiles_02',2.65);
    const plaster=surface('white_stucco',2.8,.8);
    const worn=surface('white_rough_plaster',2.25,.55);
    const stone=surface('sandstone_blocks_04',2.7,.72);
    const damp=surface('rough_plaster_brick_04',1.86,.55);
    const wood=surface('wood_planks_dirt',1.72,.6);
    const gate=surface('wooden_gate',1.92);
    const door=surface('wooden_garage_door',1.92);
    const plain=surface(null);
    const iron=surface(null,1,0,false,{roughness:.44,metalness:.68,envMapIntensity:.82});
    const glass=surface(null,1,0,false,{roughness:.14,metalness:.38,envMapIntensity:.73});
    const leaf=surface('leaf',1,0,false,{alphaMap:texture('leaf-alpha',false),alphaTest:.55,side:T.DoubleSide});
    const fern=surface('fern',1,0,false,{alphaMap:texture('fern-alpha',false),alphaTest:.45,side:T.DoubleSide});
    const banner=surface(null,1,0,false,{side:T.DoubleSide});
    const pool=surface(null,1,0,false,{metalness:.25,roughness:.13,envMapIntensity:1.12,normalMap:cobble.material.normalMap,normalScale:new T.Vector2(.17,.15)});
    const labels=surface(null);
    const colors=new Map();
    const tint=hex=>{
      if(!colors.has(hex))colors.set(hex,new T.Color(hex));return colors.get(hex);
    };
    const C={white:0xffffff,trim:0xe8d3b0,shadow:0x221e1b,iron:0x363a38,slate:0x41484a,red:0xb62013,gold:0xe19d2a};
    // Work in local facade space, +z toward street, and bake transforms once.
    let ox=0,oz=0,cs=1,sn=0;
    const orient=(x=0,z=0,a=0)=>{ox=x;oz=z;cs=cos(a);sn=sin(a);};
    const point=(x,y,z)=>[ox+x*cs+z*sn,y,oz-x*sn+z*cs];
    function quad(b,c,A,B,D,E,u=1,v=1,u0=0,v0=0,shade=1){
      const color=tint(c), index=b.p.length/3;
      const x=u0+u/b.scale,y=v0+v/b.scale;
      b.uv.push(u0,v0,x,v0,x,y,u0,y);
      for(const p of [A,B,D,E]){
        b.p.push(...point(...p));
        const a=p===A||p===B?shade:1;
        b.col.push(color.r*a,color.g*a,color.b*a);
      }
      b.idx.push(index,index+1,index+2,index,index+2,index+3);
    }
    function panel(b,c,x,y,z,w,h,shade=1,fit=false){
      const l=x-w/2,r=x+w/2;
      quad(b,c,[l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z],fit?b.scale:w,fit?b.scale:h,0,0,shade);
    }
    function lid(b,c,x,y,z,w,d){
      const l=x-w/2,r=x+w/2,p=z+d/2,q=z-d/2;
      quad(b,c,[l,y,p],[r,y,p],[r,y,q],[l,y,q],w,d);
    }
    function beam(b,c,x,y,z,w,h,d,shade=1){
      const l=x-w/2,r=x+w/2,p=z+d/2,q=z-d/2,t=y+h;
      panel(b,c,x,y,p,w,h,shade);
      quad(b,c,[r,y,q],[l,y,q],[l,t,q],[r,t,q],w,h,0,0,shade);
      quad(b,c,[l,y,q],[l,y,p],[l,t,p],[l,t,q],d,h,0,0,shade);
      quad(b,c,[r,y,p],[r,y,q],[r,t,q],[r,t,p],d,h,0,0,shade);
      lid(b,c,x,t,z,w,d);
      if(y>.02)lid(b,c,x,y,z,-w,d);
    }
    // Revolved profiles for the fountain, lanterns, turned columns and finials.
    function turn(b,c,x,y,z,profile,n=12){
      for(let j=1;j<profile.length;j++){
        const [r,a]=profile[j-1],[s,h]=profile[j];
        for(let i=0;i<n;i++){
          const p=tau*i/n,q=tau*(i+1)/n;
          quad(b,c,[x+r*sin(p),y+a,z+r*cos(p)],[x+r*sin(q),y+a,z+r*cos(q)],
            [x+s*sin(q),y+h,z+s*cos(q)],[x+s*sin(p),y+h,z+s*cos(p)],
            max(r,s)*tau/n,hypot(h-a,s-r),i/n,a*.21);
        }
      }
    }
    // Round masonry arch with separate voussoirs, key stone and inset shadow.
    function arch(x,y,z,r,border,material=stone,open=false){
      const n=18;
      for(let i=0;i<n;i++){
        const a=i*PI/n,b=(i+1)*PI/n;
        const p=(angle,R,Z)=>[x+R*cos(angle),y+R*sin(angle),Z];
        const ro=r+border+(i===8||i===9?.055:0);
        const col=pick([0xecc9ac,0xffebd2,0xf4d4bd,0xf9d6ae]);
        quad(material,col,p(a,r,z),p(a,ro,z),p(b,ro,z),p(b,r,z),border,r*PI/n,i*.17);
        quad(damp,0xc9aba0,p(a,r,z-.12),p(a,r,z),p(b,r,z),p(b,r,z-.12),.12,.17);
        if(!open)quad(plain,C.shadow,[x,y,z-.11],p(a,r,z-.11),p(b,r,z-.11),[x,y,z-.11]);
      }
    }
    // Group the town signs on one local atlas. No online font dependency.
    const signCanvas=document.createElement('canvas');
    signCanvas.width=1024;signCanvas.height=1024;
    const sign=signCanvas.getContext('2d');
    const names=['POSADA DEL SOL','MERCADO','PANADERÍA','LA RIBERA','CASA ARGA','EL ATRIO','LOS ARCOS','BODEGA','PLAZA DEL SOL','CALLE MAYOR','CALLE DEL ARCO','PASEO DEL RÍO','MERCANCÍA','VILLAFRANCA','↑    ↑','V F   /   31'];
    names.forEach((name,i)=>{
      const x=i%2*512,y=floor(i/2)*128;
      sign.fillStyle=i>=12?'#c9af75':i>=8?'#184178':['#0f4142','#7c3224','#2b3542'][i%3];
      sign.fillRect(x,y,512,128);
      sign.fillStyle=sign.strokeStyle=i>=12?'#2b2b26':'#ffefc8';sign.lineWidth=4;
      sign.strokeRect(x+9,y+9,494,110);sign.textAlign='center';sign.textBaseline='middle';
      sign.font=(i>=12?'bold 74px sans-serif':'bold 52px Georgia,serif');
      sign.fillText(name,x+256,y+69,461);
    });
    labels.material.map=new T.CanvasTexture(signCanvas);
    labels.material.map.colorSpace=T.SRGBColorSpace;
    function plaque(x,y,z,w,i){
      const h=w/4,l=x-w/2,r=x+w/2;
      quad(labels,C.white,[l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z],.496,.122,i%2*.5+.002,.875-floor(i/2)/8+.003);
    }
    function sprig(x,y,z,size,green=leaf){
      const a=rand()*tau,b=.55+rand()*1.6;
      const u=sin(a)*size/2,v=cos(a)*size/2;
      const h=sin(b)*size*.53,l=cos(b)*size*.53;
      const dx=l*cos(a),dz=-l*sin(a);
      const atlas=green===leaf?[.39,.87,.025,.06]:[.81,.49,.17,.5];
      quad(green,pick([0xffff96,0xbec875,0xd7e2b4,0xfef8cb,0xffffff]),
        [x-u-dx,y-h,z-v-dz],[x+u-dx,y-h,z+v-dz],[x+u+dx,y+h,z+v+dz],[x-u+dx,y+h,z-v+dz],...atlas);
    }
    function flowerbox(x,y,z){
      beam(plaster,0x9e4c2d,x,y,z,.94,.19,.22);
      beam(plaster,0xbd633c,x,y+.15,z,.99,.07,.26);
      for(let j=0;j<8;j++){
        const X=x+rand()*.9-.45;
        sprig(X,y+.24+rand()*.15,z,.39);
        const a=.036+rand()*.04;
        panel(banner,pick([0xc51d06,0xf34829,0xe53d4d,0xc51228]),X,y+.3+rand()*.12,z+.075,a,a);
      }
    }
    function tree(x,z){
      turn(wood,0x806552,x,1,z,[[.26,0],[.2,.82],[.14,1.6],[.105,2.4],[.035,3.6]]);
      for(let i=0;i<10;i++){
        const a=tau*i/10,b=.48+rand()*.84,l=sin(a)*b,m=cos(a)*b;
        const y=3.5+rand()*2.3;
        quad(banner,0x655140,[x-.1,2.15,z],[x+.1,2.15,z],[x+l+.04,y,z+m],[x+l-.04,y,z+m]);
        for(let j=0;j<28;j++){
          const X=x+l+(rand()-.5)*1.68,Y=y+(rand()-.5)*1.65,Z=z+m+(rand()-.5)*1.65;
          sprig(X,Y,Z,1.47+rand(),j%3===1?leaf:fern);
        }
      }
    }
    function windowFrame(x,y,h,shutter,balcony){
      const w=1.14;
      // Splayed reveal, frame, deep low-reflectance glazing and louvres.
      panel(damp,0x544438,x,y-.09,.018,w+.31,h+.29);
      beam(stone,0xffeedf,x,y-.095,.085,w+.38,.12,.22);
      beam(stone,0xfce4c9,x,y+h+.02,.055,w+.28,.12,.13);
      panel(glass,0x131c20,x,y,.032,w,h,.56);
      for(const s of [-1,1]){
        beam(wood,0xa89672,x+s*.53,y,.055,.08,h,.04);
        if(shutter){
          const dx=x+s*.87;
          beam(wood,shutter,dx,y,.079,.49,h,.075);
          for(const k of [.13,h-.16]) panel(wood,0xcdbc9f,dx,y+k,.122,.5,.05);
        }
      }
      panel(plain,0x665044,x,y,.074,.05,h);
      panel(plain,0x84715f,x,y+h*.65,.076,w,.045);
      if(balcony){
        beam(stone,0xfff5ed,x,y-.14,.315,1.98,.15,.73);
        beam(iron,C.iron,x,y+.76,.656,1.91,.045,.045);
        beam(iron,C.iron,x,y+.09,.656,1.91,.04,.04);
        for(let j=-6;j<=6;j++)beam(iron,C.iron,x+j*.155,y,.65,.025,.79,.025);
        for(const s of [-1,1]){
          beam(iron,C.iron,x+s*.93,y+.76,.345,.04,.045,.655);
          beam(stone,0xe9d0b3,x+s*.7,y-.32,.18,.14,.2,.33);
        }
        if(rand()<.5)flowerbox(x,y+.78,.65);
      }
    }
    function port(x,w,style){
      const h=1.92;
      panel(damp,0x483b33,x,.01,.055,w+.28,h+.19);
      panel(style?door:gate,C.white,x,.013,.072,w,h,.6,true);
      panel(iron,C.iron,x,.02,.083,.022,h);
      beam(stone,C.white,x,.004,.12,w+.45,.094,.34);
      for(const s of [-1,1]){
        beam(stone,C.white,x+s*(w/2+.11),0,.135,.21,h,.24,.68);
        beam(stone,C.white,x+s*(w/2+.1),h-.05,.16,.29,.1,.29);
        beam(iron,C.iron,x+s*.13,.93,.1,.055,.135,.061);
      }
      arch(x,h,.2,w/2,.2);
      for(let i=-3;i<=3;i++){
        const l=i*w/8;
        panel(iron,0x70574a,x+l,h,.13,.024,Math.sqrt(w*w/4-l*l));
      }
    }
    function awning(x,y,w,color){
      const count=13,step=w/count;
      for(let j=0;j<count;j++){
        const a=x-w/2+j*step,b=a+step,c=j%2?0xf7e0ac:color;
        quad(banner,c,[a,y-.47,1.12],[b,y-.47,1.12],[b,y,.16],[a,y,.16],step,.98);
        panel(banner,c,(a+b)/2,y-.65,1.12,step,.19,.68);
      }
      beam(iron,C.iron,x,y-.45,1.07,w,.036,.035);
    }
    function lamp(x,y){
      beam(iron,C.iron,x,y,.25,.05,.05,.54);
      beam(iron,C.iron,x,y-.31,.12,.1,.44,.12);
      turn(iron,C.iron,x,y-.23,.51,[[.17,0],[.04,.13],[.026,.25]],6);
      turn(plain,0xd3ab6d,x,y-.52,.51,[[.09,0],[.135,.29]],6);
      turn(iron,C.iron,x,y-.64,.51,[[.02,0],[.13,.11],[.1,.14]],6);
      for(const s of [-1,1])beam(iron,C.iron,x+s*.097,y-.51,.57,.018,.29,.018);
    }
    const walls=[0xf8d9a6,0xd98758,0xd9ceb5,0xe6bd85,0xfff4db,0xffebc6,0xe7a879,0xe5c798,0xcda268];
    let serial=0;
    function facade(w,h,skin,color,street=true) {
      const no=serial++;
      const skirt=.63+rand()*.32;
      panel(skin,color,0,0,0,w,h,.79);
      panel(worn,0xbaa08a,0,0,.008,w,skirt,.44);
      beam(stone,0xbca88d,0,skirt,.013,w,.07,.047,.63);
      beam(stone,0xd7bd9d,0,h-.38,.04,w,.16,.13,.72);
      beam(wood,0xa8876c,0,h-.14,.09,w+.17,.14,.27);
      const gutter=w/2-.32;
      beam(iron,0x6e6558,gutter,.03,.106,.075,h-.15,.08,.61);
      for(let k=.3;k<h;k+=2.15)beam(iron,C.slate,gutter,k,.11,.131,.052,.107);
      const bays=max(2,floor(w/2.85)),step=w/bays;
      const doorIndex=no%bays, arc=no%5===2 && w>=8.5;
      const stories=max(1,floor((h-3.5)/2.53)),rise=(h-3.5)/stories;
      const shop=street && no%3===1 && w>7;
      const shutters=pick([0x557669,0xae7e48,0x446261,0x7b432d,null]);
      for(let i=0;i<bays;i++){
        const x=-w/2+step*(i+.5);
        if(i===doorIndex || arc){
          port(x,min(1.94,step-.85),i%2);
          if(shop)plaque(x,2.91,.14,2.23,no%8);
        }else{
          windowFrame(x,.92,1.38,null,false);
          for(let k=-3;k<=3;k++)panel(iron,C.iron,x+.15*k,.94,.145,.026,1.36);
          if(shop)awning(x,2.79,2.46,no%2?0x983525:0x2c5559);
        }
        for(let k=0;k<stories;k++){
          const balcony=k===0 && (i%2===0 || arc);
          windowFrame(x,3.49+rise*k+(balcony?0:.33),min(balcony?2.02:1.38,rise-.41),shutters,balcony);
        }
      }
      if(street){
        plaque(-w/2+.78,2.42,.055,1.1,8+no%4);
        lamp(w/2-.72,3.22);
      }
      if(no%3===0){
        for(let k=0;k<6;k++){
          const X=-w/2+.12+k*.13,H=rand()*2.3+.55;
          for(let j=0;j<H;j+=.25)sprig(X+j*.16,h-.18-j,.29,.59,leaf);
        }
      }
    }
    function roof(w,d,h){
      const l=-w/2-.34,r=-l,f=d/2+.34,b=-f;
      const height=min(w,d)*.19;
      const top=h+height,g=.59*l;
      const nw=[l,h,b],ne=[r,h,b],se=[r,h,f],sw=[l,h,f];
      const a=[g,top,0],z=[-g,top,0];
      quad(tile,C.white,sw,se,z,a,w,d/2);
      quad(tile,C.white,ne,nw,a,z,w,d/2);
      quad(tile,C.white,nw,sw,a,a,d,abs(l-g));
      quad(tile,C.white,se,ne,z,z,d,abs(l-g));
      beam(wood,0x65462b,0,h-.092,0,w+.58,.096,d+.58);
      beam(brick,C.white,-w*.25,h+.12,-d*.15,.54,height+.58,.48);
      beam(tile,C.white,-w*.25,top+.59,-d*.15,.69,.18,.62);
    }
    function house({x,z,w,h,d},edgeFace=-1){
      // Renamed: the module-level texture() loader is a different thing and a
      // local of the same name is a maintenance trap.
      const skin=noWallTexture(), hue=skin===brick?0xffc285:pick(walls);
      orient(x,z);roof(w,d,h);
      for(let i=0;i<4;i++){
        if(edgeFace>=0 && i!==edgeFace) continue;
        const a=i*PI/2,len=i%2?d:w,depth=i%2?w:d;
        if(abs(x+sin(a)*depth/2)>=27.99 || abs(z+cos(a)*depth/2)>=24.99) {
          if(edgeFace===-1)continue;
        }
        orient(x+sin(a)*depth/2,z+cos(a)*depth/2,a);
        facade(len,h,skin,hue,edgeFace===-1 || i%2===0);
      }
    }
    function noWallTexture(){ return serial%7===2?brick:serial%4===3?worn:plaster; }
    // The three square stages leading to an octagonal belfry are characteristic
    // of the Ribera's brick Baroque. The design below is not a measured copy.
    function belfry(x,z){
      orient(x,z);
      const band=(y,w,h,b=brick,c=0xffc99c)=>beam(b,c,0,y,0,w,h,w,.83);
      band(0,6.75,11.8);
      band(11.5,7.14,.38,stone);
      band(11.88,6.25,5.78);
      band(17.33,6.8,.24);
      band(17.57,7,.33,stone);
      band(17.9,5.72,5.22);
      band(23.1,6.41,.37,stone);
      band(23.47,6.55,.18);
      for(let j=0;j<4;j++){
        orient(x,z,j*PI/2);
        for(const s of [-1,1]){
          beam(brick,0xffd5a1,2.66*s,11.94,3.14,.49,5.43,.36);
          beam(brick,0xffca95,2.38*s,17.94,2.82,.49,5.11,.46);
          for(let k=0;k<3;k++)beam(stone,C.white,s*2.38,22.06+k*.32,2.95,.69,.144,.51);
          turn(stone,C.white,s*2.79,23.64,2.94,[[.21,0],[.17,.75],[.27,.92],[.12,1.06],[.05,1.95]],8);
        }
        panel(stone,0xd6b699,0,12.75,3.17,3.45,3.96);
        panel(brick,0xf2bd91,0,12.95,3.19,3.12,3.58);
        panel(damp,0x493626,0,13.34,3.21,1.66,1.91);
        arch(0,15.22,3.35,.83,.29);
        panel(plain,0x211c18,0,18.37,2.9,2.65,2.19);
        arch(0,20.55,3.02,1.33,.43);
        turn(iron,0xb69b65,0,18.92,3,[[.71,0],[.72,.11],[.51,.32],[.39,1.02],[.26,1.32],[.05,1.42]],13);
        beam(wood,0x956846,0,20.33,3.01,2.61,.16,.23);
        beam(iron,C.iron,0,18.4,3,2.83,.09,.09);
        for(let i=-6;i<=6;i++)beam(iron,C.iron,i*.203,18,3,.035,.53,.035);
      }
      orient(x,z,PI/8);
      turn(brick,0xffc595,0,23.62,0,[[2.83,0],[2.45,.31],[2.45,3.74],[2.9,3.92]],8);
      turn(stone,C.white,0,27.5,0,[[2.79,0],[2.95,.23],[2.57,.42]],8);
      for(let i=0;i<8;i++){
        orient(x,z,i*PI/4);
        panel(plain,0x342821,0,24.15,2.29,1.12,1.9);
        arch(0,26.04,2.46,.56,.24);
        beam(stone,0xffd6a6,.9,24,2.31,.19,3.39,.23);
        turn(stone,C.white,.86,27.84,2.41,[[.1,0],[.1,.52],[.18,.61],[.04,.85]],7);
      }
      orient(x,z,PI/8);
      turn(iron,0x53504b,0,27.92,0,[[2.58,0],[1.85,.41],[.68,1.67],[.49,2.12],[.57,2.4],[.08,3.24]],8);
      beam(iron,C.iron,0,31,0,.089,1.51,.084);
      beam(iron,C.iron,0,31.91,0,.88,.083,.084);
    }

    function shippingCrate({x,z,w,d,h},id){
      const rows=h>2?2:1;
      const height=h/rows;
      const hue=pick([0xe8c28b,0xc4b59b,0xe5cda6,0xffdaaa]);
      const band=id%2?0x254c54:0x944624;
      orient(x,z);
      for(let row=0;row<rows;row++){
        const y=row*height;
        beam(wood,hue,0,y+.075,0,w-.12,height-.15,d-.12,.75);
        for(const k of [y,y+height-.1])beam(wood,0xd7b888,0,k,0,w,.1,d);
        for(const s of [-1,1])for(const t of [-1,1]){
          const X=(w-.12)/2*s,Z=(d-.12)/2*t;
          beam(wood,0xeed3ab,X,y+.085,Z,.12,height-.17,.12);
          for(const k of [y+.08,y+height-.19])beam(iron,C.slate,X,k,Z,.132,.112,.132);
        }
      }
      for(let j=0;j<4;j++){
        const a=j*PI/2,L=(j%2?d:w)-.22,depth=(j%2?w:d)/2;
        orient(x+sin(a)*depth,z+cos(a)*depth,a);
        for(let i=0;i<rows;i++){
          const y=i*height,side=(i+j)%2?1:-1;
          const left=L*.5*side;
          const off=side*.144;
          quad(banner,0xaf956d,[-left,y+.1,.004],[-left+off,y+.1,.004],[left,y+height-.1,.004],[left-off,y+height-.1,.004],L,height);
          beam(iron,band,-.33*L,y,.008,.085,height,.043);
          beam(iron,band,.33*L,y,.008,.085,height,.043);
          plaque(0,y+.23,.014,min(L*.53,.96),12+(id+j)%4);
          panel(plain,0xd2994d,0,y+height-.28,.027,L*.56,.04);
        }
      }
    }
    function edgeBuildings(){
      for(const s of [-1,1]){
        for(let j=0;j<6;j++){
          const w=56/6;
          const x=-28+w*(j+.5);
          house({x,z:s*28.56,w:w+.005,d:7,h:pick([5.83,6.4,7.9,9.3])},s===1?2:0);
        }
        for(let j=0;j<5;j++){
          const z=-20+j*10;
          house({x:s*31.56,z,w:7,d:10.007,h:pick([6.21,7.2,9.1])},s===1?3:1);
        }
      }
    }
    function props(){
      let id=1;
      for(const a of blocks){
        const {x,z,w,h,d}=a;
        orient(x,z);
        switch(a.kind){
          case 'house':house(a);break;
          case 'crate':shippingCrate(a,id++);break;
          case 'wall':case 'pier':case 'planter':
            beam(damp,0xf1d6c5,0,0,0,w,.23,d,.43);
            beam(a.kind==='pier'?brick:worn,a.kind==='pier'?0xffcca1:0xc8b399,0,.23,0,w,h-.4,d,.64);
            beam(stone,C.white,0,h-.17,0,w+.11,.17,d+.11);
            if(a.kind==='pier'){
              beam(stone,C.white,0,h-.32,0,w+.04,.13,d+.04);
              for(const s of [-1,1]) {
                orient(x,z,s===1?0:PI);
                plaque(0,2.01,d/2+.028,.91,s===1?8:9);
                lamp(0,h-.12);
              }
            }
            if(a.kind==='planter'){
              lid(damp,0x655342,0,h+.01,0,w-.23,d-.23);
              tree(0,0);
              for(let j=0;j<30;j++)sprig(rand()*1.85-.92,1.15,rand()*1.85-.92,.56);
            }
            break;
          case 'fountain':
            turn(damp,0xfdf0d7,0,0,0,[[1.99,0],[2,.16],[1.82,.27],[1.82,.88],[1.99,.97],[1.99,1.14],[1.66,1.14],[1.66,.72]],32);
            turn(stone,0xfff6e8,0,0,0,[[1.84,.31],[1.85,.83],[1.94,.89],[2.01,.98],[2.01,1.05],[1.98,1.16],[1.67,1.16]],32);
            turn(pool,0x449192,0,.96,0,[[1.69,0],[0,0]],32);
            break;
          case 'basin':
            turn(stone,C.white,0,.93,0,[[.52,0],[.5,.26],[.4,.33],[.29,.86],[.76,1.11],[.82,1.23],[.15,1.23],[.13,1.51],[.23,1.6],[.12,1.72],[0,1.75]],24);
            break;
        }
      }
    }
    function crossing(z,h,span,flags){
      orient(0,z);
      const cable=i=>[-span/2+i*span,h-4*i*(1-i),sin(i*3.72)*.21];
      const n=flags?24:14;
      for(let i=0;i<n;i++){
        const a=cable(i/n),b=cable((i+1)/n);
        quad(banner,C.iron,a,b,[b[0],b[1]+.022,b[2]],[a[0],a[1]+.022,a[2]]);
        if(flags && i%5!==1){
          const p=cable((i+.18)/n),q=cable((i+.82)/n),r=cable((i+.53)/n);
          r[1]-=.49;r[2]+=.12;
          quad(banner,[0xa32a20,0xe49e38,0xffeccc,0x346269][i%4],p,q,r,r);
        }
      }
    }
    function ground(){
      orient();
      lid(cobble,0xf6e7d5,0,0,0,38.6,50.6);
      for(const s of [-1,1]){
        lid(earth,0xd9bd9e,s*23.85,0,0,9.1,50.6);
        lid(damp,0xe0c7ac,s*19.3,.005,0,.24,50.6);
        lid(stone,0xe6d7bd,s*5.6,.003,0,.17,50.6);
      }
      // Contact darkening drawn in floor-plan space. Kept independent of repeating UVs.
      const mask=document.createElement('canvas');
      mask.width=mask.height=1024;
      const pen=mask.getContext('2d');
      pen.fillStyle='#fff';pen.fillRect(0,0,1024,1024);
      pen.translate(512,512);pen.scale(16,16);
      const borders=[{x:0,z:26,w:58,d:2},{x:0,z:-26,w:58,d:2},{x:-29,z:0,w:2,d:52},{x:29,z:0,w:2,d:52}];
      for(const b of blocks.concat(borders)){
        pen.fillStyle='rgba(41,29,21,.095)';
        for(let n=1;n<=16;n++){
          const t=.018+n*n*.0055;
          pen.fillRect(b.x-b.w/2-t,b.z-b.d/2-t,b.w+2*t,b.d+2*t);
        }
        if(b.kind==='house'){
          orient(b.x,b.z);
          lid(damp,0xdbcab9,0,.019,0,b.w+.67,b.d+.67);
        }
      }
      orient();
      const ao=new T.CanvasTexture(mask);ao.channel=1;
      for(const b of [cobble,earth]){
        b.material.aoMap=ao;b.material.aoMapIntensity=1;
      }
      // Wind-blown litter and stray leaves collect mainly along the building lines.
      for(let i=0;i<475;i++){
        const x=rand()*55-27.5,z=rand()*49-24.5;
        const r=rand()*.117+.045;
        orient(x,z,rand()*tau);
        lid(i%11?damp:plaster,pick([0xe1b878,0xe7ccab,0xb3a378,0xf6ddab]),0,.012+rand()*.013,0,r,r*.48);
      }
    }
    function commit(){
      for(const b of batches){
        if(!b.p.length)continue;
        const geom=new T.BufferGeometry();
        const attr=(key,data,size)=>geom.setAttribute(key,new T.Float32BufferAttribute(data,size));
        attr('position',b.p,3);attr('color',b.col,3);attr('uv',b.uv,2);
        if(b===cobble||b===earth){
          const uv=[];
          for(let i=0;i<b.p.length;i+=3)uv.push(.5+b.p[i]/64,.5-b.p[i+2]/64);
          attr('uv1',uv,2);
        }
        geom.setIndex(b.idx);geom.computeVertexNormals();geom.computeBoundingSphere();
        const mesh=new T.Mesh(geom,b.material);
        mesh.receiveShadow=true;
        mesh.castShadow=b!==earth && b!==cobble && b!==pool;
        scene.add(mesh);
        b.p=b.uv=b.col=b.idx=null;
      }
    }
    ground();props();edgeBuildings();
    belfry(-2,-35);
    crossing(12,5.66,15,true);crossing(-12,6.12,15,true);
    crossing(8.8,6.2,15,false);crossing(-9.8,5.73,15,false);
    commit();

    const dustGeo=new T.BufferGeometry();
    const motes=new Float32Array(1200);
    for(let i=0;i<motes.length;i+=3){
      motes[i]=rand()*56-28;motes[i+1]=rand()*7+.4;motes[i+2]=rand()*50-25;
    }
    dustGeo.setAttribute('position',new T.BufferAttribute(motes,3));
    const dust=new T.Points(dustGeo,new T.PointsMaterial({
      color:0xffe4b8,size:.028,depthWrite:false,transparent:true,opacity:.37,blending:T.AdditiveBlending
    }));
    scene.add(dust);
    function resize(){
      const w=canvas.clientWidth||root.innerWidth||1,h=canvas.clientHeight||root.innerHeight||1;
      renderer.setPixelRatio(min(1.65,root.devicePixelRatio||1,Math.sqrt(2250000/(w*h))));
      renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
      post?.setSize();
    }
    function render(dt,time=0,overlay){
      dust.position.set(.6*sin(.44*time),.27*sin(.77*time),cos(.57*time));
      ensurePost();
      if(post&&post.enabled){
        try{post.render(scene,camera,overlay,time);return;}
        catch(error){
          console.warn('Breakwater: post-processing failed; using direct render',error);
          postTried=true;if(post)post.enabled=false;
        }
      }
      if(renderer.setRenderTarget)renderer.setRenderTarget(null);
      renderer.render(scene,camera);
      if(overlay)overlay();
    }
    resize();
    return {scene,camera,renderer,resize,render,setQuality,
      get post(){return post;},
      postState:()=>({supported:!!(root.BWPost&&root.BWPost.supported(renderer)),available:!!post,active:!!post&&post.enabled,quality}),
      ready:Promise.all(loaded),
      // Full teardown for match restart: without it the GL context, textures
      // and merged geometry leak on every new match in the same page session.
      dispose(){
        scene.traverse(o=>{
          o.geometry?.dispose?.();
          const m=o.material;
          if(!m) return;
          for(const key of ['map','normalMap','aoMap','roughnessMap','metalnessMap','emissiveMap','alphaMap'])
            m[key]?.dispose?.();
          Array.isArray(m)?m.forEach(x=>x.dispose()):m.dispose();
        });
        // The sky lives on the scene, not on a material in the graph.
        if(scene.background?.isTexture)scene.background.dispose();
        if(scene.environment?.isTexture&&scene.environment!==scene.background)scene.environment.dispose();
        post?.dispose?.();
        renderer.dispose?.();
        renderer.forceContextLoss?.();
      }};
  }
})(window);

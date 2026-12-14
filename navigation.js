// Street guide and map for Villafranca. World and navigator share metre coordinates and collision rules.
(function (root) {
  'use strict';
  const {min,max,round,abs,ceil,floor,hypot,sin,cos,atan2,PI} = Math;
  const grids = new WeakMap(), collisions = new WeakMap();
  function spawn(map) {
    const x=1,z=50;
    // Degrade like every optional asset instead of throwing on a missing anchor.
    const [a,b]=map.pois?.santa||Object.values(map.pois||{})[0]||[x,z-10];
    return {x,z,yaw:atan2(a-x,z-b)};
  }
  function move(map,pose,dt,input) {
    const api=root.VF_WORLD;
    if(!collisions.has(map)) collisions.set(map,api.obstacles(map.buildings,map.bounds));
    const body=api.movement(collisions.get(map),pose);
    body.step(dt,input);
    return {x:body.x,z:body.z,yaw:body.yaw};
  }

  // One-metre grid. Costs favour mapped streets, while plazas, alleys and open ground stay traversable.
  function makeGrid(map) {
    const {left,top,right,bottom}=map.bounds;
    const width=right-left+3, rows=bottom-top+3, size=width*rows;
    const idx=(x,z)=>(round(z)-top+1)*width+round(x)-left+1;
    const point=i=>[(i%width)+left-1,floor(i/width)+top-1];
    const cost=new Uint8Array(size);
    for(let j=1;j<rows-1;j++) cost.fill(16,j*width+1,(j+1)*width-1);

    function distance2(x,z,a,b,c,d) {
      const u=c-a,v=d-b;
      const t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));
      return (x-a-u*t)**2+(z-b-v*t)**2;
    }
    for(const {points,width:w} of map.roads) {
      const r=w/2;
      for(let i=1;i<points.length;i++) {
        const [a,b]=points[i-1],[c,d]=points[i];
        const x1=min(right,max(a,c)+r), z1=min(bottom,max(b,d)+r);
        for(let z=max(top,ceil(min(b,d)-r));z<=z1;z++)
          for(let x=max(left,ceil(min(a,c)-r));x<=x1;x++)
            if(distance2(x,z,a,b,c,d)<r*r) cost[idx(x,z)]=10;
      }
    }
    for(const {points:p} of map.buildings) {
      const xs=p.map(v=>v[0]),zs=p.map(v=>v[1]);
      const x0=max(left,floor(min(...xs))-1), z0=max(top,floor(min(...zs))-1);
      const x1=min(right,ceil(max(...xs))+1), z1=min(bottom,ceil(max(...zs))+1);
      for(let z=z0;z<=z1;z++) for(let x=x0;x<=x1;x++) {
        let inside=false, dist=Infinity;
        for(let i=0,j=p.length-1;i<p.length;j=i++) {
          const a=p[i][0],b=p[i][1],c=p[j][0],d=p[j][1];
          if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b)) inside=!inside;
          dist=min(dist,distance2(x,z,a,b,c,d));
        }
        const cell=idx(x,z);
        if(inside||dist<1.21) cost[cell]=0;
        // Penalise only default open ground: clobbering street cells (10) made
        // paths avoid the mapped streets the module header promises to favour.
        else if(dist<3.24&&cost[cell]===16) cost[cell]=22;
      }
    }
    const parent=new Int32Array(size),g=new Int32Array(size),seen=new Int32Array(size);
    const steps=[1,-1,width,-width,width+1,width-1,1-width,-width-1];
    // Orthogonal neighbours a diagonal step would pass between; both must be free.
    const orths=[[0,0],[0,0],[0,0],[0,0],[1,width],[-1,width],[1,-width],[-1,-width]];
    let token=0;

    // String-pull over visible free ground to avoid metre-scale saw teeth in the on-screen trail.
    function visible([a,b],[x,z]) {
      const n=ceil(hypot(x-a,z-b)*5);
      for(let i=1;i<n;i++) if(!cost[idx(a+(x-a)*i/n,b+(z-b)*i/n)]) return false;
      return true;
    }
    function path(start,end,from,to) {
      const chain=[to];
      for(let i=end;i!==start;i=parent[i]) chain.push(point(parent[i]));
      chain.reverse();
      const result=[from];
      for(let i=0;i+1<chain.length;) {
        let j=min(i+16,chain.length-1);
        while(j>i+1&&!visible(chain[i],chain[j])) j--;
        result.push(chain[j]); i=j;
      }
      if(result.length===1) result.push(to);
      return result;
    }
    function search(from,to) {
      const end=idx(...to);
      if(!cost[end]) return [];
      // The real character is slimmer than a routing cell. Step away from a wall to join the guide.
      let start=idx(...from);
      if(!cost[start]) {
        let closest=Infinity;
        for(let z=round(from[1])-3;z<=round(from[1])+3;z++)
          for(let x=round(from[0])-3;x<=round(from[0])+3;x++) {
            const d=(x-from[0])**2+(z-from[1])**2;
            if(d<closest&&cost[idx(x,z)]) {start=idx(x,z);closest=d;}
          }
        if(!Number.isFinite(closest)) return [];
      }
      // In a clear plaza, align the guide with the player's direct sightline.
      if(hypot(from[0]-to[0],from[1]-to[1])<32&&visible(from,to)) return [from,to];
      // A* with integer octile heuristic; priority buckets avoid object churn on repeated searches.
      const buckets=[];
      const tx=end%width,tz=floor(end/width);
      token++;
      g[start]=0; seen[start]=token; buckets[0]=[start];
      for(let score=0;score<buckets.length;score++) {
        const open=buckets[score];
        if(!open) continue;
        while(open.length) {
          const i=open.pop();
          if(i===end) return path(start,end,from,to);
          if(seen[i]===-token) continue;
          seen[i]=-token;
          for(let d=0;d<8;d++) {
            const j=i+steps[d];
            if(!cost[j]||seen[j]===-token) continue;
            if(d>=4&&(!cost[i+orths[d][0]]||!cost[i+orths[d][1]])) continue;
            const nd=g[i]+(d<4?cost[j]:round(cost[j]*1.4));
            if(seen[j]===token&&nd>=g[j]) continue;
            g[j]=nd;parent[j]=i;seen[j]=token;
            const dx=abs(j%width-tx),dz=abs(floor(j/width)-tz);
            const rank=nd+10*max(dx,dz)+4*min(dx,dz);
            (buckets[rank]||(buckets[rank]=[])).push(j);
          }
        }
      }
      return [];
    }
    return {search,cost,idx};
  }
  function route(map,from,to) {
    if(!to) return [];
    if(!grids.has(map)) grids.set(map,makeGrid(map));
    return grids.get(map).search(from,to);
  }

  const bases=new WeakMap();
  const ink='#09202b', gold='#ffbf27', ivory='#fff9e7', mint='#59e3bb';
  function line(ctx,points,color,width) {
    if(!points.length) return;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for(let i=1;i<points.length;i++) ctx.lineTo(...points[i]);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function polygon(ctx,points,fill,stroke,width) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for(let i=1;i<points.length;i++) ctx.lineTo(...points[i]);
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  }
  function disc(ctx,x,y,r,fill,stroke,width=1) {
    ctx.beginPath();ctx.arc(x,y,r,0,2*PI);
    ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  }
  function streets(ctx,map,cx,cz,w,h,k,mode) {
    const mini=mode==='mini', play=mode==='play';
    const screen=([x,z])=>[w/2+(x-cx)*k,h/2+(z-cz)*k];
    ctx.fillStyle='#102c38';ctx.fillRect(0,0,w,h);
    ctx.lineCap='round';ctx.lineJoin='round';
    const [,gy]=screen([0,0]), gx=screen([0,0])[0], step=k*(k>2?25:100);
    for(let x=gx%step;x<w;x+=step) line(ctx,[[x,0],[x,h]],'#1a3945',1);
    for(let y=gy%step;y<h;y+=step) line(ctx,[[0,y],[w,y]],'#1a3945',1);
    const roads=map.roads.map(r=>({...r,p:r.points.map(screen)}));
    for(const {p,width,area,kind} of roads) {
      const track=kind==='track', street=kind==='tertiary'||kind==='primary';
      const tone=track?'#567272':street?'#dcdcc9':mini?'#bfc9ba':'#a1afa5';
      if(area) polygon(ctx,p,tone);
      line(ctx,p,tone,max(1,width*k*.82));
    }
    for(const {points,landmark,height} of map.buildings) {
      const [x,z]=points[0];
      if(abs(cx-x)*k>w/2+100*k||abs(cz-z)*k>h/2+100*k) continue;
      const p=points.map(screen);
      if(play) polygon(ctx,p.map(([a,b])=>[a+3,b+5]),'#071c25');
      const tone=landmark?'#9c7650':height>=8?'#486777':height>=5?'#395967':'#2d4b59';
      polygon(ctx,p,tone,play?'#75919a':ink,play?1.3:.6);
      if(landmark&&play) {
        const stop=root.VF_STOPS?.find(s=>s.id===landmark);
        const label=stop?.name||'';
        const a=p.reduce((s,t)=>s+t[0],0)/p.length, b=p.reduce((s,t)=>s+t[1],0)/p.length;
        ctx.font='bold 11px sans-serif';ctx.fillStyle=ivory;ctx.textAlign='center';
        if(label&&ctx.measureText(label).width<k*35) ctx.fillText(label,a,b);
      }
    }
    if(mini) return;
    const taken=[];
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 11px sans-serif';
    for(const {name,p} of roads) {
      if(!name) continue;
      const text=name.replace(/^Calle /,'C. ').replace(/^Avenida /,'Av. ');
      const width=ctx.measureText(text).width+8;
      let longest=width,location;
      for(let j=1;j<p.length;j++) {
        const [a,b]=p[j-1], [u,v]=p[j];
        const x=(a+u)/2,y=(b+v)/2, len=hypot(a-u,b-v);
        if(len<longest||x<12||x>w-12||y<12||y>h-12) continue;
        if(taken.some(([s,t])=>hypot(s-x,t-y)<115)) continue;
        const angle=u>=a?atan2(v-b,u-a):atan2(b-v,a-u);
        longest=len;location=[x,y,angle];
      }
      if(location) {
        const [x,y,angle]=location;
        ctx.save();ctx.translate(x,y);ctx.rotate(angle);
        ctx.lineWidth=3;ctx.strokeStyle=ink;ctx.strokeText(text,0,0);
        ctx.fillStyle=ivory;ctx.fillText(text,0,0);
        ctx.restore();taken.push(location);
      }
    }
  }

  // Static scenery is repainted only when the player crosses the cached overscan margin.
  function backdrop(canvas,ctx,map,cx,cz,w,h,k,mode,dpr) {
    if(mode==='full'||!root.document) return streets(ctx,map,cx,cz,w,h,k,mode);
    let b=bases.get(canvas);
    const pad=mode==='mini'?80:160;
    if(!b||b.map!==map||b.k!==k||b.w!==w||b.h!==h||b.dpr!==dpr||
      abs(b.x-cx)*k>pad-2||abs(b.z-cz)*k>pad-2) {
      const c=root.document.createElement('canvas');
      c.width=ceil((w+2*pad)*dpr);c.height=ceil((h+2*pad)*dpr);
      const layer=c.getContext('2d');
      layer.scale(dpr,dpr);
      streets(layer,map,cx,cz,w+2*pad,h+2*pad,k,mode);
      b={map,x:cx,z:cz,k,w,h,dpr,c};bases.set(canvas,b);
    }
    ctx.drawImage(b.c,(b.x-cx)*k-pad,(b.z-cz)*k-pad,w+2*pad,h+2*pad);
  }

  // Keep the true position visible with a leader whenever clustered historic stops need separating.
  function place(x,y,w,h,others) {
    const valid=(u,v)=>u>=18&&v>=18&&u<w-18&&v<h-18&&!others.some(([s,t])=>hypot(s-u,t-v)<36);
    if(valid(x,y)) return [x,y];
    for(let radius=6;radius<max(w,h);radius+=5) {
      for(let i=0;i<24;i++) {
        const a=i*PI/12;
        const u=x+radius*sin(a),v=y-radius*cos(a);
        if(valid(u,v))return [u,v];
      }
    }
    return [x,y];
  }
  function draw(canvas,map,pose,selectedId,completedIds,trail,mode) {
    const mini=mode==='mini',full=mode==='full';
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h) return {};
    const dpr=min(2,root.devicePixelRatio||1);
    if(canvas.width!==round(w*dpr)||canvas.height!==round(h*dpr)) {
      canvas.width=round(w*dpr);canvas.height=round(h*dpr);
    }
    const ctx=canvas.getContext('2d');
    let cx=pose.x,cz=pose.z,k=mini?min(w,h)/134:max(3.6,min(6,min(w,h)/120));
    if(full) {
      const all=[...Object.values(map.pois),[pose.x,pose.z]];
      const xs=all.map(a=>a[0]),zs=all.map(a=>a[1]);
      cx=(max(...xs)+min(...xs))/2;cz=(max(...zs)+min(...zs))/2;
      k=max(.05,min((w-56)/(max(...xs)-min(...xs)+56),(h-56)/(max(...zs)-min(...zs)+56)));
    }
    const screen=([x,z])=>[w/2+(x-cx)*k,h/2+(z-cz)*k];
    const player=screen([pose.x,pose.z]),radius=min(w,h)/2;
    ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    if(mini){ctx.beginPath();ctx.arc(w/2,h/2,radius,0,PI*2);ctx.clip();}
    backdrop(canvas,ctx,map,cx,cz,w,h,k,mode,dpr);
    ctx.lineCap='round';ctx.lineJoin='round';
    if(trail?.length>1) {
      const path=[player,...trail.slice(1).map(screen)];
      line(ctx,path,'#09202bd9',mini?6:8);
      line(ctx,path,gold,mini?3:4);
    }
    const ids=root.VF_STOPS?.map(s=>s.id)||Object.keys(map.pois);
    const controls={}, used=[player], markers=[];
    for(const id of ids) {
      if(!map.pois[id])continue;
      const pt=screen(map.pois[id]),active=id===selectedId,done=completedIds.includes(id);
      let [x,y]=pt;
      if(full) {
        [x,y]=place(x,y,w,h,used);used.push([x,y]);
        if(x!==pt[0]||y!==pt[1]){
          line(ctx,[pt,[x,y]],ink,3);
          line(ctx,[pt,[x,y]],active?gold:ivory,1.2);
          disc(ctx,...pt,2.5,active?gold:ivory,ink);
        }
      } else if(mini) {
        const d=hypot(x-w/2,y-h/2);
        if(d>radius-9) {
          if(!active)continue;
          x=w/2+(x-w/2)*(radius-10)/d; y=h/2+(y-h/2)*(radius-10)/d;
        }
      }
      controls[id]=[x,y];
      markers.push({x,y,active,done,n:ids.indexOf(id)+1});
    }
    ctx.textAlign='center';ctx.textBaseline='middle';
    for(const {x,y,active,done,n} of markers.sort((a,b)=>a.active-b.active)){
      const r=mini?(active?6:3.5):(active?14:12);
      const color=active?gold:done?mint:ivory;
      if(active)disc(ctx,x,y,r+4,'#ffbf273b',gold,1.5);
      disc(ctx,x,y,r,color,ink,mini?1.6:2.2);
      if(!mini){
        ctx.fillStyle=ink;ctx.font='900 13px sans-serif';ctx.fillText(String(n),x,y+.8);
      }
    }
    ctx.save();ctx.translate(...player);ctx.rotate(pose.yaw);
    if(!full) polygon(ctx,[[0,0],[-20,-33],[20,-33]],'#fffcec22');
    polygon(ctx,[[0,-12],[8,9],[0,5],[-8,9]],'#fff',ink,2.4);
    ctx.restore();
    const nx=mini?w/2:w-23,ny=mini?13:23;
    disc(ctx,nx,ny,mini?8:11,ink,'#cfdfd977');
    ctx.font='bold '+(mini?10:12)+'px sans-serif';ctx.fillStyle=ivory;ctx.fillText('N',nx,ny+.5);
    if(full){
      const m=k>2?25:k>1?50:100;
      ctx.font='bold 11px sans-serif';ctx.textAlign='left';
      ctx.fillStyle=ink;ctx.fillRect(8,h-30,m*k+16,25);
      ctx.fillStyle=ivory;ctx.fillText(m+' m',16,h-20);
      line(ctx,[[16,h-13],[16,h-10],[16+m*k,h-10],[16+m*k,h-13]],ivory,1.5);
    }
    ctx.restore();
    return controls;
  }
  root.VF_NAV={spawn,move,route,draw,grid:makeGrid};
})(window);

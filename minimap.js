/* Mini-carte satellite sans bibliothèque (vue aérienne IGN, repli Esri hors couverture).
   var m = MiniMap(element, {lat, lng, z, onChange(centre)});  l'élément doit avoir une hauteur (ex. 260px).
   m.center() -> {lat,lng} (position du repère = centre de la carte) ; m.setCenter(lat,lng,z) ; m.setGps(lat,lng,précisionM) ; m.resize() ; m.destroy() */
(function(root){
const TS=256,ZMAX=19,ZMIN=3,SRC=[
 (z,x,y)=>`https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&FORMAT=image%2Fjpeg&TILEMATRIXSET=PM&TILEMATRIX=${z}&TILEROW=${y}&TILECOL=${x}`,
 (z,x,y)=>`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`];
const toPx=(lat,lng,z)=>{const n=TS*Math.pow(2,z),s=Math.sin(lat*Math.PI/180);return{x:(lng+180)/360*n,y:(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n}};
const toLl=(x,y,z)=>{const n=TS*Math.pow(2,z);return{lat:180/Math.PI*Math.atan(Math.sinh(Math.PI*(1-2*y/n))),lng:x/n*360-180}};
function MiniMap(el,o){o=o||{};let z=o.z||18,c=toPx(o.lat==null?43.6:o.lat,o.lng==null?3.87:o.lng,z),gps=null,tiles={},ptr=new Map(),d0=0;
 el.classList.add("mmap");el.style.position="relative";el.style.overflow="hidden";el.style.touchAction="none";el.style.background="#1c2733";el.style.cursor="grab";el.style.userSelect="none";
 const L=document.createElement("div");L.style.cssText="position:absolute;inset:0";el.appendChild(L);
 const dot=document.createElement("div");dot.style.cssText="position:absolute;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#1a73e8;border:2px solid #fff;box-shadow:0 0 4px #000;display:none;pointer-events:none";
 const acc=document.createElement("div");acc.style.cssText="position:absolute;border-radius:50%;background:rgba(26,115,232,.18);border:1px solid rgba(26,115,232,.8);display:none;pointer-events:none";
 const cross=document.createElement("div");cross.style.cssText="position:absolute;left:50%;top:50%;width:0;height:0;pointer-events:none";cross.innerHTML='<svg width="34" height="34" viewBox="-17 -17 34 34" style="position:absolute;left:-17px;top:-17px"><circle r="9" fill="none" stroke="#fff" stroke-width="4"/><circle r="9" fill="none" stroke="#e53935" stroke-width="2"/><path d="M0-16V-5M0 5V16M-16 0H-5M5 0H16" stroke="#fff" stroke-width="4"/><path d="M0-16V-5M0 5V16M-16 0H-5M5 0H16" stroke="#e53935" stroke-width="2"/></svg>';
 const att=document.createElement("div");att.textContent="© IGN – Géoplateforme · Esri";att.style.cssText="position:absolute;right:4px;bottom:2px;font:10px sans-serif;color:#fff;text-shadow:0 0 3px #000;pointer-events:none";
 const zb=document.createElement("div");zb.style.cssText="position:absolute;left:8px;top:8px;display:flex;flex-direction:column;gap:4px";
 const mk=(t,l,f)=>{const b=document.createElement("button");b.type="button";b.textContent=t;b.setAttribute("aria-label",l);b.style.cssText="width:34px;height:34px;padding:0;margin:0;font-size:20px;line-height:1;border-radius:6px;background:#fff;color:#123;border:1px solid #888;cursor:pointer";b.onpointerdown=e=>e.stopPropagation();b.onclick=e=>{e.stopPropagation();f()};zb.appendChild(b)};
 mk("+","Zoom avant",()=>zoom(1));mk("−","Zoom arrière",()=>zoom(-1));
 el.append(acc,dot,cross,att,zb);
 const size=()=>({w:el.clientWidth||300,h:el.clientHeight||240});
 const cen=()=>toLl(c.x,c.y,z);
 function render(){const {w,h}=size(),x0=c.x-w/2,y0=c.y-h/2,n=Math.pow(2,z),tx0=Math.floor(x0/TS),tx1=Math.floor((x0+w)/TS),ty0=Math.max(0,Math.floor(y0/TS)),ty1=Math.min(n-1,Math.floor((y0+h)/TS)),keep={};
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){const X=((tx%n)+n)%n,k=z+"/"+X+"/"+ty+"/"+tx;let im=tiles[k];
   if(!im){im=new Image();im.alt="";im.draggable=false;im.dataset.s="0";im.style.cssText="position:absolute;width:"+TS+"px;height:"+TS+"px;max-width:none";im.onerror=()=>{const s=+im.dataset.s;if(s<SRC.length-1){im.dataset.s=s+1;im.src=SRC[s+1](z,X,ty)}else im.style.visibility="hidden"};im.src=SRC[0](z,X,ty);L.appendChild(im);tiles[k]=im}
   im.style.left=Math.round(tx*TS-x0)+"px";im.style.top=Math.round(ty*TS-y0)+"px";keep[k]=1}
  Object.keys(tiles).forEach(k=>{if(!keep[k]){tiles[k].remove();delete tiles[k]}});
  if(gps){const p=toPx(gps.lat,gps.lng,z),X=p.x-x0,Y=p.y-y0;dot.style.display="block";dot.style.left=X+"px";dot.style.top=Y+"px";
   const r=gps.acc?gps.acc/(156543.03392*Math.cos(gps.lat*Math.PI/180)/n):0;if(r>=4){acc.style.display="block";acc.style.width=acc.style.height=(2*r)+"px";acc.style.left=(X-r)+"px";acc.style.top=(Y-r)+"px"}else acc.style.display="none"}
  else{dot.style.display="none";acc.style.display="none"}}
 let raf=0;const rr=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;render()})},chg=()=>{if(o.onChange)o.onChange(cen())};
 function zoom(d,ax){const nz=Math.max(ZMIN,Math.min(ZMAX,z+d));if(nz===z)return;const ll=cen();z=nz;c=toPx(ll.lat,ll.lng,z);render();chg()}
 el.onpointerdown=e=>{ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});try{el.setPointerCapture(e.pointerId)}catch(_){}el.style.cursor="grabbing";if(ptr.size===2){const [a,b]=[...ptr.values()];d0=Math.hypot(a.x-b.x,a.y-b.y)}};
 el.onpointermove=e=>{const p=ptr.get(e.pointerId);if(!p)return;if(ptr.size===1){c.x-=e.clientX-p.x;c.y-=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;rr();chg()}
  else{p.x=e.clientX;p.y=e.clientY;const [a,b]=[...ptr.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(d0&&d/d0>1.5){zoom(1);d0=d}else if(d0&&d/d0<.66){zoom(-1);d0=d}}};
 el.onpointerup=el.onpointercancel=e=>{ptr.delete(e.pointerId);d0=0;if(!ptr.size)el.style.cursor="grab"};
 el.ondblclick=()=>zoom(1);
 el.addEventListener("wheel",e=>{e.preventDefault();zoom(e.deltaY<0?1:-1)},{passive:false});
 let ro=null;if(window.ResizeObserver){ro=new ResizeObserver(()=>rr());ro.observe(el)}
 render();
 return{center:cen,zoom:()=>z,setCenter(lat,lng,zz){if(zz)z=Math.max(ZMIN,Math.min(ZMAX,zz));c=toPx(lat,lng,z);render();chg()},setGps(lat,lng,a){gps=lat==null?null:{lat,lng,acc:a||0};render()},resize:render,destroy(){if(ro)ro.disconnect();el.innerHTML=""}}}
root.MiniMap=MiniMap})(window);

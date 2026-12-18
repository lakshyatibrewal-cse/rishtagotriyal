import * as T from 'three'
import {motion as m,sync} from './motion'

// Measured along the same axis throughout. The final stop stays inside the mandap court.
const stops=[0,11,31,51,71,91,94]
const route=[0,6,1,7,2,8,3,9,4]
const distance=(p:number)=>{const i=Math.min(5,Math.floor(p));return T.MathUtils.lerp(stops[i],stops[i+1],p-i)}
function xAt(z:number){
 const bend=1.85*T.MathUtils.smoothstep(z,11.5,17.6)*(1-T.MathUtils.smoothstep(z,28,39))
 return bend+(z<29||z>81?0:.28*Math.sin((z-29)*Math.PI/26)**3)
}
const smooth=T.MathUtils.smoothstep

export function mount(el:HTMLElement,update:(i:number)=>void,fail:()=>void){
 const gl=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'low-power'})
 const world=new T.Scene(),camera=new T.PerspectiveCamera(53.13,1,.03, 60)
 
 world.background=new T.Color(0xf4deb4)
 el.appendChild(gl.domElement)
 const loader=new T.TextureLoader(),maps=new Map<string,T.Texture>(),loading=new Set<string>()
 const quad=new T.PlaneGeometry()
 let last=0,id=0,dead=false,initialized=false,slow=0
 const weak=navigator.hardwareConcurrency<=4
 let maxPixels=weak?1050000:2650000
 function wake(){if(!id&&!dead&&!document.hidden&&!m.paused)id=requestAnimationFrame(draw)}
 m.wake=wake
 function request(key:string){
 if(maps.has(key))return true
 if(!loading.has(key)){
 loading.add(key)
 const src=key+'.webp'
 loader.load((window as any).localArt?.[src]||src,t=>{
 if(dead){t.dispose();return}
 t.colorSpace=T.SRGBColorSpace
 t.wrapS=t.wrapT=T.MirroredRepeatWrapping
 t.anisotropy=key.startsWith('road')?4:1
 maps.set(key,t);loading.delete(key);wake()
 },undefined,()=>{if(!dead)fail()})
 }
 return false
 }
 const placements:{obj:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>,key:string,z:number,span:number}[]=[]
 function place(key:string,x:number,y:number,z:number,w:number,h:number,span=0){
 const mat=new T.MeshBasicMaterial({alphaTest:.35,side:T.DoubleSide})
 const obj=new T.Mesh(quad,mat)
 obj.position.set(x,y,-z);obj.scale.set(w,h,1)
 world.add(obj);placements.push({obj,key,z,span});return obj
 }
 // Each scenic wall has a fixed walk-through opening. The next garden is visible
 // through that opening long before the current wall passes behind the viewer.
 const horizons=[.59,.45,.43,.4,.35,.42,.40,.40,.36]
 const walls=route.map((key,i)=>{
 const z=19+i*10
 const wall=place('v'+key,i===0?0:xAt(z),1.48,z,92,44,0)
 const scale={value:new T.Vector2()}
 const portal=i!==8
 wall.material.transparent=portal
 wall.material.alphaTest=0
 wall.material.forceSinglePass=true
 wall.renderOrder=20-i
 const r=i%2?.82:.54
 const reach=i%2?"10.0":"7.8"
 wall.material.customProgramCacheKey=()=>String(i)
 wall.material.onBeforeCompile=shader=>{
 shader.uniforms.uvScale=scale
 shader.fragmentShader='uniform vec2 uvScale;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
 vec2 local=(vMapUv-.5)*vec2(92.,44.);
 vec2 st=local*uvScale+vec2(.5,${horizons[i]});
 if(st.y>1.)st.y=1.-.16*abs(mod((st.y-1.)/.16+1.,2.)-1.);
 vec4 paint=texture2D(map,st);
 float sun=smoothstep(0.7,1.,st.y);
 paint.rgb=mix(paint.rgb,vec3(.88,.74,.57),sun*.08);
 float edge=abs(local.x-${i===0?"1.85":"0."});
 float arch=length(vec2(edge,max(0.,local.y+.05)))-${r.toFixed(2)};
 ${portal?`if(arch<0.){
 float depth=1./gl_FragCoord.w;
 if(depth<4.8)discard;
 diffuseColor.a=smoothstep(4.8,${reach},depth);
 }
 float rim=(1.-smoothstep(.0,.22,abs(arch)))*(1.-smoothstep(4.8,${reach},1./gl_FragCoord.w));
 paint.rgb*=1.-.36*rim;
 if(arch>=0. && (arch<.026 || (arch>.06 && arch<.074)))paint.rgb=mix(paint.rgb,vec3(.82,.53,.19),rim);`:''}
 diffuseColor*=paint;`)
 }
 return {scale,wall}
 })
 place('gate',74/1536*5.35,454*.00415,8,5.35,1024*.00415)
 const doors=[-1,1].map(s=>{
 const w=(s<0?372:362)*5.35/1536
 const pivot=new T.Group()
 pivot.position.set(s*w,0,-8);world.add(pivot)
 const leaf=place(s<0?'left':'right',-s*w/2,245.5*.00415,0,w,487*.00415,12)
 pivot.add(leaf)
 return pivot
 })
 // Bend each painting onto the floor. Both surfaces sample exactly the same
 // texel at the footing. The first metre of the next bay continues the previous
 // ground texture through the doorway. All coordinates are in world units.
 const floors=walls.map(({wall,scale},i)=>{
 const previous=walls[Math.max(0,i-1)]
 const run=i===0?23:10
 const material=new T.ShaderMaterial({
 uniforms:{
 site:{value:null},paver:{value:null},cloth:{value:null},painting:{value:null},before:{value:null},scale,oldScale:previous.scale,
 center:{value:wall.position.x},oldCenter:{value:previous.wall.position.x},
 horizon:{value:horizons[i]},oldHorizon:{value:horizons[Math.max(0,i-1)]},
 endZ:{value:-wall.position.z},join:{value:i?1:0}
 },
 vertexShader:`
 varying vec3 world;
 void main(){
 world=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`,
 fragmentShader:`
 uniform sampler2D painting,before,paver,cloth,site;uniform vec2 scale,oldScale;
 // The visible edge of the lawn in photo30. Sample the entire brick arc,
 // then continue the paving past the photograph's bottom edge in world units.
 vec3 courtyard(vec2 ground){
 float x=ground.x;
 float z=-ground.y;
 float u=.51+x*max(.277,scale.x*1.33);
 float v=.049+(z-17.05)*.078;
 float U=clamp(u,.008,.968);
 vec3 original=texture2D(site,vec2(U,clamp(v,.002,.302))).rgb;
 vec2 repeats=abs(mod(vec2(x*1.02,z*2.2),2.)-1.);
 vec3 blocks=texture2D(site,vec2(.816+.132*repeats.x,.004+.050*repeats.y)).rgb;
 float edge=smoothstep(.006,.035,u)*(1.-smoothstep(.944,.97,u));
 float grass=smoothstep(.11,.23,v);
 vec3 lawn=texture2D(site,vec2(.35+.17*repeats.x,.15+.055*repeats.y)).rgb;
 vec3 surround=mix(blocks,lawn,grass*(1.-smoothstep(.88,1.,u)));
 vec3 result=mix(surround,original,edge*smoothstep(.002,.019,v));
 return mix(result,blocks,smoothstep(1.24,1.70,x)*smoothstep(17.,18.2,z))*vec3(1.16,1.16,1.03);
 }
 uniform float horizon,oldHorizon,center,oldCenter,endZ,join;
 
 varying vec3 world;
 vec2 projectGround(float h,vec2 ratio,float axis,float t){
 float bottom=h-1.48*ratio.y;
 float offset=1.-exp(-max(t,0.)*.43);
 float horizontal=1.-.30*offset;
 float v=bottom*(1.-.93*offset);
 return vec2(.5+(world.x-axis)*ratio.x*horizontal,v);
 }
 void main(){
 float t=endZ+world.z;
 vec2 uv=projectGround(horizon,scale,center,t);
 vec3 ground=texture2D(painting,uv).rgb;
 vec2 stoneUV=world.xz*vec2(.37,.45);
 float z=-world.z;
 float red=smoothstep(37.,43.,z)*(1.-smoothstep(51.,57.,z))+smoothstep(77.,82.,z);
 vec3 finish=mix(texture2D(paver,stoneUV).rgb,texture2D(cloth,stoneUV).rgb,red);
 ground=mix(ground,finish,smoothstep(1.35,4.35,t));
 if(endZ>20. && endZ<30.)ground=mix(ground,courtyard(vec2(world.x,world.z+14.0)),smoothstep(1.7,4.8,t));
 if(endZ<20.)ground=mix(ground,courtyard(world.xz),max(smoothstep(.0,.62,t),smoothstep(1.24,1.70,world.x)));
 if(join>.5 && t>7.8){
 vec3 prior=texture2D(before,projectGround(oldHorizon,oldScale,oldCenter,max(0.,10.-t))).rgb;
 if(endZ<30.)prior=courtyard(vec2(world.x,-19.+(10.-t)));ground=mix(ground,prior,smoothstep(7.8,10.,t));
 }
 gl_FragColor=vec4(ground,1.);
 #include <colorspace_fragment>
 }`})
 const surface=new T.Mesh(new T.PlaneGeometry(92,run),material)
 surface.rotation.x=-Math.PI/2
 surface.position.set(0,0,wall.position.z+run/2)
 world.add(surface)
 return surface
 })
 // Stations are built once, including the objects framing every bend.
 function side(n:number,z:number,sign:number,offset:number,h:number,width=h){
 const obj=place('f'+n,xAt(z)+sign*offset,h/2,z,width,h)
 if(sign>0)obj.scale.x*=-1
 }
 side(0,8.75,-1,4.72,4.5);side(0,8.75,1,4.72,4.5)
 side(0,15,-1,3.15,3.15)
 side(1,26,1,2.38,2.9);side(0,33,-1,2.8,3.9)
 side(1,37,-1,2.6,3.2)
 for(const sign of [-1,1]){side(2,47,sign,2.42,4.6,3.25);side(4,88,sign,2.32,3.9,2.95);side(5,95,sign,1.54,1.15)}
 side(3,67,1,1.73,1.6);side(5,76,-1,2.24,1.32)
 function resize(){
 const w=el.clientWidth,h=el.clientHeight
 gl.setPixelRatio(Math.max(1,Math.min(devicePixelRatio,weak?1.75:2.5,Math.sqrt(maxPixels/(w*h)))))
 gl.setSize(w,h,false);camera.aspect=w/h
 camera.setViewOffset(w,h,0,-.095*h,w,h)
 for(const {scale} of walls)scale.value.set(1/Math.max(4.35,Math.min(16,w/h*8.3)),1/Math.min(9,Math.max(5.25,w/h*8.65)))
 wake()
 }
 function draw(time:number){
 id=0;if(dead||m.paused||document.hidden)return
 const dt=last?Math.min(.042,(time-last)*.001):.016;last=time
 const gap=m.goal-m.p
 const rate=m.auto?Math.min(.96,.31+Math.abs(gap)*.21):.76
 const step=rate*dt*Math.tanh(Math.abs(gap)*(m.auto?9:13)/rate)
 let p=Math.abs(gap)<.00012?m.goal:m.p+Math.sign(gap)*Math.min(step,Math.abs(gap))
 const z=distance(p)
 let ok=request('road0');if(!request('photo30'))ok=false;if(!request('road1'))ok=false
 for(const a of placements){
 const d=a.z-z
 if(d> -11-a.span&&d<29){
 if(!request(a.key)&&d<24)ok=false
 }
 }
 if(!ok){last=0;return}
 for(const {obj,key,z:at,span} of placements){
 obj.visible=at+span>z-.1&&at-z<23&&maps.has(key)
 if(obj.visible&&!obj.material.map){obj.material.map=maps.get(key)!;obj.material.needsUpdate=true}
 }
 floors.forEach((surface,i)=>{
 const d=19+i*10-z
 surface.visible=d>0&&d<23
 if(surface.visible){
 surface.material.uniforms.site.value=maps.get('photo30');surface.material.uniforms.paver.value=maps.get('road0');surface.material.uniforms.cloth.value=maps.get('road1');surface.material.uniforms.painting.value=maps.get('v'+route[i])
 surface.material.uniforms.before.value=maps.get('v'+route[Math.max(0,i-1)])
 }
 })
 const angle=smooth(z,.7,6.6)*Math.PI/2
 doors[0].rotation.y=angle;doors[1].rotation.y=-angle
 camera.position.set(xAt(z),1.48,-z)
 camera.lookAt(xAt(z)+.39*smooth(z,11,13)*(xAt(z+2)-xAt(z)),1.48,-z-2)
 gl.render(world,camera)
 m.p=p
 if(m.auto){sync();if(m.goal===p)m.auto=false}
 if(!initialized){el.classList.add('ready');initialized=true}
 update(Math.round(p))
 if(dt>.034&&gap!==0)slow++;else slow=Math.max(0,slow-1)
 if(slow>24&&maxPixels>1200000){maxPixels=1200000;slow=0;resize()}
 if(m.goal!==p)wake();else last=0
 }
 resize()
 addEventListener('resize',resize)
 document.addEventListener('visibilitychange',wake)
 gl.domElement.addEventListener('webglcontextlost',fail)
 return ()=>{dead=true;cancelAnimationFrame(id);removeEventListener('resize',resize);document.removeEventListener('visibilitychange',wake);placements.forEach(a=>a.obj.material.dispose());quad.dispose();floors.forEach(o=>{o.geometry.dispose();o.material.dispose()});maps.forEach(t=>t.dispose());gl.dispose();gl.domElement.remove();el.classList.remove('ready')}
}





import * as THREE from 'three';
import { createCraft } from './craft.js';
import { buildTerrain } from './terrain.js';
import { buildGroves } from './groves.js';
import { buildStage } from './spring-stage.js';
import { buildArchitecture } from './spring-architecture.js';
import { buildFlora } from './spring-flora.js';
import { buildLife } from './spring-life.js';
import { buildWest } from './west.js';
import { buildMarket } from './market.js';
import { buildHighlands } from './highlands.js';
import { buildSwallowFlock } from './swallow.js';
import { buildLakeKite } from './lake-kite.js';
import { buildSkyLife } from './sky-life.js';
import { buildStreetLife } from './street-life.js';
import { createFollowRig, flockSize, routeEnd } from './swallow-flight.js';
import { makeFlightReveal } from './flight-reveal.js';

const DURATION = 13.5;
const VIEW = [[-2.2, 31.8, 42.8], [0, 1.2, -.12], 37.2];
function showOverview(camera,aim){
  camera.position.set(...VIEW[0]);
  aim.set(...VIEW[1]);
  camera.fov=camera.aspect<1.15?Math.min(84,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(VIEW[2]/2))*1.15/camera.aspect))):VIEW[2];
  camera.lookAt(aim);
  camera.updateProjectionMatrix();
}

// Edges come from scene depth. The warm stroke follows layer breaks without outlining flat texture.
function paperLens(renderer,camera) {
  const colorDepth = new THREE.WebGLRenderTarget(1,1,{
    type:THREE.HalfFloatType,samples:2,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,
  });
  colorDepth.depthTexture=new THREE.DepthTexture(1,1);
  const pixel=new THREE.Vector2(), output=new THREE.Vector2();
  const effects=new THREE.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{sheet:{value:colorDepth.texture},layers:{value:colorDepth.depthTexture},
      pixel:{value:pixel},nearZ:{value:camera.near},farZ:{value:camera.far},focus:{value:20},art:{value:1}},
    vertexShader:`
      varying vec2 at;
      void main() {
        at = uv;
        gl_Position = vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      #include <packing>
      varying vec2 at;
      uniform sampler2D sheet,layers;
      uniform float nearZ,farZ,focus,art;
      uniform vec2 pixel;
      float dst(vec2 p){return -perspectiveDepthToViewZ(texture2D(layers,p).r,nearZ,farZ);}
      void main(){
        vec3 rgb = texture2D(sheet,at).rgb;
        float d=dst(at);
        vec2 unit = pixel * max(1.0, .00117 / pixel.y);
        float distanceThreshold=.07+.005*d;
        float pair=max(dst(at+vec2(unit.x,0.)),dst(at-vec2(unit.x,0.)));
        float up=max(dst(at+vec2(0.,unit.y)),dst(at-vec2(0.,unit.y)));
        float cut=smoothstep(distanceThreshold,2.6*distanceThreshold,max(pair,up)-d);
        float relative=abs(d-focus)/max(2.,d);
        float blur=clamp((relative-.14)*.58,0.,1.)*(1.-art);
        if(blur > .025){
          vec3 sum=rgb;
          float weight=1.;
          for(int i=0;i<14;++i){
            float angle=float(i)*2.3999632;
            float distance=sqrt((float(i)+.5)/14.);
            vec2 coord=at+vec2(cos(angle),sin(angle))*pixel*distance*blur*.0063/pixel.y;
            float similar=1.-.88*smoothstep(.045,.22,abs(dst(coord)-d)/max(1.,d));
            sum+=texture2D(sheet,coord).rgb*similar;
            weight+=similar;
          }
          rgb=sum/weight;
        }
        rgb*=mix(vec3(1.),vec3(.49,.36,.27),cut*.29);
        rgb *= 1.-.065*smoothstep(.30,.70,length((at-.50)*vec2(.94,1.)));
        gl_FragColor=vec4(rgb,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const screen=new THREE.Scene();
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),effects);
  quad.frustumCulled=false;
  screen.add(quad);
  const ortho=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  return {
    resize(){
      renderer.getDrawingBufferSize(output);
      colorDepth.setSize(output.x,output.y);
      pixel.set(1/output.x,1/output.y);
    },
    draw(scene,target,overview){
      effects.uniforms.focus.value=camera.position.distanceTo(target);
      effects.uniforms.art.value=overview?1:0;
      renderer.setRenderTarget(colorDepth);
      renderer.render(scene,camera);
      renderer.setRenderTarget(null);
      renderer.render(screen,ortho);
    },
  };
}

export function startExpanse() {
  const query=new URLSearchParams(location.search);
  const capture=query.has('capture');
  const master=query.has('master')||capture;
  const clean=query.has('clean')||capture;
  const frame=document.getElementById('frame');
  const controls=document.getElementById('controls');
  const mode=document.getElementById('mode');
  const play=document.getElementById('play');
  const seek=document.getElementById('seek');
  const clock=document.getElementById('clock');
  const loading=document.getElementById('loading');
  const scenes=document.getElementById('scenes');
  const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:capture,powerPreference:'high-performance'});
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.NeutralToneMapping;
  renderer.toneMappingExposure=1.03;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  renderer.domElement.setAttribute('aria-label','连通湖湾、春庭、运河集市和高地土楼的立体纸艺微缩地图');
  frame.prepend(renderer.domElement);

  const camera=new THREE.PerspectiveCamera(38,16/9,.15,199);
  const aim=new THREE.Vector3();
  const scene=new THREE.Scene();
  scene.background=new THREE.Color('#edd9bf');
  const sun=new THREE.DirectionalLight('#fff1da',2.35);
  sun.position.set(-24,35,20);
  sun.target.position.set(0,0,0);
  sun.castShadow=true;
  const mapSize=Math.min(master?4096:2048,renderer.capabilities.maxTextureSize);
  sun.shadow.mapSize.set(mapSize,mapSize);
  Object.assign(sun.shadow.camera,{left:-32,right:32,top:26,bottom:-26,near:1,far:111});
  sun.shadow.bias=-.000135;
  sun.shadow.normalBias=.018;
  sun.shadow.radius=master?3.5:2.2;
  const softbox=new THREE.DirectionalLight('#ffe1dc',.80);
  softbox.position.set(13,15,7);
  const rim=new THREE.DirectionalLight('#ffe6bc',.85);
  rim.position.set(2,10,-13);
  scene.add(sun,sun.target,softbox,rim,new THREE.HemisphereLight('#fff7ee','#c28068',1.49));
  const craft=createCraft(renderer);
  const root=craft.group(scene);

  const terrain=buildTerrain(scene,root,THREE,craft);
  const groves=buildGroves(root,THREE,craft);

  const westRoot=craft.group(root);
  const west=buildWest(westRoot,THREE,craft);

  const central=craft.group(root,-3,.027,1.02);
  central.scale.setScalar(.72);
  const springBase=craft.group(central);
  const springBuildings=craft.group(central);
  const springGarden=craft.group(central);
  const springLife=craft.group(central);
  const springWater=buildStage(new THREE.Group(),springBase,THREE,craft);
  const arch=buildArchitecture(springBuildings,THREE,craft);
  const flowers=buildFlora(springGarden,THREE,craft);
  const visitors=buildLife(springLife,THREE,craft);

  const marketRoot=craft.group(root);
  const market=buildMarket(marketRoot,THREE,craft);
  const hillsRoot=craft.group(root);
  buildHighlands(hillsRoot,THREE,craft);

  const reveal=makeFlightReveal({westRoot,springBuildings,springGarden,springLife,marketRoot,wharfStreet:market.wharfStreet,hillsRoot,terrain});
  const townsfolk=buildStreetLife(THREE,craft,{marketRoot,hillsRoot,westRoot,wharf:market.wharf});
  const kite=buildLakeKite(root,THREE,craft);
  const cranes=buildSkyLife(root,THREE,craft);

  const flock=buildSwallowFlock(root,THREE,craft,flockSize);
  const follow=createFollowRig(flock,DURATION);
  const lens=paperLens(renderer,camera);
  let elapsed=0;
  let overview=query.get('view')==='map'&&!query.has('flight')&&!query.has('t');
  let running=query.has('flight')&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!capture;
  let timer=0;
  let byTime=0;
  if (query.has('t')) elapsed=THREE.MathUtils.clamp(Number(query.get('t'))||0,0,DURATION);
  controls.hidden=clean;
  seek.max=String(DURATION);
  function pose(time,isOverview) {
    const routeTime=THREE.MathUtils.clamp(time,0,DURATION)*routeEnd/DURATION;
    const animation=isOverview?7.15:time*1.16;
    reveal(routeTime,isOverview);
    terrain.update(animation);
    groves.update(animation);
    west.update(animation);
    springWater.update(animation);
    arch.update(animation);
    flowers.update(animation);
    visitors.update(animation);
    market.update(animation);
    const seconds=isOverview?7.15:time;
    townsfolk.update(seconds);
    kite.update(seconds);
    cranes.update(seconds,isOverview);
    flock.root.visible=!isOverview;
    if(isOverview)showOverview(camera,aim);
    else follow(camera,aim,routeTime,time);
  }
  function render(time,isOverview){
    pose(time,isOverview);
    lens.draw(scene,isOverview?aim:flock.root.position,isOverview);
  }
  function size() {
    const w=frame.clientWidth,h=frame.clientHeight;
    if(!w||!h)return;
    camera.aspect=w/h;
    renderer.setPixelRatio(capture?1:Math.min(devicePixelRatio,1.55,Math.sqrt(1_680_000/(w*h))));
    renderer.setSize(w,h,false);
    lens.resize();
  }
  function sync() {
    mode.textContent=overview?'跟随燕群':'查看全地图';
    play.textContent=running?'暂停':elapsed>=DURATION?'重播':elapsed===0?'播放跟拍':'继续';
    play.disabled=overview;
    seek.value=overview?0:elapsed;
    clock.value=overview?'全地图':elapsed.toFixed(1)+' / '+DURATION+' 秒';
    seek.setAttribute('aria-valuetext',clock.value);
    scenes.setAttribute('data-view',overview?'总览':'燕群跟拍');
  }
  function stop() {
    running=false;
    cancelAnimationFrame(timer);
    byTime=0;
  }
  function step(now) {
    if(!running||document.hidden)return;
    if(byTime)elapsed=Math.min(DURATION,elapsed+(now-byTime)/1000);
    byTime=now;
    render(elapsed,false);
    sync();
    if(elapsed<DURATION)timer=requestAnimationFrame(step);
    else {stop();sync();}
  }
  function begin() {
    if(elapsed>=DURATION)elapsed=0;
    overview=false;
    running=true;
    byTime=0;
    cancelAnimationFrame(timer);
    if(!document.hidden)timer=requestAnimationFrame(step);
    sync();
  }
  mode.addEventListener('click',()=>{
    if(overview){elapsed=0;begin();}
    else {stop();overview=true;render(0,true);sync();}
  });
  play.addEventListener('click',()=>{
    if(running){stop();sync();}else begin();
  });
  seek.addEventListener('input',()=>{
    stop();
    overview=false;
    elapsed=Number(seek.value);
    render(elapsed,false);
    sync();
  });
  window.addEventListener('keydown',event=>{
    if(event.code!=='Space'||event.target.closest('input,button')||event.ctrlKey||event.altKey||event.metaKey)return;
    event.preventDefault();
    if(running){stop();sync();}
    else begin();
  });
  document.addEventListener('visibilitychange',()=>{
    byTime=0;
    cancelAnimationFrame(timer);
    if(running&&!document.hidden)timer=requestAnimationFrame(step);
  });
  new ResizeObserver(()=>{size();if(!running)render(elapsed,overview);}).observe(frame);
  size();
  render(elapsed,overview);
  sync();
  loading.hidden=true;
  frame.classList.add('ready');
  if(running)begin();
  if(capture){
    function draw(time,all=false){render(time,all);return renderer.domElement;}
    window.paperExpanse={duration:DURATION,draw};
    window.captureFilm={duration:DURATION,renderFilm:draw};
  }
}

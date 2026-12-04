import * as THREE from 'three';

// The position follows the middle of the flock. The camera boom is measured from this route.
// The south-facing courtyards need a more side-on track; the canal invites a rear view.
const marks = [
  // route time, x, y, z, trail distance, south offset, east offset, camera rise
  [0.00, -16.85,1.56,7.34, 2.85,3.05,-.10,1.72],
  [0.86, -14.18,1.19,4.72, 2.20,3.65,-.24,1.75],
  [1.45, -10.63,1.75,3.60, 2.20,3.70,-.14,1.62],
  [1.99,  -7.45,2.73,3.74, 1.53,4.02, .05,1.82],
  [2.49,  -4.90,2.96,3.53,  .95,4.20, .30,1.78],
  [2.93,  -2.63,2.62,2.41,  .83,4.08, .50,1.58],
  [3.29,   -.59,2.53,2.72, 1.46,4.08, .31,1.80],
  [3.77,   2.16,2.76,4.80, 2.12,4.00,-.36,2.06],
  [4.16,   4.70,3.15,6.86, 2.00,4.50,-.25,2.15],
  [4.57,   7.13,2.91,7.54, 2.44,4.28,-.16,2.02],
  [4.97,   8.32,2.49,6.31, 2.18,3.19,-.60,1.84],
  [5.40,   8.77,2.30,3.82, 2.04,2.71,-.94,1.61],
  [5.92,   9.31,1.74, .77, 1.90,2.73,-.76,1.69],
  [6.39,   8.60,1.96,-2.36, 2.24,2.76,-.62,1.83],
  [6.83,   8.46,2.55,-4.83, 1.99,3.10, .68,1.98],
  [7.17,  10.12,2.97,-5.82, 1.54,4.05, .56,2.14],
  [7.64,  13.22,3.51,-5.84, 2.05,4.45, .25,2.48],
  [8.00,  15.46,3.72,-6.45, 2.49,4.72,-.18,2.88],
];
const last = marks.length - 1;
export const routeEnd=marks[last][0];

function sample(t, result) {
  let i=0;
  while (i<last-1 && t>marks[i+1][0]) i++;
  const a=marks[i], b=marks[i+1], p=marks[Math.max(0,i-1)], q=marks[Math.min(last,i+2)];
  const length=b[0]-a[0], u=THREE.MathUtils.clamp((t-a[0])/length,0,1);
  const u2=u*u, u3=u2*u;
  for(let j=1;j<a.length;j++) {
    const slopeA=(b[j]-p[j])*length/(b[0]-p[0]);
    const slopeB=(q[j]-a[j])*length/(q[0]-a[0]);
    result[j-1]=(2*u3-3*u2+1)*a[j]+(u3-2*u2+u)*slopeA
      +(-2*u3+3*u2)*b[j]+(u3-u2)*slopeB;
  }
}


// Distance along the flight line, cross-track distance, height, scale, wingbeat phase and rate.
const formation = [
  [ 1.48,  .06, .25, .231, .32, 1.02],
  [  .97, -.56,-.08, .216, 1.69, .97],
  [  .74,  .70, .52, .238, 3.73, 1.04],
  [  .12,-1.12, .48, .222, 4.94, 1.08],
  [  .03, -.06,-.13, .247,  .87, .95],
  [ -.27, 1.11, .05, .226, 2.98, 1.10],
  [ -.85, -.74, .02, .235, 4.28,  .98],
  [-1.04,  .48, .62, .217, 2.46, 1.03],
  [-1.55, -.05, .19, .224, 5.57, 1.07],
];
export const flockSize=formation.length;

// Give each bird its own place along the same curved route. Measuring in world
// units keeps the flock from bunching up wherever the camera track slows down.
function createFlightLine() {
  const step=.02, count=Math.round(routeEnd/step);
  const points=[], tangents=[], lengths=[0], knot=[];
  for(let i=0;i<=count;i++){
    sample(i*step,knot);
    points.push(new THREE.Vector3(knot[0],knot[1],knot[2]));
    if(i) lengths.push(lengths[i-1]+points[i].distanceTo(points[i-1]));
  }
  for(let i=0;i<=count;i++){
    tangents.push(new THREE.Vector3().subVectors(points[Math.min(count,i+1)],points[Math.max(0,i-1)]).normalize());
  }
  return {
    distance(t){
      const u=THREE.MathUtils.clamp(t/step,0,count), i=Math.min(Math.floor(u),count-1);
      return THREE.MathUtils.lerp(lengths[i],lengths[i+1],u-i);
    },
    sample(distance,position,direction) {
      if(distance<=0||distance>=lengths[count]){
        const i=distance<=0?0:count;
        direction.copy(tangents[i]);
        position.copy(points[i]).addScaledVector(direction,distance-lengths[i]);
        return i*step;
      }
      let lo=0,hi=count;
      while(hi-lo>1){
        const mid=(lo+hi)>>1;
        if(lengths[mid]<distance)lo=mid;
        else hi=mid;
      }
      const u=(distance-lengths[lo])/(lengths[hi]-lengths[lo]);
      position.lerpVectors(points[lo],points[hi],u);
      direction.lerpVectors(tangents[lo],tangents[hi],u).normalize();
      return (lo+u)*step;
    },
  };
}

export function createFollowRig(flock,filmDuration) {
  const line=createFlightLine(), knot=[], before=[], after=[];
  const routePerSecond=routeEnd/filmDuration;
  const mean=new THREE.Vector3(), horizontal=new THREE.Vector3(), direction=new THREE.Vector3();
  const past=new THREE.Vector3(), here=new THREE.Vector3(), next=new THREE.Vector3();
  const incoming=new THREE.Vector3(), outgoing=new THREE.Vector3();
  const birds=flock.birds.map((bird,i)=>{
    const [along,across,level,size,phase,rate]=formation[i];
    bird.root.scale.setScalar(size);
    bird.root.rotation.order='YXZ';
    return {...bird,along,across,level,phase,rate};
  });

  function locate(bird,distance,seconds,out){
    const {along,across,level,phase}=bird;
    const stretch=.87+.08*Math.sin(seconds*.88);
    const travel=distance+along*stretch+.11*Math.sin(seconds*1.22+phase);
    const t=line.sample(travel,out,direction);
    const acrossCanal=Math.exp(-.5*((t-5.31)/.69)**2);
    const width=.94-.16*acrossCanal+.08*Math.sin(seconds*.95+along*.33);
    const side=across*width+.12*Math.sin(seconds*1.47+phase);
    const norm=Math.hypot(direction.x,direction.z);
    out.x+=side*direction.z/norm;
    out.z-=side*direction.x/norm;
    const aboveBlossoms=.75*Math.exp(-.5*((t-2.75)/.48)**2);
    const aboveBridge=.45*Math.exp(-.5*((t-5.26)/.32)**2);
    const aboveTulou=.30*THREE.MathUtils.smoothstep(t,7.09,7.61);
    out.y+=.14+aboveBlossoms+aboveBridge+aboveTulou+.94*level+.085*Math.sin(seconds*2.03+phase)+.026*Math.sin(seconds*5.1+phase);
  }

  return function follow(camera,aim,t,seconds){
    sample(t,knot);
    sample(t-.18,before);
    sample(t+.18,after);
    const [x,y,z,trail,south,east,rise]=knot;
    const dt=.054, travel=line.distance(t);
    // Differencing the actual individual tracks makes each bird bank into its own turn.
    const ta=Math.max(0,t-.018), tb=Math.min(routeEnd,t+.018);
    const speed=(line.distance(tb)-line.distance(ta))/(tb-ta)*routePerSecond;
    mean.set(0,0,0);
    for(const bird of birds){
      locate(bird,travel-dt*speed,seconds-dt,past);
      locate(bird,travel,seconds,here);
      locate(bird,travel+dt*speed,seconds+dt,next);
      mean.add(here);
      bird.root.position.copy(here);
      incoming.subVectors(here,past).normalize();
      outgoing.subVectors(next,here).normalize();
      const yaw=Math.atan2(next.x-past.x,next.z-past.z);
      const pitch=Math.atan2(next.y-past.y,Math.hypot(next.x-past.x,next.z-past.z));
      const turn=Math.atan2(incoming.z*outgoing.x-incoming.x*outgoing.z,incoming.dot(outgoing));
      bird.root.rotation.set(-pitch,yaw,-THREE.MathUtils.clamp(turn*2.3,-.57,.57),'YXZ');
      bird.animate(seconds*bird.rate+bird.phase);
    }
    mean.multiplyScalar(1/birds.length);
    // Store the centroid at the group origin for focus, with the children in its local space.
    flock.root.position.copy(mean);
    for(const bird of birds)bird.root.position.sub(mean);

    horizontal.set(after[0]-before[0],0,after[2]-before[2]).normalize();
    camera.position.set(x-trail*horizontal.x+east,y+rise+.035*Math.sin(seconds*1.5),z-trail*horizontal.z+south);
    aim.set(mean.x+.50*horizontal.x,THREE.MathUtils.lerp(y,mean.y,.5)+.15,mean.z+.50*horizontal.z);
    camera.fov=47.5;
    if(camera.aspect<1.15)camera.fov=Math.min(84,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*1.15/camera.aspect)));
    camera.up.set(0,1,0);
    camera.lookAt(aim);
    camera.rotateZ(.004*Math.sin(seconds*1.12));
    camera.updateProjectionMatrix();
  };
}

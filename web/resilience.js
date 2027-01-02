// ARC-4 • Adım kararları, darbe deneyi ve sensörden toparlanma ölçümü.
const TAresilience=(()=>{
  'use strict';
  const node=typeof module!=='undefined'&&module.exports;
  const slip=node?require('./slip.js'):TAslip;
  const onlineModel=node?require('./online.js'):TAonline;
  const defaults=Object.freeze({online:true,reflex:true,axis:'x',impulse:.24,impactAt:.27});
  const D=Math.PI/180;
  function create(C,ground,options,recovery,start,initialStride,route=null){
    const {online,reflex,axis,impulse,impactAt,stabilize,failedLeg,maxStride,cycles=1}={...defaults,...options};
    if(typeof online!=='boolean'||typeof reflex!=='boolean'||!['x','z'].includes(axis)||
       !Number.isFinite(impulse)||Math.abs(impulse)>.6||!Number.isFinite(impactAt)||impactAt<0||impactAt>.95)
      throw new RangeError('Adım planı, denge tepkisi, darbe yönü, büyüklüğü veya evresi geçersiz.');
    const policy=options.priority===undefined?null:(node?require('./priority.js'):TApriority).create(options);
    const planner=online?onlineModel.create(C,ground,maxStride,initialStride,failedLeg,policy?true:options.economy,{mass:options.mass,gravity:options.gravity}):null;
    const sensor=slip.create(),decisions=[];
    const impact={t:start+C.period*impactAt,axis,impulse,applied:false,detectedAt:null,recoveredAt:null,peakTilt:null};
    const eps=8*Number.EPSILON*(options.endurance?start+C.period*cycles:C.period);
    let stride=initialStride,nextStep=start,alarm=-Infinity,reacting=false,quiet=null,signals=0;
    let mask=0,changed=false,previousEvents=0,stillSamples=0;
    // Yatay darbe, kütle merkezinin dünya Y ekseninde 20 mm üstünden
    // uygulanır. Dönme için aynı itkinin Rz(pitch) Rx(roll) momentleri.
    function kick(t,cp){
      if(!impulse||impact.applied||t<impact.t-eps)return null;
      impact.t=t;
      impact.applied=true;
      const x=axis==='x'?impulse:0,z=axis==='z'?impulse:0;
      return {x,z,pitch:-.02*x,roll:.02*cp*z};
    }
    // Denetleyici darbe takvimini veya gerçek gövde açısını bilmez.
    // Tetik yalnızca yürüyüşte ölçülen açısal hareketten gelir.
    function response(m){
      if(m.t<start)return false;
      const speed=Math.hypot(m.gyroPitch,m.gyroRoll);
      // İki örnek arasında oluşan tepe sonraki okumaya kadar sönmüş olabilir.
      // Olağan kalkış ve iniş sırasında daha hassas eşik kullanılmaz.
      const settled=stillSamples>=8&&m.t-(decisions.at(-1)?.t??start)>.20;
      stillSamples=speed<.12?stillSamples+1:0;
      if(speed>1.6||(settled&&speed>.7)||Math.hypot(m.pitch,m.roll)>2.5*D){
        if(m.t-alarm>.45)signals++;
        alarm=m.t;
      }
      reacting=reflex&&stabilize&&m.t-alarm<.20;
      return reacting;
    }
    function step(t,x,z,offset,gripCut=0,supportCut,sensors,terrainCaution){
      if(t<nextStep-eps)return false;
      const status=sensor.state(),leg=recovery.order[decisions.length%3];
      // İki kalkış arasındaki kısa bir kaymayı da sonraki kararda değerlendir.
      const slip=status.events>previousEvents||status.recent,disturbed=t-alarm<.45;
      previousEvents=status.events;
      if(supportCut)gripCut=Math.max(gripCut,supportCut(leg));
      const readings=policy?sensors():null;
      const priority=policy?.choose({...readings,slip,disturbed,gripCut});
      const terrainCut=terrainCaution?.(leg)??0;
      const choice=planner?planner.choose(x,z,leg,slip,disturbed,offset,gripCut,priority?.mode,terrainCut):{stride,terrainStride:stride};
      if(priority)choice.priority={...priority,...readings};
      stride=choice.stride;
      if(route){
        const p=route.decide(t,leg,stride,offset,1000*x);
        if(!p.blocked)recovery.retarget(leg,stride,p.side,p.arc,p.xOffsetMM??0);
      }else if(online)recovery.retarget(leg,stride);
      decisions.push({t,leg,slip,disturbed,gripCut:online?gripCut:0,...choice});
      nextStep=decisions.length<cycles*3?start+C.period*(decisions.length/3):Infinity;
      return true;
    }
    function observe(t,tilt,contacts,m){
      if(!impact.applied)return;
      if(t-impact.t<=.5+eps){
        impact.peakTilt=Math.max(impact.peakTilt??0,tilt);
        if(m&&alarm===t&&impact.detectedAt===null)impact.detectedAt=t;
      }
      if(impact.detectedAt===null||impact.recoveredAt!==null)return;
      if(contacts<2){quiet=null;return;}
      if(!m)return;
      if(Math.hypot(m.pitch,m.roll)>D||Math.hypot(m.pitchRate,m.rollRate)>.25)quiet=null;
      else if(quiet===null)quiet=t;
      else if(t-quiet>=.1-1e-10)impact.recoveredAt=t;
    }
    function advance(dt,feet){
      sensor.advance(dt,feet);
      const active=sensor.state().active;
      changed=active!==mask;
      mask=active;
    }
    return {kick,response,step,observe,advance,
      get leg(){return decisions.at(-1)?.leg},
      get decision(){return decisions.at(-1)},
      get changed(){return changed},
      get next(){return Math.min(nextStep,impulse&&!impact.applied?impact.t:Infinity)},
      frame:()=>({...sensor.state(),stride,reacting,step:decisions.length}),
      summary:()=>({online,reflex,initialStride,decisions,slip:sensor.summary(),impact,signals})};
  }
  return {create,defaults};
})();
if(typeof module!=='undefined')module.exports=TAresilience;

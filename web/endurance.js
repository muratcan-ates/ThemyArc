// ARC-4 • Eklem tork sınırları ve tamamlanmış çevrimlerden menzil hesabı.
const TAendurance=(()=>{
  'use strict';
  const range=typeof module!=='undefined'&&module.exports?require('./range.js'):TArange;
  const axes=['yaw','hip','knee'];

  // JᵀF'nin yönünü koru. Tüm bileşenler aynı kuvvetten doğar.
  function scale(load,caps){
    let factor=1;
    for(const axis of axes){
      const demand=Math.abs(load[axis]);
      if(demand>caps[axis])factor=Math.min(factor,caps[axis]/demand);
    }
    return factor;
  }
  // Gelecekteki tam çevrimlere ortalama ilerlemeyi, kesirli son
  // çevrime ise geçmişte aynı enerji oranında ölçülen hareketi ekle.
  function phaseDistance(points,forecast){
    const n=forecast.count,last=points.length-1;
    const x0=points[0].x,dx=points[last].x-x0;
    const ratio=forecast.remainingJ*n/(points[last].battery.drawWh-points[0].battery.drawWh)/3600;
    const whole=Math.floor(ratio),fraction=ratio-whole;
    let sum=whole*dx;
    const edges=points.filter(f=>f.edge);
    if(edges.length!==n+1)return null;
    for(let i=1;i<=n;i++){
      const a=edges[i-1],b=edges[i];
      if(!fraction)continue;
      const target=a.battery.drawWh+fraction*(b.battery.drawWh-a.battery.drawWh);
      let prev=a,found=false;
      for(const q of points){
        if(q.t<=a.t)continue;
        if(q.t>b.t)break;
        if(q.battery.drawWh<prev.battery.drawWh)return null;
        if(q.battery.drawWh>=target){
          const span=q.battery.drawWh-prev.battery.drawWh;
          const u=span>0?(target-prev.battery.drawWh)/span:0;
          sum+=prev.x-a.x+u*(q.x-prev.x);
          found=true;
          break;
        }
        prev=q;
      }
      if(!found)return null;
    }
    return Number.isFinite(sum)&&sum>=0?sum/n:null;
  }
  function create(meter,torque,start,period,cycles){
    let minLimit=Infinity,minLimitTime=0,lowLeg=0,lowAxis='yaw';
    const caps=Array.from({length:4},()=>({}));
    const support=Array(cycles).fill(4),disturbed=new Set();
    const tol=period*1e-10;
    function limits(t,i,disabled){
      const cap=meter.limits(i,torque,caps[i]);
      if(!disabled)for(const axis of axes)if(cap[axis]<minLimit){
        minLimit=cap[axis];minLimitTime=t;lowLeg=i;lowAxis=axis;
      }
      return cap;
    }
    function watch(t,contacts,kick){
      if(t<start)return;
      const i=Math.min(cycles-1,Math.floor((t-start+tol)/period));
      support[i]=Math.min(support[i],contacts);
      if(kick)disturbed.add(i);
    }
    function finish(frames,strides,stop){
      const pack=meter.summary(),estimate=range.create();
      let boundary=0,phaseM=null;
      const profile=[];
      for(const f of frames){
        const drawJ=f.battery.drawWh*3600,remainingJ=pack.capacityWh*36*f.battery.charge;
        // Yalnız o anda tamamlanmış adımları kullan. Son ölçümün
        // ardından gelen bir çevrimin sonucu önceki kareye sızmaz.
        const edge=boundary<=strides.length&&Math.abs(f.t-(start+boundary*period))<=tol;
        if(boundary<=3&&(edge||boundary>0&&f.regular!==false))
          profile.push({t:f.t,x:f.x,battery:f.battery,edge});
        if(edge){
          const i=boundary-1;
          estimate.observe({t:f.t,x:f.x,drawJ,remainingJ,complete:strides[i]?.steps.length===3,
            minContacts:support[i],disturbed:disturbed.has(i)});
          if(boundary===3){
            const p=estimate.summary(remainingJ).forecast;
            if(p){
              const first=profile.filter(q=>q.edge)[3-p.count];
              phaseM=phaseDistance(profile.slice(profile.indexOf(first)),p);
            }
          }
          boundary++;
        }
        f.range=estimate.frame(remainingJ);
      }
      const result=estimate.summary(pack.remainingWh*3600),forecast=result.forecast;
      if(forecast)forecast.phaseM=phaseM;
      const actual=forecast&&pack.depleted?frames.at(-1).x-forecast.x:null;
      const check=actual>1e-6&&result.history.slice(3).every(c=>c.accepted)&&
        support.slice(3).every(n=>n>=2)&&![...disturbed].some(i=>i>=3);
      result.actualM=check?actual:null;
      result.errorPct=check?100*(forecast.remainingM-actual)/actual:null;
      result.phaseErrorPct=check&&phaseM!=null?100*(phaseM-actual)/actual:null;
      if(stop&&!pack.depleted)result.remainingM=null;
      return {range:result,minLimit,minLimitTime,lowLeg,lowAxis};
    }
    return {limits,watch,finish,get minLimitTime(){return minLimitTime}};
  }
  return {create,scale};
})();
if(typeof module!=='undefined')module.exports=TAendurance;

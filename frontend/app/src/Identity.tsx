function generator(key:string){
  let state=2166136261;
  for(const char of key) state=Math.imul(state^char.charCodeAt(0),16777619);
  return (count:number)=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    return Math.floor(state/4294967296*count);
  };
}

export function Identity({seed,size=32}:{seed:string;size?:number}){
  const pick=generator('profile:'+seed);
  const hue=65+pick(120);
  const colors=[`hsl(${hue} 45% 17%)`,`hsl(${hue} 52% 63%)`,`hsl(${hue-24} 78% 83%)`];
  const pixels=[];
  for(let y=0;y<5;y++){
    const row=[pick(5),pick(5),pick(5)];
    for(let x=0;x<5;x++){
      const tone=row[Math.min(x,4-x)];
      if(tone>=2)pixels.push(<rect key={y*5+x} x={x} y={y} width="1" height="1" fill={colors[tone===4?2:1]}/>);
    }
  }
  return <svg className="identity-mark" aria-hidden="true" width={size} height={size} viewBox="0 0 5 5" shapeRendering="crispEdges">
    <rect width="5" height="5" fill={colors[0]}/>
    {pixels}
  </svg>;
}

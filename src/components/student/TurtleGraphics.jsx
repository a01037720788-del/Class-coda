import React, {useRef, useEffect} from "react";
export default function TurtleGraphics({commands}) {
 const canvas=useRef(null);
  function draw(c) {
    const el=canvas.current;if(!el)return;
    const ctx=el.getContext('2d');
    if(c.kind==='setup'){el.width=Math.max(100,Math.min(1200,Number(c.width)||600));el.height=Math.max(100,Math.min(900,Number(c.height)||400));return;}
    if(c.kind==='background'){el.style.backgroundColor=c.color;return;}
    if(c.kind==='clear'){ctx.clearRect(0,0,el.width,el.height);return;}
    const x=v=>el.width/2+v,y=v=>el.height/2-v;
    ctx.strokeStyle=c.stroke||c.color||'black';ctx.fillStyle=c.color||'black';ctx.lineWidth=c.width||1;ctx.beginPath();
    if(c.kind==='line'){ctx.moveTo(x(c.x1),y(c.y1));ctx.lineTo(x(c.x2),y(c.y2));ctx.stroke();}
    if(c.kind==='dot'){ctx.arc(x(c.x),y(c.y),Math.max(0,c.r),0,Math.PI*2);ctx.fill();}
    if(c.kind==='fill'&&c.points.length){c.points.forEach(([a,b],i)=>i?ctx.lineTo(x(a),y(b)):ctx.moveTo(x(a),y(b)));ctx.closePath();ctx.fill();ctx.stroke();}
    if(c.kind==='text'){ctx.font=`${Number(c.font[1])||12}px ${c.font[0]||'Arial'}`;ctx.textAlign=c.align;ctx.fillText(c.text,x(c.x),y(c.y));}
  }
 useEffect(()=>{ const el=canvas.current; if(!el)return; el.width=600; el.height=400; el.style.backgroundColor="white"; for(const c of commands || []) {try {draw(c);} catch {}} },[commands]);
 if(!commands?.length)return null;
 return <div className="rounded-lg border bg-white p-3"><p className="font-semibold text-sm text-gray-800 mb-2">Turtle 그래픽</p><canvas ref={canvas} width={600} height={400} className="border max-w-full h-auto" style={{backgroundColor:"white"}}/></div>;
}

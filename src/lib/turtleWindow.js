// Open synchronously from the Run click, before awaiting Python.
let popup;
let generation=0;
let timer;
export function prepareTurtleWindow(code) {
  if (!/(?:^|[;\n])\s*(?:import\s+[^\n#;]*\bturtle\b|from\s+turtle\s+import\b)/m.test(code||'')) return null;
  try {
    if (!popup || popup.closed) popup=window.open('', 'codaTurtleGraphics', 'popup,width=760,height=650,resizable=yes,scrollbars=yes');
    if (!popup) return null;
    clearTimeout(timer); const id=++generation;
    const d=popup.document; d.title='Python Turtle Graphics'; d.body.replaceChildren();
    d.body.style.cssText='margin:0;background:#eee;font:16px system-ui;text-align:center;overflow:auto';
    const status=d.createElement('p'); status.textContent='Turtle 실행 준비 중…';
    const canvas=d.createElement('canvas'); canvas.width=600;canvas.height=400;canvas.style.cssText='background:white;border:1px solid #ccc;max-width:100%;height:auto';
    d.body.append(status,canvas); popup.focus();
    return {id,canvas,status,win:popup};
  } catch {return null;}
}
export function drawTurtle(canvas,c) {
  const ctx=canvas.getContext('2d');
  if(c.kind==='setup'){canvas.width=Math.max(100,Math.min(1200,Number(c.width)||600));canvas.height=Math.max(100,Math.min(900,Number(c.height)||400));return;}
  if(c.kind==='background'){canvas.style.backgroundColor=c.color;return;}
  if(c.kind==='clear'){ctx.clearRect(0,0,canvas.width,canvas.height);return;}
  const x=v=>canvas.width/2+v,y=v=>canvas.height/2-v;
  ctx.strokeStyle=c.stroke||c.color||'black';ctx.fillStyle=c.color||'black';ctx.lineWidth=c.width||1;ctx.beginPath();
  if(c.kind==='line'){ctx.moveTo(x(c.x1),y(c.y1));ctx.lineTo(x(c.x2),y(c.y2));ctx.stroke();}
  if(c.kind==='dot'){ctx.arc(x(c.x),y(c.y),Math.max(0,c.r),0,Math.PI*2);ctx.fill();}
  if(c.kind==='fill'&&c.points?.length){c.points.forEach(([a,b],i)=>i?ctx.lineTo(x(a),y(b)):ctx.moveTo(x(a),y(b)));ctx.closePath();ctx.fill();ctx.stroke();}
  if(c.kind==='text'){ctx.font=`${Number(c.font[1])||12}px ${c.font[0]||'Arial'}`;ctx.textAlign=c.align;ctx.fillText(c.text,x(c.x),y(c.y));}
}
export function showTurtleWindow(target, commands=[], error='') {
  if(!target||target.id!==generation||target.win.closed)return;
  clearTimeout(timer);let i=0,speed=3;
  const step=()=>{
    if(target.id!==generation||target.win.closed)return;
    let budget=speed===0?200:1;
    while(i<commands.length&&budget--){const c=commands[i++];try{if(c.kind==='title')target.win.document.title=c.text;else if(c.kind==='speed')speed=c.value;else drawTurtle(target.canvas,c);}catch{}}
    if(i<commands.length){target.status.textContent='그리는 중…';timer=setTimeout(step,speed===0?0:Math.max(8,110-speed*10));}
    else target.status.textContent=error?'실행 오류 — 코드 화면을 확인하세요.':'실행 완료';
  };step();
}

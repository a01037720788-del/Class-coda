import { prepareTurtleWindow, showTurtleWindow } from "@/lib/turtleWindow";
import React, { useState, useRef, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import CodeEditor from '@/components/student/CodeEditor';
import { Play, Square, Upload, Download, Maximize, Minimize } from 'lucide-react';

const initial = 'print("Hello, Python!")\n';
const btn = 'inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm disabled:opacity-50 hover:bg-gray-100';
function Workspace({ id }) {
  const key = `coda_playground_v1:${id}`;
  const [draft, setDraft] = useState(() => {
    try { const d = JSON.parse(localStorage.getItem(key)); if (typeof d?.code === 'string') return {code:d.code, stdin:typeof d.stdin === 'string' ? d.stdin : ''}; } catch {}
    return {code:initial, stdin:''};
  });
  const [saved,setSaved] = useState(true);
  const [busy,setBusy] = useState(false);
  const [output,setOutput] = useState('');
  const [status,setStatus] = useState('실행 버튼을 눌러 주세요.');
  const [full,setFull] = useState(false);
  const canvas = useRef(null);
  const [graphics,setGraphics]=useState(false);
  function draw(c) {
    const el=canvas.current;if(!el)return;setGraphics(true);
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
  const worker = useRef(null), timer = useRef(null), file = useRef(null);
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(draft)); setSaved(true); } catch {setSaved(false);} }, [key,draft]);
  useEffect(() => () => { worker.current?.terminate(); clearTimeout(timer.current); }, []);
  function finish(message) { clearTimeout(timer.current); worker.current?.terminate(); worker.current=null; setBusy(false); setStatus(message); }
  function run() {
    if(worker.current) return;
    const turtleWindow=prepareTurtleWindow(draft.code); const commands=[];
    setOutput(''); setGraphics(false); if(canvas.current){canvas.current.width=600;canvas.current.height=400;canvas.current.style.backgroundColor='white';} setBusy(true); setStatus('Python 실행 환경 준비 중...');
    try {
      const w = new Worker(new URL('./pythonPlayground.worker.js', import.meta.url), {type:'module'}); worker.current=w;
      w.onmessage = ({data}) => { if(worker.current!==w) return; if(data.type==='ready') {setStatus('실행 중...'); clearTimeout(timer.current); timer.current=setTimeout(()=>finish('실행 시간 초과 (10초)'),10000);} else if(data.type==='turtle') {commands.push(data.command);draw(data.command);} else if(data.type==='output') setOutput(prev=>(prev+data.text).slice(0,100000)); else if(data.type==='done') {showTurtleWindow(turtleWindow,commands,data.ok?'':'실행 오류');finish(data.ok?'실행 완료':'실행 오류');} };
      w.onerror=()=>finish('실행 환경 오류: 인터넷 연결을 확인해 주세요.');
      timer.current=setTimeout(()=>finish('Python 로딩 시간 초과'),60000);
      w.postMessage(draft);
    } catch {finish('실행 환경을 시작하지 못했습니다.');}
  }
  async function load(e) { const f=e.target.files?.[0]; e.target.value=''; if(!f)return; if(f.size>500000){setStatus('500KB 이하 파일만 열 수 있습니다.');return;} try {const code=await f.text(); setDraft(d=>({...d,code}));} catch {setStatus('파일을 열지 못했습니다.');} }
  function download(){const url=URL.createObjectURL(new Blob([draft.code],{type:'text/plain;charset=utf-8'})); const a=document.createElement('a');a.href=url;a.download='main.py';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  return <section className={`${full?'fixed inset-0 z-[60] overflow-auto p-4 bg-[#f0f0f5]':''} space-y-4`}>
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold text-gray-900">Python 자유 코딩실</h1><p className="text-sm text-gray-500">채점 없이 자유롭게 작성하고 실행하세요.</p></div><div className="flex flex-wrap gap-2"><button className={btn} onClick={()=>file.current.click()}><Upload size={16}/> 불러오기</button><input ref={file} type="file" accept=".py,.txt" hidden onChange={load}/><button className={btn} onClick={download}><Download size={16}/> 저장 (.py)</button><button className={btn} onClick={()=>setFull(v=>!v)}>{full?<Minimize size={16}/>:<Maximize size={16}/>} {full?'전체 화면 종료':'전체 화면'}</button></div></div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4"><div className="min-w-0 rounded-xl border bg-white overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2 p-3 border-b"><span className="font-mono text-sm">main.py</span><span className="text-xs text-gray-500">{saved?'이 기기에 자동 저장됨':'자동 저장 실패'}</span><div className="flex gap-2"><button className={btn} onClick={()=>{if(window.confirm('작성한 코드를 초기화할까요?'))setDraft({code:initial,stdin:''});}}>초기화</button><button disabled={busy} onClick={run} className="inline-flex items-center gap-2 bg-violet-600 text-white rounded-lg px-4 py-2 text-sm disabled:opacity-50"><Play size={16}/> 실행</button><button disabled={!busy} onClick={()=>finish('실행 중지됨')} className={btn}><Square size={14}/> 중지</button></div></div><CodeEditor language="python" value={draft.code} onChange={code=>setDraft(d=>({...d,code}))} height={full?'65vh':'480px'}/></div>
    <div className="min-w-0 space-y-4"><div className="bg-white border rounded-xl p-4"><label htmlFor="playground-input" className="font-semibold text-sm">입력값 (stdin)</label><p className="text-xs text-gray-500 my-2">input()에 사용할 값을 실행 전에 한 줄씩 입력하세요.</p><textarea id="playground-input" value={draft.stdin} onChange={e=>setDraft(d=>({...d,stdin:e.target.value}))} className="w-full h-28 border rounded-lg p-3 font-mono text-sm" placeholder={'10\n20'}/></div><div className="rounded-xl overflow-hidden border bg-[#1e1e1e] text-white"><div className="flex justify-between items-center p-3 border-b border-gray-700"><span className="font-semibold text-sm">실행 결과</span><button className="text-xs text-gray-300" onClick={()=>setOutput('')}>지우기</button></div><pre className="p-4 min-h-[240px] max-h-[60vh] overflow-auto whitespace-pre-wrap break-words text-sm" aria-live="polite">{output}</pre><div className="p-3 text-xs text-gray-300 border-t border-gray-700" role="status">{status}</div></div></div></div>
    <div className={graphics?"rounded-xl border bg-white p-4":"hidden"}><h2 className="font-semibold mb-2">Turtle 그래픽</h2><canvas ref={canvas} width={600} height={400} className="border max-w-full h-auto" style={{backgroundColor:"white"}}/></div><p className="text-xs text-gray-500">코드는 이 브라우저에 학생별로 저장됩니다. 최초 실행 시 인터넷 연결이 필요하며 일부 외부 라이브러리는 지원되지 않습니다.</p>
  </section>;
}
export default function PythonPlayground(){const {user}=useOutletContext();return user?.student_id?<Workspace key={user.student_id} id={user.student_id}/>:null;}

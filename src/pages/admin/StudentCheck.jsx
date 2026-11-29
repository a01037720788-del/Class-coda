import React, {useEffect,useState,useRef} from "react";
import {adminScreenCheck} from "@/lib/sheetsApi";
const time = n => n ? new Date(n).toLocaleTimeString("ko-KR",{timeZone:"Asia/Seoul",hour12:false}) : "—";
export default function StudentCheck(){
 const [data,setData]=useState(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[selected,setSelected]=useState("");
 const lock=useRef(false);
 const run=async(mode="status")=>{if(lock.current)return;lock.current=true;if(mode!=="status")setBusy(true);try{setData(await adminScreenCheck(mode));setError("");if(mode!=="status")setSelected("");}catch(e){setError(e.message);}finally{lock.current=false;setBusy(false);}};
 useEffect(()=>{run();const t=setInterval(()=>run(),10000);return()=>clearInterval(t);},[]);
 const rows=data?.students||[], student=rows.find(s=>s.id===selected);
 return <div className="p-6 space-y-4"><div className="flex items-center justify-between gap-3"><h1 className="text-xl font-bold">학생 접속 체크</h1><button disabled={busy||!data} className="rounded-lg bg-violet-600 text-white px-4 py-2 disabled:opacity-50" onClick={()=>run(data.active?"stop":"start")}>{data?.active?"체크 해제":"접속 체크 시작"}</button></div>
 {error&&<p className="text-red-600">{error}</p>}{!data?<p>불러오는 중...</p>:!data.active?<p>체크 시작 후 화면 이탈을 기록합니다. 해제하면 기록이 삭제됩니다.</p>:<><p>체크 시작: {time(data.started)} · 접속 학생 {rows.length}명</p><div className="overflow-x-auto bg-white rounded-xl"><table className="w-full text-sm"><thead><tr>{["학생 이름","현재 상태","이탈 횟수","최근 이탈"].map(x=><th className="p-3 text-left" key={x}>{x}</th>)}</tr></thead><tbody>{rows.map(s=><tr key={s.id} className="border-t"><td className="p-3"><button className="underline" onClick={()=>setSelected(s.id)}>{s.name}</button></td><td className={s.visible?"text-green-600":"text-red-600"}>{s.visible?"화면 활성":"화면 이탈"}</td><td>{s.times.length}회</td><td>{time(s.times.at(-1))}</td></tr>)}</tbody></table></div>{student&&<div className="bg-white rounded-xl p-4"><h2 className="font-bold">{student.name} 이탈 기록</h2>{student.times.length?student.times.map((t,i)=><p key={i}>{i+1}회 · {time(t)}</p>):<p>이탈 기록 없음</p>}</div>}</> }</div>;
}

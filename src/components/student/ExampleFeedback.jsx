import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
export function useExampleFont(sid, area = "reference") {
  const key = `coda_example_font_${sid || 'guest'}${area === "student" ? "_student" : ""}`;
  const read = () => { try { return Math.max(12, Math.min(32, Number(localStorage.getItem(key)) || 18)); } catch { return 18; } };
  const [size, setSize] = useState(read);
  useEffect(() => { setSize(read()); }, [key]);
  const change = n => { const v = Math.max(12, Math.min(32,n)); setSize(v); try { localStorage.setItem(key,String(v)); } catch {} };
  return [size, change];
}
export function ExampleFontControls({size, change, label = "글자 크기"}) {
  return <div className="flex items-center gap-2 flex-wrap mb-2"><span className="text-xs text-gray-500">{label}</span><Button type="button" size="sm" variant="outline" disabled={size<=12} onClick={()=>change(size-2)}>A−</Button><span className="text-xs">{size}px</span><Button type="button" size="sm" variant="outline" disabled={size>=32} onClick={()=>change(size+2)}>A+</Button><Button type="button" size="sm" variant="ghost" onClick={()=>change(18)}>초기 크기</Button></div>;
}
// Align complete lines first, then compare characters within changed lines.
function align(a,b) {
  if ((a.length+1)*(b.length+1)>1000000) return [[0,a.length,0,b.length]];
  const d=Array.from({length:a.length+1},()=>new Uint32Array(b.length+1));
  for(let i=a.length-1;i>=0;i--) for(let j=b.length-1;j>=0;j--) d[i][j]=a[i]===b[j]?1+d[i+1][j+1]:Math.max(d[i+1][j],d[i][j+1]);
  let i=0,j=0; const out=[];
  while(i<a.length||j<b.length){
    if(i<a.length&&j<b.length&&a[i]===b[j]){i++;j++;continue;}
    const x=i,y=j;
    while(i<a.length||j<b.length){if(i<a.length&&j<b.length&&a[i]===b[j])break;if(i<a.length&&(j===b.length||d[i+1][j]>=d[i][j+1]))i++;else j++;}
    out.push([x,i,y,j]);
  } return out;
}
export function differences(reference,actual) {
  const norm=v=>String(v??'').replace(/\r\n?/g,'\n').replace(/\n+$/,'');
  const a=norm(reference).split('\n'), b=norm(actual).split('\n');
  const offsets=[0]; b.forEach(l=>offsets.push(offsets[offsets.length-1]+l.length+1));
  const out=[];
  const add=(line,col,end,expected,typed,refLine,whole=false,refColumn=0)=>{
    const start=Math.min(norm(actual).length,(offsets[line]??norm(actual).length)+col);
    out.push({start,end:Math.min(norm(actual).length,start+end-col),missing:col===end, line:Math.min(line+1,b.length),column:col+1,refLine,refColumn,expected,typed,whole});
  };
  for(const [x,X,y,Y] of align(a,b)){
    const paired=Math.min(X-x,Y-y);
    for(let k=0;k<paired;k++){
      const r=a[x+k],t=b[y+k];
      for(const [i,I,j,J] of align(r.split(''),t.split(''))) add(y+k,j,J,r.slice(i,I),t.slice(j,J),x+k+1,false,i);
    }
    for(let k=paired;k<X-x;k++) add(y+paired,0,0,a[x+k]+'\n','',x+k+1,true);
    for(let k=paired;k<Y-y;k++) add(y+k,0,b[y+k].length,'',b[y+k]+'\n',null,true);
  }
  return out;
}
const visible=s=>s.replace(/ /g,'·').replace(/\t/g,'⇥').replace(/\n/g,'↵');
export function ExampleDiffDetails({diff=[]}) {
  if(!diff.length)return <p className="text-xs mt-2 text-green-600" role="status">예제 코드와 일치합니다.</p>;
  return <div className="mt-2 space-y-2" role="status"><p className="text-sm font-semibold text-red-600">예제와 다른 부분 {diff.length}개 (· 공백, ⇥ 탭, ↵ 줄바꿈)</p>{diff.map((d,i)=><div key={i} className="rounded border border-red-200 p-2 text-xs space-y-1"><p className="font-semibold">{d.whole ? (d.missing ? `예제 ${d.refLine}번째 줄 누락` : `작성 ${d.line}번째 줄 추가`) : `작성 ${d.line}번째 줄 ${d.column}번째 문자`}{!d.whole&&d.refLine!==d.line ? ` (예제 ${d.refLine}번째 줄)` : ''}</p><div>작성: <code className="bg-red-100 text-red-800 whitespace-pre-wrap break-all">{visible(d.typed)||'(누락)'}</code></div><div>예제: <code className="bg-green-100 text-green-800 whitespace-pre-wrap break-all">{visible(d.expected)||'(삭제 필요)'}</code></div></div>)}</div>;
}

// Render the reference without changing its text or line spacing.
export function ReferenceHighlights({code, diff}) {
  const lines = String(code ?? '').replace(/\r\n?/g, '\n').split('\n');
  return lines.map((line, index) => {
    const ranges = diff.filter(d => d.refLine === index + 1 && d.expected.length).map(d => [d.refColumn || 0, d.whole ? line.length : (d.refColumn || 0) + d.expected.length]).sort((a,b)=>a[0]-b[0]);
    let cursor = 0; const parts = [];
    for (const [start,end] of ranges) {
      if (start > cursor) parts.push(line.slice(cursor,start));
      parts.push(<span key={parts.length} style={{backgroundColor:'#dc2626',color:'#fff',textDecoration:'underline',textDecorationColor:'#fff'}}>{line.slice(Math.max(cursor,start),end) || '↵'}</span>);
      cursor = Math.max(cursor,end);
    }
    parts.push(line.slice(cursor));
    return <React.Fragment key={index}>{parts}{index < lines.length-1 ? '\n' : ''}</React.Fragment>;
  });
}

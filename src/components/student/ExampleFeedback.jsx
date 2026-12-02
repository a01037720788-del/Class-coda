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
// LCS alignment, bounded to avoid freezing on very large examples.
export function differences(reference, actual) {
  const a=reference.replace(/\r\n/g,'\n'), b=actual.replace(/\r\n/g,'\n');
  let start=0; while(start<a.length && start<b.length && a[start]===b[start]) start++;
  let x=a.length,y=b.length; while(x>start && y>start && a[x-1]===b[y-1]) {x--;y--;}
  const p=a.slice(start,x),q=b.slice(start,y), out=[];
  if(!p.length&&!q.length)return out;
  if((p.length+1)*(q.length+1)>1000000)return [{start,end:y,missing:!q.length}];
  const d=Array.from({length:p.length+1},()=>new Uint32Array(q.length+1));
  for(let i=p.length-1;i>=0;i--)for(let j=q.length-1;j>=0;j--)d[i][j]=p[i]===q[j]?1+d[i+1][j+1]:Math.max(d[i+1][j],d[i][j+1]);
  let i=0,j=0;
  while(i<p.length||j<q.length){if(i<p.length&&j<q.length&&p[i]===q[j]){i++;j++;continue;}const s=j;while(i<p.length||j<q.length){if(i<p.length&&j<q.length&&p[i]===q[j])break;if(i<p.length&&(j===q.length||d[i+1][j]>=d[i][j+1]))i++;else j++;}out.push({start:start+s,end:start+j,missing:s===j});}
  return out;
}

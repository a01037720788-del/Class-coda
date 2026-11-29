import turtleSource from './turtle.py?raw';
// Separate worker per run; no application credentials are passed to Python.
self.onmessage = async ({data}) => {
  let count=0;
  const emit = text => { if(count>=100000)return; const s=String(text).slice(0,100000-count);count+=s.length;self.postMessage({type:'output',text:s}); };
  try {
    const cdn='https://cdn.jsdelivr.net/pyodide/v0.26.2/full/';
    // Module worker: load the ESM distribution from the pinned CDN.
    const {loadPyodide}=await import(/* @vite-ignore */ cdn+'pyodide.mjs');
    const py=await loadPyodide({indexURL:cdn});
    let draws=0; self.codaTurtle = raw => { if (++draws > 20000) throw new Error('Turtle drawing limit exceeded'); self.postMessage({type:'turtle', command:JSON.parse(raw)}); };
    py.FS.writeFile('/home/pyodide/turtle.py', turtleSource);
    await py.loadPackagesFromImports(data.code);
    self.postMessage({type:'ready'});
    py.setStdout({batched:s=>emit(s+'\n')});
    py.setStderr({batched:s=>emit(s+'\n')});
    py.globals.set('_coda_code',data.code);
    py.globals.set('_coda_stdin',data.stdin);
    await py.runPythonAsync('import sys, io\nsys.stdin = io.StringIO(_coda_stdin)\nexec(compile(_coda_code, "main.py", "exec"), {"__name__": "__main__"})');
    self.postMessage({type:'done',ok:true});
  } catch(e){emit(String(e)+'\n');self.postMessage({type:'done',ok:false});}
};

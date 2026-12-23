/* Satzlabor u815 (05.11.2026): Rechenhelfer für den Gegenleser (gbert, rs-modell). Gleiche ONNX-Laufzeit, gleiches Modell, ein Kern,
   gleiche 32er-Blöcke wie im Hauptfenster: Ergebnisse bitgleich. Mehrere Helfer rechnen Blöcke gleichzeitig. */
let S=null,T=null;
self.onmessage=async e=>{const m=e.data;
  if(m.typ==='laden'){try{importScripts(m.ort+'ort.wasm.min.js?v='+m.v);const o=self.ort;o.env.wasm.wasmPaths=m.ort;o.env.wasm.numThreads=Math.max(1,Math.min(4,+(new URLSearchParams(self.location.search).get("t")||1)||1));
      S=await o.InferenceSession.create(m.modell,{executionProviders:['wasm']});T=o.Tensor;self.postMessage({typ:'bereit'});}
    catch(f){self.postMessage({typ:'fehler',f:String(f&&f.message||f)});}return;}
  if(m.typ==='lauf'){try{const r=await S.run({input_ids:new T('int64',m.ids,[m.b,m.n]),attention_mask:new T('int64',m.am,[m.b,m.n]),pos:new T('int64',m.pos,[m.b])});
      const d=new Float32Array(r.logp.data);self.postMessage({typ:'erg',id:m.id,d},[d.buffer]);}
    catch(f){self.postMessage({typ:'erg',id:m.id,f:String(f&&f.message||f)});}}};

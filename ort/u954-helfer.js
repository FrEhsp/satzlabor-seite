/* Satzlabor u954 (14.12.2026): Rechenhelfer für das Fehlermodell (u832, rs-modell/fm-vp-int8.onnx) und das KMK-Modell (u113, kmk/kmk-int8.onnx + Köpfe).
   Je Modell ein eigener Helfer (getrennt von den Gegenleser-Helfern u815). Gleiche ONNX-Laufzeit (ort.wasm.min.js aus diesem Ordner), gleiche
   Sitzungsoptionen ({executionProviders:['wasm']}), ein Thread, dieselben Eingaben wie im Hauptfenster (B = 1): Ergebnisse bitgleich.
   KMK: der Block U113K unten ist eine wörtliche Kopie aus index.html (u954-patch.py bricht ab, wenn er abweicht); der Helfer rechnet
   U113K.vorhersage ganz (Modell, Köpfe, Rückbau) und schickt das Ergebnis ohne die Funktion text, die das Hauptfenster gleich wieder anhängt.
   Fehlermodell: nur der ONNX-Lauf; Wortstücke, u981-Kandidaten und Auswertung bleiben im Hauptfenster.
   SCORM (Moodle liefert .mjs/.wasm falsch): das Hauptfenster schickt seine wasmPaths mit; ist dort wasmBinary gesetzt, lädt der Helfer die .wasm als Daten wie u815. */
let ORT=null,FM=null,R=null,kette=Promise.resolve();
const reihe=f=>{const p=kette.then(f,f);kette=p.then(()=>{},()=>{});return p;};   /* ein Lauf nach dem anderen, in Eingangsreihenfolge */
const fehler=f=>String(f&&f.message||f);
async function ortLaden(m){if(ORT)return ORT;importScripts(m.ort+'ort.wasm.min.js?v='+m.v);const o=self.ort;
  if(m.wp&&typeof m.wp==='object')o.env.wasm.wasmPaths=m.wp;else o.env.wasm.wasmPaths=m.ort;
  if(m.wb)o.env.wasm.wasmBinary=await fetch(m.ort+'ort-wasm-simd-threaded.wasm?v='+m.v).then(r=>{if(!r.ok)throw new Error('wasm '+r.status);return r.arrayBuffer();});
  o.env.wasm.numThreads=1;ORT=o;return o;}
function ohneText(v){const tx=[];if(!v||typeof v!=='object')return tx;const f=v.text;   /* text ist in allen bau()-Ergebnissen dieselbe Funktion */
  if(typeof f==='function'){v.text=null;tx.push(-1);}
  if(Array.isArray(v.alternativen))v.alternativen.forEach((a,i)=>{if(a&&typeof a.text==='function'){if(a.text!==f)throw new Error('u954: fremde Funktion text');a.text=null;tx.push(i);}});
  return tx;}
self.onmessage=e=>{const m=e.data||{};
  if(m.typ==='laden')return reihe(async()=>{try{const o=await ortLaden(m);
      if(m.art==='fm')FM=await o.InferenceSession.create(m.modell,{executionProviders:['wasm']});
      else if(m.art==='kmk')R=await U113K.laden(o,m.modell,m.kb,m.kj,m.voc);
      else throw new Error('unbekannt: '+m.art);
      self.postMessage({typ:'bereit'});}
    catch(f){self.postMessage({typ:'fehler',f:fehler(f)});}});
  if(m.typ==='fm')return reihe(async()=>{try{const T=ORT.Tensor,ein={};for(const k of Object.keys(m.e)){const x=m.e[k];ein[k]=new T(x.t,x.d,x.s);}
      const r=await FM.run(ein),aus={},tr=[];
      for(const k of Object.keys(r)){const t=r[k],d=new t.data.constructor(t.data);aus[k]={type:t.type,dims:t.dims.slice(),data:d};tr.push(d.buffer);}
      self.postMessage({typ:'erg',id:m.id,r:aus},tr);}
    catch(f){self.postMessage({typ:'erg',id:m.id,f:fehler(f)});}});
  if(m.typ==='kmk')return reihe(async()=>{try{const v=await U113K.vorhersage(R,m.w),tx=ohneText(v);self.postMessage({typ:'erg',id:m.id,v,tx});}
    catch(f){self.postMessage({typ:'erg',id:m.id,f:fehler(f)});}});};
/* u954-U113K-anfang: wörtliche Kopie aus index.html (0.6.53), nicht von Hand ändern */
      const U113K=(()=>{
        // WordPiece wie U53K (Seite) und kmk.js; Köpfe W4·GELU(W1·x+b1)+b4 (fp16 → float32), Rückbau = kmk_etiketten.zurueck
        function bertZeichen(c){const cp=c.codePointAt(0);return (cp>=33&&cp<=47)||(cp>=58&&cp<=64)||(cp>=91&&cp<=96)||(cp>=123&&cp<=126)||/\p{P}/u.test(c);}
        function vorzerlegen(t){const out=[];let im=false;for(const c of t){if(bertZeichen(c)){out.push(c);im=false;}else if(im)out[out.length-1]+=c;else{out.push(c);im=true;}}return out;}
        function wortstuecke(R,wort){if(R.cache.has(wort))return R.cache.get(wort);const ch=[...wort],out=[];let start=0;
          while(start<ch.length){let end=ch.length,id=-1;while(start<end){const k=R.voc.get((start>0?'##':'')+ch.slice(start,end).join(''));if(k!==undefined){id=k;break;}end--;}
            if(id<0){if(start===0&&R.voc.has(''))out.push(R.voc.get(''));out.push(R.meta.unk);break;}out.push(id);start=end;}
          if(R.cache.size>20000)R.cache.clear();R.cache.set(wort,out);return out;}
        function stuecke(R,woerter){let ids=[R.meta.cls],von=[],bis=[];
          for(const t of woerter){von.push(ids.length);for(const w of vorzerlegen(t))for(const id of wortstuecke(R,w))ids.push(id);bis.push(ids.length);}
          ids.push(R.meta.sep);const M=R.meta.max_stuecke||512;
          if(ids.length>M){ids=ids.slice(0,M-1).concat([ids[ids.length-1]]);von=von.map(x=>Math.min(x,M-2));bis=bis.map(x=>Math.min(x,M-1));}
          return {ids,von,bis};}
        function fp16zu32(u16){const out=new Float32Array(u16.length);
          for(let i=0;i<u16.length;i++){const h=u16[i],s=h&0x8000?-1:1,e=(h>>10)&31,m=h&1023;out[i]=e===0?s*m*Math.pow(2,-24):e===31?(m?NaN:s*Infinity):s*(1+m/1024)*Math.pow(2,e-15);}
          return out;}
        function erf(x){const z=Math.abs(x),t=1/(1+0.5*z);
          const r=t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(0.37409196+t*(0.09678418+t*(-0.18628806+t*(0.27886807+t*(-1.13520398+t*(1.48851587+t*(-0.82215223+t*0.17087277)))))))));
          return x>=0?1-r:r-1;}
        const gelu=x=>0.5*x*(1+erf(x/Math.SQRT2));
        // argmax je Wort; bei zwei Etiketten zusätzlich die Wahrscheinlichkeit von Etikett 1 (Komma)
        function kopf(K,X,n,H,nur,prob){const {W1,b1,W4,b4,nL}=K,out=new Array(n).fill(-1),Z=new Float64Array(n*H);
          for(let r=0;r<H;r++){const o=r*H;for(const i of nur){const xo=i*H;let a0=0,a1=0,a2=0,a3=0;
            for(let c=0;c<H;c+=4){a0+=W1[o+c]*X[xo+c];a1+=W1[o+c+1]*X[xo+c+1];a2+=W1[o+c+2]*X[xo+c+2];a3+=W1[o+c+3]*X[xo+c+3];}
            Z[i*H+r]=gelu(b1[r]+((a0+a1)+(a2+a3)));}}
          for(const i of nur){const zo=i*H;let best=0,bs=-Infinity;const sc=[];
            for(let l=0;l<nL;l++){const o=l*H;let s=0;for(let c=0;c<H;c++)s+=W4[o+c]*Z[zo+c];s+=b4[l];sc.push(s);if(s>bs){bs=s;best=l;}}
            out[i]=best;if(prob&&nL===2)prob[i]=1/(1+Math.exp(sc[0]-sc[1]));
            {let z=-1,zs=-Infinity;for(let l=0;l<nL;l++)if(l!==best&&sc[l]>zs){zs=sc[l];z=l;}let s=0;for(let l=0;l<nL;l++)s+=Math.exp(sc[l]-bs);
              (out.zweit=out.zweit||[])[i]=z;(out.abstand=out.abstand||[])[i]=(1-Math.exp(zs-bs))/s;(out.probs=out.probs||[])[i]=sc.map(x=>Math.exp(x-bs)/s);}}
          return out;}
        async function laden(ort,modell,koepfeBin,koepfeJson,vokabular){const meta=koepfeJson,T={},u16=new Uint16Array(koepfeBin);
          for(const [name,t] of Object.entries(meta.tensoren)){const n=t.shape.reduce((a,b)=>a*b,1);T[name]=fp16zu32(u16.subarray(t.offset/2,t.offset/2+n));}
          const K={};for(const k of meta.koepfe){K[k]={W1:T[`koepfe.${k}.1.weight`],b1:T[`koepfe.${k}.1.bias`],W4:T[`koepfe.${k}.4.weight`],b4:T[`koepfe.${k}.4.bias`],nL:T[`koepfe.${k}.4.bias`].length};}
          const sitzung=modell&&typeof modell.run==='function'?modell:await ort.InferenceSession.create(modell,{executionProviders:['wasm']});
          return {ort,sitzung,meta,K,voc:new Map(vokabular.map((p,i)=>[p,i])),cache:new Map(),kopula:new Set(meta.kopula)};}
        async function etiketten(R,woerter,p){const n=woerter.length,H=768,{ids,von,bis}=stuecke(R,woerter),L=ids.length;
          const t=new BigInt64Array(L);for(let i=0;i<L;i++)t[i]=BigInt(ids[i]);const m=new BigInt64Array(L).fill(1n);
          const r=await R.sitzung.run({input_ids:new R.ort.Tensor('int64',t,[1,L]),attention_mask:new R.ort.Tensor('int64',m,[1,L])});
          const h=(r.h||Object.values(r)[0]).data,X=new Float32Array(n*H);
          for(let i=0;i<n;i++){const a=von[i],b=bis[i];if(b<=a)continue;const x=new Float64Array(H);for(let j=a;j<b;j++)for(let k=0;k<H;k++)x[k]+=h[j*H+k];for(let k=0;k<H;k++)X[i*H+k]=x[k]/(b-a);}
          const woe=[];for(let i=0;i<n;i++)if(!p[i])woe.push(i);const out={},pk=new Array(n).fill(0);
          for(const k of R.meta.koepfe)if(k!=='fn')out[k]=kopf(R.K[k],X,n,H,woe,k==='komma'?pk:null);
          out.fn=kopf(R.K.fn,X,n,H,woe.filter((i,j)=>j===0||R.meta.etiketten.ts[out.ts[i]][0]==='B'));out.pk=pk;
          return out;}
        const istSatzzeichen=w=>/^\p{P}+$/u.test(w)&&!/[%‰§&]/.test(w);
        function zurueck(E,w,p,ts,gl,fn){const TS=E.ts,GL=E.gl,FN=E.fn,K=[];let kette=[];
          for(let j=0;j<w.length;j++){if(p[j])continue;const tag=ts[j]>=0?TS[ts[j]]:'I';
            if(tag[0]==='B'||!kette.length){const n=tag[0]==='B'?(tag[1]==='A'?kette.length:+tag[1]):0;kette=kette.slice(0,Math.max(0,kette.length-n));
              const a=tag[0]==='B'?tag.slice(tag.indexOf('-')+1):'HS',f=fn[j]!=null&&fn[j]>=0?FN[fn[j]]:'KEINE';
              K.push({art:a,fn:f,eltern:kette.length?kette[kette.length-1]:null,eigen:[]});kette=kette.concat([K.length-1]);}
            else if(tag==='F1'||tag==='F2'){const n=tag==='F1'?1:2;kette=kette.slice(0,Math.max(1,kette.length-n));}
            K[kette[kette.length-1]].eigen.push(j);}
          for(let i=0;i<K.length;i++){const k=K[i];if(k.eltern===null&&k.fn!=='KEINE'){let e=null;for(let m=i+1;m<K.length;m++)if(K[m].eltern===null&&K[m].fn==='KEINE'){e=m;break;}k.eltern=e;}}
          for(const k of K){let g=[];
            for(const j of k.eigen){const tag=gl[j]>=0?GL[gl[j]]:'O';if(tag==='O')continue;const b=tag.slice(0,tag.indexOf('-')),a=tag.slice(tag.indexOf('-')+1);let alt=null;
              for(let q=g.length-1;q>=0;q--)if(g[q][0]===a){alt=g[q];break;}if(b==='B'||!alt)g.push([a,[j]]);else alt[1].push(j);}
            const prd=g.filter(x=>x[0]==='PRD');if(prd.length>1){g=g.filter(x=>x[0]!=='PRD').concat([['PRD',prd.flatMap(x=>x[1]).sort((x,y)=>x-y)]]);g.sort((x,y)=>x[1][0]-y[1][0]);}
            k.glieder=g;}
          return K;}
        // Rollen wie die Prüfer (kmk_etiketten.baue_rollen), zusätzlich mit Teilsatz-Nummer k
        function baueRollen(R,w,p,K){const kinder=K.map(()=>[]);K.forEach((k,i)=>{if(k.eltern!==null)kinder[k.eltern].push(i);});
          const woerter=i=>{const s=new Set(K[i].eigen);for(const d of kinder[i])if(K[d].fn!=='KEINE')for(const x of woerter(d))s.add(x);return s;};
          const mn=s=>Math.min(...s),mx=s=>Math.max(...s),rollen=[];
          K.forEach((k,i)=>{let gl=k.glieder.filter(x=>x[0]!=='PRAED'&&x[0]!=='KONJ').map(x=>[x[0],new Set(x[1])]);const teil=[];
            for(const d of kinder[i]){const f=K[d].fn;if(f==='KEINE')continue;
              if(f==='ATTR'){const anf=K[d].eigen.length?mn(K[d].eigen):0,kand=gl.filter(x=>mn(x[1])<anf);if(kand.length){let b=kand[0];for(const x of kand)if(mx(x[1])>mx(b[1]))b=x;for(const y of woerter(d))b[1].add(y);}}
              else teil.push([f,woerter(d)]);}
            const prd=gl.filter(x=>x[0]==='PRD').map(x=>x[1]);const kop=k.glieder.filter(x=>x[0]==='PRAED').every(x=>x[1].every(j=>R.kopula.has(w[j].toLowerCase())));
            if(prd.length&&kop){const lo=mn(prd[0]),hi=mx(prd[0]);gl=gl.filter(x=>x[0]==='PRD'||!(lo<=mn(x[1])&&mx(x[1])<=hi));}
            for(const [a,ws] of gl.concat(teil)){const txt=[...ws].sort((x,y)=>x-y).filter(j=>!p[j]).map(j=>w[j]).join(' ');
              const fnn=a==='NEG'?(txt.toLowerCase().split(/\s+/).includes('nicht')?'negation':'adv'):R.meta.soll_fn[a];if(fnn)rollen.push({fn:fnn,text:txt,k:i});}});
          return {rollen,woerter};}
        async function vorhersage(R,woerter){const w=woerter.filter(x=>x!==','),n=w.length,E=R.meta.etiketten;
          if(!n)return {woerter:[],p:[],roh:{},teilsaetze:[],rollen:[]};
          const p=w.map(x=>istSatzzeichen(x)?1:0),roh=await etiketten(R,w,p);
          const text=ws=>ws.filter(j=>!p[j]).map(j=>w[j]).join(' ');
          const bau=(ts,gl)=>{const K=zurueck(E,w,p,ts,gl,roh.fn),{rollen,woerter:alle}=baueRollen(R,w,p,K);
            const teilsaetze=K.map((k,i)=>({art:k.art,fn:k.fn,eltern:k.eltern,eigen:k.eigen,alle:[...alle(i)].sort((x,y)=>x-y),glieder:k.glieder.map(([art,ws])=>({art,woerter:ws,text:text(ws)}))}));
            return {woerter:w,p,komma:w.map((x,i)=>!p[i]&&roh.komma[i]===1),pk:roh.pk,ts:w.map((x,i)=>p[i]?null:E.ts[ts[i]]),fin:w.map((x,i)=>!p[i]&&roh.finit[i]===1),gl:w.map((x,i)=>p[i]?null:E.gl[gl[i]]),teilsaetze,rollen,text};};
          const v=bau(roh.ts,roh.gl);try{v.glAbstand=roh.gl?.abstand?w.map((x,i)=>p[i]?null:roh.gl.abstand[i]):null;}catch{}
          // (0.3 Schritt 8) Alternativen: ganze Glieder mit der zweitbesten Art; an den 4 unsichersten Wörtern das zweitbeste Etikett
          try{const GL=E.gl,gi=t=>GL.indexOf(t),gw=[];
            if(roh.gl?.probs){let j=0;while(j<n){const t=p[j]?'O':GL[roh.gl[j]];if(!t.startsWith('B-')){j++;continue;}let e=j+1;while(e<n&&(p[e]||GL[roh.gl[e]]==='I-'+t.slice(2)))e++;
              const idx=[];for(let q=j;q<e;q++)if(!p[q])idx.push(q);const a0=t.slice(2);
              if(a0!=='PRAED'&&a0!=='KONJ')for(const art of ['SUBJ','AKK','DAT','GEN','PO','PRD','ADV','NEG']){if(art===a0)continue;const bI=gi('B-'+art),iI=gi('I-'+art);if(bI<0||iI<0)continue;
                const sc=(roh.gl.probs[idx[0]][bI]+idx.slice(1).reduce((x,q)=>x+roh.gl.probs[q][iI],0))/idx.length;const gl=[...roh.gl];gl[idx[0]]=bI;for(const q of idx.slice(1))gl[q]=iI;gw.push([sc,gl,j,idx,bI,iI]);}
              j=e;}}
            gw.sort((x,y)=>y[0]-x[0]);
            const kand=[];for(const kp of ['gl','ts']){const o=roh[kp];if(!o?.zweit)continue;for(let q=0;q<n;q++)if(!p[q]&&o.zweit[q]>=0)kand.push([o.abstand[q],kp,q,o.zweit[q]]);}
            kand.sort((x,y)=>x[0]-y[0]);const k4=kand.slice(0,4),wahl=[...k4.map(x=>[x])];for(let a=0;a<k4.length;a++)for(let b=a+1;b<k4.length;b++)wahl.push([k4[a],k4[b]]);
            // dazu Paare aus den 4 besten Glied-Wechseln an verschiedenen Gliedern (z. B. Subjekt und Prädikativ vertauscht)
            const g4=gw.slice(0,4),gP=[];for(let x=0;x<g4.length;x++)for(let y=x+1;y<g4.length;y++){if(g4[x][2]===g4[y][2])continue;const gl=[...g4[x][1]];const [, , , idx,bI,iI]=g4[y];gl[idx[0]]=bI;for(const q of idx.slice(1))gl[q]=iI;gP.push(gl);}
            const gA=g4.map(([,gl])=>gl).concat(gP.slice(0,3)).map(gl=>{try{return bau(roh.ts,gl);}catch{return null;}});
            const wA=wahl.slice(0,8).map(ae=>{const ts=[...roh.ts],gl=[...roh.gl];for(const [,kp,q,l] of ae)(kp==='gl'?gl:ts)[q]=l;try{return bau(ts,gl);}catch{return null;}});
            v.alternativen=gA.concat(wA).filter(Boolean);}catch{v.alternativen=[];}
          return v;}
        return {laden,vorhersage,istSatzzeichen,stuecke};
      })();
/* u954-U113K-ende */
/* u1026 (16.12.2026): Start-Handschlag – der Helfer ist geladen und nimmt Aufträge an */
self.postMessage({typ:'da'});

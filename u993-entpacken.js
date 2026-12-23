/* Satzlabor u993 v2: Modell-Entpacker im Hintergrund (gehört zu index.html; wird beim Bau aus der Seite erzeugt). */
/* u946 v2 (23.12.2026, GitHub Pages): Dateien über 100 MB liegen dort in Stücken (NAME.onnx.teilN.gz). u946Hole holt alle Stücke gleichzeitig
   und reicht sie als EINEN Datenstrom weiter; Entpacken, Längen- und CRC-Prüfung laufen danach unverändert (u993). Ohne Eintrag: normales fetch. */
const U946_TEILE={"mlm-int8.onnx.gz":[57312793,57312793]};
async function u946Hole(u,frisch){const o=frisch?{cache:'reload'}:undefined;let x;try{x=new URL(u,location.href);}catch(e){return fetch(u,o);}
  const t=U946_TEILE[x.pathname.split('/').pop()];if(!t)return fetch(u,o);
  const adr=t.map((_,i)=>{const y=new URL(x.href);y.pathname=y.pathname.replace(/\.onnx\.gz$/,'.onnx.teil'+(i+1)+'.gz');return y.href;});
  const an=await Promise.all(adr.map(v=>fetch(v,o)));
  for(const a of an)if(!a.ok||!a.body){for(const b of an)try{b.body&&b.body.cancel();}catch(e){}return new Response(null,{status:a.ok?502:a.status});}
  let i=0,rd=an[0].body.getReader();
  const strom=new ReadableStream({async pull(c){for(;;){const {done,value}=await rd.read();if(!done){c.enqueue(value);return;}
      if(++i>=an.length){c.close();return;}rd=an[i].body.getReader();}},
    cancel(){try{rd.cancel();}catch(e){}for(let k=i+1;k<an.length;k++)try{an[k].body.cancel();}catch(e){}}});
  return new Response(strom,{headers:{'content-length':String(t.reduce((a,b)=>a+b,0))}});}
async function u993Entpacke(u,n,frisch,fort){   /* läuft im Worker oder im Hauptfenster; Ergebnis {t:'ok'|'roh'|'fehler'} */
        let rd=null;try{const r=await u946Hole(u,frisch);if(!r.ok||!r.body)return {t:'roh'};
          const gesamt=+(r.headers.get('content-length')||0),ce=String(r.headers.get('content-encoding')||'').toLowerCase();
          rd=r.body.getReader();const k=await rd.read();if(k.done||!k.value||!k.value.length)return {t:'roh'};
          const gz=k.value.length>=2&&k.value[0]===0x1f&&k.value[1]===0x8b;
          if(!gz&&!/gzip/.test(ce)){try{rd.cancel();}catch(x){}return {t:'roh'};}   /* z. B. Fehlerseite statt Datei */
          const out=new Uint8Array(n);let o=0,ein=0,zuletzt=-1;const schluss=new Uint8Array(8);let sn=0;
          const melde=x=>{ein+=x.length;if(fort&&gesamt){const a=Math.floor(100*ein/gesamt);if(a!==zuletzt){zuletzt=a;fort(Math.min(1,ein/gesamt));}}
            if(x.length>=8){schluss.set(x.subarray(x.length-8));sn=8;}else{schluss.copyWithin(0,x.length);schluss.set(x,8-x.length);sn=Math.min(8,sn+x.length);}};
          const lege=v=>{if(o+v.length>n)throw Error('zu lang');out.set(v,o);o+=v.length;};
          if(!gz){lege(k.value);melde(k.value);for(;;){const {done,value}=await rd.read();if(done)break;melde(value);lege(value);}return {t:'ok',b:out.buffer,o,crc:null};}   /* Server hat schon entpackt */
          const ds=new DecompressionStream('gzip'),w=ds.writable.getWriter(),r2=ds.readable.getReader();
          const lesen=(async()=>{for(;;){const {done,value}=await r2.read();if(done)break;lege(value);}})();
          const schreiben=(async()=>{try{melde(k.value);await w.write(k.value);for(;;){const {done,value}=await rd.read();if(done)break;melde(value);await w.write(value);}await w.close();}
            catch(e){try{await w.abort(e);}catch(x){}throw e;}})();
          await Promise.all([lesen.catch(e=>{try{rd.cancel();}catch(x){}try{r2.cancel();}catch(x){}throw e;}),schreiben]);
          const dv=new DataView(schluss.buffer);return {t:'ok',b:out.buffer,o,crc:sn===8?dv.getUint32(0,true):null};}
        catch(e){try{rd&&rd.cancel();}catch(x){}return {t:'fehler',m:String(e&&e.message||e)};}}
onmessage=async e=>{const d=e.data;const r=await u993Entpacke(d.u,d.n,d.frisch,d.p?(a=>postMessage({a})):null);postMessage({fertig:r},r.b?[r.b]:[]);};

import fs from "node:fs"; const dir=process.argv[2];
const S=JSON.parse(fs.readFileSync(dir+"/statements.json","utf8"));
const norm=s=>s.replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[–—]/g,"-").replace(/\s+/g," ").trim();
let bad=0; for(const st of S.statements){const p=String(st.page).padStart(2,"0");
 const f=`${dir}/text/${st.source}/p${p}.${st.layer}.txt`; const t=fs.existsSync(f)?norm(fs.readFileSync(f,"utf8")):"";
 if(!t.includes(norm(st.quote))){bad++;console.log("MISS",st.id,f.split("/text/")[1]);}}
const ids=new Set(S.statements.map(s=>s.id));
for(const x of [...S.anchors.flatMap(a=>a.sources),...S.tensions.flatMap(t=>t.refs)]) if(!ids.has(x)){bad++;console.log("DANGLING",x);}
console.log(`${S.statements.length-bad>=0?S.statements.length:0} statements, failures=${bad}`); process.exit(bad?1:0);

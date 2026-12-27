import fs from "node:fs"; import path from "node:path"; const dir=process.argv[2];
const norm=s=>s.replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[–—]/g,"-").replace(/\s+/g," ").trim();
const load=d=>JSON.parse(fs.readFileSync(path.join(d,"statements.json"),"utf8"));
const S=load(dir); let bad=0;
for(const st of S.statements){const f=path.join(dir,"text",st.source,`p${String(st.page).padStart(2,"0")}.${st.layer}.txt`);
 const t=fs.existsSync(f)?norm(fs.readFileSync(f,"utf8")):""; if(!t.includes(norm(st.quote))){bad++;console.log("MISS",st.id);}}
const ids=new Set(S.statements.map(s=>s.id));
if(S.prior_slice){const P=load(path.join(dir,S.prior_slice)); const pre=path.basename(path.join(dir,S.prior_slice)); for(const s of P.statements) ids.add(`${pre}:${s.id}`);}
const refs=[...(S.anchors||[]).flatMap(a=>a.sources),...(S.tensions||[]).flatMap(t=>t.refs),...(S.lineage||[]).flatMap(l=>[l.from,l.to])];
for(const x of refs) if(!ids.has(x)){bad++;console.log("DANGLING",x);}
console.log(`${S.statements.length} statements, ${(S.lineage||[]).length} lineage links, failures=${bad}`); process.exit(bad?1:0);

import fs from "node:fs"; import path from "node:path"; const dir=process.argv[2];
const norm=s=>s.replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[–—]/g,"-").replace(/\s+/g," ").trim();
const file=path.join(dir,"statements.json"); let bad=0;
if(!fs.existsSync(file)){ // line-indexed fixture (2026-12-continuity)
  const R=JSON.parse(fs.readFileSync(path.join(dir,"continuity-replay.json"),"utf8"));
  for(const s of R.sources){const b=fs.readFileSync(path.join(dir,"sources",s.id+".html"));
    const h=(await import("node:crypto")).createHash("sha256").update(b).digest("hex"); if(h!==s.sha256||b.length!==s.bytes){bad++;console.log("HASH",s.id);}}
  for(const st of R.statements){const L=fs.readFileSync(path.join(dir,"sources",st.source+".txt"),"utf8").split("\n");
    if(!norm(L[st.derived_line-1]||"").includes(norm(st.evidence_excerpt))){bad++;console.log("MISS",st.id);}}
  console.log(`${R.statements.length} line-indexed statements, ${R.sources.length} hashed sources, failures=${bad}`); process.exit(bad?1:0);}
const load=d=>JSON.parse(fs.readFileSync(path.join(d,"statements.json"),"utf8")); const S=load(dir);
for(const st of S.statements){const f=path.join(dir,"text",st.source,`p${String(st.page).padStart(2,"0")}.${st.layer}.txt`);
 const t=fs.existsSync(f)?norm(fs.readFileSync(f,"utf8")):""; if(!t.includes(norm(st.quote))){bad++;console.log("MISS",st.id);}}
const ids=new Set(S.statements.map(s=>s.id));
if(S.prior_slice){const P=load(path.join(dir,S.prior_slice)); const pre=path.basename(path.join(dir,S.prior_slice)); for(const s of P.statements) ids.add(`${pre}:${s.id}`);}
for(const x of [...(S.anchors||[]).flatMap(a=>a.sources),...(S.tensions||[]).flatMap(t=>t.refs),...(S.lineage||[]).flatMap(l=>[l.from,l.to])]) if(!ids.has(x)){bad++;console.log("DANGLING",x);}
console.log(`${S.statements.length} statements, ${(S.lineage||[]).length} lineage links, failures=${bad}`); process.exit(bad?1:0);

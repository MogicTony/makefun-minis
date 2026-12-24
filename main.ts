import*as f from'fs';
const e=process.env,I=e.MAKEFUN_INPUT_DIR||'/input',O=e.MAKEFUN_OUTPUT_DIR||'/output';
const n=f.readdirSync(I).find(x=>x.endsWith('.in'))??'';
const s=f.readFileSync(I+'/'+n,'utf8');
const rows=s?s.replace(/\n$/,'').split('\n')
.map(r=>[(r.split('\t')[1]||'').replace(/\d+/g,d=>d.padStart(99,'0')),r])
.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0)
.map(x=>x[1]).join('\n')+'\n':'';
f.writeFileSync(O+'/'+n.slice(0,-2)+'out',rows);

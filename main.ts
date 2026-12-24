import*as f from'fs';
const{MAKEFUN_INPUT_DIR:I='/input',MAKEFUN_OUTPUT_DIR:O='/output'}=process.env;
const n=f.readdirSync(I)[0];
const rows=f.readFileSync(I+'/'+n,'utf8').slice(0,-1).split('\n')
.map(r=>[r.split('\t')[1].replace(/\d+/g,d=>d.padStart(99,'0')),r])
.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0)
.map(x=>x[1]);
f.writeFileSync(O+'/'+n.slice(0,-2)+'out',rows.join('\n')+'\n');

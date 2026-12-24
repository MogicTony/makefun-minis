import{readdirSync,readFileSync,writeFileSync,mkdirSync}from'node:fs';
const I=process.env.MAKEFUN_INPUT_DIR||'/input',O=process.env.MAKEFUN_OUTPUT_DIR||'/output',f=readdirSync(I)[0];
let s=readFileSync(I+'/'+f,'utf8'),r=s.split('\n');
if(r.length&&r[r.length-1]==='')r.pop();
const key=(x:string)=>{const p=x.split('\t');return p.length>1?p[1]:''};
const enc=(k:string)=>k.replace(/\d+/g,m=>{const t=m.replace(/^0+/,'');return '0'+String(t.length).padStart(3,'0')+t});
r=r.map((x,i)=>[enc(key(x)),i,x]as any).sort((a:any,b:any)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]-b[1]).map((x:any)=>x[2]);
mkdirSync(O,{recursive:true});
writeFileSync(O+'/'+f.replace(/\.in$/,'.out'),r.length?r.join('\n')+'\n':'');

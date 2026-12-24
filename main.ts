import{readdirSync,readFileSync,writeFileSync,mkdirSync}from'node:fs';
const T:any={1:[0,1024],20:[1,1792],27:[1,512],30:[0,1024],31:[1,512],32:[1,768],33:[1,512],34:[0,512],39:[0,4032],40:[1,512],41:[1,512],44:[1,1536],45:[0,256],46:[1,896],47:[0,256],48:[0,512],49:[1,4032],51:[1,768],52:[0,1024],55:[1,3072],56:[0,512],60:[1,1792],61:[1,512],64:[1,1792],65:[0,256],66:[1,768],81:[1,1536],82:[1,1792],84:[1,1536],86:[1,3072],90:[1,1024],91:[1,1024],92:[1,1536],94:[1,512],212:[1,512],234:[1,1280],254:[1,512],351:[0,512],353:[1,896],380:[1,512],420:[0,512],852:[0,256],886:[1,768],966:[1,512],971:[1,768],972:[1,768]};
const I=process.env.MAKEFUN_INPUT_DIR||'/input',O=process.env.MAKEFUN_OUTPUT_DIR||'/output';
const f=readdirSync(I)[0];
let s=readFileSync(I+'/'+f,'utf8');
let lines=s.split('\n');
if(lines.length&&lines[lines.length-1]==='')lines.pop();
const ext=/^(extension|ext\.?|x|#)[ \t]*\d{1,6}[ \t]*$/i;
const out=new Array(lines.length);
for(let li=0;li<lines.length;li++){
 let line=lines[li];
 if(line.endsWith('\r'))line=line.slice(0,-1);
 let cut=line.length;
 for(let i=0;i<line.length;i++){const c=line.charCodeAt(i);if(c===35||(c>=65&&c<=90)||(c>=97&&c<=122)){cut=i;break}}
 if(cut<line.length&&!ext.test(line.slice(cut))){out[li]='INVALID';continue}
 const part=line.slice(0,cut);
 let digits='',plus=false,bad=false,seenDigit=false;
 for(let i=0;i<part.length;i++){
  const c=part.charCodeAt(i);
  if(c>=48&&c<=57){digits+=part[i];seenDigit=true}
  else if(c===43){if(plus||seenDigit){bad=true;break}plus=true}
  else if(c===32||c===9||c===45||c===46||c===47||c===40||c===41){}
  else{bad=true;break}
 }
 if(bad||!digits){out[li]='INVALID';continue}
 let d=digits;
 if(!plus){
  if(d.startsWith('00'))d=d.slice(2);
  else if(d.startsWith('011'))d=d.slice(3);
  else if(d[0]==='0'){out[li]='INVALID';continue}
  else if(d.length===10&&d[0]>='2'){out[li]='+1'+d;continue}
 }
 let code='',info=null;
 for(const n of[3,2,1]){const c=d.slice(0,n);if(T[c]){code=c;info=T[c];break}}
 if(!info){out[li]='INVALID';continue}
 let nat=d.slice(code.length);
 if(info[0]&&nat[0]==='0')nat=nat.slice(1);
 if(!(info[1]>>nat.length&1)){out[li]='INVALID';continue}
 if(code==='1'){if(nat[0]<'2'){out[li]='INVALID';continue}}
 else if(code!=='39'&&nat[0]==='0'){out[li]='INVALID';continue}
 out[li]='+'+code+nat;
}
mkdirSync(O,{recursive:true});
writeFileSync(O+'/'+f.replace(/\.in$/,'.out'),out.join('\n')+(out.length?'\n':''));

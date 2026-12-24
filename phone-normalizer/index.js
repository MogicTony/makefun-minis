const codes=["1","7","20","27","30","31","32","33","34","36","39","41","43","44","45","46","47","48","49","52","55","61","64","65","81","82","86","90","91","351","353","358","380","420","852","886","971","972","974","234","254","256","880","62","63","84"].sort((a,b)=>b.length-a.length);
let data="";process.stdin.on("data",d=>data+=d).on("end",()=>{
 const out=[];
 for(let raw of data.split(/\r?\n/)){
  const line=raw.trim(); if(!line) continue;
  if(!/^[+0-9\s\-().]+$/.test(line)||line.indexOf("+",1)>=0){out.push("INVALID");continue;}
  const digits=line.replace(/\D/g,"");
  let intl=null;
  if(line.startsWith("+")) intl=digits;
  else if(digits.startsWith("00")) intl=digits.slice(2);
  if(intl!==null){
   const code=codes.find(c=>intl.startsWith(c));
   if(!code){out.push("INVALID");continue;}
   const nat=intl.slice(code.length);
   if(nat.length<4||nat.length>14){out.push("INVALID");continue;}
   out.push("+"+intl);
  }else{
   let nat=digits;
   if(nat.length===11&&nat.startsWith("1")) nat=nat.slice(1);
   if(nat.length!==10){out.push("INVALID");continue;}
   out.push("+1"+nat);
  }
 }
 if(out.length) process.stdout.write(out.join("\n")+"\n");
});

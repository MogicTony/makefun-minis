let[a,...l]=require('fs').readFileSync(0,'utf8').slice(0,-1).split('\n');l.sort((x,y)=>{x=x.split('\t');y=y.split('\t');return x[1]-y[1]||(x[0]<y[0]?-1:1)});console.log([a,...l].join('\n'))

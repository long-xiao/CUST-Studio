'use strict';
const buffers=new Map(), requests=new Map();
function receive(key,encoded){
 const raw=atob(encoded);if(raw.length!==128*128*22)throw Error('Invalid data length');
 const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));buffers.set(key,new DataView(bytes.buffer));
}
function fetchLayer(key){
 if(!/^(facade|type|portrait|grain|shutters|tetons|street)-(clean|jpeg)-[1-8]$/.test(key))throw Error('Unknown layer');
 if(buffers.has(key))return Promise.resolve(buffers.get(key));
 if(!requests.has(key)){
   const tag=document.createElement('script');tag.src='maps/'+key+'.js';
   const done=new Promise((resolve,reject)=>{
     const end=()=>{requests.delete(key);tag.remove();buffers.has(key)?resolve(buffers.get(key)):reject(Error(key))};
     tag.onload=end;tag.onerror=end;
   });
   requests.set(key,done);document.head.appendChild(tag);
 }
 return requests.get(key);
}
const reflect=p=>Math.min(p,254-p);
function probe(view,x,y){
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>127||y<0||y>127) throw Error('Bad query');
 const word=n=>view.getUint16((128*y+x)*22+n*2,true),id=word(0)%256,count=word(0)>>8;
 const ox=x<80?0:80,oy=y<80?0:80,wx=ox+id%10*8,wy=oy+Math.floor(id/10)*8;
 const hits=[];
 for(let n=0;n<Math.min(5,count);n++){
  const pix=word(1+n*2),px=pix%160,py=Math.floor(pix/160);
  hits.push({px,py,x:reflect(px),y:reflect(py),mirror:px>=128||py>=128,w:word(2+n*2)/65535});
 }
 return {id,count,ox,oy,wx,wy,mirror:wx>=128||wy>=128,hits};
}

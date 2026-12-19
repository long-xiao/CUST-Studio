// CPU browser inference port of CUST Small x4, Jeongsoo Kim. See CUST-LICENSE.txt.
// HWC tensors, float32 feature buffers. All weights come from the original params state.
function runCUST(model,rgb,W,H,progress){
'use strict';
if(W<1||H<1||W>128||H>128||rgb.length!==3*W*H) throw Error('invalid shape');
const F=n=>new Float32Array(n),P={},bytes=Uint8Array.from(atob(model.fp32),c=>c.charCodeAt(0));
if(bytes.length!==309213*4)throw Error('model length');
for(const [name,[start,n]] of Object.entries(model.index))P[name]=new Float32Array(bytes.buffer,4*start,n);
const w=Math.max(W,41),h=Math.max(H,41),size=w*h;
function mirror(j,d){if(d===1)return 0;const x=j%(2*d-2);return Math.min(x,2*d-2-x)}
const dot=(a,i,b,k)=>a[i+0]*b[k+0]+a[i+1]*b[k+1]+a[i+2]*b[k+2]+a[i+3]*b[k+3]+a[i+4]*b[k+4]+a[i+5]*b[k+5]+a[i+6]*b[k+6]+a[i+7]*b[k+7]+a[i+8]*b[k+8]+a[i+9]*b[k+9]+a[i+10]*b[k+10]+a[i+11]*b[k+11]+a[i+12]*b[k+12]+a[i+13]*b[k+13]+a[i+14]*b[k+14]+a[i+15]*b[k+15]+a[i+16]*b[k+16]+a[i+17]*b[k+17]+a[i+18]*b[k+18]+a[i+19]*b[k+19]+a[i+20]*b[k+20]+a[i+21]*b[k+21]+a[i+22]*b[k+22]+a[i+23]*b[k+23]+a[i+24]*b[k+24]+a[i+25]*b[k+25]+a[i+26]*b[k+26]+a[i+27]*b[k+27]+a[i+28]*b[k+28]+a[i+29]*b[k+29];
function add(a,b){for(let j=0;j<a.length;j++)a[j]+=b[j];return a}
function sigmoid(x){return 1/(1+Math.exp(-x))}
function gelu(a){
 for(let j=0;j<a.length;j++){
  const v=a[j],x=Math.abs(v)*Math.SQRT1_2,t=1/(1+.3275911*x);
  const tail=.5*t*(.254829592+t*(-.284496736+t*(1.421413741+t*(-1.453152027+1.061405429*t))))*Math.exp(-x*x);
  a[j]=v*(v<0?tail:1-tail);
 }return a
}
function norm(a,p){
 const g=P[p+'.norm.weight'],bias=P[p+'.norm.bias'],b=F(a.length);
 for(let i=0;i<a.length;i+=30){
  let mean=0,v=0;
  for(let j=i;j<i+30;j++)mean+=a[j];mean/=30;
  for(let j=i;j<i+30;j++)v+=(a[j]-mean)**2;
  v=1/Math.sqrt(v/30+1e-6);
  for(let c=0;c<30;c++)b[i+c]=(a[i+c]-mean)*v*g[c]+bias[c];
 }return b
}
function dense(a,p,d=30){
 const weight=P[p+'.weight'],n=weight.length/d,bias=P[p+'.bias']||F(n),out=F(a.length/d*n);
 for(let j=0,i=0;i<a.length;i+=d){
  for(let c=0,k=0;c<n;c++,k+=d){
   let y=bias[c];
   if(d===30)y+=dot(a,i,weight,k);
   else if(d===60)y+=dot(a,i,weight,k)+dot(a,i+30,weight,k+30);
   else for(let f=0;f<d;f++)y+=a[i+f]*weight[k+f];
   out[j++]=y;
  }
 }return out
}
function dw(a,p,w,h,r=1,dil=1){
 const d=a.length/(w*h),kernel=P[p+'.weight'],bias=P[p+'.bias']||F(d),b=F(a.length),side=2*r+1;
 const weights=F(kernel.length);
 for(let j=0;j<side*side;j++)for(let c=0;c<d;c++)weights[j*d+c]=kernel[c*side*side+j];
 for(let i=0;i<a.length;i+=d)b.set(bias,i);
 for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
  let t=((dy+r)*side+dx+r)*d,shift=(dy*w+dx)*d*dil;
  for(let y=Math.max(0,-dy*dil);y<h-Math.max(0,dy*dil);y++){
   const end=((y+1)*w-Math.max(0,dx*dil))*d;
   for(let i=(y*w+Math.max(0,-dx*dil))*d;i<end;i+=d)
    for(let c=0;c<d;c++)b[i+c]+=a[i+c+shift]*weights[t+c];
  }
 }return b
}
function conv(a,p,w,h,d,n,shuffle=false){
 const kernel=P[p+'.weight'],bias=P[p+'.bias'],out=F(w*h*n);
 const patch=F(9*d);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let j=0;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   const s=((y+dy)*w+x+dx)*d;
   if(y+dy<0||x+dx<0||y+dy>=h||x+dx>=w){patch.fill(0,j,j+d);j+=d}
   else for(let c=0;c<d;c++)patch[j++]=a[s+c];
  }
  for(let c=0,k=0;c<n;c++){
   let y0=bias[c];
   if(d===30)for(let z=0;z<270;z+=30,k+=30)y0+=dot(patch,z,kernel,k);
   else for(let z=0;z<27;z++)y0+=patch[z]*kernel[k++];
   if(shuffle)out[((2*y+((c>>1)&1))*2*w+2*x+(c&1))*30+(c>>2)]=y0<0?.1*y0:y0;
   else out[(y*w+x)*n+c]=y0;
  }
 }return out
}
function ffn(a,p){
 const b=gelu(dense(norm(a,p+'.norm2'),p+'.ffn.fc1'));
 return add(a,dense(add(b,dw(b,p+'.ffn.dwconv.depthwise_conv',w,h,2)),p+'.ffn.fc2',60))
}
function bilinear(a,w,h,d,W,H){
 const out=F(W*H*d);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const u=Math.max(0,(x+.5)*w/W-.5),v=Math.max(0,(y+.5)*h/H-.5);
  const l=Math.floor(u),t=Math.floor(v),s=u-l,r=v-t;
  const j=(t*w+l)*d,k=j+(l+1<w?d:0),dy=t+1<h?w*d:0;
  for(let c=0;c<d;c++)out[(y*W+x)*d+c]=(1-r)*((1-s)*a[j+c]+s*a[k+c])+r*((1-s)*a[j+dy+c]+s*a[k+dy+c]);
 }return out
}
function pool(a,w,h){
 const W=w>>1,H=h>>1,b=F(W*H*30);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  let i=30*(y*W+x),count=0;
  for(let v=Math.floor(y*h/H);v<Math.ceil((y+1)*h/H);v++)for(let u=Math.floor(x*w/W);u<Math.ceil((x+1)*w/W);u++){
   let k=(v*w+u)*30;
   for(let c=0;c<30;c++)b[i+c]+=a[k+c];count++;
  }
  for(let c=0;c<30;c++)b[i+c]/=count;
 }return b
}
function refine(a,p){
 const d2=pool(a,w,h),d4=pool(d2,w>>1,h>>1);
 const u=bilinear(d2,w>>1,h>>1,30,w,h),v=bilinear(d4,w>>2,h>>2,30,w,h);
 const e=F(a.length),ab=F(2*a.length);
 for(let j=0;j<a.length;j++){
  const k=Math.floor(j/30)*60+j%30;
  const l=Math.fround(a[j]-u[j]),r=Math.fround(u[j]-v[j]);
  e[j]=l+r;ab[k]=Math.abs(l);ab[k+30]=Math.abs(r);
 }
 const err=dense(gelu(dw(e,p+'.error_refiner.0',w,h,1,2)),p+'.error_refiner.2');
 const gate=dense(gelu(dense(ab,p+'.gate_gen.0',60)),p+'.gate_gen.2',7);
 const scale=P[p+'.scale'];
 for(let i=0;i<size;i++){
  const g=sigmoid(gate[i]);
  for(let c=0;c<30;c++)a[30*i+c]+=err[30*i+c]*scale[c]*g;
 }return a
}
// Attend to an ordered, contiguous slice of rows.
const buf=F(324),inv=1/Math.sqrt(30);
function attend(q,i,k,v,l,r,out,j){
 let hi=-Infinity;
 for(let t=l;t<r;t++){const s=dot(q,i,k,t*30)*inv;buf[t-l]=s;if(s>hi)hi=s}
 let sum=0;
 for(let t=0;t<r-l;t++){let e=Math.exp(buf[t]-hi);sum+=e;buf[t]=e}
 for(let t=l;t<r;t++){
  const f=buf[t-l]/sum;
  for(let c=0;c<30;c++)out[j+c]+=v[t*30+c]*f;
 }
}
function cust(a,p){
 const pe=dw(a,p+'.pe',w,h);add(a,pe);
 const b=norm(a,p+'.norm1'),k=p+'.attn.',out=F(b.length);
 const query=dense(b,k+'to_q'),key=dense(b,k+'to_k'),val=dense(b,k+'to_v'),gate=dense(b,k+'gate_proj');
 for(let top=0;top<h;top+=80)for(let left=0;left<w;left+=80){
  const loc=new Int32Array(6400),real=new Uint8Array(6400),mu=F(3000);
  for(let t=0;t<6400;t++){
   const n=t>>6,x=left+n%10*8+(t&7),y=top+Math.floor(n/10)*8+((t>>3)&7);
   const j=(mirror(y,h)*w+mirror(x,w))*30;
   loc[t]=j;real[t]=+(x<w&&y<h);
   for(let c=0;c<30;c++)mu[n*30+c]+=b[j+c]/64;
  }
  const group=Array.from({length:100},()=>[]);
  for(let t=0;t<6400;t++){
   let win=0,best=-Infinity;
   for(let g=0;g<100;g++){const s=dot(b,loc[t],mu,g*30);if(s>best){best=s;win=g}}
   group[win].push(t);
  }
  const K=F(6400*30),V=F(6400*30);let offset=0;
  for(const ids of group){
   const end=offset+ids.length;
   for(let n=offset;n<end;n++){
    const j=loc[ids[n-offset]];
    for(let c=0;c<30;c++){K[n*30+c]=key[j+c];V[n*30+c]=val[j+c]}
   }
   for(let n=offset;n<end;n++){
    const t=ids[n-offset];if(!real[t])continue;
    const j=loc[t],start=n-(n%64)-32;
    attend(query,j,K,V,Math.max(start,offset),Math.min(start+128,end),out,j)
   }
   offset=end;
  }
 }
 for(let j=0;j<out.length;j++)out[j]*=sigmoid(gate[j]);
 return ffn(add(a,dense(out,k+'proj')),p)
}
function meda(a,p,ps){
 refine(a,p+'.lth');
 const b=norm(a,p+'.norm1'),k=p+'.attn.',data=dense(b,k+'qkv'),gate=gelu(dense(b,k+'gate'));
 const out=F(a.length),step=ps-2,N=ps*ps,div=F(size);
 const q=F(N*30),K=F(N*30),V=F(N*30),at=F(N*30),loc=new Int32Array(N);
 for(let y=0;y<h+step-ps;y+=step)for(let x=0;x<w+step-ps;x+=step){
  for(let n=0,j=0;n<N;n++){
   const t=(Math.min(y,h-ps)+Math.floor(n/ps))*w+Math.min(x,w-ps)+n%ps;
   loc[n]=t*30;div[t]++;
   let z=t*90;
   for(let c=0;c<30;c++,j++){q[j]=data[z+c];K[j]=data[z+c+30];V[j]=data[z+c+60]}
  }
  const pe=dw(q,k+'pe',ps,ps);at.fill(0);
  for(let n=0;n<N;n++){
   const j=n*30;attend(q,j,K,V,0,N,at,j);
   for(let c=0;c<30;c++)at[j+c]=(at[j+c]+pe[j+c])*gate[loc[n]+c];
  }
  const proj=dense(at,k+'proj');
  for(let n=0;n<N;n++)for(let c=0;c<30;c++)out[loc[n]+c]+=Math.fround(a[loc[n]+c]+proj[n*30+c]);
 }
 // Match the original patch_reverse divisions, also when the final patch is shifted.
 function halves(d){
  const z=F(d).fill(1);
  for(let u=step;u<d+step-ps;u+=step)for(let j=Math.min(u,d-ps);j<Math.min(u+2,d);j++)z[j]*=.5;
  return z
 }
 const dx=halves(w),dy=halves(h);
 for(let n=0;n<size;n++){
  const factor=dx[n%w]*dy[Math.floor(n/w)];
  for(let c=0;c<30;c++)out[n*30+c]*=factor;
 }
 return ffn(out,p)
}
const input=F(size*3);
for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let c=0;c<3;c++)input[(y*w+x)*3+c]=rgb[(mirror(y,H)*W+mirror(x,W))*3+c]/255;
const first=conv(input,'to_feat',w,h,3,30);
let a=first.slice();
for(let n=0;n<8;n++){
 const p='feats.'+n,skip=a.slice();
 a=cust(a,p+'.cust');a=meda(a,p+'.meda',[12,14,16,18][n%4]);
 a=add(conv(a,p+'.mid_conv',w,h,30,30),skip);
 progress(n+1);
}
a=conv(add(a,first),'upconv1',w,h,30,120,true);progress(9);
a=conv(a,'upconv2',w*2,h*2,30,120,true);progress(10);
const base=bilinear(input,w,h,3,w*4,h*4);
const sr=add(conv(a,'last_conv',w*4,h*4,30,3),base);
const bytesOut=new Uint8ClampedArray(48*W*H);
for(let y=0,j=0;y<4*H;y++)for(let x=0;x<12*W;x++){
 const v=sr[y*w*12+x];if(!Number.isFinite(v))throw Error('nonfinite');bytesOut[j++]=Math.fround(v*255);
}
return bytesOut
}

import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

let seed=209;
const rand=(n=1)=> (seed=seed*16807%2147483647)/2147483647*n;
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const pick=colors=>colors[Math.floor(rand(colors.length))];
const ink='#17132e', night='#312044', gold='#ffda95', sun='#fff3c9', pink='#ec8591';
const p=(d,fill=ink,opacity=1)=>'<path d="'+d+'" fill="'+fill+'" opacity="'+opacity+'"/>';
const line=(d,color=gold,w=1,opacity=1)=>'<path d="'+d+'" stroke="'+color+'" stroke-width="'+w+'" fill="none" stroke-linecap="round" opacity="'+opacity+'"/>';
const oval=(x,y,a,b,c,opacity=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+c+'" opacity="'+opacity+'"/>';
const dot=(x,y,r,c,o)=>oval(x,y,r,r,c,o);
const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
const group=(x,y,s,a,content)=>'<g transform="translate('+x+' '+y+') rotate('+a+') scale('+s+')">'+content+'</g>';
const grad=(id,colors,radial=false)=>'<'+(radial?'radialGradient':'linearGradient x2="0%" y2="100%"')+' id="'+id+'">'+colors.map((c,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+c.split(':')[0]+'" stop-opacity="'+(c.split(':')[1]||1)+'"/>').join('')+'</'+(radial?'radialGradient':'linearGradient')+'>';
const star=(x,y,r,c=sun)=>group(x,y,r,0,p('M0 -1Q.06 -.06 .72 0Q.06 .06 0 1Q-.06 .06 -.72 0Q-.06 -.06 0 -1',c));
const glow=(x,y,r)=>dot(x,y,r,'url(#aura)');
const sky=(x,y,r)=>rect(0,0,640,360,'url(#sky)')+glow(x,y,210)+many(126,()=>dot(rand(640),rand(y+10),.3+rand(1.3),sun,rand(.8)))+many(12,()=>star(rand(640),rand(y),2+rand(5)))+dot(x,y,r,sun)+glow(x,y,r*1.6);
const mountains=(base,colors)=>colors.map((color,j)=>{
  const h=base+19*j;
  return p('M0 360V'+h+many(161,i=>' L'+i*4+' '+(h+14*Math.cos(i/9+j*2)+24*Math.sin(i/23+j*2.4)+rand(6)))+'V360Z',color);
}).join('');
const water=(h,x)=>rect(0,h,640,360-h,'url(#lake)')+many(340,()=>{
  const y=rand(360-h),z=rand(640),lit=Math.abs(z-x)<(30+y*.48)*rand();
  return oval(z,h+y,2+rand(18),.25+rand(1.4),lit?sun:pick([night,'#fff4f2',pink]),lit?.85:rand(.35));
})+many(45,()=>oval(x+rand(60)-30,h+rand(360-h),rand(17),1,sun,.7));
const bird=(x,y,s)=>group(x,y,s,0,p('M-21 -6Q-5 -6 0 1Q6 -9 22 -10Q9 -6 1 6Q-4 1 -21 -6',night));
const leaf=(x,y,l,a,color)=>group(x,y,l,a,p('M0 0Q-8 -9 0 -24Q9 -10 0 0',color)+line('M0 0V-16',gold,.5,.25));
const flower=(x,y,r,color)=>group(x,y,r,rand(90),many(6,i=>group(0,0,1,i*60,oval(0,-5,4,6,color)))+dot(0,0,3,gold)+dot(0,0,1.6,'#a4454b'));
function branch(x,y,a,len,colors,petals=false){
  return group(x,y,len,a,line('M0 0Q-24 -82 0 -168',colors[0],2.6)+many(13,i=>{
    const t=i/13;
    return leaf(-48*t*(1-t),-161*t,1+rand(.7), (i%2?1:-1)*(30+rand(50)),pick(colors));
  })+(petals?many(4,()=>flower(rand(44)-30,-60-rand(110),.5+rand(.65),pick([pink,'#ffd1a6','#be4c77']))):''));
}
const plants=(n,base,colors,petals=true)=>many(n,()=>branch(rand(720)-40,base+rand(28),rand(80)-40,.14+rand(.45),colors,petals));
const sparks=(n,h)=>many(n,()=>{const x=rand(640),y=rand(h);return glow(x,y,9)+dot(x,y,1.7,gold,.9)});
const teal=['#0c1e35','#1c4251','#306369','#44817c'];
const violet=[ink,'#43254c','#562e57','#803458'];
const sea=['#b3eee8','#3ab8bf','#16698b'];
const garden=['#144940','#2c7861','#64a570','#9cb762'];
const daylight=(x,y,r)=>rect(0,0,640,360,'url(#sky)')+glow(x,y,192)+dot(x,y,r,'#fffbe1');
const cloud=(x,y,s)=>group(x,y,s,0,p('M-150 0Q-125 -7 -75 -8Q-61 -25 -38 -18C-26 -52 24 -54 40 -23Q62 -29 82 -9Q101 -9 145 0Z','#fffbe4',.66));
async function draw(name,colors,content,lake=sea,table=['#d98c56','#813b36'],folder='love'){
  await mkdir('public/'+folder, {recursive:true});
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 640 360"><defs>'+
   grad('sky',colors)+grad('lake',lake)+grad('aura',['#ffe39a:.62','#ffb862:.26','#ffbb81:0'],true)+grad('shade',['#13132c:0','#100921:.78'])+
   grad('rose',['#ff636d','#c52350','#781e44'])+grad('paper',['#ffedc2','#ea996c'])+grad('cliff',table)+'</defs>'+content+'</svg>';
  const {data,info}=await sharp(Buffer.from(svg)).resize(640).removeAlpha().raw().toBuffer({resolveWithObject:true});
  // Fine paper texture.
  for(let i=0;i<data.length;i+=3){
    const grain=(rand()+rand()-1)*12;
    for(let j=i;j<i+3;j++)data[j]=Math.max(0,Math.min(255,data[j]+grain));
  }
  await sharp(data,{raw:info}).webp({quality:80}).toFile('public/'+folder+'/'+name+'.webp');
}

export { many, rand, pick, ink, night, gold, sun, pink, p, line, oval, rect, dot, group, star, glow, sky, mountains, water, bird, branch, plants, sparks, teal, violet, garden, sea, daylight, cloud, draw };

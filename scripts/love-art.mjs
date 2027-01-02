// Original vector scenes for Love Tarot. Run with node scripts/love-art.mjs from publication.
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
await mkdir('public/love', {recursive:true});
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
async function draw(name,colors,content,lake=sea,table=['#d98c56','#813b36']){
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 640 360"><defs>'+
   grad('sky',colors)+grad('lake',lake)+grad('aura',['#ffe39a:.62','#ffb862:.26','#ffbb81:0'],true)+grad('shade',['#13132c:0','#100921:.78'])+
   grad('rose',['#ff636d','#c52350','#781e44'])+grad('paper',['#ffedc2','#ea996c'])+grad('cliff',table)+'</defs>'+content+'</svg>';
  const {data,info}=await sharp(Buffer.from(svg)).resize(640).removeAlpha().raw().toBuffer({resolveWithObject:true});
  // Fine paper texture.
  for(let i=0;i<data.length;i+=3){
    const grain=(rand()+rand()-1)*12;
    for(let j=i;j<i+3;j++)data[j]=Math.max(0,Math.min(255,data[j]+grain));
  }
  await sharp(data,{raw:info}).webp({quality:80}).toFile('public/love/'+name+'.webp');
}

// Lamplit window, a reader looking out over the rooftops.
await draw('thoughts',['#4764b0','#97c3f9','#e1eaff','#ffccbb'],
  sky(244,106,43)+mountains(220,['#838ec5','#5263a3'])+
  many(38,()=>{const x=rand(640),y=211+rand(82);return group(x,y,1,0,p('M-23 0L0 -28L23 0V150H-23Z',pick([night,'#362749','#473764']))+many(8,i=>rect((i%3)*12-14,4+13*Math.floor(i/3),5,8,rand()>.55?gold:ink)))})+
  rect(0,293,640,67,'url(#cliff)')+rect(0,290,640,5,gold)+rect(102,0,15,293,ink)+rect(353,0,11,293,ink)+rect(0,29,640,9,ink)+
  p('M0 0H155Q143 165 55 248L92 360H0ZM640 0H501Q520 150 571 241L525 360H640Z','#5164a3')+
  many(5,i=>line('M'+(4+i*28)+' 0q-6 134 -74 235M'+(514+i*29)+' 0q9 137 80 242','#383e79',12,.45))+
  line('M151 0Q135 149 52 244M504 0Q516 140 573 240','#f9cc96',5)+
  p('M326 360C347 330 340 273 365 236L409 191Q414 182 410 163L390 163Q382 162 382 153L378 149L380 144L369 141L383 120Q372 65 429 59C509 48 490 141 504 170C514 197 560 208 548 268L594 360Z',ink)+
  p('M389 109Q420 48 471 81Q423 31 389 83Z','#492345')+
  line('M386 116Q380 70 425 61M409 192Q344 239 345 299M411 83Q399 112 377 119M426 93C398 152 455 193 407 241','#f5a16f',3)+
  many(12,i=>line('M'+(429+i*3)+' 79c-36 90 75 119 17 206','#c56d71',1.5,.18))+
  branch(18,322,26,1.12,teal,true)+branch(620,360,-24,.97,violet)+sparks(15,260),sea,['#727fb3','#36316c']);

// Two sailboats on a clear day.
function sail(x,y,s){
  return group(x,y,s,0,p('M-51 0H48L34 13H-31Z',ink)+line('M3 -120V0',night,3)+p('M-1 -115L-44 -9H-1Z',sun)+p('M8 -95Q52 -40 38 -9H8Z','url(#paper)')+
   line('M-33 -13L-7 -85L-5 -12Z','#e89c67',2)+p('M2 -121L-23 -118L2 -110Z','#c5405b')+many(15,()=>oval(rand(38)-19,15+rand(38),rand(20),2,night,.36)));
}
await draw('partners',['#2d9ecc','#9de8ef','#ffefc8','#ffe2a0'],
  daylight(312,134,55)+cloud(72,64,.96)+cloud(543,122,.89)+cloud(137,150,.56)+
  mountains(200,['#79bec8','#378c9d'])+water(211,300)+
  sail(217,249,1.19)+sail(411,231,.83)+bird(394,94,.88)+bird(448,72,.55)+bird(481,94,.35)+
  p('M0 196L52 228L92 234L127 263L0 272ZM640 169L552 232L498 242L640 254Z','#20747b')+
  p('M0 254L118 311L229 360H0ZM640 266L522 310L422 360H640Z','#104866')+
  branch(30,360,28,.96,garden,true)+branch(612,356,-38,.71,garden,true));

// Rose arch opening onto a winding path.
await draw('single',['#54bcb4','#b0efd4','#fff3bc','#ffc999'],
  daylight(325,157,36)+cloud(189,126,.65)+mountains(213,['#88b583','#59956f','#397666'])+
  p('M0 280Q200 190 360 251Q479 209 640 232V360H0Z','#95bf68')+
  p('M355 239Q116 247 346 286Q468 305 220 360H449Q556 298 352 276Q165 258 355 239','url(#paper)')+
  line('M123 354V207C123 -34 517 -34 517 207V354','#255544',36)+
  line('M148 354V207C148 -5 492 -5 492 207V354',gold,4)+
  many(87,i=>{const a=i*Math.PI/86;return branch(320+202*Math.cos(a),204-181*Math.sin(a),90-a*57,.1+rand(.53),garden,true)})+
  many(32,i=>branch(i%2?119:525,350-rand(144),rand(174)-87,rand(.76),garden,true))+
  plants(37,355,garden)+branch(38,385,4,1.42,garden,true)+branch(603,395,2,1.61,garden,true)+sparks(32,345));

// Porcelain heart repaired with gold.
const heart='M0 111C-35 80 -128 24 -128 -38C-128 -116 -41 -123 0 -66C41 -123 128 -116 128 -38C128 24 35 80 0 111Z';
await draw('repair',['#ed7691','#ffc4c4','#ffe1ca'],sky(320,176,0)+
  many(3,i=>'<circle cx="320" cy="179" r="'+(127+i*13)+'" stroke="#fff7d2" stroke-width="2" opacity=".78" fill="none"/>')+
  many(12,i=>group(320,179,1,i*30,star(0,-154,8)))+
  branch(228,304,-51,1.14,teal,true)+branch(401,302,53,1.28,teal,true)+branch(255,329,-23,1.43,teal)+branch(394,316,26,1.3,teal)+
  group(320,169,1,0,p(heart,'url(#rose)')+line(heart,gold,3)+
    line('M0 -66L-17 -32L9 -14L-8 11L19 41L-2 71L0 111',gold,7)+line('M-8 11L-39 17L-47 45M9 -14L34 -28L42 -66L73 -102',gold,3)+
    line('M-113 -43Q-110 -93 -63 -88','#fff3c1',5)+star(15,40,20)+star(-41,17,9))+
  plants(22,384,violet)+sparks(37,360));

// Two cups under a string of lanterns.
function cup(x,y,s,color){
  return group(x,y,s,0,oval(0,49,93,21,night,.65)+oval(0,43,86,17,'#fac397')+
    line('M50 -14C112 -42 88 26 50 23',gold,13)+p('M-65 -27Q-63 49 0 48Q63 49 65 -27Z',color)+
    oval(0,-27,65,16,sun)+oval(0,-26,59,12,'#703242')+oval(0,-24,49,8,'#a54f39')+
    line('M-61 -9Q0 14 61 -9',gold,2)+star(0,19,14)+
    line('M1 -48C29 -80 -26 -79 -2 -121M18 -54Q37 -66 21 -87',sun,3,.53));
}
await draw('dating',['#9e363b','#f47b4e','#ffce84','#ffda95'],sky(337,140,34)+mountains(179,['#bd5945','#8c393e'])+
  many(92,()=>dot(rand(640),142+rand(122),rand(7),pick([gold,pink,'#ffb165']),rand(.6)))+
  line('M0 18Q277 104 640 3',ink,3)+many(10,i=>{const x=i*70+10,y=28+Math.sin(i/9*Math.PI)*40;return glow(x,y,38)+dot(x,y,6,sun)})+
  rect(0,229,640,131,'url(#cliff)')+many(16,()=>line('M0 '+(235+rand(125))+'h640','#ffbf74',1,.46))+
  cup(217,242,1.12,'#af2247')+cup(421,229,.96,'#11686a')+
  branch(5,239,21,1.2,teal,true)+branch(624,262,-12,1.1,violet,true)+
  many(9,()=>oval(125+rand(394),300+rand(62),rand(12),rand(5),pink,.85)));

// A photograph and dried flowers by candlelight.
const candle=(x,y,s)=>group(x,y,s,0,oval(0,96,59,16,night)+rect(-33,0,66,93,'url(#paper)')+
  oval(0,93,33,8,'#ec9762')+oval(0,0,33,8,sun)+line('M0 0V-12',ink,3)+glow(0,-25,101)+p('M0 -8Q-19 -22 5 -52Q3 -39 10 -24Q14 -8 0 -8',sun));
await draw('feelings',['#8966c2','#d8b5f9','#fadaef'],sky(257,104,34)+
  p('M0 130Q177 60 302 150T640 87V236H0Z','#ab87d2')+
  p('M0 160Q148 124 349 183T640 131V236H0Z','#7957a8')+
  many(70,()=>dot(rand(640),135+rand(96),rand(8),pick([sun,pink,'#ebdffa']),rand(.55)))+
  rect(0,229,640,131,'url(#cliff)')+candle(129,194,1.09)+candle(59,244,.76)+
  group(300,190,1,-11,rect(-101,-115,202,237,'#9c554f')+rect(-101,-118,202,237,'#ffddb0')+rect(-89,-105,178,182,'url(#lake)')+
    dot(-34,-51,34,gold)+p('M-89 -28L-39 12L27 -39L89 -10V77H-89Z','#814978')+
    p('M-89 31Q-39 -2 89 36V77H-89Z',night)+
    dot(-23,-4,14,ink)+dot(8,-8,15,ink)+p('M-52 73Q-53 10 -23 6Q-10 4 0 22Q26 -16 45 35L53 75Z',ink)+
    group(0,99,.09,0,p(heart,'#b23c55')))+branch(537,348,-12,1.67,teal,true)+branch(571,322,24,1.03,violet,true)+sparks(27,290),['#f88085','#fbc182','#87628c'],['#9071bb','#543976']);

// A wax-sealed letter under a shooting star.
await draw('contact',['#116269','#26988d','#82d9bf'],sky(451,80,26)+
 many(3,i=>line('M-15 '+(268+i*19)+'C139 135 289 437 658 '+(162+i*30),sun,1.5,.46))+
 line('M27 216Q80 -39 208 130Q244 192 196 183Q129 174 251 100',sun,2.8,.9)+
 star(251,100,11)+line('M252 100L395 0',sun,1.6,.65)+
 group(324,201,1,-11,rect(-134,-79,268,164,'url(#paper)')+
 p('M-134 83L-13 -9L134 83','#ffd39e')+line('M-134 83L-13 -9L134 83','#b76953',2)+
 p('M-134 -79L0 31L134 -79Z','#cf775e')+p('M-134 -79L0 21L134 -79Z','#fff0cb')+
 dot(0,16,26,'#852943')+dot(1,12,24,'#da4562')+dot(1,12,18,'#ac2f50')+group(1,11,.102,0,p(heart,gold)))+
 branch(68,386,11,1.22,teal,true)+branch(531,400,18,1.17,teal,true)+sparks(20,360));

// Sunrise and a trail winding out of the valley.
await draw('breakup',['#ef994d','#ffcb62','#ffeaaf','#ffefcf'],daylight(351,149,67)+cloud(51,70,1.25)+cloud(612,105,.89)+
 mountains(171,['#e99049','#d36d44','#a6443c'])+water(217,354)+
 p('M0 156Q112 213 169 204T302 269Q445 292 640 171V360H0Z','#834044')+
 p('M326 269Q507 260 345 312Q255 338 343 360H217Q180 330 332 302Q477 269 326 269','url(#paper)')+
 bird(312,84,.79)+bird(269,101,.57)+bird(420,67,.5)+bird(455,42,.33)+
 group(310,253,1,0,dot(0,-55,7,ink)+p('M-6 -54L-13 -29L-6 -30L-9 -17Q-9 -6 -1 18H4L0 -12L13 17H17L10 -10L8 -35L14 -25L13 -41L4 -51Z',ink)+p('M6 -51Q-30 -47 -49 -28L-43 -27Q-29 -37 -7 -39Z','#aa2548'))+
 many(38,i=>branch(i%2?rand(197):425+rand(232),368+rand(27),rand(70)-35,rand(.63),violet,true))+
 sparks(28,356),['#ffd780','#e88953','#c2534b']);

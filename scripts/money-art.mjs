// Original still lifes. Deterministic local SVG layers rendered by sharp.
import {many,rand,pick,ink,night,gold,sun,pink,p,line,oval,rect,dot,group,star,glow,sky,mountains,water,bird,branch,plants,teal,garden,sea,daylight,cloud,draw} from './scene-art.mjs';
const art=(key,colors,scene,table)=>draw(key,colors,scene,sea,table,'money');
const cream='#fff4d4', red='#d34749', wine='#87314a', blue='#235473', jade='#147c78', shadow='#492343';
const box=(x,y,w,h,r,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>';
const shade=(x,y,w,h)=>oval(x,y,w,h,shadow,.42);
const table=(y)=>rect(0,y,640,360-y,'url(#cliff)')+line('M0 '+y+'H640',sun,4)+many(46,()=>oval(rand(640),y+rand(360-y),rand(115),1,pick([sun,shadow]),.16));
const sparkles=(n=11)=>many(n,()=>star(20+rand(600),28+rand(266),3+rand(11)));
const corner=(x,y,a,s=1)=>group(x,y,s,a,branch(0,0,-16,1.16,teal)+branch(4,0,22,1.34,garden,true)+branch(25,0,48,1,teal));
const cafe=(x,y,s,color)=>group(x,y,s,0,shade(6,5,66,11)+oval(0,0,64,9,cream)+line('M32 -50Q76 -62 57 -30Q49 -18 27 -19',cream,9)+p('M-46 -55Q-40 6 0 2Q41 5 46 -55Z',color)+p('M-46 -55Q-40 6 8 2Q-17 -7 -22 -55',shadow,.25)+oval(0,-55,46,9,cream)+oval(0,-54,40,6,'#7d422c')+line('M-6 -67C14 -81 -26 -95 0 -113M10 -70Q20 -81 11 -91',cream,3,.76)+star(6,-30,11));
const clock=(x,y,s)=>group(x,y,s,0,dot(0,0,67,wine)+dot(0,0,61,gold)+dot(0,0,56,cream)+many(12,i=>group(0,0,1,i*30,line('M0 -49V-42',wine,3)))+line('M-24 -15L0 0V-34',ink,6)+dot(0,0,5,red));
const awning=(colors)=>many(13,i=>group(i*54-25,0,1,0,p('M0 0H55V35Q27 72 0 35Z',colors[i%2])+line('M2 35Q26 65 53 35',gold,2)));
const bag=(x,y,s,a,c,d)=>group(x,y,s,a,line('M-38 -119Q-45 -237 18 -139',wine,7)+p('M-68 -135H53L80 0H-83Z',d)+p('M-45 -135H53L80 0H-64Z',c)+p('M-84 0L-58 -34L-64 0Z',ink,.25)+line('M-24 -120Q-19 -229 35 -122',cream,6)+dot(-24,-120,4,wine)+dot(35,-122,4,wine)+star(7,-64,34)+star(34,-83,9));
await art('impulse',['#ffae82','#ffcf8c','#af6566'],
 daylight(417,140,92)+rect(0,0,89,270,wine)+rect(545,0,95,270,wine)+many(4,i=>rect(85+i*154,0,8,270,'#b76147'))+
 p('M100 228L300 0H370L166 228ZM285 218L493 0H518L324 218',cream,.26)+awning([red,cream])+table(247)+shade(319,293,244,19)+
 clock(480,136,.91)+bag(426,277,.8,10,jade,blue)+bag(203,281,.88,-10,'#f6ac39','#b74b33')+bag(312,310,1.25,2,'url(#rose)',wine)+
 corner(-11,342,14)+corner(645,361,-58)+sparkles());
const cushion=(x,y,s,a,c)=>group(x,y,s,a,p('M-60 -53Q0 -39 58 -54Q45 0 62 54Q-9 42 -60 53Q-49 -9 -60 -53',c)+star(0,0,27)+line('M-47 -42Q-2 -29 45 -42',sun,2));
await art('mood',['#565695','#f0919b','#ffcc80'],
 sky(418,83,41)+mountains(161,['#b86e8a','#724778',blue])+rect(90,0,12,244,night)+rect(516,0,12,244,night)+rect(0,118,640,8,night)+
 p('M0 0H124Q98 74 52 154L85 315H0ZM640 0H530Q546 97 601 144L546 297H640','#c66866')+
 glow(140,131,116)+line('M140 0V73',ink,4)+p('M103 70H177L198 132H82Z',gold)+oval(140,132,58,8,sun)+
 box(128,152,391,178,49,wine)+box(135,146,375,138,43,'url(#rose)')+
 cushion(219,212,1,-16,'#f6ae51')+cushion(411,211,.97,14,jade)+box(68,210,102,120,36,'#bc4051')+box(467,210,102,120,36,'#bc4051')+
 box(153,252,331,59,25,'#fa8982')+p('M319 233Q369 219 410 247L481 333H318Z','#624678')+many(5,i=>line('M'+(330+i*15)+' 244l'+(7+i*11)+' 75',pink,4))+
 oval(298,367,220,68,'url(#cliff)')+cafe(276,322,1.2,jade)+corner(653,358,-44,1.3)+corner(-14,357,19)+sparkles(7));
const coin=(x,y,s,a=0)=>group(x,y,s,a,dot(0,2,21,'#b2612f')+dot(0,0,20,'#ffcd46')+dot(0,0,16,'#ed8d21')+dot(0,0,13,'#ffd858')+star(0,0,10,cream));
const sail=(x,y,s)=>group(x,y,s,0,p('M-42 -6H44L28 6H-26Z',night)+p('M-38 -11L5 -76V-11ZM10 -61L35 -11H10',cream));
await art('saving',['#4eb9df','#ffe5aa','#ffba8a'],
 daylight(168,84,49)+cloud(412,72,.63)+mountains(134,['#7fa5ac','#3a8684'])+water(158,168)+sail(142,206,.85)+sail(486,193,.46)+
 bird(235,66,.65)+bird(204,38,.43)+table(261)+shade(342,306,135,16)+
 group(343,202,1,0,box(-78,42,33,60,12,'#ba5261')+box(36,40,34,61,12,'#c85b5e')+
 line('M86 -6C154 -62 142 32 115 1Q109 -20 155 -17','#df6473',8)+oval(0,0,111,86,'#e66979')+oval(-4,-8,107,76,'#ff9a91')+
 p('M-73 -51L-65 -97Q-29 -88 -27 -58Z','#ff8481')+p('M-66 -60L-61 -85L-39 -65Z',wine)+oval(-95,13,35,28,'#e46071')+oval(-102,8,31,26,'#ffb2a1')+dot(-114,8,4,wine)+dot(-96,8,4,wine)+dot(-59,-14,6,night)+oval(-48,3,13,7,'#ff6c71')+
 line('M-4 -75H43',wine,7)+star(46,-17,18)+star(62,7,8))+coin(362,85,1.35,-13)+
 many(5,i=>group(175,306-i*7,1,0,oval(0,0,28,8,'#b96826')+oval(0,-4,28,8,'#ffcf5b')))+corner(622,349,-38)+corner(0,351,6)+sparkles());
const glass=(x,y,s)=>group(x,y,s,0,oval(0,0,25,5,cream)+line('M0 0V-43',cream,4)+p('M-25 -89H25Q34 -39 0 -38Q-32 -39 -25 -89',cream,.77)+p('M-21 -74H21Q23 -43 0 -43Q-24 -47 -21 -74',wine)+line('M-16 -80L-14 -61',cream,3));
const plate=(x,y,s)=>group(x,y,s,0,shade(4,7,104,35)+oval(0,0,106,36,cream)+oval(0,0,85,29,jade)+oval(0,0,80,26,cream)+many(29,()=>oval(rand(100)-50,rand(21)-14,13,8,pick([...garden,red,gold]))));
await art('friends',['#665aab','#ff966f','#ffdf93'],
 sky(291,134,47)+mountains(168,['#8e5978',blue])+water(191,291)+
 line('M0 5Q320 139 640 5',night,4)+many(12,i=>{const x=30+i*53,y=9+x*(640-x)*.00066;return glow(x,y,36)+dot(x,y,7,sun)})+
 corner(0,238,21)+corner(640,229,-27)+oval(320,357,367,153,'url(#cliff)')+p('M290 204H353L442 360H208Z',cream,.75)+
 plate(151,305,.9)+plate(483,309,.93)+glass(164,244,.93)+glass(466,242,.96)+glass(392,346,.8)+
 shade(315,272,49,10)+branch(315,227,-30,.54,garden,true)+branch(311,227,21,.61,teal,true)+p('M289 195H339C332 229 367 254 328 273H298C262 248 297 225 289 195',jade)+star(313,241,14)+
 group(248,285,1,11,rect(0,0,67,81,cream)+many(5,i=>rect(10,10+10*i,44-i*3,3,'#b27764')))+sparkles(5),['#e87951','#883346']);
const ring=(x,y,r,c,w)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+c+'" stroke-width="'+w+'" fill="none"/>';
await art('subscriptions',['#81c9bd','#ffefb1','#ffc160'],
 daylight(405,116,87)+cloud(135,114,.64)+cloud(559,59,.54)+mountains(187,['#93b888',jade])+plants(25,257,garden)+table(246)+
 shade(342,295,198,17)+group(203,93,1,0,p('M44 9H206L253 189H0Z',blue)+rect(0,26,204,172,'#a9664e')+box(0,0,204,191,9,cream)+box(0,0,204,50,8,red)+
 many(6,i=>line('M'+(21+i*32)+' -11v28',night,9))+many(20,i=>box(15+i%5*36,64+Math.floor(i/5)*30,24,21,4,'#e3c79d'))+
 ring(100,105,20,red,4)+star(100,105,10,red))+
 group(441,202,1,12,box(-52,-109,108,215,17,ink)+box(-45,-101,94,199,12,'url(#lake)')+box(-16,-98,36,7,3,ink)+
 ring(0,-24,29,cream,5)+p('M-7 -40L15 -24L-7 -9Z',cream)+many(3,i=>box(-32,27+i*14,65-i*7,5,2,cream)))+
 cafe(142,288,1.1,blue)+corner(0,372,19)+corner(651,369,-36)+sparkles(9));
const town=many(15,i=>{
 const y=76+rand(94);
 return group(i*46-14,y,1,0,rect(0,0,48,189,pick(['#bc604a','#d68253','#ecad67',blue]))+rect(0,-4,49,9,cream)+many(8,j=>rect(8+j%2*20,12+Math.floor(j/2)*28,11,17,pick([night,sun,blue]))))
});
const cup=group(391,203,1,5,shade(-2,95,63,9)+p('M-55 -100H55L40 93H-40Z',cream)+p('M-52 -67H51L44 46H-44Z',jade)+oval(0,-14,28,34,'#19444c')+p('M-15 -4Q-21 -24 0 -38Q16 -48 17 -24Q20 2 -2 9Q-16 15 -15 -4',gold)+line('M-10 6C9 -6 -10 -20 9 -38',jade,3)+box(-64,-107,128,18,6,night)+box(-56,-122,111,23,7,night)+line('M-18 -133C18 -168 -30 -171 -1 -198M15 -136Q30 -155 17 -171',cream,5,.76));
await art('everyday',['#ff9276','#ffdc82','#e37a53'], daylight(215,86,55)+town+rect(0,0,48,250,night)+rect(571,0,69,250,night)+awning([jade,cream])+table(235)+
 group(241,185,1,-5,p('M-91 -108H63L90 90H-99Z','#cd6e37')+p('M-73 -89H63L90 90H-76Z','url(#paper)')+
 p('M-88 -111L-64 -103L-32 -118L0 -106L57 -116L69 -72H-89Z',gold)+line('M-80 -68H66',wine,3)+
 many(5,i=>line('M-42 '+(-20+i*12)+'h72','#ae503c',4,.45)))+
 cup+group(216,295,1,-3,oval(0,7,121,21,cream)+p('M-93 2Q-73 -91 3 -73Q73 -83 95 2Q49 -27 1 -13Q-46 -26 -93 2','#ba572e')+
 many(7,i=>group((i-3)*23,-41+3*(i-3)**2,1-Math.abs(i-3)*.11,(i-3)*14,oval(0,0,21,36,'#ea892b')+oval(-5,-6,10,25,'#ffd069'))))+
 corner(639,343,-21)+sparkles(6));
function gift(x,y,s,a,c,d){
 return group(x,y,s,a,shade(5,3,96,12)+rect(-81,-136,162,136,c)+p('M-81 -127H81V-79L-81 -35Z',shadow,.21)+box(-90,-142,180,39,3,c)+line('M-80 -102H80',shadow,4,.39)+
 rect(-14,-142,28,142,d)+line('M-8 -139V-1',cream,3,.57)+
 p('M0 -142C-127 -141 -61 -240 0 -151C62 -237 131 -148 0 -142',d)+p('M-9 -151Q-67 -199 -52 -164Q-48 -153 -9 -151 M10 -151Q71 -199 52 -164Q48 -153 10 -151',wine,.69)+
 box(-14,-167,29,26,7,d)+line('M4 -152Q40 -143 54 -92',gold,2)+group(55,-94,1,20,rect(-17,0,34,45,cream)+star(0,23,14,wine)));
}
await art('gifts',['#f48188','#ffbb86','#ffdfa0'],
 sky(300,175,116)+cloud(558,159,.75)+cloud(67,118,.7)+plants(36,264,garden)+table(250)+
 gift(164,289,.82,-9,blue,gold)+gift(465,278,.92,7,'#ffbb46',red)+gift(305,312,1.28,0,'url(#rose)',gold)+
 corner(-19,376,16)+corner(658,364,-35)+many(46,()=>group(rand(640),rand(351),1,rand(180),rect(0,0,5,11,pick([gold,cream,jade,pink]))))+sparkles());
const lens=group(329,202,1,0,dot(0,7,94,ink)+dot(0,0,93,cream)+dot(0,0,88,night)+ring(0,0,79,gold,2)+dot(0,0,69,ink)+ring(0,0,65,blue,4)+dot(0,0,57,'url(#lake)')+dot(0,0,44,blue)+dot(0,0,32,night)+dot(0,0,23,ink)+dot(-19,-21,15,cream,.8)+star(32,28,10)+many(34,i=>group(0,0,1,i*360/34,line('M0 -70V-74',gold,2))));
await art('purchase',['#347caa','#92d8d2','#ffc778'],
 daylight(429,87,62)+cloud(105,85,.79)+cloud(497,134,.82)+mountains(141,['#658faf','#3d7d89',blue])+water(214,425)+bird(211,66,.94)+bird(160,48,.61)+
 table(265)+shade(318,296,200,15)+line('M448 191C630 179 567 348 419 325Q344 316 351 264',wine,17)+
 group(310,206,1,0,box(-151,-116,52,26,5,ink)+box(106,-110,39,18,4,ink)+box(-171,-97,342,166,11,night)+
 box(-171,-102,342,41,7,cream)+rect(-170,53,340,13,gold)+box(-162,-61,67,112,9,'#75433d')+box(112,-87,37,15,4,blue)+
 p('M-53 -80L-28 -133H63L86 -80',cream)+box(-18,-126,71,25,6,night)+box(-10,-122,55,16,3,blue)+
 many(9,i=>line('M-152 '+(-51+i*11)+'h44',ink,2,.52))+dot(-100,-82,10,red))+lens+
 corner(4,367,12)+corner(641,350,-33)+sparkles(7));

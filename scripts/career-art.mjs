// Offline artwork for the eight Career Tarot topics. Run from publication.
import { many, rand, pick, ink, night, gold, sun, pink, p, line, oval, rect, dot, group, star, glow, sky, mountains, water, bird, branch, sparks, teal, violet, garden, sea, daylight, cloud, draw } from './scene-art.mjs';
const scene=(key,colors,art,wood)=>draw(key,colors,art,sea,wood,'career');
const navy='#203450',cedar='#733a3d', white='#fff9e6';
const desk=y=>rect(0,y,640,360-y,'url(#cliff)')+line('M0 '+y+'H640',gold,4)+many(25,()=>oval(rand(640),y+rand(360-y),rand(105),1,sun,.22));
const city=(base,h,tints)=>many(22,i=>{
 const x=i*32-9,y=base-rand(h),c=pick(tints);
 return group(x,y,1,0,rect(0,0,37,310,c)+rect(4,-6,21,6,c)+rect(0,0,5,310,ink,.25)+
  many(20,j=>rect(9+j%3*9,9+Math.floor(j/3)*14,4,7,rand()>.56?gold:'#9bc9e0')));
});
const pot=(x,y,s)=>group(x,y,s,0,branch(-2,-48,-32,.78,garden)+branch(3,-32,26,.91,garden)+branch(1,-40,3,1.05,teal)+
 p('M-42 -58H42L31 0H-30Z','#d76746')+rect(-46,-66,92,14,'#ffac74')+p('M-42 -51H42L-32 -21Z',cedar,.36)+star(0,-28,12));
const page=(x,y,s,a)=>group(x,y,s,a,rect(4,-4,175,216,navy)+rect(0,-8,175,216,white)+dot(43,34,23,'#85b6c2')+dot(43,28,9,navy)+p('M25 48Q43 25 61 48Q43 66 25 48',navy)+rect(77,23,76,7,navy)+rect(77,39,45,4,'#cb7150')+many(8,i=>rect(20,76+i*14,i%4===3?83:133,i%4===0?6:4,i%4===0?'#40879a':'#a3b0bd')));
const lamp=(x,y,s)=>group(x,y,s,0,line('M0 0V-202Q0 -244 -70 -235',navy,10)+p('M-109 -169L-95 -230H-43L-20 -169Z',cedar)+oval(-65,-169,46,7,gold)+glow(-65,-158,107)+oval(0,0,47,8,navy));
const rays=(x,y)=>many(24,i=>group(x,y,1,i*15,p('M0 0L-32 -540H32Z',sun,.18)));

// A ribbon of morning skyline behind an open application envelope.
await scene('search',['#376abb','#a9d9ef','#ffdb9b'],daylight(464,103,54)+cloud(158,64,1)+city(227,91,['#8098b9','#6597b7'])+
 city(284,126,['#3c6388','#314875'])+desk(291)+pot(75,336,.82)+
 group(329,193,1,7,p('M-142 -23L0 -131L142 -23V137H-142Z','#c16c45')+page(-97,-140,1,-5)+
 p('M-142 -23L0 63L142 -23V137H-142Z','#f8a455')+p('M-142 137L0 31L142 137Z','#ffd783')+line('M-142 136L0 31L142 136',white,3))+
 group(390,156,1,-9,dot(0,0,64,navy)+dot(0,0,56,'#a8eaf0',.83)+line('M-38 -15Q-30 -37 -6 -40',white,6)+line('M42 42L118 118',navy,18)+line('M69 69L112 112','#ab443e',24))+sparks(12,165));
// Two empty chairs with a notebook between them.
function chair(x,flip,c){
 return '<g transform="translate('+x+' 243) scale('+flip+' 1)">'+line('M-55 2L-72 88M41 3L50 88',cedar,10)+
 p('M-73 12L-105 -95Q-118 -145 -75 -141Q-47 -139 -43 -98L-33 -20L50 -20Q78 -11 58 12Z',c)+
 line('M-93 -118L-60 -8H53',gold,4,.62)+line('M-56 -16L-44 -51H30V-15',cedar,9)+
 dot(-62,-84,5,gold)+'</g>';
}
await scene('interview',['#e78367','#ffd0a4','#ffebbd'],daylight(320,78,41)+
 rect(111,0,421,221,'#ffe4bf')+rect(126,0,390,205,'#aad7d4')+cloud(405,65,1)+
 p('M126 194Q239 74 315 140Q433 55 516 99V205H126Z','#699d8d')+
 many(3,i=>rect(215+i*98,0,9,210,white))+rect(120,87,400,8,white)+rect(95,203,449,15,cedar)+
 desk(277)+oval(315,330,291,29,'#b24f47')+oval(315,325,245,19,'#ed9665')+
 pot(50,297,1.33)+pot(602,293,1.22)+chair(169,1,'#265263')+chair(471,-1,'#265263')+
 rect(313,193,13,120,cedar)+oval(319,312,47,7,cedar)+oval(320,195,101,13,cedar)+oval(320,187,102,13,gold)+
 page(324,175,.19,72)+rect(350,163,27,25,white)+oval(363,163,14,4,cedar)+
 line('M320 0V42',cedar,4)+p('M280 64Q320 5 360 64Z',cedar)+dot(320,65,10,sun)+glow(320,62,64));
// The ascent to a glowing star.
await scene('promotion',['#f0a135','#ffdb75','#ffedd0'],daylight(407,70,45)+rays(407,70)+cloud(67,84,1.24)+cloud(572,59,.62)+
 city(320,161,['#cd7846','#eda755','#b7644b'])+city(389,147,['#683956','#925062'])+
 many(8,i=>group(133+i*33,316-i*27,1,0,p('M0 0H97V241H0Z','#985148')+p('M97 0L131 -14V228L97 242Z','#622f45')+p('M0 0L34 -14H131L97 0Z',sun)+rect(0,0,97,5,'#ffba46')))+
 star(410,65,54,'#d27b22')+star(410,65,38,white)+star(348,53,12)+star(450,113,16)+bird(204,91,1)+bird(235,62,.55)+sparks(44,324));
// A fork in the road below a coral sky.
await scene('change',['#bc5267','#ff9966','#ffdf9b'],daylight(317,123,66)+cloud(45,92,1)+cloud(600,134,.93)+
 mountains(179,['#d87055','#b84b57','#783857'])+p('M0 205Q336 290 640 191V360H0Z','#633459')+
 p('M301 361C290 312 264 287 171 261Q115 241 199 234Q153 248 227 264Q298 278 329 307Q362 277 441 253Q531 218 432 208Q591 217 467 263Q371 296 377 360Z','#ffc979')+
 group(313,310,1,0,rect(-9,-212,18,211,cedar)+p('M-103 -195H61V-162H-103L-129 -178Z',navy)+p('M-53 -150H123L148 -134L123 -117H-53Z','#e5773c')+line('M-103 -177H-48M-92 -186L-103 -177L-92 -168M120 -133H63M108 -143L120 -133L108 -123',white,4))+
 bird(442,65,.8)+bird(474,45,.54)+many(26,i=>branch(i%2?rand(190):460+rand(190),361+rand(25),rand(50)-25,rand(.59),violet,true)));

// Brass compass suspended over the valley.
await scene('direction',['#249b9b','#b1e9c3','#fff9c2'],daylight(171,139,49)+cloud(452,91,1.2)+mountains(151,['#62a780','#317b72','#145564'])+
 water(246,185)+p('M0 143L121 244L214 360H0ZM640 155L521 256L431 360H640Z','#1c534b')+
 group(320,199,1,0,dot(0,-130,25,cedar)+dot(0,-130,19,gold)+dot(0,-130,13,'#58ae95')+
 dot(0,0,127,cedar)+dot(0,0,121,gold)+dot(0,0,110,navy)+dot(0,0,100,'#ffefd0')+many(48,i=>group(0,0,1,7.5*i,line('M0 -99V'+(i%6?-89:-82),navy,i%6?2:5)))+
 many(8,i=>group(0,0,1,i*45,p('M0 -76L12 0H-12Z',i%2?'#c59157':'#408e89')))+
 group(0,0,1,30,p('M0 -104L22 0H-22Z','#e04241')+p('M0 104L22 0H-22Z',navy)+dot(0,0,15,gold)+dot(0,0,7,cedar)))+
 branch(76,359,3,1.23,garden,true)+branch(599,365,-3,1.22,garden,true)+bird(76,66,.9)+bird(107,48,.57));
// A conversation around a shared table.
function person(x,y,s,facing,shirt,skin,hair){
 return '<g transform="translate('+x+' '+y+') scale('+s*facing+' '+s+')">'+
 p('M-27 -5L-41 61H11L10 17Z',skin)+p('M-30 -31Q19 -71 29 -9L37 7L30 9Q29 44 3 30L-34 1Z',skin)+
 p('M-32 21Q-76 -48 -13 -52Q16 -72 35 -42Q43 -22 3 -20L-8 1L-21 -2Z',hair)+
 dot(-10,0,8,skin)+dot(20,-4,2,navy)+line('M20 17L27 15',cedar,1.6)+
 p('M-46 27Q-108 36 -99 143H34Q31 68 14 40Q-10 68 -46 27Z',shirt)+
 line('M-41 55L-2 119H65',shirt,29)+line('M-47 71L-10 130H56',gold,2,.65)+oval(78,121,23,10,skin)+'</g>';
}
await scene('team',['#987ac7','#ebb5da','#ffd6c2'],daylight(319,91,60)+city(260,118,['#af81b9','#af79a6'])+rect(0,223,640,121,'#bd6998')+
 pot(34,296,1.22)+pot(612,281,1.04)+person(316,130,.86,1,'#185568','#b96147',night)+
 oval(322,297,347,67,'#f6b385')+person(137,152,1.17,1,'#ad3b5c','#ffba8e',cedar)+
 person(518,165,1.12,-1,'#3f3d79','#915034',ink)+
 group(320,266,1,0,p('M-68 -55H68L58 0H-58Z',navy)+rect(-76,0,152,7,white)+star(0,-26,11))+
 group(179,30,1,0,p('M0 0H104V45H31L10 63L14 45H0Z',white)+many(3,i=>dot(29+22*i,23,6,'#87456d')))+
 group(395,51,.91,0,p('M0 0H105V47H94L97 65L75 47H0Z',gold)+star(50,23,18,cedar)));
// A desk by the garden, a steaming mug and an open notebook.
await scene('stress',['#a5cf79','#f1eeaa','#fff1d4'],daylight(447,97,61)+mountains(158,['#91bc63','#609052'])+
 many(28,()=>dot(rand(640),118+rand(130),rand(45),pick(garden),.6))+
 rect(0,0,34,249,cedar)+rect(567,0,18,255,cedar)+rect(197,0,14,257,cedar)+rect(0,45,640,11,cedar)+
 desk(242)+pot(107,287,1.39)+pot(585,286,.71)+
 group(270,283,1,-7,p('M-137 -25L130 -25L164 43H-168Z',navy)+p('M-133 -30L0 -19L128 -30L159 35L0 43L-160 35Z',white)+
 line('M0 -19V40','#daaa77',3)+many(4,i=>line('M-114 '+(-13+i*12)+'l94 6','#c18f63',2))+line('M18 -16L95 31',navy,9))+
 group(451,214,1,0,oval(0,70,106,20,'#864837')+oval(0,63,97,16,sun)+line('M50 -9C127 -39 107 48 52 32',white,14)+
 p('M-68 -22Q-69 66 0 66Q69 66 68 -22Z','#127369')+oval(0,-22,68,16,sun)+oval(0,-21,61,12,cedar)+star(0,30,20)+
 line('M-14 -59C17 -105 -42 -89 -11 -144M20 -53Q42 -75 21 -106',white,6,.83))+branch(10,27,118,1.1,garden));
// Idea lamp, blueprints, a workshop shelf and pencils.
await scene('business',['#305395','#517ec3','#81c6e2'],sky(340,152,0)+
 rect(0,123,159,13,navy)+pot(76,121,.57)+rect(502,175,145,12,navy)+
 many(6,i=>rect(512+i*18,73+i*6,15,102-i*6,pick([cedar,gold,teal[2],pink])))+
 desk(263)+lamp(147,304,.78)+page(248,244,.65,22)+
 group(338,152,1,0,glow(0,-26,178)+many(16,i=>group(0,-26,1,22.5*i,line('M0 -117V-134',gold,5)))+
 p('M-39 73C-39 28 -88 43 -88 -28A88 88 0 1 1 88 -28C88 42 40 33 40 73Z','#ffcc50')+
 line('M-70 -33Q-61 -84 -21 -92',white,8)+line('M-18 75L-36 -29L0 3L36 -29L18 75',cedar,5)+star(0,-47,33,white)+
 dot(0,105,21,navy)+rect(-41,70,82,40,navy)+many(3,i=>line('M-40 '+(80+i*11)+'l80 -6',gold,4)))+
 group(517,312,1,0,many(5,i=>group(0,-52,1,i*11-22,rect(-5,-91,10,100,pick([pink,navy,gold,cedar]))+p('M-5 -91L0 -107L5 -91Z',sun)))+
 p('M-44 -78H44L34 0H-34Z','#b64c47')+rect(-45,-80,90,10,gold)+star(0,-39,15))+
 sparks(18,245));

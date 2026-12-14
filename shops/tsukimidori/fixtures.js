export function makeShelf(h){
 const books=['月夜の海','星の舞台','雨止みを待つ','最終電車'].map(spine=>({spine,lines:[spine]}));
 const {host,b,solid,label,PI,glowAt}=h;
 const paint=(c,i,w,h)=>{
   c.save();c.scale(w/400,h/580);
   const dark=['#183767','#4f194f','#112543','#27314d'][i],bright=['#85e0fc','#ff568b','#6090a1','#ff9063'][i];
   const grad=c.createLinearGradient(0,0,160,560);grad.addColorStop(0,dark);grad.addColorStop(.66,bright);grad.addColorStop(1,dark);c.fillStyle=grad;c.fillRect(0,0,400,580);
   const circle=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()};
   for(let j=0;j<50;j++)circle(24+j*107%360,20+j*63%420,1+j%3,'#fff9dbbe');
   if(i===2){
     circle(202,337,111,'#d5e3d6');circle(202,337,86,'#819f9a');circle(202,337,71,'#213749');
     c.lineWidth=11;c.strokeStyle='#d5e3d6';c.beginPath();c.arc(314,337,34,-PI/2,PI/2);c.stroke();
     circle(215,323,29,'#fff2c3');circle(226,314,24,'#213749');
     c.strokeStyle='#cfdaea91';c.lineWidth=3;
     for(let j=0;j<32;j++){let x=j*97%380,y=170+j*65%266;c.beginPath();c.moveTo(x,y);c.lineTo(x-5,y+24);c.stroke()}
   }else if(i===3){
     c.fillStyle='#352333';c.fillRect(10,460,380,110);c.fillStyle='#fbd5a4';c.fillRect(80,212,240,237);
     c.fillStyle='#3a2f4a';c.fillRect(91,226,218,99);c.fillRect(65,442,270,16);c.fillStyle='#97372c';c.fillRect(80,341,240,18);
     c.fillStyle='#e5a081';c.fillRect(196,219,8,109);
     for(let x of [120,280]){circle(x,396,22,'#9d4836');circle(x,396,16,'#ffed9e')}
     label(c,'終　電',201,266,31,'#fdf1c7')
   }else if(i===0){
     circle(249,315,89,'#fff5c9');circle(219,287,84,'#92c4e5');
     for(let j=0;j<7;j++){c.fillStyle=['#75b3cc','#478cb4','#30648c','#1c456a','#142f53'][Math.min(4,j)];c.beginPath();c.moveTo(0,580);for(let x=0;x<=400;x+=4)c.lineTo(x,358+j*23+Math.sin(.021*x+j)*7);c.lineTo(400,580);c.fill()}
     c.strokeStyle='#fff4cf';c.lineWidth=3;
     for(let j=0;j<5;j++){c.beginPath();c.moveTo(208+j*6,372+j*16);c.lineTo(296-j*4,372+j*16);c.stroke()}
     c.fillStyle='#142745';c.fillRect(51,242,8,222);c.fillRect(26,260,64,6);c.beginPath();c.moveTo(0,249);c.quadraticCurveTo(80,308,400,200);c.strokeStyle='#183353';c.stroke()
   }else{
     for(let j=0;j<7;j++){c.fillStyle=j%2?'#ffdab846':'#eee5ff4f';c.beginPath();c.moveTo(50+j*49,220);c.lineTo(329-j*47,516);c.lineTo(265-j*47,516);c.fill()}
     for(let [x,y,r] of [[201,332,111],[76,205,28],[323,243,37],[288,438,22]]){
       c.fillStyle='#fff7c9';c.beginPath();for(let j=0;j<10;j++){let a=j*PI/5-PI/2,k=r*(j%2?.4:1);c.lineTo(x+Math.cos(a)*k,y+Math.sin(a)*k)}c.closePath();c.fill();circle(x,y,r*.29,'#ff4884')
     }
     for(let j=0;j<20;j++){circle(j*21,507+Math.sin(j)*12,15,dark);c.fillStyle=dark;c.fillRect(j*21-13,511,30,69)}
   }
   c.strokeStyle='#ffebbbaf';c.lineWidth=2;c.strokeRect(13,13,374,554);
   label(c,'月 見 鳥　文 庫',200,43,18,'#ffe5a7');
   c.shadowColor=dark;c.shadowBlur=9;
   books[i].lines.forEach((s,j)=>label(c,s,200,(i===0?94:130)+j*46,i===0?40:59,'#fffbee',366));
   label(c,'第 一 巻',200,539,24,'#ffdf94');c.restore()
 };
 const z=-5.365;
 solid(2.429,.625,z,.182,1.25,.663,0x452625);
 for(const side of [-1,1])b(2.363,.653,z+side*.322,.294,1.301,.031,0x704430,true);
 for(let y of [.074,.454,.834,1.252]){
   b(2.355,y,z,.321,.035,.652,0x975730,true);b(2.193,y,z,.021,.019,.641,0xd59459)
 }
 for(let i=0;i<2;i++){
   const zz=z+(i?1:-1)*.142;
   b(2.266,1.032,zz,.061,.342,.238,0x272341,true);
   host.plane(host.texture(400,580,(c,w,h)=>paint(c,i,w,h)),2.234,1.032,zz,.238,.342,-PI/2)
 }
 for(let row=0;row<2;row++){
   const y=.260+row*.38;
   const names=['月見坂日記','雨のち晴れ','深夜の台所','電車の窓','星降る街','青い春'];
   const colors=['#fbebd5','#283858','#a33939','#39616c','#f9d280','#eaded2'];
   for(let j=0;j<12;j++){
     let zz=z+(j-5.5)*.049;
     b(2.286,y,zz,.15,.33,.047,0xe4c998);
   }
   const map=host.texture(1200,680,(c,w,h)=>{
     for(let j=0;j<12;j++){
       const x=j*100,i=(row?j<3?0:j<6?1:j%2+2:j%6);
       const s=row?books[i].spine:names[i],clr=row?['#bde6fc','#ffced9','#ffedbd','#602c3e'][i]:colors[i];
       const ink=row?(i===3?'#fff5d5':i===1?'#822044':'#163253'):i>0&&i<4?'#fff0c6':'#41232b';
       c.fillStyle='#361e20';c.fillRect(x,0,100,h);c.fillStyle=clr;c.fillRect(x+2,0,96,h);
       c.fillStyle=ink;c.fillRect(x+3,47,94,5);c.fillRect(x+3,523,94,5);
       c.fillStyle='#00000028';c.fillRect(x+3,0,8,h);c.fillStyle='#ffffff57';c.fillRect(x+84,0,5,h);
       label(c,'月',x+50,24,34,ink);
       [...s].forEach((k,n)=>label(c,k,x+50,95+n*69,61,ink,85));
       label(c,String(row&&j<6?1+j%3:1+Math.floor(j/6)),x+50,582,67,ink);label(c,'文庫',x+50,646,32,ink)
     }
   });
   host.plane(map,2.209,y,z,.588,.33,-PI/2)
 }
 b(2.34,1.308,z,.133,.081,.513,0x332432,true);
 host.plane(host.texture(750,124,(c,w,h)=>{c.fillStyle='#233047';c.fillRect(0,0,w,h);label(c,'月 見 鳥　｜　漫画棚',w/2,h/2,64,'#ffdfa0')}),2.27,1.308,z,.505,.081,-PI/2);
 glowAt(2.16,1.29,z,.65,.45,.102)
};

export function makeWashroom(h){
 const {T,shape,b,block,cy,rod,barrier,host,PI,label,glowAt}=h;
 const white=0xfff5df,ivory=0xefe6d7,steel=0xb5bdc6,ink=0x34394a,walnut=0x614032;
 // Profile rings specify elevation, two radii, and an optional z-axis offset.
 // The outer shell turns inwards across the rim to form the actual hollow bowl.
 function ceramic(x,z,profile,color,power=1){
   const points=[],idx=[],N=48;
   const pow=a=>Math.sign(a)*Math.abs(a)**power;
   profile.forEach(([y,w,d,dz=0],i)=>{
     for(let j=0;j<N;j++){
       const a=j*2*PI/N;
       points.push(w*pow(Math.sin(a)),y,d*pow(Math.cos(a))+dz);
       if(i){const p=(i-1)*N+j,q=(i-1)*N+(j+1)%N;idx.push(p,q,p+N,q,q+N,p+N)}
     }
   });
   const mesh=new T.BufferGeometry();mesh.setAttribute('position',new T.Float32BufferAttribute(points,3));mesh.setIndex(idx);mesh.computeVertexNormals();
   shape(mesh,x,0,z,1,1,1,color);mesh.dispose()
 }
 // Glazed floor and two wall courses. Door slides in front of the partition.
 for(let i=0;i<6;i++)for(let j=0;j<5;j++)b(.847+i*.302,.011,-6.389-j*.308,.298,.012,.304,(i+j)%2?0x54525b:0x615c60);
 for(let j=0;j<9;j++){
   for(let i=0;i<9;i++)b(.799+i*.204,.09+.148*j,-7.805,.2,.144,.023,j===8?0x406061:((i+j)%2?0xa4b6aa:0xb9c2b5));
   for(let side of [.709,2.461])for(let i=0;i<7;i++)b(side,.09+.148*j,-6.412-i*.212,.024,.144,.208,j===8?0x406061:0x9eaea6)
 }
 b(1.605,1.96,-7.794,1.805,1.299,.029,0xd6c3a5);
 b(1.605,1.356,-7.75,1.805,.04,.071,walnut);
 const x=1.184,z=-7.31;
 barrier(x,-7.397,.425,.757);
 ceramic(x,z,[[.018,.158,.235,-.068],[.035,.167,.238,-.068],[.066,.152,.218,-.068],[.166,.12,.16,-.066],[.211,.132,.162,-.039],[.259,.177,.218,-.006],[.34,.193,.249],[.381,.193,.253],[.399,.185,.244],[.4,.149,.199],[.386,.143,.19],[.341,.137,.178],[.28,.102,.134],[.242,.078,.091],[.226,.003,.003]],ivory);
 ceramic(x,z,[[.281,.104,.131],[.282,.001,.001]],0x799ea9);
 ceramic(x,z,[[.405,.174,.233],[.412,.191,.246],[.431,.188,.246],[.44,.179,.237],[.441,.142,.187],[.432,.131,.173],[.408,.134,.178],[.405,.174,.233]],white);
 // Raised lid, hinge pins, tank, cap and chrome half/full flush buttons.
 const lid=new T.CylinderGeometry(1,1,1,48);
 shape(lid,x,.652,-7.545,.187,.032,.233,white,false,[PI/2-.10,0,0]);
 shape(lid,x,.652,-7.525,.161,.01,.205,0xeae1ce,false,[PI/2-.10,0,0]);
 for(let d of [-1,1])rod(x+d*.063,.422,-7.51,x+d*.122,.422,-7.51,.021,steel);
 ceramic(x,-7.664,[[.31,.177,.088],[.768,.208,.104],[.798,.206,.105],[.806,.001,.001]],ivory,.33);
 ceramic(x,-7.664,[[.799,.216,.109],[.822,.216,.109],[.832,.204,.102],[.833,.001,.001]],white,.33);
 for(let d of [-1,1])cy(x+d*.021,.839,-7.674,d>0?.021:.015,.012,steel);
 b(.945,.366,-7.446,.066,.065,.226,white,true);
 for(let j=0;j<3;j++)cy(.945,.403,-7.51+.058*j,.014,.011,[0x5b999b,0xb56349,ink][j]);
 // Vanity with a genuinely open cutout, deck, sloping porcelain walls and drain.
 const u=2.094,v=-7.443;
 barrier(u,-7.47,.692,.598);
 b(u,.292,-7.51,.621,.468,.484,walnut,true);
 for(let a of [-1,1]){
   b(u+.154*a,.313,-7.252,.301,.422,.031,0x975833,true);
   b(u+.045*a,.411,-7.226,.015,.098,.027,steel)
 }
 b(u,.557,-7.483,.663,.107,.516,0x6a4231);
 ceramic(u,v,[[.59,.287,.237],[.74,.332,.288],[.81,.342,.298],[.836,.334,.291],[.837,.29,.24],[.835,.253,.203,.017],[.825,.239,.19,.017],[.766,.215,.168,.018],[.693,.161,.117,.014],[.668,.105,.075],[.659,.03,.03]],white,.53);
 cy(u,.661,v,.039,.012,steel);cy(u,.668,v,.024,.004,ink);cy(u,.672,v,.016,.007,0xa0aaba);
 for(let j=0;j<5;j++)cy(u+.029*Math.sin(j*1.257),.669,v+.029*Math.cos(j*1.257),.003,.003,ink);
 const faucet=-7.697;
 cy(u,.855,faucet,.038,.037,ink);cy(u,.931,faucet,.024,.152,steel);b(u,1.006,faucet+.088,.047,.035,.218,steel,true);
 cy(u,.983,faucet+.182,.019,.029,ink);b(u,1.056,faucet+.023,.027,.014,.101,steel);cy(u,1.034,faucet,.012,.046,steel);
 cy(u+.226,.898,-7.654,.041,.13,0x316d6c);cy(u+.226,.976,-7.654,.021,.032,0xc4995e);b(u+.201,1.005,-7.654,.075,.015,.018,ink);

 b(u,1.593,-7.709,.651,.907,.068,walnut,true);b(u,1.593,-7.669,.591,.844,.018,0x93aeb8);
 for(let k of [-1,1])block(u+.086*k,1.592,-7.658,k===1?.096:.033,.859,.004,0xb4cbd0,0,0,-.259);
 b(u,2.121,-7.66,.583,.058,.109,ink);b(u,2.099,-7.606,.536,.03,.027,0xffe8b2);glowAt(u,2.08,-7.56,1.11,.72,.275);
 // Paper holder and cotton towel
 b(.757,.738,-6.942,.09,.048,.209,walnut);rod(.801,.667,-7.021,.801,.667,-6.866,.061,white);b(.86,.61,-6.944,.005,.124,.142,white);
 rod(2.4,1.164,-6.532,2.4,1.164,-6.864,.012,steel);b(2.391,.969,-6.698,.038,.399,.23,0xeed9ac);b(2.367,.82,-6.698,.011,.016,.23,0x43747a);
 // Small framed print above tank
 b(x,1.814,-7.742,.458,.57,.041,walnut,true);
 host.plane(host.texture(384,480,(c,w,h)=>{
   c.fillStyle='#efe3bf';c.fillRect(0,0,w,h);c.fillStyle='#b75d42';c.beginPath();c.arc(241,152,72,0,2*PI);c.fill();
   for(let j=0;j<4;j++){c.fillStyle=['#91a09b','#688181','#426263','#26394a'][j];c.beginPath();c.moveTo(0,460);for(let k=0;k<40;k++)c.lineTo(10*k,247+j*39+Math.sin(k*.19+j*1.6)*38);c.lineTo(390,480);c.lineTo(0,480);c.fill()}
   label(c,'月 見 坂',w/2,428,32,'#ffe1ad')
 }),x,1.814,-7.719,.407,.52)
};

/* 铁引力 2.0 · 矢量动作图谱
   坐标以 200 × 180 为一个画格。按肩、髋、膝、踝、肘、腕定位，
   远侧肢体、躯干、近侧肢体、器械依次绘制。无外部字体或位图依赖。 */
(function (root) {
  "use strict";
  const ink = "#12181d", edge = "#88949f", silver = "#e1e7ea", lime = "#cefc45";
  const round = n => Math.round(n * 100) / 100;
  const path = (d, fill, stroke = "none", width = .75) =>
    '<path d="' + d + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + width + '" stroke-linejoin="round" stroke-linecap="round"/>';
  const line = (a, b, color = edge, width = 1) => path("M"+a+" L"+b,"none",color,width);
  const disk = (x,y,r,fill,stroke="none",sw=1) =>
    '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
  const group = (x,y,angle,body,sx=1,sy=sx) => '<g transform="translate('+x+' '+y+') rotate('+round(angle)+') scale('+round(sx)+' '+round(sy)+')">'+body+'</g>';
  const shift = (p,x,y) => [p[0]+x,p[1]+y];
  const mirror = p => [200-p[0],p[1]];
  function span(a,b,body,length=30,width=1) {
    const dx = b[0]-a[0], dy = b[1]-a[1];
    return group(...a,Math.atan2(dy,dx)*180/Math.PI-90,body,width,Math.hypot(dx,dy)/length);
  }

  /* 每段都有独立外轮廓、亮面和阴影。衣摆与短裤随躯干和大腿一起转动。 */
  function arm(s,e,w,far) {
    const base = far ? "#7d8a97" : "#c2ccd4", light = far ? "#aab4be" : "#f3f6f7";
    const upper = path("M-6 3C-8-4-2-9 4-6Q10-3 6 10Q8 15 4 23L3 30Q0 34-3 31L-6 18Z",base,ink)
      + path("M-5 5Q-6-7 4-5Q7-4 6 1L3 5L-1 7L-2 18L-4 22Z",light)
      + path("M6 7L3 13L1 23L3 29L5 17Z","#637281");
    const lower = path("M-3-2Q3-4 4 1Q6 7 4 13L2.6 29H-2.6L-5 10Q-6 3-3-2",base,ink)
      + path("M-3 1Q-5 6-2 20L0 25L-1 10L2 1Z",light)
      + path("M-3.4 22H3.5V26H-3.4Z","#343e49");
    return span(s,e,upper)+span(e,w,lower)+disk(...w,3.9,base,ink)+line(shift(w,-2,-1),shift(w,1,-1),light,1.3);
  }
  function shoe(a,angle,far) {
    return group(...a,angle,path("M-5 0L-2-3L3-2Q7 3 15 4L17 7L16 9H-5Z","#333e49",ink)
      +path("M-5 5L2 6L7 3L13 5L17 6V9H-5Z",far?edge:silver)
      +path("M-2 1L1 4L9 1L1 6Z",far?edge:lime));
  }
  function leg(h,k,a,angle,far) {
    const skin = far ? "#788795" : "#c2cbd1", hi = far ? "#99a6ae" : "#eef3f3";
    return span(h,k,path("M-11-1Q-9-11 5-8C11-5 13 9 8 20L5 30Q0 35-5 31L-10 14Z",skin,ink)
      +path("M-9 8L-2 16L-3 26L0 30L-4 29Z",hi)
      +path("M-11-3Q-7-13 6-9Q11-6 12 17L-9 21L-12 6Z",far?"#26313d":"#3e4b5a",ink)
      +path("M-7-5L-1 5L-3 18L-7 19L-10 4Z",far?"#374551":"#637382")
      +path("M-7 16L9 14L10 16L-7 19Z",far?edge:lime))
      +span(k,a,path("M-5-1Q-3-5 4-2Q8 7 5 14L3 31H-3L-5 10Z",skin,ink)
      +path("M-4 1L-1-1L0 14L-2 23Z",hi)
      +path("M5 3L6 11L2 21L2 12Z","#61707e")
      +path("M-4 20L4 19L3 30H-3Z","#e4e9e9")+path("M-4 21H4V23H-4Z",ink))
      +shoe(a,angle,far);
  }
  function head(front) {
    if (front) return path("M-6-8L-7-18Q0-25 7-18L6-8L3-3H-3Z","#cdd6dd",ink)
      +path("M-6-12L-8-18L-5-23L4-24L8-20L7-12L4-18L-4-17Z","#303944",edge)
      +path("M-4-12L-1-11M1-11L4-12M-2-6H2","none","#596875",1.1);
    return path("M-6 2L-5-10L-6-21L6-23L9-17L9-13L12-10L10-9L9-4L4-4L2 2Z","#d2dae0",ink)
      +path("M-5-12L-1-14L1-9L8-5L3-5L1 0L-5 1Z","#8796a3")
      +path("M-6-8L-9-15L-8-22L-4-26L4-26L10-24L12-21L8-18L2-18L1-13L-2-14L-3-9Z","#303944",edge)
      +path("M-7-20L-2-25L6-24L0-22Z","#70808d")
      +disk(-2,-12,1.8,"#b7c4ce")+path("M6-14L8-14M8-7H10","none",ink,1.1);
  }
  function torso(h,s,front,tilt) {
    const shirt = front ? "M-18-1L-8-5L0 2L8-5L18-1L20 9L14 24L12 43L-12 43L-14 24L-20 9Z"
      : "M-12 1Q-7-6 4-5L12 4Q16 12 10 19L8 31L11 43L-10 43L-9 27Q-16 16-12 1Z";
    return span(s,h,path("M-7 2L-5-10H5L7 4Z","#99a7b3",ink)
      +path(shirt,"#a4cf30",ink)
      +(front ? path("M-14 2L-7-1L0 6L7-1L15 2L15 12L2 15L0 11L-2 15L-15 12Z",lime)
        +path("M-16 12L-6 24L-10 37H-12ZM16 12L6 24L10 37H12Z","#74971a")
        +path("M-7 18L0 16L8 18L5 32H-4Z","#c1eb3f")
        : path("M-8 0Q0-6 7 2L13 9L11 14L6 22L7 34L-4 37L0 28L-4 18Z",lime)
        +path("M-11 4Q-2 1 1 9L-5 25L-2 32L-8 38L-8 25Z","#739a1c"))
      +path("M-10 36L10 35L11 43L-10 43Z","#26313d",ink)
      +path("M-8 37L6 36M-7 32L2 29","none","#65851a")
      +path("M4 7L9 6L8 9L4 10Z","#212c22"),43)
      +group(...s,Math.atan2(s[0]-h[0],h[1]-s[1])*180/Math.PI+tilt,head(front));
  }

  /* 器械 */
  function plate(x,y,r=15) {
    return disk(x,y,r,"#202830","#a1aeba",1.1)+disk(x,y,r*.78,"#35424d","#0e141a")
      +disk(x,y,r*.58,"#1b232b","#566370",.8)+disk(x,y,r*.25,edge,ink)
      +disk(x,y,r*.12,ink)+group(x,y,0,path("M-7-9Q0-14 7-9L5-7Q0-10-5-7Z",lime),r/15);
  }
  function dumbbell(x,y,deg=0) {
    return group(x,y,deg,line([-11,0],[11,0],silver,3)
      +[-9,9].map(dx=>group(dx,0,0,path("M-4-5L-2-7H2L4-5V5L2 7H-2L-4 5Z","#29343d",edge)+line([-2,-4],[-2,4],lime,1))).join(""));
  }
  function bar(x,y,half=57,angle=0) {
    return group(x,y,angle,line([-half-12,0],[half+12,0],silver,3)
      +[-half,half].map(d=>group(d,0,0,path("M-6-13L-4-15H4L6-13V13L4 15H-4L-6 13Z","#222b34",edge)
      +line([-2,-14],[-2,14],lime,2)+line([3,-13],[3,13],"#657484",2))).join(""));
  }
  const cable = (a,b) => line(a,b,"#bfcbd2",1.6);
  const beam = (a,b) => line(a,b,"#687782",6)+line(a,b,"#303c47",3);
  const pad = (a,b) => line(a,b,"#93a1ab",10)+line(a,b,"#36434e",8)+line(shift(a,0,-3),shift(b,0,-3),"#80909e",1.2);
  function stand(x,y) {return beam([x,y],[x,163])+beam([x-10,163],[x+10,163]);}
  function bench(x,x2,y) {return stand(x+10,y)+stand(x2-10,y)+pad([x,y],[x2,y]);}
  function tower(x,y) {
    return stand(x,13)+disk(x,y,6,"#28323b",edge)+disk(x,y,2,lime)
      +Array.from({length:6},(_,i)=>line([x-9,159-6*i],[x+9,159-6*i],"#566671",4)).join("");
  }
  const mat = line([18,166],[182,166],"#778595",3);
  const floor = line([13,167],[187,167],"#59646d",.8)+path("M72 170H128","none","#39424a",1.5);
  // 侧面人物，点序为髋、肩、膝、踝、肘、手。可单独指定远侧肢体、鞋和头部的角度。
  function side(p, options={}) {
    const [h,s,k,a,e,w] = p;
    const {other=[shift(k,-5,0),shift(a,-6,0)], second=[shift(e,6,-2),shift(w,6,-2)], foot=0, tilt=0} = options;
    return leg(shift(h,-2,0),other[0],other[1],other[2]??foot,true)
      +arm(shift(s,3,0),...second,true)+torso(h,s,false,tilt)+leg(h,k,a,foot,false)
      +arm(s,e,w,false);
  }
  function front(y,hip,k,a,e,w) {
    const s = [100,y], h = [100,hip], left = [83,y+3], right = [117,y+3];
    return group(200,0,0,leg([108,hip],mirror(k),mirror(a),0,false),-1,1)
      +leg([108,hip],mirror(k),mirror(a),0,false)+torso(h,s,true,0)
      +arm(left,e,w,false)+arm(right,mirror(e),mirror(w),false);
  }
  const dbPair = (p,angle=0) => dumbbell(...p,angle)+dumbbell(...mirror(p),-angle);
  const pair = (id,labels,make) => {
    const steps = labels.split("|");
    library[id] = { labels: steps, draw: make };
  };
  const library = Object.create(null);
  /* 推、拉：用两侧不同的手位区分独立负重与长杆。 */
  for (const id of ["bench-press","db-bench","incline-db-press","skull-crusher"]) {
    const incline=id==="incline-db-press", skull=id==="skull-crusher", dumb=id.includes("db");
    pair(id, skull?"前臂屈向额头上方|伸直手臂":dumb?"哑铃降至胸侧|双臂向上推|稳定哑铃":"杠铃靠近胸口|向上推起|杠铃回到肩上方", i=>{
      const h=[114,108], s=incline?[75,84]:[69,106];
      const e=skull?[63,78]:i===1?shift(s,18,-8):i?shift(s,3,-27):shift(s,18,10);
      const w=skull?(i?[61,51]:[38,82]):i===1?shift(s,11,-34):i?shift(s,1,-54):shift(e,0,-27);
      const back=incline?bench(107,137,121)+pad([42,78],[111,121])+beam([59,91],[92,158]):bench(37,129,119);
      const far=shift(w,dumb?27:20,dumb?-7:skull?-6:6);
      return back+(dumb?dumbbell(...far,-15):"")
        +side([h,s,[147,118],[147,157],e,w],{second:[shift(e,19,-7),far],tilt:4})
        +(dumb?dumbbell(...w,10):skull?bar(w[0]+9,w[1]-3,32,-15):bar(w[0]+10,w[1]+3,48,16));
    });
  }
  pair("pushup","高位支撑|屈肘下放|身体接近地面",i=>{
    if(i===1) return mat+side([[88,136],[140,124],[56,143],[26,149],[119,140],[141,161]],{foot:45,second:[[129,137],[152,160]]});
    const s=i?[141,139]:[139,108],h=i?[87,146]:[87,128];
    return mat+side([h,s,[56,i?151:140],[26,149],i?[114,142]:[139,135],[141,161]],{foot:45,second:[i?[128,138]:[150,132],[152,160]]});
  });
  for(const id of ["cable-fly","pec-deck","band-pull-apart"]) {
    const back=id==="band-pull-apart", machine=id==="pec-deck", rope=id==="cable-fly";
    pair(id,back?"双臂前举|向两侧拉开":"双臂打开|向胸前合拢",i=>{
      const wide=back?i:!i;
      const y=machine?74:46;
      const e=wide?[57,y+12]:[74,y+20],w=wide?[32,y+8]:[95,y+12];
      const machineArt=machine?stand(100,30)+pad([100,51],[100,111])+bench(77,123,120)
        +[w,mirror(w)].map(p=>beam([100,33],[p[0],33])+beam([p[0],33],p)).join(""):"";
      const rig=rope?tower(14,40)+tower(186,40)+cable([14,40],w)+cable([186,40],mirror(w)):machineArt;
      return rig+front(y,machine?111:90,[83,124],[77,157],e,w)
        +(back?line(w,mirror(w),lime,3):disk(...w,3,ink,edge)+disk(...mirror(w),3,ink,edge));
    });
  }
  pair("band-chest-press","带绕背部，双手屈肘|向前伸臂推开",i=>{
    const w=i?[142,56]:[105,65];
    return side([[82,91],[91,47],[100,122],[110,157],i?[117,54]:[79,70],w],
      {other:[[75,125],[62,157],0],tilt:-7})+line([78,57],w,"#06b7be",2.8)+disk(...w,3.2,silver,ink);
  });
  pair("dips","直臂支撑|身体前倾下沉",i=>{
    const h=i?[90,105]:[95,81],s=i?[111,66]:[106,40];
    return stand(132,96)+side([h,s,[99,h[1]+30],[68,h[1]+39],i?[86,78]:[103,67],[101,96]],{foot:47,second:[[i?104:123,i?78:67],[123,96]]})
      +pad([80,100],[113,100])+stand(84,102);
  });
  for(const id of ["pullup","lat-pulldown","hanging-leg-raise"]) {
    const pull=id==="pullup",leg=id==="hanging-leg-raise";
    pair(id,pull?"悬挂并稳定肩胛|屈肘拉起|下巴接近横杠上方":leg?"悬垂稳定|抬起双腿":"双手握杆|下拉到上胸",i=>{
      if(leg) return beam([59,12],[147,12])+side([[98,98],[98,57],i?[130,99]:[101,128],i?[161,101]:[100,156],[105,34],[116,13]],{second:[[85,34],[80,13]],foot:i?69:0});
      const y=pull?([72,60,43][i]):77, hip=y+36;
      const w=[65,pull?39:i?86:30], e=pull&&i===1?[56,56]:i?[62,y+(pull?17:23)]:[74,y-(pull?15:21)];
      const rig=pull?beam([32,39],[168,39])+beam([34,39],[34,8])+beam([166,39],[166,8])
        :stand(155,10)+beam([100,10],[155,10])+cable([100,10],[100,w[1]-5])+bench(81,119,124);
      return rig+front(y,hip,[pull?92:84,pull?hip+24:126],[pull?95:74,pull?hip+45:157],e,w)
        +(pull?"":line([54,w[1]],[146,w[1]],edge,4)+pad([78,113],[122,113]))
        +disk(...w,3.5,silver,ink)+disk(...mirror(w),3.5,silver,ink);
    });
  }
  pair("bb-row","髋部后移，手臂下垂|向腹部拉起",i=>{
    const w=i?[105,89]:[119,122];
    return side([[78,99],[117,72],[108,126],[99,157],i?[91,67]:[118,97],w],{tilt:-12})+bar(w[0]+8,w[1]-3,35,-18);
  });
  pair("db-row","单手单膝撑凳|肘向髋侧带动哑铃",i=>{
    const w=i?[111,97]:[124,127];
    return bench(36,158,118)+side([[77,77],[125,77],[74,116],[60,157],i?[101,70]:[125,102],w],
      {other:[[77,110],[43,110],120],second:[[139,91],[147,111]],tilt:-9})+dumbbell(...w,-5);
  });
  for(const id of ["seated-row","band-row"]) {
    const seated=id==="seated-row";
    pair(id,"伸臂握住把手|向躯干拉回",i=>{
      const s=seated?[69,71]:[93,47],w=shift(s,i?17:54,i?21:6);
      return (seated?bench(41,91,128)+beam([153,122],[142,162]):"")+tower(179,s[1]+9)
        +line([179,s[1]+9],w,seated?silver:lime,seated?1.8:3)
        +side([seated?[76,116]:[93,90],s,seated?[112,116]:[101,125],seated?[139,142]:[91,157],shift(s,i?-10:27,i?18:4),w],{foot:seated?-55:0})
        +line(shift(w,-1,-6),shift(w,1,6),edge,3);
    });
  }
  pair("straight-arm-pulldown","双臂斜上伸展|向大腿方向下压",i=>{
    const w=i?[106,103]:[151,39];
    return tower(177,19)+cable([177,19],w)+side([[81,96],[103,55],[100,126],[91,157],i?[108,80]:[128,52],w],{tilt:-10})+line(shift(w,-5,2),shift(w,5,-2),edge,4);
  });
  pair("inverted-row","脚跟支撑，身体后倾|拉向横杠",i=>{
    const s=i?[80,91]:[79,122], h=i?[116,118]:[120,139];
    return stand(58,75)+beam([53,77],[113,77])+side([h,s,i?[142,139]:[148,149],[174,157],i?[103,106]:[86,98],[91,77]],{foot:-60,tilt:9})
      +disk(91,77,5,edge,ink);
  });

  /* 肩、手臂 */
  for(const id of ["db-shoulder-press","arnold-press","ohp","lateral-raise","rear-delt-fly"]) {
    const ohp=id==="ohp", arnold=id==="arnold-press", raise=id==="lateral-raise", fly=id==="rear-delt-fly";
    const seated=!ohp&&!raise&&!fly;
    pair(id,raise||fly?"持铃自然下垂|肘部带动双臂打开":arnold?"掌心向内|外旋推起":"稳定起始位置|向上推举",i=>{
      const y=seated?71:ohp?68:fly?69:48;
      let e=i?[77,y-22]:[59,y+14],w=i?[82,y-48]:[59,y-11];
      if(raise||fly){e=i?[55,y+1]:[76,y+26];w=i?[30,y+7]:[78,y+49];}
      if(arnold&&!i){e=[81,y+23];w=[89,y-2];}
      if(ohp&&!i){e=[68,y+22];w=[72,y+6];}
      const hip=seated?113:ohp?107:fly?95:91;
      const rig=seated?pad([100,53],[100,117])+bench(78,122,124):"";
      return rig+front(y,hip,[81,seated?123:126],[76,157],e,w)
        +(ohp?bar(100,w[1],48):dbPair(w,arnold&&!i?75:raise||fly?i?90:0:0));
    });
  }
  pair("face-pull","伸臂握绳|向面部拉开",i=>{
    const w=i?[90,34]:[137,40];
    return tower(176,35)+side([[90,91],[85,48],[106,124],[96,157],i?[65,53]:[110,46],w],{tilt:4})
      +cable([176,35],shift(w,13,0))+line(shift(w,13,0),w,"#56c8c6",3)+disk(...w,3,edge,ink);
  });
  for(const id of ["bb-curl","hammer-curl","incline-curl","pushdown","overhead-ext"]) {
    const curl=id==="bb-curl", seated=id==="incline-curl", cableArm=id==="pushdown", up=id==="overhead-ext";
    pair(id,cableArm?"肘贴体侧|向下伸肘":up?"屈肘持铃于颈后|向头顶伸直":"手臂伸展|屈肘弯举",i=>{
      const s=seated?[72,73]:up?[92,65]:[94,47],h=seated?[94,112]:[91,94];
      const e=shift(s,up?5:2,up?-25:26);
      const w=up?(i?[93,17]:[75,51]):shift(e,seated&& !i?-2:Boolean(i)!==cableArm?16:8,Boolean(i)!==cableArm?-17:23);
      return (seated?bench(87,126,125)+pad([45,52],[83,122]):"")
        +(cableArm?tower(159,15)+cable([159,15],w):"")
        +side([h,s,seated?[128,123]:[96,127],seated?[137,157]:[93,157],e,w],{tilt:seated?15:0})
        +(curl?bar(w[0]+6,w[1]-3,31,-14):cableArm?line(shift(w,-6,-1),shift(w,6,1),edge,4):dumbbell(...w,id==="hammer-curl"?(i?40:90):up?90:0));
    });
  }
  /* 下肢和髋。器械跟随握持点，支点与地面位置固定。 */
  for(const id of ["squat","bw-squat","front-squat","goblet-squat"]) {
    const back=id==="squat",frontRack=id==="front-squat",bw=id==="bw-squat";
    pair(id,"站稳准备|屈髋屈膝|下蹲至可控位置",i=>{
      const s=[[101,46],[99,59],[98,81]][i],h=[[99,90],[84,101],[75,122]][i],k=[[102,124],[111,124],[113,121]][i];
      const e=shift(s,back?-16:frontRack?25:bw?25:11,back?19:frontRack?2:bw?5:23);
      const w=shift(s,back?-6:frontRack?10:bw?49:18,back?2:frontRack?3:2);
      const p=side([h,s,k,[100,157],e,w],{tilt:[0,-11,-17][i]});
      return p+(bw?"":back||frontRack?bar(w[0]+5,w[1]-1,34,-12):dumbbell(...w,90));
    });
  }
  for(const id of ["deadlift","rdl","kb-swing"]) {
    const kb=id==="kb-swing", rdl=id==="rdl";
    pair(id,kb?"屈髋后摆|伸髋前摆":rdl?"直立持杠|髋向后移|杠铃沿腿下落":"屈髋握杠|杠铃经过膝部|伸髋站直",i=>{
      if(!kb && i===1) {
        const grip=[104,119];
        return side([[72,98],[105,66],[98,124],[91,157],[105,92],grip],{tilt:-12})
          +line(shift(grip,-19,5),shift(grip,17,-5),silver,4)
          +plate(...shift(grip,17,-5),14)+plate(...shift(grip,-19,5),20);
      }
      const low=rdl?i:!i;
      const hip=low?(rdl?[66,97]:[69,107]):[90,91];
      const shoulder=low?(rdl?[108,81]:[108,86]):[92,46];
      const knee=low?[rdl?97:102,124]:[92,124],a=[91,157];
      const w=kb?(low?[75,124]:[144,62]):low?[104,rdl?132:140]:[104,99];
      const e=kb?(low?[96,105]:[118,54]):[low?105:99,low?111:72];
      return side([hip,shoulder,knee,a,e,w],{tilt:low?-14:0})
        +(kb?group(...w,low?26:-68,path("M-7 12L-6-1H6L7 12","none",edge,3)+disk(0,17,11,"#303c47",silver)+disk(0,16,6,lime))
          :line(shift(w,-19,5),shift(w,17,-5),silver,4)+plate(...shift(w,17,-5),14)+plate(...shift(w,-19,5),20));
    });
  }
  for(const id of ["lunge","bss","reverse-lunge"]) {
    const split=id==="bss", rev=id==="reverse-lunge";
    pair(id,split?"后脚支撑于凳面|前腿屈膝下沉":rev?"双脚站稳|向后迈步下沉":"准备迈步|前脚落地，屈膝下沉",i=>{
      const x=split?98:rev?132:77,h=i?[103,119]:[x,91],s=shift(h,i?6:2,-44);
      const far=split?[i?[74,145]:[68,119],[42,118],100]:i?[[81,152],[47,149],50]:[[x-5,124],[x-9,157],0];
      const w=shift(s,7,53);
      return (split?bench(21,64,130):"")+side([h,s,i?[139,121]:[x+5,124],[i||split?133:x,157],shift(s,3,28),w],{other:far})+(split?dumbbell(...w):"");
    });
  }
  pair("leg-press","屈膝靠近躯干|沿导轨推开",i=>{
    const a=i?[145,65]:[124,85],k=i?[122,94]:[90,86];
    return beam([61,163],[176,48])+pad([33,89],[79,136])+bench(69,106,139)
      +side([[79,127],[49,96],k,a,[46,126],[68,137]],{tilt:26,foot:-40})
      +pad(shift(a,-9,-17),shift(a,21,13))+plate(...shift(a,17,-4));
  });
  pair("leg-ext","滚垫贴近小腿下端|伸膝抬起滚垫",i=>{
    const ankle=i?[165,111]:[130,156];
    return bench(67,127,121)+pad([56,49],[72,116])+beam([127,113],ankle)
      +side([[90,111],[80,67],[127,113],ankle,[79,95],[85,120]],{foot:i?-78:0})
      +disk(...shift(ankle,2,-5),8,"#334757",edge)+disk(127,113,4,lime,ink);
  });
  pair("leg-curl","脚踝抵住滚垫|屈膝向上勾起",i=>{
    const a=i?[53,64]:[22,106];
    return bench(45,162,113)+beam([53,98],a)
      +side([[91,99],[138,99],[54,99],a,[147,123],[163,114]],{foot:i?14:100,tilt:-8})
      +disk(...shift(a,0,-5),8,"#35414e",edge)+disk(53,99,4,lime,ink);
  });
  pair("calf-raise","脚跟下沉|脚跟提起",i=>{
    const y=i?35:46;
    return stand(147,14)+beam([117,y],[147,y])+beam([109,163],[158,163])
      +side([[100,y+45],[100,y],[100,y+79],[100,y+111],[115,y+16],[138,y+5]],{foot:i?22:-20})
      +pad([84,y],[111,y]);
  });
  for(const id of ["hip-thrust","glute-bridge","single-leg-glute-bridge"]) {
    const barbell=id==="hip-thrust",single=id==="single-leg-glute-bridge";
    pair(id,"脚掌踩稳，屈膝准备|抬髋至躯干与大腿对齐",i=>{
      const s=barbell?[55,113]:[53,152],h=barbell?(i?[101,113]:[91,144]):(i?[94,132]:[99,154]);
      const k=barbell?[137,118]:[128,119];
      const p=side([h,s,k,[137,157],barbell?shift(h,-25,2):[78,159],barbell?shift(h,-3,-7):[104,161]],
        {tilt:barbell?(i?16:31):(i?25:0),other:single?[[123,i?106:125],[148,i?77:96],-52]:undefined});
      return (barbell?bench(20,66,126):mat)+p+(barbell?plate(...shift(h,0,-6),16):"");
    });
  }
  pair("cable-kickback","扶稳立柱|单腿向后伸",i=>{
    const a=i?[40,138]:[82,156];
    return tower(159,151)+cable([159,151],a)+side([[90,94],[111,53],i?[65,117]:[83,126],a,[133,67],[157,55]],{other:[[102,125],[98,157],0],tilt:-18,foot:i?35:0})
      +line(shift(a,-4,-5),shift(a,4,-5),lime,4);
  });
  pair("band-walk","屈膝撑开弹力带|向侧方迈步",i=>
    front(55,99,[i?70:81,125],[i?60:79,157],[80,85],[97,66])
    +line([i?68:76,124],[i?132:124,124],"#03a9b6",6));
  pair("wall-sit","背靠墙面|屈膝静止保持",i=>{
    const h=i?[78,119]:[78,90],s=shift(h,0,-44);
    return beam([62,22],[62,164])+side([h,s,i?[116,121]:[102,119],[118,157],shift(s,24,6),shift(s,49,7)]);
  });

  /* 垫上及全身 */
  pair("plank","屈膝支撑|伸腿保持",i=>mat+side([[87,i?139:131],[134,133],i?[53,145]:[83,160],i?[20,149]:[50,157],[134,161],[161,161]],{foot:i?47:100,tilt:-8}));
  pair("side-plank","前臂支撑|抬髋保持",i=>{
    const h=[87,i?136:151],s=[132,119];
    return mat+leg(shift(h,0,3),[54,i?148:155],[21,157],-63,true)
      +leg(shift(h,0,-3),[54,i?138:145],[21,147],-63,false)
      +torso(h,s,true,0)+arm([137,133],[144,160],[170,160],false)
      +arm([127,105],[122,77],[119,53],false);
  });
  pair("dead-bug","屈髋屈膝，双臂上举|对侧手脚伸远",i=>mat+side([[102,154],[57,154],i?[137,138]:[102,118],i?[175,142]:[139,118],i?[34,143]:[56,128],i?[12,135]:[56,102]],
    {other:[[112,119],[146,119],-72],second:[[63,129],[63,103]],foot:-72}));
  pair("bird-dog","四点支撑|对侧手脚抬起",i=>mat+side([[81,110],[127,110],[82,156],[49,157],i?[152,110]:[127,135],i?[179,110]:[129,161]],
    {foot:115,other:i?[[48,108],[19,108],180]:[[89,154],[58,155],115],second:[[136,134],[138,161]],tilt:-12}));
  pair("ab-wheel","跪姿握轮|向前滚出",i=>{
    const w=i?[175,154]:[132,154];
    return mat+side([i?[88,132]:[65,121],i?[132,137]:[105,111],[66,158],[32,154],i?[154,145]:[118,132],w],{foot:114,tilt:-8})+plate(...w,11);
  });
  pair("side-lying-leg-raise","侧卧叠腿|上侧腿抬起",i=>mat+side([[97,152],[142,149],i?[63,131]:[60,143],i?[32,111]:[25,143],[141,158],[120,159]],
    {other:[[60,154],[25,154],-78],second:[[162,160],[170,146]],tilt:-55,foot:-78}));
  pair("russian-twist","屈膝坐稳，手移向一侧|躯干转向另一侧",i=>{
    const e=i?[108,124]:[67,112],w=i?[124,141]:[48,134];
    return mat+side([[93,154],[65,118],[121,121],[153,157],e,w],
      {second:[shift(e,-8,6),shift(w,-3,2)],tilt:28,other:[[128,115],[164,151],-25],foot:-24});
  });
  pair("cable-crunch","跪姿握住绳端|向下卷腹",i=>{
    const s=i?[123,111]:[99,77],w=shift(s,13,-6);
    return tower(168,19)+cable([168,19],w)+side([[83,122],s,[106,157],[68,157],shift(s,23,15),w],{foot:120,tilt:i?25:-3});
  });
  pair("farmer-carry","负重站稳|保持稳定迈步",i=>{
    const w=[91,99];
    return side([[93,91],[91,46],[i?112:97,124],[i?119:95,157],[91,74],w],{other:i?[[78,121],[65,150],35]:undefined,second:[[106,73],[109,98]]})
      +dumbbell(109,98)+dumbbell(...w);
  });
  pair("burpee","下蹲撑地|双脚后跳|收腿回蹲|向上起跳",i=>{
    if(i===1) return side([[87,128],[139,108],[56,140],[26,149],[139,135],[141,161]],{foot:45});
    if(i===3) return front(56,94,[86,118],[83,147],[72,37],[60,14]);
    return side([[78,132],[115,109],[111,128],[94,157],[125,133],[136,161]],{tilt:-26});
  });

  function frames(id,index) {
    const item=library[id];
    if(!item) return "";
    const draw = i => floor+item.draw(i);
    if(index !== undefined) return draw(index);
    return draw(0)+group(200,0,0,draw(item.labels.length-1));
  }
  function svg(id,index) {
    if(!library[id]) return "";
    return '<svg class="studio-vector" viewBox="0 0 '+(index===undefined?400:200)+' 180" role="img" aria-label="'+
      (index===undefined ? "动作阶段示意" : library[id].labels[index])+'">'+frames(id,index)+'</svg>';
  }
  // 对照、单步与叠图共用同一个姿态数据源。仅在用户操作时切换，不自动轮播。
  function content(id, mode) {
    const labels = library[id].labels, last = labels.length - 1;
    if (mode === "pair") return svg(id) + '<div class="frame-labels"><span>01　' + labels[0] + '</span><span>0'+(last+1)+'　' + labels[last] + '</span></div>';
    if (mode === "wipe") {
      return '<div class="wipe"><div class="wst">' + svg(id,0) + svg(id,last).replace("studio-vector","studio-vector wt") + '</div>'
        + '<input class="studio-range" type="range" min="0" max="100" value="50" aria-label="拖动对比两帧">'
        + '<div class="cap"><span>' + labels[0] + '</span><span>' + labels[last] + '</span></div></div>';
    }
    const i = Number(mode);
    return '<div class="one-frame">' + svg(id,i) + '<strong>0'+(i+1)+'　'+labels[i]+'</strong></div>';
  }
  function player(id, wipe=false) {
    if (!library[id]) return "";
    const labels = library[id].labels;
    const selected = wipe ? "wipe" : labels.length > 3 ? "0" : "pair";
    const button = (value, text) => '<button type="button" data-stage="'+value+'" aria-pressed="'+(selected===value)+'" aria-label="'+text+(labels[value]?" "+labels[value]:"")+'">'+text+'</button>';
    const buttons = button("pair","对照") + labels.map((label,i)=>button(String(i),"0"+(i+1))).join("") + button("wipe","叠图");
    return '<div class="studio-player" data-move="'+id+'"><div class="studio-bar"><b>动作分解</b><div role="group" aria-label="查看姿势">'+buttons+'</div></div>'
      + '<div class="studio-canvas" aria-live="polite">'+content(id,selected)+'</div></div>';
  }
  if (root.document) {
    document.addEventListener("click", event => {
      const button = event.target.closest(".studio-player [data-stage]");
      if (!button) return;
      const host = button.closest(".studio-player");
      host.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b===button)));
      host.querySelector(".studio-canvas").innerHTML = content(host.dataset.move,button.dataset.stage);
    });
    document.addEventListener("input", event => {
      const slider=event.target;
      if (!slider.matches(".studio-range")) return;
      const host=slider.closest(".wipe");
      host.querySelector(".wt").style.clipPath="inset(0 "+(100-slider.value)+"% 0 0)";
      host.style.setProperty("--cut",slider.value+"%");
    });
  }

  function poster(ex,panels) {
    const xml = text=>String(text).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
    const labels=library[ex.id].labels, rows=Math.ceil(labels.length/2);
    const height=rows*328+112+(panels.length?285:0);
    let out='<svg xmlns="http://www.w3.org/2000/svg" width="760" height="'+height+'" viewBox="0 0 760 '+height+'" style="--ink:#fff;--ink-mus:#cfd3d9;--ink-mus-line:#161a20;font-family:sans-serif">'
      +'<rect width="100%" height="100%" rx="20" fill="#111518"/>'
      +'<text x="30" y="38" font-weight="bold" fill="'+lime+'">IRON GRAVITY  /  02</text>'
      +'<text x="30" y="80" font-size="29" fill="white" font-weight="bold">'+xml(ex.name)+'</text>';
    labels.forEach((label,i)=>{
      const x=labels.length%2 && i===labels.length-1 ? 207 : 24+(i%2)*366,y=100+Math.floor(i/2)*328;
      out+='<rect x="'+x+'" y="'+y+'" width="346" height="313" fill="#1c2227" rx="12"/>'
        +group(x+13,y,0,frames(ex.id,i),1.6)
        +'<text text-anchor="middle" fill="#edf2ec" x="'+(x+173)+'" y="'+(y+293)+'">0'+(i+1)+'  '+xml(label)+'</text>';
    });
    panels.forEach((p,i)=>{
      const position = ' x="'+(panels.length===1?120:160+i*220)+'" y="'+(rows*328+115)+'" height="252" width="'+(panels.length===1?520:220)+'"';
      out+=(typeof p === "string" ? p : p.outerHTML).replace("<svg ", "<svg"+position+" ");
    });
    return out+"</svg>";
  }
  function download(ex,panels) {
    const link=document.createElement("a");
    link.href=URL.createObjectURL(new Blob([poster(ex,panels)],{type:"image/svg+xml"}));
    link.download=ex.id+"-iron-gravity.svg";
    document.body.append(link);
    link.click();
    setTimeout(()=>{URL.revokeObjectURL(link.href);link.remove();},1500);
  }
  root.IG_STUDIO = {library,frames,svg,player,poster,download};
})(typeof window === "undefined" ? globalThis : window);

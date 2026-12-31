"use strict";
// Playbook › Play it in 3D, and Then (secondary moves). Owner, 31 Dec 2026.
const assert=require("node:assert/strict");
const {chromium}=require("playwright-core"),{launchOptions}=require("../scripts/browser"),SEED=require("../scripts/seed");
(async()=>{
 const browser=await chromium.launch(launchOptions());let passed=0,failed=0;
 async function check(name,run,opt={}){
  const c=await browser.newContext({viewport:opt.viewport||{width:390,height:844},serviceWorkers:"block",reducedMotion:opt.motion?"no-preference":"reduce",hasTouch:!!opt.touch}),p=await c.newPage(),errors=[];
  p.setDefaultTimeout(6500);p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());
  try{
   await p.goto(process.env.APP_URL);
   await p.evaluate(([seed,o])=>{localStorage.clear();localStorage.setItem("gridlock.coach.v2",JSON.stringify({...seed,fmtAsk:false,fmtDone:true,tab:"playbook",callPicked:o.noCall?false:true}));},[SEED,opt]);
   await p.reload();
   await run(p);assert.deepEqual(errors,[],"no page errors");passed++;console.log("PASS "+name);
  }catch(e){failed++;console.error("FAIL "+name+": "+e.stack);}finally{await c.close();}
 }
 const root=p=>p.locator("#root").innerText();
 // Two moves for man 1 and one for man 3, onto bunkers neither stands on.
 const setMoves=p=>p.evaluate(()=>{const ps=currentPaths(),far=curLayout().bunkers.filter(b=>b.x>50&&b.x<70&&!ps.some(q=>q.bunker===b.id));setThen(ps[0].id,"then",far[0].id);setThen(ps[0].id,"then2",far[1].id);setThen(ps[2].id,"then",far[2].id);return {ids:ps.map(q=>q.id),far:far.slice(0,3).map(b=>({id:b.id,x:b.x,y:b.y}))};});
 try{
  await check("Then sets a man's moves after the break, refuses a move to nowhere, and the field and his card show it",async p=>{
   const first=await p.evaluate(()=>currentPaths()[0]);
   await p.evaluate(id=>setThen(id,"then2",curLayout().bunkers.find(b=>b.x>60).id),first.id);
   assert.match(await root(p),/Set his first move before the one after it/);
   await p.evaluate(q=>setThen(q.id,"then",q.bunker),first);
   assert.match(await root(p),/already on that bunker/);
   assert.equal(await p.evaluate(id=>directOf(id).then,first.id),undefined,"a refused move is not kept");
   const m=await setMoves(p);
   await p.evaluate(q=>setThen(q.id,"then2",directOf(q.id).then),first);
   assert.match(await root(p),/where his first move ends/);
   assert.deepEqual(await p.evaluate(id=>[directOf(id).then,directOf(id).then2],first.id),[m.far[0].id,m.far[1].id]);
   assert.equal(await p.locator("#root svg.field path.then-run").count(),3,"each move is drawn on the flat field");
   assert.equal(await p.locator("#root svg.field path.then-run[data-then='"+m.ids[1]+"']").count(),0,"a man with no move has none drawn");
   assert.match(await p.evaluate(()=>cardLines()[0].moves),/, then /,"his card names both moves");
   assert.equal(await p.evaluate(()=>cardLines()[1].moves),"");
   // The control is on his row and reads back what was set.
   await p.getByRole("button",{name:/^Then — where he moves after he plants: /}).first().click();
   assert.equal(await p.locator("select[id^='then-then-']").inputValue(),m.far[0].id);
   assert.equal(await p.locator("select[id^='then-then2-']").inputValue(),m.far[1].id);
   await p.locator("select[id^='then-then-']").selectOption("");
   assert.deepEqual(await p.evaluate(id=>[directOf(id).then,directOf(id).then2],first.id),[undefined,undefined],"Stays where he plants takes both off");
   // It survives a relaunch, and turns with the field from the right end.
   await setMoves(p);await p.reload();
   assert.equal(await p.evaluate(id=>directOf(id).then,first.id),m.far[0].id,"kept in the season");
   const twin=await p.evaluate(id=>{const d=mirrorDirect(directOf(id));return [d.then,mirrorBunkerId(directOf(id).then)];},first.id);
   assert.equal(twin[0],twin[1],"mirrored to the twin bunker");
  });
  await check("Play it in 3D opens a modal layer that changes nothing saved, and Escape puts focus back",async p=>{
   await setMoves(p);
   const before=await p.evaluate(()=>seasonText(S));
   let requests=0;p.on("request",()=>requests++);
   await p.locator("#sim3d-open").click();
   assert.equal(await p.locator("#sim3d[role=dialog][aria-modal=true]").count(),1);
   assert.equal(await p.evaluate(()=>document.getElementById("root").closest("[inert]")!==null||document.getElementById("root").inert||[...document.body.children].filter(c=>c.id!=="sim3d"&&c.tagName!=="SCRIPT").every(c=>c.inert)),true,"everything under it is inert");
   const st=await p.evaluate(()=>sim3d.state());
   assert.equal(st.total,3,"the break and two moves");assert.equal(st.playing,false,"reduced motion opens it paused");assert.equal(st.T,0);
   assert.match(await p.locator("#sim3d .sim-note").last().innerText(),/makers' listed sizes, not measured/);
   assert.match(await p.locator("#sim-look").innerText(),/Whole field/);
   await p.keyboard.press("Escape");
   assert.equal(await p.locator("#sim3d").count(),0);
   assert.equal(await p.evaluate(()=>document.activeElement&&document.activeElement.id),"sim3d-open","focus is back on its button");
   assert.equal(await p.evaluate(()=>[...document.body.children].some(c=>c.inert)),false);
   assert.equal(await p.evaluate(()=>seasonText(S)),before,"nothing in the season changed");
   assert.equal(requests,0,"no request was made");
  });
  await check("the timeline runs the break, then each move, to the bunkers the coach set",async p=>{
   const m=await setMoves(p);
   await p.locator("#sim3d-open").click();
   const at=async T=>{await p.evaluate(t=>sim3d.seek(t),T);return p.evaluate(()=>sim3d.state());};
   const paths=await p.evaluate(()=>displayPaths().map(q=>({id:q.id,from:q.from,to:q.to})));
   const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<0.01;
   let s=await at(0);paths.forEach((q,i)=>assert.ok(near(s.men[i].xy,q.from),"man "+q.id+" starts on the line"));
   s=await at(1);paths.forEach((q,i)=>assert.ok(near(s.men[i].xy,q.to),"man "+q.id+" is planted at 1"));
   assert.match(await p.locator("#sim-phase").innerText(),/Move 1 of 2/);
   s=await at(2);
   assert.ok(near(s.men[0].xy,[m.far[0].x,m.far[0].y]),"man 1 made his first move");
   assert.ok(near(s.men[2].xy,[m.far[2].x,m.far[2].y]),"man 3 made his only move");
   assert.ok(near(s.men[1].xy,paths[1].to),"a man with no move stays where he planted");
   s=await at(3);
   assert.ok(near(s.men[0].xy,[m.far[1].x,m.far[1].y]),"man 1 made his second move");
   assert.ok(near(s.men[2].xy,[m.far[2].x,m.far[2].y]),"man 3 stays after his one move");
   assert.match(await p.locator("#sim-phase").innerText(),/All moves made/);
   s=await at(1.5);assert.equal(s.men[0].moving,true);assert.equal(s.men[1].moving,false);
   // The scrub bar holds it anywhere and never starts it.
   await p.locator("#sim-scrub").evaluate(el=>{el.value="500";el.dispatchEvent(new Event("input",{bubbles:true}));});
   s=await p.evaluate(()=>sim3d.state());assert.ok(Math.abs(s.T-1.5)<0.01);assert.equal(s.playing,false);
  });
  await check("it plays when opened, pauses on Pause and when the app loses focus, and Play again starts over",async p=>{
   await p.locator("#sim3d-open").click();
   assert.equal(await p.evaluate(()=>sim3d.state().playing),true,"it runs when he opens it");
   await p.waitForFunction(()=>sim3d.state().T>0.05);
   await p.locator("#sim-go").click();
   const held=await p.evaluate(()=>sim3d.state());assert.equal(held.playing,false);
   await p.waitForTimeout(150);assert.equal(await p.evaluate(()=>sim3d.state().T),held.T,"paused holds the moment");
   await p.locator("#sim-go").click();await p.evaluate(()=>window.dispatchEvent(new Event("blur")));
   assert.equal(await p.evaluate(()=>sim3d.state().playing),false,"losing focus pauses it");
   await p.evaluate(()=>sim3d.seek(99));
   assert.match(await p.locator("#sim-go").innerText(),/Play again/);
   await p.locator("#sim-go").click();
   await p.waitForFunction(()=>sim3d.state().playing&&sim3d.state().T<0.9);
   await p.locator("#sim-close").click();assert.equal(await p.evaluate(()=>sim3d.open),false);
  },{motion:true});
  await check("while paused the view turns, zooms, and looks at a man, a bunker or the ground",async p=>{
   await setMoves(p);await p.locator("#sim3d-open").click();await p.evaluate(()=>sim3d.seek(1));
   const box=await p.locator("#sim-canvas").boundingBox();
   const v0=await p.evaluate(()=>sim3d.state().view);
   await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();await p.mouse.move(box.x+box.width/2+90,box.y+box.height/2+40,{steps:6});await p.mouse.up();
   const v1=await p.evaluate(()=>sim3d.state().view);
   assert.notEqual(v1.yaw,v0.yaw,"a drag turns it");assert.notEqual(v1.pitch,v0.pitch);assert.equal(v1.label,"Whole field","a drag is not a tap");
   await p.getByRole("button",{name:"Closer"}).click();
   assert.ok((await p.evaluate(()=>sim3d.state().view.dist))<v1.dist);
   await p.getByRole("button",{name:"Whole field",exact:true}).click();
   const man=await p.evaluate(()=>sim3d.state().hits.find(h=>h.kind==="m"));
   await p.mouse.click(box.x+man.x,box.y+man.y);
   let v=await p.evaluate(()=>sim3d.state().view);
   assert.equal(v.follow,man.id,"a tapped man is followed");assert.match(await p.locator("#sim-look").innerText(),new RegExp("Man "+man.id));
   // He is followed: the view's centre is on him after he moves.
   await p.evaluate(()=>sim3d.seek(2));
   const s=await p.evaluate(()=>sim3d.state()),me=s.men.find(q=>q.id===man.id);
   assert.ok(Math.hypot(s.view.at[0]-me.xy[0],s.view.at[1]-me.xy[1])<0.01,"the view stays on him");
   await p.getByRole("button",{name:"Whole field",exact:true}).click();
   const bun=await p.evaluate(()=>{const st=sim3d.state(),men=st.hits.filter(h=>h.kind==="m");return st.hits.filter(h=>h.kind==="b").find(b=>men.every(m=>Math.hypot(m.x-b.x,m.y-b.y)>60));});
   await p.mouse.click(box.x+bun.x,box.y+bun.y);
   v=await p.evaluate(()=>sim3d.state().view);
   assert.equal(v.pick,"b:"+bun.id);assert.equal(v.follow,null);
   // Arrow keys and the Lanes switch.
   await p.locator("#sim-canvas").focus();const y0=v.yaw;await p.keyboard.press("ArrowRight");
   assert.notEqual(await p.evaluate(()=>sim3d.state().view.yaw),y0);
   await p.locator("#sim-lanes").click();assert.equal(await p.evaluate(()=>sim3d.state().lanes),false);
   assert.equal(await p.locator("#sim-lanes").getAttribute("aria-pressed"),"false");
   // The picture keeps the map's hand: a point on the snake side stays on the same side of screen as on the flat map.
   await p.getByRole("button",{name:"Whole field",exact:true}).click();
   const side=await p.evaluate(()=>{const W=fieldW(),H=fieldH();return [sim3d.point([10,H/2,0]).x<sim3d.point([W-10,H/2,0]).x,sim3d.point([W/2,10,0]).y<sim3d.point([W/2,H-10,0]).y];});
   assert.deepEqual(side,[true,true],"left stays left and the far tape stays far");
  });
  await check("every kind has a maker's listed height for the picture, and Sightlines' rule is untouched",async p=>{
   const r=await p.evaluate(()=>({kinds:BUNKER_KINDS.map(k=>k.n),listed:sim3d.heights,sight:BUNKER_HEIGHT_M,
     used:[...new Set(Object.values(LAYOUTS).flatMap(L=>L.bunkers.map(b=>b.n)))],
     md:sim3d.mesh(curLayout().bunkers.find(b=>b.n==="MD")),sb:sim3d.mesh(curLayout().bunkers.find(b=>b.n==="SB")),
     flat:sim3d.mesh({id:"Zz#1",n:"Zz",t:"can",w:4,h:4,x:20,y:20})}));
   r.kinds.forEach(n=>assert.ok(r.listed[n]>0.5&&r.listed[n]<3,n+" has a listed height"));
   r.used.forEach(n=>assert.ok(r.listed[n],"a kind on a measured field has one: "+n));
   assert.deepEqual(r.sight,{SB:0.76,Ck:1.0},"Sightlines still reads only its two sourced kinds");
   assert.ok(r.md.faces.every(f=>f.pts.length===3),"a dorito comes to a point");
   const top=Math.max(...r.sb.faces.flatMap(f=>f.pts.map(q=>q[2])));
   assert.ok(Math.abs(top-0.76*3.28084)<0.001,"a snake beam stands at its listed height");
   assert.equal(r.flat.flat,true,"a kind with no listed height is drawn flat, never guessed");
  });
  await check("Their break runs a call he picks from the other end, in blue, with the open lines counted and no winner said",async p=>{
   await p.locator("#sim3d-open").click();
   assert.equal(await p.evaluate(()=>sim3d.state().them.length),0,"nobody until he picks");
   assert.equal(await p.locator("#sim-lines").isVisible(),false);assert.equal(await p.locator("#sim-open").isVisible(),false);
   const opts=await p.locator("#sim-opp option").allInnerTexts();
   assert.match(opts[0],/Nobody/);assert.ok(opts.some(o=>/What if they run Blitz/.test(o)));
   assert.ok(!opts.some(o=>/the read|logged/.test(o)),"no read and no five is offered with nobody in the right pit");
   await p.locator("#sim-opp").selectOption("call:blitz");
   const r=await p.evaluate(()=>{sim3d.seek(0);const a=sim3d.state();sim3d.seek(1);const b=sim3d.state();return {a,b,W:fieldW(),end:ourEnd(),plants:BREAK_PLANTS[S.layoutKey].blitz,twins:BREAK_PLANTS[S.layoutKey].blitz.map(mirrorBunkerId),at:BREAK_PLANTS[S.layoutKey].blitz.map(id=>{const t=curLayout().bunkers.find(x=>x.id===mirrorBunkerId(id));return [t.x,t.y];})};});
   assert.equal(r.end,"left");assert.equal(r.a.them.length,5);
   r.a.them.forEach(m=>assert.ok(m.xy[0]>r.W-5,"their man "+m.id+" starts at the far end"));
   r.a.men.forEach(m=>assert.ok(m.xy[0]<5,"yours start at your end"));
   assert.deepEqual(r.b.them.map(m=>m.bunker),r.twins,"they plant on the twins of the call's five");
   r.b.them.forEach((m,i)=>assert.ok(Math.hypot(m.xy[0]-r.at[i][0],m.xy[1]-r.at[i][1])<6,"their man "+m.id+" is at his bunker"));
   assert.match(await p.locator("#sim-oppnote").innerText(),/as the app plants it on this field\. Their real five may stand differently/);
   assert.match(await p.locator("#sim-open").innerText(),/^Open lines now: \d of your 5 on theirs · \d of their 5 on yours$/);
   // The count is the pairs with nothing between them, checked against the field's own boxes.
   const chk=await p.evaluate(()=>{const st=sim3d.state(),L=curLayout().bunkers;const own=(o,q)=>bunkerBoxes(o).some(k=>Math.abs(q[0]-k.x)<=k.w/2+1.5&&Math.abs(q[1]-k.y)<=k.h/2+1.5);const open=(a,c)=>!L.some(o=>!own(o,a)&&!own(o,c)&&bunkerBoxes(o).some(k=>segHitsBox(a[0],a[1],c[0],c[1],k.x,k.y,k.w/2,k.h/2)));const want=[];st.men.forEach(a=>st.them.forEach(c=>{if(open(a.xy,c.xy))want.push([a.id,c.id]);}));return {want,got:st.open};});
   assert.deepEqual(chk.got,chk.want);
   assert.doesNotMatch(await p.locator("#sim3d").innerText(),/\bwins?\b|\bwon\b|shot out|eliminat|%|odds/i,"it never says who wins or gives odds");
   // A tap on one of theirs follows him; Open lines switches off; Nobody clears them.
   const box=await p.locator("#sim-canvas").boundingBox(),t=await p.evaluate(()=>{const st=sim3d.state(),o=st.hits.filter(h=>h.kind!=="t");const far=h=>Math.min(...o.map(q=>Math.hypot(q.x-h.x,q.y-h.y)));return st.hits.filter(h=>h.kind==="t").sort((a,c)=>far(c)-far(a))[0];});
   await p.mouse.click(box.x+t.x,box.y+t.y);
   assert.match(await p.locator("#sim-look").innerText(),new RegExp("Their man "+t.id));
   await p.locator("#sim-lines").click();assert.equal(await p.evaluate(()=>sim3d.state().lines),false);
   await p.locator("#sim-opp").selectOption("");
   const end=await p.evaluate(()=>sim3d.state());assert.equal(end.them.length,0);assert.equal(end.view.follow,null,"the view lets go of a man who is gone");
  });
  await check("their logged five, the read and their logged lanes are offered only from what was logged",async p=>{
   const info=await p.evaluate(()=>{
    const team=boardTeam("Rejects");setPitTeam("right",team);if(!curMatch().vs)playPit();
    const L=curLayout(),far=L.bunkers.filter(b=>b.x>fieldW()/2+15).slice(0,5).map(b=>b.id);
    S.theirPick=far.slice();logTheirFive("right");
    return {team:pitOf("right").name,far,vs:matchVs()};});
   await p.locator("#sim3d-open").click();
   const opts=await p.locator("#sim-opp option").allInnerTexts();
   assert.ok(opts.some(o=>o===info.team+": the five logged on this point"),opts.join(" | "));
   assert.ok(!opts.some(o=>/the read/.test(o)),"no read under three logged calls");
   await p.locator("#sim-opp").selectOption("five");await p.evaluate(()=>sim3d.seek(1));
   const st=await p.evaluate(()=>sim3d.state());
   assert.deepEqual(st.them.map(m=>m.bunker).sort(),info.far.slice().sort(),"they plant on the bunkers he tapped");
   assert.ok(st.them.every(m=>m.lane===null),"no lane of theirs is drawn that he never logged");
   assert.match(await p.locator("#sim-oppnote").innerText(),/as you logged it on this point/);
  });
  await check("a lane runs to where it lands, says how far, and with a speed chosen the paint flies it and says how long",async p=>{
   const set=await p.evaluate(()=>{const ps=currentPaths(),L=curLayout();const tgt=L.bunkers.find(b=>b.x>fieldW()/2+20);setDirect(ps[0].id,"shot",tgt.id);setDirect(ps[1].id,"shot","@0");setDirect(ps[1].id,"shot2","@-45");return {a:ps[0].id,b:ps[1].id,tgt:{id:tgt.id,x:tgt.x,y:tgt.y}};});
   await p.locator("#sim3d-open").click();await p.evaluate(()=>sim3d.seek(1));
   let st=await p.evaluate(()=>sim3d.state());
   assert.equal(st.fps,0,"no speed is shipped");assert.equal(st.shots.length,3,"only lanes he set, never the facing stub");
   assert.ok(st.shots.every(x=>x.secs===null),"no time without a speed");assert.equal(st.painting,false,"nothing flies without a speed");
   const a=st.shots.find(x=>x.id===set.a),me=st.men.find(m=>m.id===set.a);
   assert.equal(a.lands,set.tgt.id);assert.ok(Math.abs(a.ft-Math.hypot(set.tgt.x-me.xy[0],set.tgt.y-me.xy[1]))<1.5,"the length is the distance on the measured field");
   // A direction lane ends on the first footprint in the way or the field's edge, never a fixed stub.
   const chk=await p.evaluate(id=>{const st=sim3d.state(),W=fieldW(),H=fieldH(),L=curLayout().bunkers;return st.shots.filter(x=>x.id===id).map(x=>{const inBox=L.find(o=>bunkerBoxes(o).some(k=>Math.abs(x.to[0]-k.x)<=k.w/2+0.01&&Math.abs(x.to[1]-k.y)<=k.h/2+0.01));const edge=x.to[0]<=0.01||x.to[1]<=0.01||x.to[0]>=W-0.01||x.to[1]>=H-0.01;return {lands:x.lands,inBox:inBox?inBox.id:null,edge,second:x.second};});},set.b);
   assert.equal(chk.length,2);chk.forEach(c=>assert.ok(c.lands?c.inBox===c.lands:c.edge,JSON.stringify(c)));
   assert.match(await p.locator("#sim-shots").innerText(),/3 lanes drawn to where they land/);
   // Choosing the speed gives the time: distance over speed, said as the least it takes.
   await p.locator("#sim-fps").selectOption("280");
   st=await p.evaluate(()=>sim3d.state());
   st.shots.forEach(x=>assert.ok(Math.abs(x.secs-x.ft/280)<1e-9));
   assert.match(await p.locator("#sim-shots").innerText(),/real paint slows, so it takes at least that long/);
   assert.equal(st.painting,false,"reduced motion: the time shows and nothing flies");
   const box=await p.locator("#sim-canvas").boundingBox(),man=st.hits.find(h=>h.kind==="m"&&h.id===set.a);
   await p.mouse.click(box.x+man.x,box.y+man.y);
   assert.match(await p.locator("#sim-shots").innerText(),new RegExp("^Lane to .+: \\d+ ft · \\d\\.\\d\\d s or more"));
   await p.locator("#sim-close").click();await p.locator("#sim3d-open").click();
   assert.equal(await p.locator("#sim-fps").inputValue(),"280","his speed is kept while the app is open");
   assert.equal(await p.evaluate(()=>Object.keys(S).some(k=>/fps/i.test(k))),false,"and never saved in the season");
  });
  await check("with motion allowed the paint flies while paused and stops when the app loses focus",async p=>{
   await p.evaluate(()=>setDirect(currentPaths()[0].id,"shot","@0"));
   await p.locator("#sim3d-open").click();await p.locator("#sim-go").click();
   assert.equal(await p.evaluate(()=>sim3d.state().painting),false);
   await p.locator("#sim-fps").selectOption("300");
   assert.deepEqual(await p.evaluate(()=>[sim3d.state().playing,sim3d.state().painting]),[false,true]);
   await p.evaluate(()=>window.dispatchEvent(new Event("blur")));
   assert.equal(await p.evaluate(()=>sim3d.state().painting),false,"it stops with the app out of focus");
   await p.evaluate(()=>window.dispatchEvent(new Event("focus")));
   assert.equal(await p.evaluate(()=>sim3d.state().painting),true);
   await p.locator("#sim-lanes").click();assert.equal(await p.evaluate(()=>sim3d.state().painting),false,"no lanes, no paint");
  },{motion:true});
  await check("with no call picked it says so and opens nothing",async p=>{
   await p.evaluate(()=>openSim3d());
   assert.equal(await p.locator("#sim3d").count(),0);assert.match(await root(p),/Pick the call first/);
  },{noCall:true});
  for(const [w,h] of [[390,844],[320,568],[768,1024],[844,390],[1180,820]])
   await check(`${w}x${h} every control is a 44 px target on screen and the field has room`,async p=>{
    await setMoves(p);await p.locator("#sim3d-open").click();await p.evaluate(()=>sim3d.seek(1.4));
    // With their break on, every control the view has is showing.
    // On a short screen the two pickers open from a button beside Close.
    if(h<=640){assert.equal(await p.locator("#sim-opp").isVisible(),false);await p.locator("#sim-moreb").click();assert.equal(await p.locator("#sim-moreb").getAttribute("aria-expanded"),"true");}
    else assert.equal(await p.locator("#sim-moreb").isVisible(),false);
    await p.locator("#sim-opp").selectOption("call:blitz");await p.locator("#sim-fps").selectOption("280");
    assert.equal(await p.locator("#sim-lines").isVisible(),true);
    const r=await p.evaluate(()=>({b:[...document.querySelectorAll("#sim3d button,#sim3d input,#sim3d select")].filter(e=>e.getClientRects().length).map(e=>{const q=e.getBoundingClientRect();return {n:e.getAttribute("aria-label")||(e.labels&&e.labels[0]&&e.labels[0].textContent)||e.textContent,w:q.width,h:q.height,l:q.left,r:q.right,t:q.top,b:q.bottom};}),c:document.getElementById("sim-canvas").getBoundingClientRect().toJSON(),vw:innerWidth,vh:innerHeight,sw:document.getElementById("sim3d").scrollWidth}));
    r.b.forEach(b=>{assert.ok(b.w>=43.5&&b.h>=43.5,b.n+" is 44 px");assert.ok(b.l>=0&&b.r<=r.vw+0.5&&b.t>=0&&b.b<=r.vh+0.5,b.n+" is on screen");});
    assert.ok(r.c.height>=120&&r.c.width>=r.vw*0.8,"the field has room: "+r.c.height);
    assert.ok(r.sw<=r.vw,"no sideways scroll");
    const names=r.b.map(b=>b.n);assert.ok(names.every(n=>n&&n.trim()),"every control has a name");
    // A real touch drag turns it on a phone.
    if(w<500){const y0=await p.evaluate(()=>sim3d.state().view.yaw);const cx=r.c.left+r.c.width/2,cy=r.c.top+r.c.height/2;
     await p.locator("#sim-canvas").evaluate((el,[cx,cy])=>{const f=(t,x,y)=>el.dispatchEvent(new PointerEvent(t,{pointerId:7,pointerType:"touch",clientX:x,clientY:y,bubbles:true,cancelable:true}));f("pointerdown",cx,cy);for(let i=1;i<=6;i++)f("pointermove",cx+i*12,cy);f("pointerup",cx+72,cy);},[cx,cy]);
     assert.notEqual(await p.evaluate(()=>sim3d.state().view.yaw),y0);}
   },{viewport:{width:w,height:h},touch:w<500});
 }finally{await browser.close();}
 console.log(`${passed} passed, ${failed} failed`);process.exit(failed?1:0);
})();

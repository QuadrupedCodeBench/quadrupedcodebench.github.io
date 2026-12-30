'use strict';
(() => {
  const byId = id => document.getElementById(id);
  const {tasks, results, runs} = BENCHMARK;
  const make = (tag, text, cls) => {
    const el = document.createElement(tag);
    if(text != null) el.textContent = text;
    if(cls) el.className = cls;
    return el;
  };
  const linkBtn = (label, callback, cls) => {
    const el = make('button',label,cls);
    el.type = 'button';
    el.addEventListener('click',callback);
    return el;
  };
  const image = (file, alt) => {
    const el=make('img');
    el.alt=alt; el.loading='lazy'; el.src=file;
    return el;
  };
  const press = (el,val) => el.setAttribute('aria-pressed',String(val));
  function tabs(id, names, onSelect, initial=0){
    const area=byId(id);
    function set(i, notify=true) {
      buttons.forEach((b,j)=>press(b,j===i));
      if(notify) onSelect(i);
    }
    const buttons=names.map((name,i)=>linkBtn(name,()=>set(i)));
    area.replaceChildren(...buttons);
    set(initial);
    return set;
  }
  const rangePaint = slider => slider.style.setProperty('--pct',100*slider.value/slider.max+'%');
  const toStr = n => String(n).padStart(2,'0');
  const pretty = s => s.replaceAll(' -> ',' → ');
  const names=['Recycling area','Single sidewalk','Residential street','Loading zone','Torii gate','Bar street','Dining patio','Bike lane','Construction zone','Intersection','Park trail','Fountain plaza'];
  const sceneName = i=>'Scene '+toStr(i)+' · '+names[i-1];
  const scenePath = n=>'media/scenes/'+(n===5?'05-unitree':toStr(n));
  const menu=byId('menu'), nav=byId('contents');
  function menuState(open){
    nav.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',String(open));
    menu.lastElementChild.textContent=open?'×':'☰';
  }
  menu.onclick=()=>menuState(!nav.classList.contains('open'));
  document.addEventListener('click',event=>{if(!menu.contains(event.target))menuState(false)});
  const sections=[...document.querySelectorAll('main section')], links=[...nav.querySelectorAll('a')];
  function syncNav(){
    let id=sections.filter(s=>s.getBoundingClientRect().top<=Math.min(190,innerHeight*.3)).at(-1)?.id;
    if(window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-3) id='resources';
    for(const a of links){
      if(a.hash==='#'+id) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
  }
  window.addEventListener('scroll',syncNav,{passive:true});
  window.addEventListener('resize',syncNav);
  const icons={
    play:'<path d="M5 3L21 12 5 21Z"/>',
    pause:'<path d="M5 4H10V20H5ZM14 4H19V20H14Z"/>',
    next:'<path d="M4 4L16 12 4 20ZM17 4H20V20H17Z"/>',
    full:'<path d="M3 3H10V5H5V10H3ZM14 3H21V10H19V5H14ZM3 14H5V19H10V21H3ZM19 14H21V21H14V19H19Z"/>'
  };
  const icon=(el,k)=>{el.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24">'+icons[k]+'</svg>'};
  const tour=byId('tour'), player=byId('player'), toggle=byId('toggleVideo'), progress=byId('progress');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const route=[5,11,7,12,6];
  let shot=0, allowTour=!reduced, onScreen=true;
  const modal=byId('viewer'), modalBody=byId('modalBody'), modalFoot=byId('modalFoot');
  function playTour(){
    if(allowTour && onScreen && !document.hidden && !modal.open) tour.play().catch(()=>{});
    else tour.pause();
  }
  function playState(){
    icon(toggle,tour.paused?'play':'pause');
    toggle.setAttribute('aria-label',tour.paused?'Play scene video':'Pause scene video');
  }
  function showTime(){
    const duration=tour.duration || 10;
    const time=Math.floor(tour.currentTime || 0);
    progress.value=1000*tour.currentTime/duration || 0;
    progress.setAttribute('aria-valuetext',time+' seconds of '+Math.round(duration));
    rangePaint(progress);
    byId('clock').textContent='0:'+toStr(time)+' / 0:'+toStr(Math.round(duration));
  }
  function changeShot(j, start=true){
    shot=j;
    const scene=route[shot];
    chapters.forEach((el,i)=>press(el,shot===i));
    byId('shotLabel').textContent=sceneName(scene);
    tour.setAttribute('aria-label','Go2 navigation in '+names[scene-1]);
    const base=scenePath(scene);
    if(tour.getAttribute('src')!==base+'.mp4'){
      tour.poster=base+'.jpg';
      tour.src=base+'.mp4';
    }
    if(start) {allowTour=true;playTour()}
    showTime();
  }
  const chapters=route.map((n,i)=>{
    const b=linkBtn('',()=>changeShot(i)); b.title=sceneName(n);
    b.setAttribute('aria-label',b.title);
    byId('chapters').append(b);
    return b;
  });
  tour.controls=false; tour.muted=true;
  player.querySelector('.playerFooter').hidden=false;
  tour.onplay=playState; tour.onpause=playState;
  tour.ontimeupdate=showTime; tour.onloadedmetadata=showTime;
  const nextShot=()=>changeShot((shot+1)%route.length);
  tour.onended=()=>{if(reduced){allowTour=false;playState()}else nextShot()};
  byId('nextVideo').onclick=nextShot;
  toggle.onclick=tour.onclick=()=>{allowTour=tour.paused;playTour()};
  progress.oninput=()=>{if(tour.duration)tour.currentTime=tour.duration*progress.value/1000;rangePaint(progress)};
  byId('fullVideo').onclick=async()=>{
    if(document.fullscreenElement) return document.exitFullscreen();
    if(player.classList.contains('expanded')) {player.classList.remove('expanded');return}
    if(player.requestFullscreen)try{ await player.requestFullscreen();return }catch{}
    if(tour.webkitEnterFullscreen)tour.webkitEnterFullscreen();
    else player.classList.add('expanded');
  };
  icon(byId('nextVideo'),'next');icon(byId('fullVideo'),'full');
  changeShot(0,false);playState();playTour();
  new IntersectionObserver(([e])=>{onScreen=e.isIntersecting;playTour()}).observe(player);
  document.addEventListener('visibilitychange',()=>{playTour();if(document.hidden)pauseRun()});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){menuState(false);player.classList.remove('expanded')}
  });
  function openModal(title){
    byId('modalTitle').textContent=title;
    tour.pause();
    pauseRun();
    modal.showModal();
    byId('closeModal').focus({preventScroll:true});
  }
  function photo(file, title){
    modalBody.replaceChildren(image(file,title));
    modalFoot.replaceChildren();
    openModal(title);
  }
  byId('closeModal').onclick=()=>modal.close();
  modal.addEventListener('click',e=>{
    if(e.target!==modal)return;
    const box=modal.getBoundingClientRect();
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)modal.close();
  });
  modal.onclose=()=>{
    const v=modalBody.querySelector('video');
    if(v)v.pause();
    modalBody.replaceChildren();modalFoot.replaceChildren();playTour();
  };
  for(const el of document.querySelectorAll('[data-photo]')) {
    el.onclick=()=>photo(el.dataset.photo,el.dataset.caption);
    el.setAttribute('aria-label','Enlarge '+el.dataset.caption);
  }

  const categories=[...new Set(tasks.map(t=>t.category))];
  const defaults=['Path-13','Order-11','Search-19','QA-06','Inspection-06'];
  const criteria=[
    'Reach the goal within 0.45 m of its center.',
    'Enter each waypoint within 0.40 m of its center in the specified order.',
    'Submit one photo within the capture radius. The target must meet the size and coverage criteria and reach a shape IoU of at least 0.55. Tagged targets also require 12 visible tag pixels.',
    'Match every requested field. A five-digit code must match exactly.',
    'Report each abnormal object and its state exactly once with no extra detections.'
  ];
  let category=0, family=[];
  const pick=byId('taskSelect');
  function taskView(id) {
    const task=family.find(t=>t.id===id);
    pick.value=id;
    byId('taskCounter').textContent=toStr(family.indexOf(task)+1)+' / '+family.length;
    byId('taskTitle').textContent=pretty(task.title);
    byId('instruction').textContent=pretty(task.instruction);
    byId('criterion').textContent=criteria[category];
    byId('reference').textContent=pretty(task.reference);
    byId('answer').open=false;
    const src='media/tasks/'+id+'.jpg', label=id+' · Starting view in '+task.environment;
    byId('taskStill').src=src;byId('taskStill').alt=label;
    byId('taskImage').onclick=()=>photo(src,label);
    byId('taskMeta').textContent=sceneName(+task.scene)+' · Initial view';
    defaults[category]=id;
  }
  const setCategory=tabs('familyTabs',categories, i=>{
    category=i;
    family=tasks.filter(t=>t.category===categories[i]);
    pick.replaceChildren(...family.map(t=>new Option(t.id+' · '+pretty(t.title),t.id)));
    taskView(defaults[i]);
  });
  pick.onchange=()=>taskView(pick.value);
  const stepTask=n=>taskView(family[(pick.selectedIndex+n+family.length)%family.length].id);
  byId('prevTask').onclick=()=>stepTask(-1);byId('nextTask').onclick=()=>stepTask(1);
  function jumpTask(task){
    modal.close();
    const i=categories.indexOf(task.category);
    defaults[i]=task.id;
    setCategory(i);
    location.hash='tasks';
    byId('tasks').scrollIntoView({block:'start'});
    pick.focus({preventScroll:true});
  }
  function showScene(n){
    const el=make('video');el.controls=true;el.muted=true;el.playsInline=true;
    el.src=scenePath(n)+'.mp4';el.poster=scenePath(n)+'.jpg';
    el.setAttribute('aria-label',sceneName(n)+' simulation');
    const choices=make('div',null,'modalLinks');
    const group=tasks.filter(t=>+t.scene===n);
    for(const t of group){
      const btn=linkBtn(t.id,()=>jumpTask(t));btn.title=t.title;choices.append(btn);
    }
    modalBody.replaceChildren(el);
    modalFoot.replaceChildren(make('p','Explore the nine tasks in this scene'),choices);
    openModal('Scene '+toStr(n)+' · '+group[0].environment);
    el.play().catch(()=>{});
  }
  function tile(src,caption,callback,pre='',clip=false){
    const b=linkBtn('',callback,'item');
    const wrap=make('span',null,'imgbox'+(clip?' clip':''));
    wrap.append(image(src,''));
    const cap=make('span',null,'cap');
    if(pre)cap.append(make('b',pre),' · ');
    cap.append(caption);b.append(wrap,cap);
    b.setAttribute('aria-label',((clip?'Play ':'Enlarge ')+pre+' '+caption).trim());
    return b;
  }
  names.forEach((name,i)=>byId('sceneGrid').append(tile(scenePath(i+1)+'.jpg',name,()=>showScene(i+1),'Scene '+toStr(i+1),true)));

  const galleries=[
    [['item-51','Yellow scooter'],['item-52','Fire hydrant'],['item-30','Road bicycle'],['item-47','Striped ball'],['item-4','Overturned cart'],['item-54','Motorcycle']],
    [['view-5','Menu board'],['view-11','Pickup sign'],['view-13','Incident marker'],['item-14','Doorplate'],['item-16','Color and shape sequence'],['item-22','Inspection tag'],['item-17','Souvenir bag code'],['item-20','Cabinet lock'],['view-9','Entrance directions']],
    [['view-1','Yellow goal ring'],['waypoints','Park waypoints'],['view-7','Checkpoint C'],['view-3','Blocked approach'],['view-26','Construction detour'],['view-27','Fallen bicycle'],['view-28','Tipped cart'],['view-29','Park trail'],['view-4','Chalkboard in the alley']],
  ];
  function asset(id){return 'media/assets/'+id+'.jpg'}
  tabs('assetTabs',['Objects','Signs and labels','Routes and obstacles'],i=>{
    byId('assetGrid').replaceChildren(...galleries[i].map(([id,caption])=>tile(asset(id),caption,()=>photo(asset(id),caption))));
  });
  const effects=[
    ['Scooter smoke','Inspection-06','Smoke rises from the parked scooter along the dining street.',[15,16,17]],
    ['Archway fire','Inspection-04','A fire is visible between the columns near the loading zone.',[18,19,20]],
    ['Hydrant leak','Inspection-03','A damaged hydrant sprays water beside the parked vehicles.',[21,22,23]],
    ['Bin smoke','Inspection-02','A plume rises above the waste collection bin on the residential walkway.',['media/tasks/Inspection-02.jpg',asset('bin-02'),asset('bin-03')]]
  ];
  tabs('effectTabs',effects.map(e=>e[0]),i=>{
    const [name,id,detail,frames]=effects[i];
    byId('effectGrid').replaceChildren(...frames.map((f,j)=>{
      const src=typeof f==='number'?asset('view-'+f):f;
      const frame='t'+(j+1);
      return tile(src,frame,()=>photo(src,id+' · '+name+' · '+frame));
    }));
    byId('effectNote').textContent=id+' · '+detail;
  });

  let playback=0, currentRun, lastStamp, frameEls=[], replayPosition=0;
  const bar=byId('runProgress'), play=byId('playRun');
  function pauseRun(){
    cancelAnimationFrame(playback); playback=0;
    play.textContent=+bar.value===1000?'Replay':'Play';
  }
  function displayRun(){
    const fraction=bar.value/1000;
    rangePaint(bar);
    byId('runPct').value=Math.round(fraction*100)+'%';
    currentRun.runs.forEach((run,i)=>{
      const index=Math.round(fraction*(run.frames.length-1));
      const path='media/runs/'+run.frames[index];
      const {frame,count}=frameEls[i];
      if(frame.getAttribute('src')===path)return;
      frame.src=path;
      frame.alt=currentRun.id+', '+run.method+', recorded view '+(index+1);
      count.textContent='Recorded view '+(index+1)+' / '+run.frames.length;
    });
  }
  function tick(ts){
    const previous=lastStamp||ts;
    lastStamp=ts;
    replayPosition=Math.min(1000,replayPosition+(ts-previous)/14);
    bar.value=replayPosition;
    displayRun();
    if(+bar.value===1000)pauseRun();
    else playback=requestAnimationFrame(tick);
  }
  function playRuns(){
    if(playback)return pauseRun();
    if(+bar.value===1000)bar.value=0;
    replayPosition=Number(bar.value);lastStamp=0;play.textContent='Pause';
    playback=requestAnimationFrame(tick);
  }
  play.onclick=playRuns;
  bar.oninput=()=>{pauseRun();displayRun()};
  byId('resetRun').onclick=()=>{bar.value=0;pauseRun();displayRun()};
  new IntersectionObserver(([e])=>{if(!e.isIntersecting)pauseRun()}).observe(byId('runs'));
  const commentary=[
    'A wheeled bin blocks the route. With Action-as-Policy, the robot clears the bin but turns back and exhausts its budget. The program uses LiDAR to find a gap, then steers toward the yellow ring.',
    'Without Zoom the model approaches the door handle and guesses 01234. QuadLoop returns a crop of the plate, and the model correctly reports the right side of the door and the number 24488.',
    'Without the map the robot passes 0.516 m from waypoint B, outside the 0.40 m radius. With the map it turns to recover B, passes within 0.115 m and completes the route.'
  ];
  function stillFigure(file,caption){
    const fig=make('figure');
    const btn=linkBtn('',()=>photo(file,caption),'enlarge');btn.append(image(file,caption));
    fig.append(btn,make('figcaption',caption));
    return fig;
  }
  tabs('runTabs',['Path-13 · Detour','QA-02 · Doorplate','Order-09 · Waypoints'],i=>{
    currentRun=runs[i];
    const target=byId('runPair');target.replaceChildren();
    frameEls=currentRun.runs.map(run=>{
      const figure=make('figure'), header=make('div',null,'resultHead');
      header.append(make('strong',run.method),make('span',run.passed?'Success':'Failure',run.passed?'pass':'fail'));
      const frame=make('img',null,'replayImg');
      const count=make('span');
      const caption=make('figcaption',run.steps+' steps · '+run.calls+' calls · '+run.distance.toFixed(2)+' m','runMetrics');
      caption.append(count);figure.append(header,frame,caption);target.append(figure);
      return {frame,count};
    });
    bar.value=0;pauseRun();displayRun();
    byId('runText').textContent=commentary[i];
    const box=byId('extraViews');box.replaceChildren();
    if(i===1){
      const g=make('div',null,'pair');
      g.append(stillFigure('media/runs/qa02/05.jpg','Turn 4 · Default view'),stillFigure('media/runs/zoom.jpg','Turn 5 · On-demand Zoom'));
      box.append(g);
    }else if(i===2){
      const g=make('div',null,'grid');
      for(const [turn,label] of [[18,'Heading check'],[27,'Waypoint B'],[59,'Waypoint C']]){
        g.append(stillFigure('media/runs/map'+turn+'.jpg','Turn '+turn+' · '+label));
      }
      box.append(g);
    }
  });

  const experiments=[
    [2,'Action vs. Code','Five models use Action-as-Policy or Code-as-Policy on the same tasks. Each robot API call counts toward the step budget.'],
    [3,'QuadLoop','Three models use Code-as-Policy with and without QuadLoop under both harnesses.'],
    [4,'Ablation','Each variant of QuadLoop omits one component. The three models run under ReAct.'],
    [5,'Transfer','Action and Code receive the same Zoom and Map components. Full QuadLoop also includes Submission Guard. All runs use ReAct.']
  ];
  const metrics={
    success:{keys:['sr','path','order','search','qa','inspection'],labels:['Overall','Path','Order','Search','QA','Inspect.'],units:'Success rates (%) • Overall covers 108 episodes. Scene Inspection has 12 tasks and each other category has 24.',measure:'Overall success rate (%)',key:'sr'},
    cost:{keys:['sr','calls','input','output'],labels:['SR (%)','Model calls','Input tokens','Output tokens'],units:'Mean model calls and token counts per episode, including failed attempts. SR denotes success rate.',measure:'Model calls per episode',key:'calls'},
    safety:{keys:['sr','fr','ccr','ocr'],labels:['SR (%)','Falls','Chassis hits','Body contacts'],units:'Percentage of episodes with a fall, a chassis collision or a whole-body obstacle contact. An episode can count toward more than one event type.',measure:'Whole-body obstacle contact rate (%)',key:'ocr'},
    progress:{keys:['eff','hit','seen','f1'],labels:['Efficiency','Hit','Seen','F1'],units:'Path efficiency on successful runs (%), waypoints reached in order (%), targets visible in at least one model input (%) and mean inspection F1 (0–1).',measure:'Mean ordered waypoint hit rate (%)',key:'hit'}
  };
  const format=(v,k)=>k==='input'||k==='output'?Math.round(v).toLocaleString('en-US'):v.toFixed(k==='f1'?3:1);
  const harness=byId('harness'), metric=byId('metric');
  const methods={Action:'Action-as-Policy',Code:'Code-as-Policy','Action+Zoom+Map':'Action + Zoom + Map','Code+Zoom+Map':'Code + Zoom + Map','w/o Map':'Without Map','w/o Zoom':'Without Zoom','w/o Guard':'Without Guard'};
  let tableNo=2;
  // Keep each row identifiable when a narrow screen stacks the first three columns.
  function addCompactLabels(cell,harnessName,methodName){
    cell.append(make('span',' · '+harnessName,'compactHarness'),make('span',methodName,'compactMethod'));
  }
  if('ResizeObserver' in window){
    const tableObserver=new ResizeObserver(entries=>{
      for(const {target} of entries){
        const wrapper=target.closest('.scrollTable');
        wrapper.classList.toggle('canScroll',wrapper.scrollWidth>wrapper.clientWidth+1);
      }
    });
    for(const wrapper of document.querySelectorAll('.scrollTable')){
      tableObserver.observe(wrapper);
      tableObserver.observe(wrapper.querySelector('table'));
    }
  }
  function renderResults(){
    const rows=results.filter(r=>r.table===tableNo&&(harness.value==='All'||r.harness===harness.value));
    const spec=metrics[metric.value];
    const groups=[...new Set(rows.map(r=>r.method))];
    const means=groups.map(g=>{
      const a=rows.filter(r=>r.method===g);
      return a.reduce((acc,r)=>acc+r[spec.key],0)/a.length;
    });
    const drawings=byId('bars');
    const max=spec.key==='calls'?Math.ceil(Math.max(...means)/10)*10:100;
    drawings.replaceChildren(make('h3',spec.measure+' · '+(harness.value==='All'?'Both harnesses':harness.value)));
    groups.forEach((g,i)=>{
      const v=means[i], label=methods[g]||g;
      const line=make('div',null,'rowbar'), track=make('span',null,'track');
      const rect=make('i');rect.style.width=(100*v/max)+'%';
      track.append(rect);
      line.append(make('span',label),track,make('strong',format(v,spec.key)+(spec.key==='calls'?'':'%')));
      drawings.append(line);
    });
    const table=byId('resultTable');table.replaceChildren();
    const h=table.createTHead().insertRow();
    const names=['Model','Harness','Method',...spec.labels];
    for(const [i,label] of names.entries()){
      const th=make('th',label,i<3?'left':'');th.scope='col';h.append(th);
      if(i===0)addCompactLabels(th,'Harness','Method');
    }
    const body=table.createTBody();
    rows.forEach((row,i)=>{
      const tr=body.insertRow(), name=make('th',row.model);
      const methodName=methods[row.method]||row.method;
      addCompactLabels(name,row.harness,methodName);
      name.scope='row';tr.append(name,make('td',row.harness,'left'),make('td',methodName,'left'));
      for(const key of spec.keys)tr.append(make('td',format(row[key],key),key===spec.key?'primary':''));
      if(rows[i+1]?.model!==row.model)tr.className='sep';
    });
    table.parentElement.scrollLeft=0;
    byId('units').textContent=spec.units;
  }
  harness.onchange=metric.onchange=renderResults;
  tabs('studyTabs',experiments.map(e=>e[1]),i=>{
    const [n,,summary]=experiments[i];tableNo=n;
    byId('studySummary').textContent=summary;
    const options=n<4?['All','ReAct','Codex']:['ReAct'];
    const previous=harness.value;
    harness.replaceChildren(...options.map(v=>new Option(v==='All'?'Both':v,v)));
    if(options.includes(previous)&&!harness.disabled)harness.value=previous;
    harness.disabled=options.length===1;
    renderResults();
  },1);
  syncNav();
})();

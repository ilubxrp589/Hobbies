(function(){
  var L=window.LEARN; if(!L) return;
  var pick=document.getElementById('lnPick'), art=document.getElementById('lnArticle');
  if(!pick||!art) return;
  var open=null, io=null;
  var chapters=L.chapters.slice().sort(function(a,b){return a.n-b.n;});
  var READING={id:'reading',n:null,title:'Further reading',short:'Where to learn more'};
  function el(tag,cls,html){var e=document.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; return e;}
  function tx(tag,cls,text){var e=el(tag,cls); e.textContent=text; return e;}
  function labelled(cls,label,text){var p=el('p',cls); p.appendChild(tx('b',null,label)); p.appendChild(document.createTextNode(' '+text)); return p;}
  // the cheat-sheet cards: scene fields are plain text, so they go in as text, not HTML
  var SET=[['Lens','lens'],['Mode','mode'],['Aperture','aperture'],['Shutter','shutter'],['ISO','iso'],['Focus','focus'],['White balance','wb'],['Drive','drive'],['Tripod','tripod']];
  function sceneCards(){
    var g=el('div','lnscenes');
    (L.scenes||[]).forEach(function(s){
      var c=el('article','lnscene'); c.dataset.scene=s.id;
      c.appendChild(tx('h3',null,s.title)); c.appendChild(tx('p','lnwhen',s.when));
      if(s.spot) c.appendChild(labelled('lnspot','Where:',s.spot));
      var dl=el('dl','lnset');
      SET.forEach(function(f){ var r=el('div'); r.appendChild(tx('dt',null,f[0])); r.appendChild(tx('dd',null,s[f[1]])); dl.appendChild(r); });
      c.appendChild(dl);
      if(s.flash) c.appendChild(labelled('lnflash','Flash:',s.flash));
      c.appendChild(labelled('lnwhy','Why:',s.why));
      c.appendChild(labelled('lnfix','If it’s too dark, change this first:',s.fixFirst));
      g.appendChild(c);
    });
    return g;
  }
  function frames(){
    if(pick.children.length){   // built once, so keyboard focus survives a chapter change
      [].forEach.call(pick.children,function(b){ b.setAttribute('aria-current',b.dataset.ch===open?'true':'false'); });
      return;
    }
    chapters.concat([READING]).forEach(function(c,i){
      var b=el('button','lnframe'); b.type='button'; b.dataset.ch=c.id;
      b.appendChild(el('span','no',c.n?'Chapter '+c.n:'More'));
      b.appendChild(el('span','t',c.title)); b.appendChild(el('span','st',c.short||''));
      b.setAttribute('aria-current',c.id===open?'true':'false');
      b.onclick=function(){ location.hash='learn-'+c.id; };
      pick.appendChild(b);
    });
  }
  function mountFigs(){
    if(io){io.disconnect(); io=null;}
    var figs=art.querySelectorAll('.lnfig[data-fig]');
    if(!figs.length||!window.LearnFigs||!window.LearnFigs.build) return;
    function mount(f){ if(f.dataset.mounted) return; f.dataset.mounted='1'; try{ window.LearnFigs.build(f.dataset.fig,f); }catch(e){ f.dataset.mountError='1'; console.warn('learn figure '+f.dataset.fig+' failed to build:',e); } }
    if(!('IntersectionObserver' in window)){ figs.forEach(mount); return; }
    io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ mount(e.target); io.unobserve(e.target); } }); },{rootMargin:'300px'});
    figs.forEach(function(f){ io.observe(f); });
  }
  function renderChapter(id){
    if(io){io.disconnect(); io=null;}
    open=id; frames(); art.innerHTML='';   // innerHTML below only takes our own authored strings from learn-data.js
    if(id==='reading'){
      art.appendChild(el('h2',null,READING.title));
      var items=L.reading||[];
      if(!items.length) art.appendChild(el('p','lnlede','Reading suggestions will appear here.'));
      items.forEach(function(r){ art.appendChild(el('p',null,'<a href="'+r.url+'" target="_blank" rel="noopener">'+r.name+'</a>'+(r.what?' — '+r.what:''))); });
      return;
    }
    var c=chapters.filter(function(x){return x.id===id;})[0]; if(!c) return;
    art.appendChild(el('h2',null,c.title)); art.appendChild(el('p','lnlede',c.lede));
    c.sections.forEach(function(s){
      var sec=el('section','lnsec'); sec.id='learn-'+s.id;
      sec.appendChild(el('h3',null,s.h)); sec.appendChild(el('p','take',s.take));
      if(s.fig&&window.LearnFigs&&window.LearnFigs.has(s.fig)){ var f=el('div','lnfig'); f.dataset.fig=s.fig; sec.appendChild(f); }   // its space is reserved in CSS until it mounts
      s.body.forEach(function(p){ sec.appendChild(el('p',null,p)); });
      if(s.id==='scenes-cards') sec.appendChild(sceneCards());
      if(s.t7&&s.t7.length){ var ul=el('ul','lnt7'); s.t7.forEach(function(t){ ul.appendChild(el('li',null,t)); }); sec.appendChild(ul); }
      if(s.try){ var lv=/^#level-([1-6])$/.exec(s.try.link||''); sec.appendChild(el('p','lntry','<b>Try it.</b> '+s.try.text+(lv?' <a href="'+s.try.link+'">Photo path, Level '+lv[1]+' →</a>':''))); }
      art.appendChild(sec);
    });
    if(c.source) art.appendChild(el('p','lnsource','Read more: <a href="'+c.source.url+'" target="_blank" rel="noopener">'+c.source.name+'</a> — '+c.source.what));
    // any other outside link in the words opens in a new tab too: inside the shared artifact the guide runs in a frame
    [].forEach.call(art.querySelectorAll('a[href^="http"]'),function(a){ a.target='_blank'; a.rel='noopener'; });
    mountFigs();
  }
  function route(hs){
    var m=/^#learn(?:-([a-z]+)(?:-(.+))?)?$/.exec(hs||'')||[];
    if(!chapters.length) return;
    var ids=chapters.map(function(c){return c.id;}).concat(['reading']);
    // a section id finds the chapter that owns it, so chapter 7's tl- sections open under "timelapse"
    var sid=m[2]?m[1]+'-'+m[2]:null;
    var owner=sid?chapters.filter(function(c){return c.sections.some(function(s){return s.id===sid;});})[0]:null;
    var ch=owner?owner.id:(ids.indexOf(m[1])>=0?m[1]:chapters[0].id);
    var changed=open!==null&&open!==ch;
    if(open!==ch) renderChapter(ch);
    if(changed&&!sid) pick.scrollIntoView({block:'start'});
    if(sid){
      var t=document.getElementById('learn-'+sid);
      if(t) setTimeout(function(){ t.scrollIntoView({block:'start'}); requestAnimationFrame(function(){ t.scrollIntoView({block:'start'}); }); },0);   // again after layout settles
    }
  }
  window.LearnTab={route:route,sectionIds:function(){ return [].map.call(art.querySelectorAll('.lnsec'),function(s){return s.id.slice(6);}); }};
  // the tab router runs before this script loads, so catch up on a deep link opened at page load
  if(/^#learn/.test(location.hash)) route(location.hash);
})();

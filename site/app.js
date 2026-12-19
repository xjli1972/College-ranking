'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const {schools, profiles, reference, initial} = JSON.parse($('#snapshot').textContent);
const factors = ['cross_yield', 'prestige', 'education', 'ai_judgment'];
const labels = ['Cross-yield', 'Prestige', 'Education', 'AI judgment'];
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const norm = value => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
const icon = path => '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="'+path+'"/></svg>';
const aliases = {
  'Massachusetts Institute of Technology':'MIT',
  'California Institute of Technology':'Caltech',
  'Georgia Institute of Technology':'Georgia Tech',
  'University of California, Berkeley':'UC Berkeley Cal',
  'University of California, Los Angeles':'UCLA',
  'University of North Carolina at Chapel Hill':'UNC',
  'University of Pennsylvania':'UPenn Penn',
  'University of Southern California':'USC',
  'University of Chicago':'UChicago',
  'University of Michigan, Ann Arbor':'UMich',
  'University of Virginia':'UVA',
  'University of Washington, Seattle':'UW Seattle',
  'University of Illinois Urbana-Champaign':'UIUC',
  'Carnegie Mellon University':'CMU',
  'University of Texas at Austin':'UT Austin',
  'University of Wisconsin-Madison':'UW Madison',
  'Washington University in St. Louis':'WashU',
  'University of Notre Dame':'Notre Dame',
  'New York University':'NYU',
  'Johns Hopkins University':'JHU',
  'Brigham Young University':'BYU',
};

function normalize(weights) {
  const total = weights.reduce((a,b) => a+b, 0);
  if (weights.length !== 4 || weights.some(v => !Number.isFinite(v) || v < 0)
      || !Number.isFinite(total) || total <= 0) {
    throw Error('Use four nonnegative numbers with at least one positive weight.');
  }
  return weights.map(w => w / total);
}

// Keep these calculations in sync with rank.py. Never rank only the visible rows.
function calculate(fractions) {
  const result = schools.map(s => {
    const points = factors.map((k,i) => s[k] * fractions[i]);
    const score = Math.round(points.reduce((a,b) => a+b, 0) * 1e9) / 1e9;
    return {...s, points, score};
  });
  result.sort((a,b) => b.score - a.score || (a.college < b.college ? -1 : a.college > b.college ? 1 : 0));
  let rank;
  result.forEach((s,i) => {
    if (!i || result[i-1].score !== s.score) rank = i+1;
    s.rank = rank;
    s.tie = i+1 !== rank || result[i+1]?.score === s.score;
  });
  return result;
}

const indexById = rows => new Map(rows.map(row => [row.campus, row]));
const published = indexById(calculate(normalize(reference)));
const baseline = indexById(calculate(normalize([50,20,20,0])));
const rankLabel = s => String(s.rank) + (s.tie ? '=' : '');
const percent = fraction => Number((fraction*100).toFixed(2))+'%';
const parts = $('#settings').elements;
const tray = $('#tray');
const order = $('#order'), filter = $('#filter'), search = $('#query');
const compare = $('#compare'), first = $('#first'), second = $('#second');
const sortKey = {place:'rank', ai:'ai_judgment', education:'education', choice:'cross_yield',
                 prestige:'prestige', name:'college'};
const searchKeys = new Map(schools.map(s => [
  s.campus, [s.college, s.college.replace('University of California, ', 'UC '), s.city, s.state,
     aliases[s.college] || '', s.city+' '+s.state].map(norm)
]));
let ranked, current, fractions, isPublished, selection, printed;
let direction = 1, sort = 'place';

function rationale(s) {
  if (isPublished && profiles[s.campus]) return esc(profiles[s.campus]);
  const old = published.get(s.campus);
  const delta = old.rank - s.rank;
  const change = delta === 0 ? 'keeps its published rank' :
      (delta > 0 ? 'moves up ' : 'moves down ') + Math.abs(delta) + (Math.abs(delta) === 1 ? ' place' : ' places');
  const points = s.points.map((v,i) => ({label:labels[i], value:v, weight:fractions[i]}))
    .filter(p => p.weight).sort((a,b) => b.value - a.value);
  const next = ranked.find(row => row.rank > s.rank);
  const breakdown = points.map(p => p.label+' contributes '+p.value.toFixed(2)+' points.').join(' ');
  let text = esc(s.college)+' '+change+' with your weights. '+breakdown;
  if (next && s.score-next.score >= .01) {
    text += ' It leads '+esc(next.college)+' by '+(s.score-next.score).toFixed(2)+' points.';
  }
  return text;
}

function rowHTML(s) {
  const name = esc(s.college);
  const cls = {Research:'research university', 'Liberal arts':'liberal arts college',
               'Other four-year':'four-year institution'}[s.type];
  const old = published.get(s.campus);
  const hint = !isPublished ? 'Published #'+rankLabel(old)
       : s.judgment_rule !== 'standard' ? 'Without AI #'+baseline.get(s.campus).rank : '';
  const bars = s.points.map(v => '<i style="width:'+v+'%;'+(v===0?'display:none':'')+'"></i>').join('');
  const display = factors.map((key,i) =>
    '<span class="measure c'+(i+1)+'">'+(fractions[i] ? s[key].toFixed(1) : 'Off')+'</span>').join('');
  const evidence = factors.map((key,i) => {
    const row = (label, value) => '<div><dt>'+label+'</dt><dd>'+value+'</dd></div>';
    let details = row('Factor score',s[key].toFixed(2)) + row('Weight', percent(fractions[i]));
    if (i===0) details += row('Direct opponents',s.observed_pairs);
    if (i===3) details += row('Reference rank','#'+rankLabel(old));
    return '<div class="breakdown"><h4>'+labels[i]+'<span>'+s.points[i].toFixed(2)+
       ' pts</span></h4><dl>'+details+'</dl></div>';
  }).join('');
  const judgment = s.judgment_rule !== 'standard' && fractions[3]
     ? '<p class="limit"><a href="#rule">Published AI rationale</a> '+esc(s.judgment_reason)+'</p>' : '';
  return `<article data-key="${s.campus}" id="school-${s.campus}">
    <details class="bio"><summary class="rowgrid" aria-label="Rank ${rankLabel(s)}, ${name}, ${s.score.toFixed(2)} points. Open profile">
      <span class="rn">${rankLabel(s)}</span>
      <span class="who"><span class="name">${name}</span>
        <small>${esc(s.city)}, ${esc(s.state)} &nbsp;/&nbsp; ${esc(s.sector)} ${cls}
        ${hint?'<span class="adj">'+hint+'</span>':''}</small></span>
      <span class="score">${s.score.toFixed(2)}</span>
      <span class="meter" aria-hidden="true">${bars}</span>${display}
      <span class="chev">${icon('m6 9 6 6 6-6')}</span>
    </summary>
    <div class="profile">
      <div class="printvals">${labels.map((l,i)=>l+' '+s[factors[i]].toFixed(1)).join(' / ')}</div>
      <div class="reason"><p>${rationale(s)}</p>${judgment}</div>
      <div class="evidence">${evidence}</div>
      <div class="actions"><a rel="noopener noreferrer" target="_blank" href="https://collegescorecard.ed.gov/school/?${s.campus}">College Scorecard ↗</a>
        <button class="textbutton" data-vs="${s.campus}">Compare ${name}</button></div>
    </div></details>
    <button data-pick="${s.campus}" aria-pressed="false" class="pick" title="Select for comparison" aria-label="Select ${name} for comparison">
     ${icon('M5 12h14M12 5v14')}${icon('m4 12 5 5L20 6')}</button>
  </article>`;
}

function render() {
  const q = norm(search.value), fl = filter.value, key = sortKey[sort];
  const parent = $('#rows');
  const rows = [...parent.children].sort((a,b) => {
    const x = current.get(+a.dataset.key), y = current.get(+b.dataset.key);
    return direction * (sort === 'name' ? x.college.localeCompare(y.college) : x[key]-y[key])
       || x.rank - y.rank;
  });
  let count = 0;
  for (const node of rows) {
    const s = current.get(+node.dataset.key);
    node.hidden = !(searchKeys.get(s.campus).some(v => v.includes(q)) &&
      [s.sector,s.type,'any'].includes(fl));
    if (!node.hidden) count++;
    parent.appendChild(node);
  }
  $('#clear').hidden = !q && fl==='any' && sort==='place' && direction===1;
  $('#showing').textContent = count+' of 100 colleges. The first column keeps the overall rank.';
  $('.none').hidden = count>0;
  for (const b of $$('[data-sort]')) {
    const active = b.dataset.sort===sort;
    b.classList.toggle('active',active);
    b.classList.toggle('asc',active && direction===1);
    b.setAttribute('aria-pressed',String(active));
  }
  syncRead();
}

function sortList(key, toggle=false) {
  direction = toggle && sort===key ? -direction : ['place','name'].includes(key) ? 1 : -1;
  sort = key;
  order.value = key;
  render();
  if ($('#list').getBoundingClientRect().top < -150) $('#list').scrollIntoView();
}

function syncRead() {
  const visible = $$('article:not([hidden]) details');
  const all = visible.length>0 && visible.every(d => d.open);
  $('#read span').textContent = all ? 'Collapse all' : 'Read all';
  $('#read').disabled = !visible.length;
  $('#read').setAttribute('aria-pressed',String(all));
}

$('#read').onclick = () => {
  const expand = $('#read').getAttribute('aria-pressed')!=='true';
  $$('article:not([hidden]) details').forEach(el => el.open=expand);
  syncRead();
};
let syncTick;
$('#rows').addEventListener('toggle', () => {
  cancelAnimationFrame(syncTick);
  syncTick = requestAnimationFrame(syncRead);
}, true);
search.oninput = filter.onchange = render;
order.onchange = () => sortList(order.value);
$$('[data-sort]').forEach(b => b.onclick = () =>
  sortList(b.dataset.sort==='score'?'place':b.dataset.sort,true));
$('#clear').onclick = $('#retry').onclick = () => {
  search.value=''; filter.value='any'; sortList('place');
};

function apply(values) {
  const input = normalize(values);
  fractions = input;
  isPublished = input.every((v,i) => Math.abs(v-reference[i]/100)<1e-12);
  ranked = calculate(fractions);
  current = indexById(ranked);
  const list = ranked.slice(0,100);
  const count = name => list.filter(s => s.type===name).length;
  const total = labels.map((l,i)=>l+' '+percent(fractions[i])).join(', ');
  $('#lead').textContent = isPublished
    ? 'The Massachusetts Institute of Technology (MIT) leads Princeton by 0.17 point. Amherst and Williams share tenth place. Berkeley and Los Angeles tie for eighteenth.'
    : (list[0].tie ? 'Several colleges share first place.' : list[0].college+' ranks first with your weights.')+
      ' The list compares all 338 colleges. Published profiles and editorial ties apply only to the reference weights.';
  $('#blurb').textContent = isPublished
    ? 'Student choice counts for 50%, prestige and education quality for 20% each, and artificial intelligence (AI) judgment for 10%. Two ties reflect editorial decisions.'
    : 'Your ranking uses '+total+'. Equal totals share a rank.';
  $('#split').textContent = total;
  $('#composition').textContent = 'This top 100 includes '+count('Research')+' research universities, '+
    count('Liberal arts')+' liberal arts colleges and '+count('Other four-year')+' other four-year institutions.';
  $('.endlist span').textContent = 'Each factor uses a 100-point scale. Bars show weighted points. An equals sign marks a tie.'+
    (list[99].score===ranked[100].score?' A tie crosses the cutoff. The list shows the first 100 alphabetically within ties. The download includes everyone.':'');
  $('#rows').innerHTML = list.map(rowHTML).join('');
  factors.forEach((k,i)=>parts.namedItem(k).value=values[i]);
  $('#weightError').textContent='';
  search.value=''; filter.value='any'; sort='place'; order.value=sort; direction=1;
  render();
  pick(null);
}
function applyForm(values) {
  try {
    apply(values);
    $('#weights').open=false;
    $('#weights summary').focus({preventScroll:true});
    $('#list').scrollIntoView();
  } catch (e) { $('#weightError').textContent=e.message; }
}
$('#settings').onsubmit = e => {
  e.preventDefault();
  applyForm(factors.map(k=>parts.namedItem(k).valueAsNumber));
};
$('#reset').onclick = ()=>applyForm(reference);
$('#noai').onclick = ()=>applyForm([50,20,20,0]);
$('a[href="#weights"]').onclick=()=>$('#weights').open=true;

function pick(id) {
  selection=id;
  tray.hidden=!id;
  $('#selection').textContent=id ? current.get(id).college+' selected. Choose another college.' : '';
  $$('[data-pick]').forEach(b => {
    const selected=Number(b.dataset.pick)===id;
    b.setAttribute('aria-pressed',String(selected));
    b.title=selected?'Remove from comparison':id?'Compare with '+current.get(id).college:'Select for comparison';
  });
}
$('#remove').onclick=()=>pick(null);
$('#rows').onclick=e=>{
  const b=e.target.closest('[data-pick],[data-vs]');
  if(!b)return;
  const id=Number(b.dataset.pick || b.dataset.vs);
  if(b.dataset.pick && (!selection || selection===id)) {
    pick(selection===id ? null : id);
    return;
  }
  const peer=ranked.find(s=>s.campus!==id && s.rank===current.get(id).rank) ||
    ranked.find(s=>s.campus!==id && s.rank>=current.get(id).rank-1);
  openCompare(id,selection && selection!==id ? selection : peer.campus);
  pick(null);
};

const options=schools.slice().sort((a,b)=>a.college.localeCompare(b.college));
for (const select of [first,second]) {
  options.forEach(s=>select.add(new Option(s.college+' ('+s.state+')',s.campus)));
  select.onchange=()=>{
    const peer=select===first?second:first;
    if(peer.value===select.value)peer.value=select.dataset.last;
    setPair();
  };
}
let activePair;
const probability=(a,b)=>100/(1+Math.exp(b.strength-a.strength));
function setPair(){
  first.dataset.last=first.value; second.dataset.last=second.value;
  const a=current.get(+first.value), b=current.get(+second.value);
  activePair=[a.campus,b.campus];
  const v=Number(probability(a,b).toFixed(1));
  const fields=[
    ['Current rank',s=>'#'+rankLabel(s)],['Published rank',s=>'#'+rankLabel(published.get(s.campus))],
    ['Total score',s=>s.score.toFixed(2)], ...factors.map((k,i)=>[labels[i],s=>s[k].toFixed(1),'c'+(i+1)]),
    ['Direct opponents',s=>s.observed_pairs],['Location',s=>esc(s.city)+', '+esc(s.state)]
  ];
  $('#result').innerHTML=`<div class="match"><h3>Estimated student choices</h3>
    <div class="split"><span>${esc(a.college)}<strong>${v}%</strong></span><span>${esc(b.college)}<strong>${Number((100-v).toFixed(1))}%</strong></span></div>
    <div class="shareline"><i style="width:${v}%"></i><i></i></div>
    <p>These are model predictions. Actual decisions can differ. The estimates stay fixed when you change the weights.</p></div>
    <table class="modaldata"><thead><tr><th>Measure</th><th>${esc(a.college)}</th><th>${esc(b.college)}</th></tr></thead>
    <tbody>${fields.map(([title,format,cl])=>'<tr><th class="'+(cl?'colored '+cl:'')+'">'+title+'</th><td>'+format(a)+'</td><td>'+format(b)+'</td></tr>').join('')}</tbody></table>
    <p>Active weights include ${$('#split').textContent}. For personal research only. Verify each offer with the college.</p>`;
}
function openCompare(id,other){
  const ids=activePair||ranked.slice(0,2).map(s=>s.campus);
  first.value=id||ids[0]; second.value=other||ids[1];
  if(first.value===second.value)second.value=ranked.find(s=>s.campus!==+first.value).campus;
  setPair(); compare.showModal(); compare.scrollTop=0; $('#close').focus({preventScroll:true});
}
$$('[data-compare]').forEach(b=>b.onclick=()=>{openCompare(selection);pick(null)});
$('#swap').onclick=()=>{[first.value,second.value]=[second.value,first.value];setPair()};
$('#close').onclick=()=>compare.close();
compare.addEventListener('click',e=>{
  if(e.target!==compare)return;
  const r=compare.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)compare.close();
});

function exportCsv() {
  const header=['rank','college','city','state','score',...factors,'campus',...factors.map(k=>'weight_'+k)];
  const lines=ranked.map(s=>[s.rank,s.college,s.city,s.state,s.score,...factors.map(k=>s[k]),s.campus,...fractions]);
  const cell=v=>'"'+String(v).replaceAll('"','""')+'"';
  const text=[header,...lines].map(r=>r.map(cell).join(',')).join('\r\n')+'\r\n';
  const link=document.createElement('a');
  link.download='college-ranking.csv';
  link.href=URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/csv;charset=utf-8'}));
  document.body.appendChild(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
$$('[data-file]').forEach(b=>b.onclick=exportCsv);

window.addEventListener('beforeprint',()=>{
  if(compare.open||printed)return;
  printed={open:$$('details[open]'),x:window.scrollX,y:window.scrollY,sort,direction};
  sort='place';direction=1;render();
  $$('article').forEach(a=>{a.hidden=false;a.firstElementChild.open=true});
  $$('.note').forEach(n=>n.open=true);
});
window.addEventListener('afterprint',()=>{
  if(!printed)return;
  const saved=printed;printed=null;
  $$('details').forEach(el=>el.open=saved.open.includes(el));
  sort=saved.sort;direction=saved.direction;render();
  window.scrollTo({left:saved.x,top:saved.y,behavior:'instant'});
});
$$('[data-print]').forEach(b=>b.onclick=()=>window.print());
apply(initial);

$('.rankchange tbody').innerHTML=[...published.values()].filter(s=>s.judgment_rule!=='standard')
  .map(s=>`<tr><th>${esc(s.college)}</th><td>${(s.ai_judgment/10).toFixed(2)}</td><td>${baseline.get(s.campus).rank}</td><td>${rankLabel(s)}</td></tr>`).join('');
$('#estimates').innerHTML=[
  [166683,186131,'MIT vs. Princeton'],
  [166027,243744,'Harvard vs. Stanford'],
  [164465,168342,'Amherst vs. Williams'],
  [110662,110635,'Los Angeles vs. Berkeley']
].map(([a,b,title])=>{
  const v=probability(published.get(a),published.get(b)).toFixed(1);
  return `<div class="interval"><div>${title}<b>${v}%</b></div><div class="axis"><b style="left:${v}%"></b></div></div>`;
}).join('');
function scrollCheck(){
  const rect=$('#rows').getBoundingClientRect();
  $('#back').hidden=!(rect.top<-200 && rect.bottom>innerHeight*.45);
}
addEventListener('scroll',scrollCheck,{passive:true});
scrollCheck();
$('#back').onclick=()=>{$('#list').scrollIntoView();search.focus({preventScroll:true})};
addEventListener('keydown',e=>{
  if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!compare.open&&!['INPUT','SELECT'].includes(e.target.tagName)){
    e.preventDefault();$('#list').scrollIntoView();search.focus({preventScroll:true});
  }
});

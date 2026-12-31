'use strict';
(()=>{
const $=id=>document.getElementById(id),one=(sel,el=document)=>el.querySelector(sel),all=(sel,el=document)=>[...el.querySelectorAll(sel)];
const page=document.body.dataset.page;
const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const ico=k=>`<svg class="i" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-${k}"/></svg>`;
const params=new URLSearchParams(location.search);
function updateURL(pair){
 for(const [k,v] of Object.entries(pair))v?params.set(k,v):params.delete(k);
 try{history.replaceState(null,'',location.pathname+(params.size?'?'+params:'')+location.hash)}catch{}
}
let timer;
function toast(msg){$('toast').textContent=msg;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',3200)}
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem('eec3.'+k))??d}catch{return d}};
function save(k,v){try{localStorage.setItem('eec3.'+k,JSON.stringify(v))}catch{toast('当前浏览器不支持本机保存，请及时导出。')}}
function dl(filename,txt){const a=document.createElement('a');a.download=filename;a.href=URL.createObjectURL(new Blob(['\ufeff',txt],{type:filename.endsWith('csv')?'text/csv;charset=utf-8':'text/plain;charset=utf-8'}));document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000)}
if(window.EEC_TEMPLATES)for(const a of all('a[download]')){
 const url=a.getAttribute('href'),content=window.EEC_TEMPLATES[url];
 if(content)a.onclick=e=>{e.preventDefault();dl(url.split('/').pop(),content)}
}
async function copy(txt){
 try{await navigator.clipboard.writeText(txt);toast('已复制')}catch{
 const ta=document.createElement('textarea');ta.value=txt;document.body.append(ta);ta.select();let ok=false;try{ok=document.execCommand('copy')}catch{}ta.remove();
 if(ok)toast('已复制');else window.prompt('复制以下内容',txt)}
}
const toggleMenu=flag=>{$('nav').classList.toggle('open',flag);$('menu').setAttribute('aria-expanded',flag);$('menu').setAttribute('aria-label',flag?'收起导航':'展开导航');$('menu').innerHTML=ico(flag?'close':'menu')};
$('menu').onclick=e=>{e.stopPropagation();toggleMenu(!$('nav').classList.contains('open'));if($('nav').classList.contains('open'))one('#nav [aria-current],#nav a').focus({preventScroll:true})};
document.addEventListener('click',()=>{if($('nav').classList.contains('open'))toggleMenu(false)});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('nav').classList.contains('open')){toggleMenu(false);$('menu').focus()}
 if(e.isComposing||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
 if((e.key==='/'&&!e.ctrlKey&&!e.altKey&&!e.metaKey)||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')){
 e.preventDefault();const input=one('input[name="q"]');
 if(input){input.focus();input.select();input.scrollIntoView({block:'center'})}else location.href='search.html'
 }
});
const dark=()=>document.documentElement.classList.contains('dark');
const gTheme=()=>dark()?'dark':'light';
function applyTheme(active){
 document.documentElement.classList.toggle('dark',active);$('theme').innerHTML=ico(active?'sun':'moon');$('theme').setAttribute('aria-label',active?'切换浅色模式':'切换深色模式');
 const frame=one('iframe.giscus-frame');if(frame?.contentWindow)frame.contentWindow.postMessage({giscus:{setConfig:{theme:gTheme()}}},'https://giscus.app')
}
applyTheme(dark());$('theme').onclick=()=>{applyTheme(!dark());try{localStorage.setItem('eec-theme',dark()?'dark':'light')}catch{}};
all('[data-copyurl]').forEach(b=>b.onclick=()=>copy(location.href));
all('[data-print]').forEach(b=>b.onclick=()=>window.print());
const saves=new Set(get('saved',[]));
function sync(){
 for(const b of all('[data-save]')){const yes=saves.has(b.dataset.save);b.setAttribute('aria-pressed',yes);b.title=yes?'取消收藏':'收藏';b.setAttribute('aria-label',b.title)}
 for(const b of all('[data-savedrow]'))b.hidden=!saves.has(b.dataset.savedrow);
 if($('noSaves'))$('noSaves').hidden=!!one('[data-savedrow]:not([hidden])')
}
sync();for(const b of all('[data-save]'))b.onclick=()=>{const k=b.dataset.save;if(saves.has(k))saves.delete(k);else saves.add(k);save('saved',[...saves]);sync();toast(saves.has(k)?'已加入我的收藏':'已取消收藏')};
window.addEventListener('pageshow',e=>{if(e.persisted){saves.clear();get('saved',[]).forEach(x=>saves.add(x));sync();try{applyTheme(localStorage.getItem('eec-theme')==='dark')}catch{}}});
if(page==='index'&&/^#read\/[\w-]+$/.test(location.hash)){
 const id=location.hash.slice(6),alias={fresh:'guide',project:'projects',study:'courses',resources:'resources'};
 if(alias[id])location.replace(alias[id]+'.html');
 else if('arrival week qa choose meeting research team math merge lab review retro presentation evidence handoff calculus linear physics program drawing thermal control mechanism'.split(' ').includes(id))location.replace('read-'+id+'.html')
}
for(const container of all('[data-picker]')){
 const buttons=all('[data-pick]',container),panels=all('[data-option]',container);
 function pick(key){
  for(const b of buttons)b.setAttribute('aria-pressed',b.dataset.pick===key);
  for(const el of panels)el.hidden=el.dataset.option!==key;
 }
 function fromHash(){
  const panel=panels.find(el=>'#'+el.id===location.hash);
  if(!panel)return;
  pick(panel.dataset.option);
  container.scrollIntoView({block:'start'});
 }
 for(const b of buttons)b.onclick=()=>{
  pick(b.dataset.pick);
  const anchor='#'+b.getAttribute('aria-controls');
  try{history.replaceState(null,'',anchor)}catch{location.hash=anchor}
 };
 window.addEventListener('hashchange',fromHash);
 if(location.hash)fromHash();
}
for(const b of all('[data-copytext]'))b.onclick=()=>copy(one('[data-text]',b.closest('.messageBox')).textContent);
if(page==='affairs'){
 const rows=get('todos',[]);
 const items=Array.isArray(rows)?rows.filter(it=>it&&typeof it.title==='string'&&typeof it.date==='string'):[];
 const list=$('todoList');
 function showTodos(){
  const done=items.filter(it=>it.done).length;
  $('todoCount').textContent=items.length?'完成 '+done+' / '+items.length:'';
  $('todoEmpty').hidden=items.length!==0;
  list.innerHTML=items.map(({title,done,date},i)=>`<li>
   <label><input type="checkbox" data-finish="${i}" ${done?'checked':''}><span>${esc(title)}${date?`<time datetime="${esc(date)}">${esc(date)}</time>`:''}</span></label>
   <button type="button" class="round" data-remove="${i}" title="删除" aria-label="删除待办 ${esc(title)}">${ico('bin')}</button></li>`).join('');
 }
 $('todoForm').onsubmit=e=>{
  e.preventDefault();const title=$('todoTitle').value.trim();
  if(!title){$('todoTitle').focus();toast('请填写待办内容');return}
  items.push({title,date:$('todoDate').value,done:false});
  items.sort((a,b)=>(a.date||'z').localeCompare(b.date||'z'));
  save('todos',items);showTodos();e.target.reset();$('todoTitle').focus();
 };
 list.onchange=e=>{
  const i=e.target.dataset.finish;if(i===undefined)return;
  items[i].done=e.target.checked;save('todos',items);showTodos();
  one('[data-finish="'+i+'"]',list).focus({preventScroll:true});
 };
 list.onclick=e=>{
  const b=e.target.closest('[data-remove]');if(!b)return;
  items.splice(Number(b.dataset.remove),1);save('todos',items);showTodos();
 };
 showTodos();
}
if(page==='life'){
 // 本地 file: 页面直接打开 SVG 时，部分浏览器会忽略 download 属性。
 if(location.protocol==='file:')for(const a of all('[data-offline-svg]'))a.href='data:image/svg+xml;base64,'+a.dataset.offlineSvg;
 for(const panel of all('[data-picker="plan"] [data-option]')){
  const name=one('[aria-controls="'+panel.id+'"]').textContent;
  const summary=()=>[name,all('.planMeta span',panel).map(el=>el.textContent).join(' · '),one('h3',panel).textContent,one('.prep',panel).textContent,
   ...all('li',panel).map((li,i)=>(i+1)+'. '+one('b',li).textContent+'　'+one('p',li).textContent)].join('\r\n');
  one('[data-plan-copy]',panel).onclick=()=>copy(summary());
  one('[data-plan-download]',panel).onclick=()=>dl('卓工活动方案-'+name+'.txt',summary());
 }
}
if(page==='guide'){
 const entries=all('[data-check]'),done=new Set(get('checklist',[]));
 const show=()=>{
 let active=location.hash.slice(1);if(!all('[data-phase]').some(el=>el.dataset.phase===active))active='start';
 all('[data-stage]').forEach(el=>el.hidden=el.dataset.stage!==active);
 all('[data-phase]').forEach(el=>el.dataset.phase===active?el.setAttribute('aria-current','step'):el.removeAttribute('aria-current'))};
 const progress=()=>{const count=entries.filter(c=>done.has(c.dataset.check)).length;$('taskMeter').max=entries.length;$('taskMeter').value=count;$('taskText').textContent='已完成 '+count+' / '+entries.length+' 项'};
 for(const el of entries){el.checked=done.has(el.dataset.check);el.onchange=()=>{el.checked?done.add(el.dataset.check):done.delete(el.dataset.check);save('checklist',[...done]);progress()}}
 window.addEventListener('hashchange',show);
 all('[data-next]').forEach(a=>a.onclick=()=>one('.stageLinks').scrollIntoView({block:'start'}));show();progress()
}
if(one('.outline')){
 const a=all('.outline a');
 const position=()=>{const curr=a.filter(link=>$(link.hash.slice(1))?.getBoundingClientRect().top<=150).pop()||a[0];a.forEach(x=>x===curr?x.setAttribute('aria-current','location'):x.removeAttribute('aria-current'))};
 window.addEventListener('scroll',position,{passive:true});position()
}

const normalized=x=>String(x||'').normalize('NFKC').toLowerCase().replace(/[，、。？！\s.,？?!]/gu,'').replace(/选择专业|选专业|专业怎么选|如何选专业/g,'专业选择').replace(/分工模板/g,'分工表').replace(/高数/g,'微积分').replace(/线代/g,'线性代数');
if($('empty')){
 const search=page==='search',field=search?one('input[name="q"]'):$('keyword'),format=$('format'),tabs=all('[data-filter]');
 let topic=tabs.find(b=>b.dataset.filter===params.get('topic'))?.dataset.filter||'全部';
 field.value=(params.get('q')||'').slice(0,80);
 if(format)format.value=Array.from(format.options).some(o=>o.value===params.get('fmt'))?params.get('fmt'):'';
 function render(){
 const q=field.value.trim();const words=q.split(/[\s，,]+/).map(normalized).filter(Boolean);let n=0;
 tabs.forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===topic));
 if(search){
 const score=x=>words.reduce((sum,w)=>sum+(normalized(x.t).includes(w)?12:normalized(x.d).includes(w)?5:1),0);
 const hits=window.EEC_SEARCH.filter(x=>(topic==='全部'||topic===x.type)&&words.every(w=>normalized([x.t,x.d,x.type,x.terms].join(' ')).includes(w))).sort((x,y)=>score(y)-score(x));
 n=hits.length;
 $('resultCount').textContent=q?'“'+q+'” · 找到 '+n+' 项内容':'共 '+n+' 项内容';
 $('resultList').innerHTML=hits.map(x=>`<a href="${esc(x.href)}"${x.href.startsWith('https:')?' target="_blank" rel="noopener noreferrer"':''}><small>${esc(x.type)}</small><h3>${esc(x.t)} ${ico(x.href.startsWith('https:')?'ext':'arrow')}</h3><p>${esc(x.d)}</p></a>`).join('');
 }else for(const el of all('[data-item]')){
 const matched=(!format?.value||el.dataset.format===format.value)&&(topic==='全部'||el.dataset.item===topic)&&words.every(w=>normalized(el.textContent+' '+el.dataset.item).includes(w));
 el.hidden=!matched;if(matched)n++
 }
 $('empty').hidden=n!==0;
 one('a',$('empty')).href='contribute.html?type=ask'+(q?'&q='+encodeURIComponent(q):'');
 updateURL({q,topic:topic==='全部'?'':topic,fmt:format?.value})
 }
 tabs.forEach(b=>b.onclick=()=>{topic=b.dataset.filter;render()});
 field.oninput=render;if(format)format.onchange=render;
 one('[data-clear]').onclick=()=>{topic='全部';field.value='';if(format)format.value='';render();field.focus()};
 if(search){field.form.onsubmit=e=>{e.preventDefault();render()};if(!field.value)field.focus({preventScroll:true})}
 render()
}
if($('work')){
 const form=$('work'),course=page==='planner',formInputs=all('input,select',form),original=one('[type=submit]',form).innerHTML;
 const label=course?'课程':'任务';
 let list=get(page,[]),editing=-1;
 const header=all('th').slice(0,-1).map(t=>t.textContent);
 const blanks=()=>{editing=-1;form.reset();$('cancelEdit').hidden=true;one('[type=submit]',form).innerHTML=original;$('workTitle').textContent='添加'+label;$('workError').textContent=''};
 const order=['周一','周二','周三','周四','周五','周六','周日'];
function workView(overlap){
 const view=$('workView');view.hidden=!list.length;
 if(!list.length)return;
 if(!course){
 const colors=[1,3,4,2];
 view.innerHTML='<div class="progressGrid">'+['待开始','进行中','待验收','已完成'].map((stage,i)=>`<div class="t${colors[i]}"><b>${list.filter(x=>(x[6]||'待开始')===stage).length}</b><span>${stage}</span></div>`).join('')+'</div>';return
 }
 const minutes=s=>Number(s.slice(0,2))*60+Number(s.slice(3));
 const begin=Math.min(480,...list.map(row=>Math.floor(minutes(row[2])/60)*60));
 const end=Math.max(1080,...list.map(row=>Math.ceil(minutes(row[3])/60)*60));
 const left=x=>(x-begin)*100/(end-begin);
 const interval=end-begin>780?240:120;
 const timeTicks=[];
 for(let time=begin;time<=end;time+=interval)timeTicks.push(`<span style="left:${left(time)}%">${String(time/60).padStart(2,'0')}:00</span>`);
 const byDay=order.map(day=>{
 const r=list.map((row,id)=>({row,id})).filter(x=>x.row[1]===day);
 const tracks=[];
 const blocks=r.map(({row,id})=>{
 const [,d,a,b]=row;let lane=tracks.findIndex(t=>t<=a);if(lane<0)lane=tracks.length;tracks[lane]=b;
 const info=row[0]+' · '+d+' '+a+'–'+b;
 return `<button type="button" class="period t${overlap.has(id)?4:[1,2,3][id%3]}" data-go-row="${id}" aria-label="编辑 ${esc(info)}" title="${esc(info)}" style="top:${5+25*lane}px;left:${left(minutes(a))}%;width:${left(minutes(b))-left(minutes(a))}%">${esc(row[0].replace(/^示例 · /,''))}</button>`
 }).join('');
 return `<div class="dayStrip"><span>${day}</span><div style="height:${10+25*Math.max(1,tracks.length)}px">${blocks}</div></div>`
 }).join('');
 view.innerHTML=`<div class="schedule"><div class="axis">${timeTicks.join('')}</div>${byDay}</div><p class="fine">橙色表示有冲突的时段，点击色块可修改课程。</p>`;
 all('[data-go-row]').forEach(b=>b.onclick=()=>one('[data-edit="'+b.dataset.goRow+'"]').click())
}
 function paint(){
 const overlap=new Set();
 if(course)list.forEach((a,i)=>list.slice(i+1).forEach((b,j)=>{if(a[1]===b[1]&&a[2]<b[3]&&b[2]<a[3]){overlap.add(i);overlap.add(i+j+1)}}));
 $('warning').textContent=list.length?(course?(overlap.size?'上课时间冲突：'+Array.from(overlap).map(i=>list[i][0]).join('、')+'。请调整教学班或时段。':'共 '+list.length+' 门课，所填时段没有重叠。'):'共 '+list.length+' 项任务，'+(list.some(x=>!x[1]||!x[4])?list.filter(x=>!x[1]||!x[4]).length+' 项尚需安排负责人或验收人。':'每项都已安排负责人和验收人。')):'';
 $('warning').className=overlap.size?'':'good';
 $('workRows').innerHTML=list.map((r,i)=>`<tr class="${overlap.has(i)?'clash t4':''}">${r.map(t=>'<td>'+esc(t||'—')+'</td>').join('')}<td><button type="button" class="round" aria-label="编辑第${i+1}行" data-edit="${i}">${ico('pen')}</button><button type="button" class="round" aria-label="移除第${i+1}行" data-remove="${i}">${ico('bin')}</button></td></tr>`).join('');
 workView(overlap);$('workEmpty').hidden=!!list.length;$('resetExample').hidden=!list.some(x=>x[0].startsWith('示例 · '));$('export').disabled=!list.length;
 }
 function commit(){
 if(course)list.sort((a,b)=>order.indexOf(a[1])-order.indexOf(b[1])||a[2].localeCompare(b[2]));
 save(page,list);blanks();paint()
 }
 form.onsubmit=e=>{
 e.preventDefault();const row=formInputs.map(x=>x.value.trim());
 if(row.some((x,i)=>!x&&formInputs[i].required)){$('workError').textContent='请填写带星号的必填项。';return}
 if(course&&row[2]>=row[3]){$('workError').textContent='结束时间需要晚于开始时间。';return}
 if(editing<0)list.push(row);else list[editing]=row;
 commit();toast('已更新'+label+'表')
 };
 $('workRows').onclick=e=>{
 const btn=e.target.closest('button');if(!btn)return;
 if(btn.dataset.edit!==undefined){editing=Number(btn.dataset.edit);formInputs.forEach((el,j)=>el.value=list[editing][j]??'待开始');$('cancelEdit').hidden=false;$('workTitle').textContent='编辑'+label;one('[type=submit]',form).textContent='保存修改';formInputs[0].focus()}
 else if(btn.dataset.remove!==undefined&&window.confirm('从本机表格中移除这一行？')){list.splice(+btn.dataset.remove,1);commit()}
 };
 $('cancelEdit').onclick=blanks;
 $('example').onclick=()=>{if(list.length)return;list=course?[['示例 · 制图','周一','08:00','09:30','甲楼'],['示例 · 物理','周一','09:00','10:00','乙楼'],['示例 · 微积分','周二','09:30','11:00','甲楼'],['示例 · 实验','周三','14:00','16:30','实验室'],['示例 · 程序设计','周四','10:00','11:50','机房'],['示例 · 讨论','周五','15:00','17:00','丙楼']]:[['示例 · 数据采集','组员甲','温度记录.csv','','组员乙','记录时间、温度与单位','进行中'],['示例 · 绘制曲线','组员乙','温度曲线.pdf','','组员甲','图例和坐标轴完整','待开始']];commit()};
 $('resetExample').onclick=()=>{
 if(window.confirm('移除所有名称以“示例 · ”开头的条目？你自行命名的其他条目会保留。')){list=list.filter(x=>!x[0].startsWith('示例 · '));commit()}
 };
 $('export').onclick=()=>{
 const cell=v=>{let s=String(v);if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
 dl((course?'我的一周课表':'我的项目分工表')+'.csv',[header,...list].map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n')
 };
 paint()
}
const config=window.EEC_CONFIG||{};
const repo=/^[A-Za-z0-9][\w.-]*\/[A-Za-z0-9_][\w.-]*$/.test(config.repo||'')?'https://github.com/'+config.repo:'';
for(const a of all('[data-github="discussions"]'))if(repo){a.href=repo+'/discussions';a.hidden=false}
if(repo&&page==='community')one('.repoIntro').textContent='这里展示常见问题示例。前往 GitHub Discussions 看最新提问，发布和回复需要 GitHub 账号。';
if($('draftForm')){
 const target=one('[data-github="write"]');
 const modes={
 post:['分享经验','写清当时的条件、尝试和结果，方便后来的人判断能否借鉴。',['标题','适用届别、学期或项目背景','我的做法与结果','适用条件与局限','素材来源、署名偏好与公开授权']],
 ask:['我要提问','一个具体的例子，往往能让同学更快找到问题所在。',['问题标题','想完成的事','尝试过的办法','预期与实际结果','想请同学帮忙判断什么']],
 story:['活动记录','记录一次班级活动，分享前先征得相关同学的同意。',['活动标题','活动日期与主题','一起做了什么','最难忘的瞬间','可公开的素材与授权说明']],
 fix:['反馈勘误','指出需要修正的位置，附上可以公开核对的依据。',['文章或页面','具体段落或问题位置','建议修改内容','公开来源或核对日期']]
 };
 const cat=['新生入学','专业选择','课程学习','项目协作','科研竞赛','班级事务','卓工生活','站务反馈'];
 let mode=Object.hasOwn(modes,params.get('type'))?params.get('type'):'post';
 const memory={story:['','卓工生活']};
 if(params.get('q'))memory.ask=[params.get('q').slice(0,80),'新生入学'];
 if(/^((read|file)-[a-z]+)$/.test(params.get('ref')||''))memory.fix=[params.get('ref')+'.html','站务反馈'];
 function gather(){return all('input,textarea,select',$('fields')).map(x=>x.value)}
 function preview(){
 const v=gather(),labels=modes[mode][2];const body=['# '+(v[0].trim()||modes[mode][0]),'主题 · '+v[1],...labels.slice(1).map((l,i)=>'## '+l+'\n\n'+(v[i+2]?.trim()||''))].join('\n\n');
 $('draftPreview').textContent=body;
 return body
 }
 function update(){
 const [title,subtitle,labels]=modes[mode],v=memory[mode]||[];
 $('draftTitle').textContent=title;document.title=title+' · EEC Hub';one('.titleLine p').textContent=subtitle;
 all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
 $('fields').innerHTML=`<label>${labels[0]}<input maxlength="100" placeholder="用一句话概括" value="${esc(v[0])}"></label><label>主题<select>${cat.map(x=>`<option ${x===(v[1]||(mode==='fix'?'站务反馈':''))?'selected':''}>${x}</option>`).join('')}</select></label>`+labels.slice(1).map((label,i)=>`<label>${label}<textarea rows="3" maxlength="5000" placeholder="在这里填写…">${esc(v[i+2])}</textarea></label>`).join('');
 preview();
 if(repo){target.hidden=false;target.href=repo+(mode==='ask'?'/discussions/new':'/issues/new');one('.repoIntro').textContent='先复制草稿，再到 GitHub 粘贴并确认发布。内容将公开可见。'}
 }
 all('[data-mode]').forEach(b=>b.onclick=()=>{memory[mode]=gather();mode=b.dataset.mode;updateURL({type:mode,q:'',ref:''});update()});
 $('draftForm').oninput=preview;
 one('[data-saveclip]').onclick=()=>copy(preview());
 $('draftForm').onsubmit=e=>{e.preventDefault();dl(modes[mode][0]+'草稿.md',preview());toast('已生成 Markdown 草稿，没有发送到网络。')};
 update()
}
const discussion=one('[data-discussion]');
if(discussion){
 const fallback=one('.fallback',discussion),intro=one('.connection',discussion);
 const body=()=>'# '+one('h1').innerText+'\n\n'+page+'.html\n\n'+one('textarea',fallback).value.trim();
 one('[data-clip]',fallback).onclick=()=>copy(body());
 one('form',fallback).onsubmit=e=>{e.preventDefault();if(!one('textarea',fallback).value.trim())return toast('请先写下内容。');dl('评论-'+page+'.md',body());toast('已生成评论草稿。')};
 if(repo)intro.textContent='可先保存评论草稿，或到 GitHub 参与讨论。';
 // 仅在配置完整并以 HTTP(S) 访问时加载第三方评论。
 if(repo&&config.repoId&&config.category&&config.categoryId&&/^https?:$/.test(location.protocol)){
 const host=one('.commentSlot',discussion),script=document.createElement('script');
 script.src='https://giscus.app/client.js';script.async=true;script.crossOrigin='anonymous';
 const options={'repo':config.repo,'repo-id':config.repoId,category:config.category,'category-id':config.categoryId,mapping:'pathname',strict:'1','reactions-enabled':'1','emit-metadata':'0','input-position':'top',theme:gTheme(),lang:'zh-CN',loading:'lazy'};
 for(const [k,v] of Object.entries(options))script.setAttribute('data-'+k,v);
 script.onerror=()=>{fallback.hidden=false;intro.textContent='评论暂时未能加载。可保存草稿或直接访问讨论区。'};
 script.onload=()=>{if(one('iframe',host))fallback.hidden=true};
 host.appendChild(script)
 }
}
})();

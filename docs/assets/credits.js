'use strict';
(() => {
  const db = window.EEC_CURRICULUM;
  const {common,totals,extracurricular} = db;
  const root = document.getElementById('audit');
  const $ = id => document.getElementById('ac-'+id);
  const svg = name => '<svg class="i" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
  const esc = val => String(val ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const key = 'eec-credits-2026-v1';
  const courses = Object.assign({}, ...Object.values(db.plans).map(p=>p.courses));
  const names = {general:'通识课程',foundation:'专业基础',major:'专业课程',recognition:'认定型必修',activities:'二三四课堂',review:'缺项汇总'};
  const intro = {
    general:'勾选已通过的课程，按成绩单补录选修学分。只计入当前外语分层。',
    foundation:'8 门必修共 22.5 学分，另选 8 学分。三个专业共用这份清单。',
    major:'逐个项目核对必修和选修。各组选修暂不互相抵扣。',
    recognition:'填写教务系统已认定的数量。认定进度单独核对，不重复增加第一课堂学分。',
    activities:'活动记点用于核对条件。已办妥认定后，再勾选各课堂的学分确认项。',
    review:'点击缺项回到对应位置。教务认定、免修和替换请核对学院记录。'
  };
  const defaults = () => ({major:'',level:'',extra:[]});
  let s = defaults(), tab='general', result, readOnly=false;
  const query = () => $('query').value.trim().toLowerCase();
  const allRows = () => result.sections.flatMap(sec=>sec.rows);
  const failed = () => allRows().filter(r=>!r.ok && !r.excluded);
  function storageError() {
    $('storage').hidden=false;
    $('storage').textContent='无法保存到浏览器。当前更改只在本页有效，请及时导出自查报告。';
    readOnly=true;
  }
  try {
    const saved=JSON.parse(localStorage.getItem(key)||'null');
    if (saved && Array.isArray(saved.extra)) s={...s,...saved};
  } catch { storageError(); }
  function save() {
    try { if(!readOnly) localStorage.setItem(key,JSON.stringify(s)); } catch { storageError(); }
  }
  for (const [id,p] of Object.entries(db.plans)) $('major').add(new Option(p.name,id));
  for (const [id,p] of Object.entries(common.language.chooseOneLevel)) $('level').add(new Option(id+' · '+p.credits+' 学分',id));
  $('notes-body').innerHTML='<p>依据 2026 级卓越工程师班三个专业的本科培养方案。先查课程和各组要求，再核对四项认定及另外 8 学分。以下事项仍需学院确认。</p>'+
    db.needsReview.map(x=>'<p><strong>'+esc(x.title)+'</strong>　'+esc(x.question)+' <small>（'+esc(x.source)+'）</small></p>').join('');
  const check = (id,label,disabled=false) => '<label class="ac-check"><input type="checkbox" data-state="'+id+'" '+(s[id]?'checked ':'')+(disabled?'disabled':'')+'><span>'+label+'</span></label>';
  const num = (id,label,unit='学分',max=100) => '<label class="ac-amount"><span>'+label+'</span><span><input type="number" data-state="'+id+'" aria-label="'+label+'" min="0" step="'+(unit==='次'||unit==='学时'?1:0.01)+'" max="'+max+'" placeholder="0" value="'+esc(s[id]??'')+'">'+unit+'</span></label>';
  const select = (id,label,options) => '<label class="ac-choice"><span>'+label+'</span><select data-state="'+id+'">'+options.map(([v,n])=>'<option value="'+v+'" '+(String(s[id])===String(v)?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>';
  const note = text => '<p class="ac-tip">'+text+'</p>';
  const help = (title,html) => '<details class="ac-help"><summary>'+title+svg('down')+'</summary>'+html+'</details>';
  const credit = n => n+' 学分';
  const namesFor = codes => codes.map(c=>courses[c].name+'（'+courses[c].credits+'）').join(' ＋ ');
  function caption(r) {
    if(r.excluded) return '单独核实';
    if (r.project) return '项目 '+r.project+' · '+(r.kind==='all'?'必修':'选修');
    if (r.kind==='pool') return '选修';
    if (r.kind==='all') return '必修';
    if (r.id==='bridge') return '转段';
    if (r.section==='activities') return '＋'+extracurricular[r.id].credits+' 学分';
    return '';
  }
  function title(r) {
    return r.project ? caption(r)+' · '+r.title : r.title;
  }
  function metric(r) {
    if (r.excluded) return '已勾选 '+credit(r.score);
    if (r.target==null) return '待选择';
    return r.score+' / '+r.target+' '+r.unit;
  }
  function message(r,full=false) {
    const reasons = [...r.issues];
    if (r.missing?.length) reasons.push(full?'缺 '+r.missing.map(c=>courses[c].name).join('、'):'还缺 '+r.missing.length+' 门');
    if (r.gap && r.id!=='fourth') reasons.push('还差 '+r.gap+' '+r.unit);
    if (r.suggestion?.length) reasons.push('可搭配 '+namesFor(r.suggestion));
    return reasons.join(' · ') || '已满足本项要求';
  }
  function meter(label,n,target,unit,ic) {
    return '<div><span>'+svg(ic)+label+'</span><div><strong>'+n+'</strong> / '+target+' '+unit+'</div><progress aria-label="'+label+'" max="'+target+'" value="'+Math.min(n,target)+'"></progress></div>';
  }
  function summary() {
    $('meters').innerHTML=meter('第一课堂',result.first,totals.firstClassPublished,'学分','book')+
      meter('认定型必修',result.recognized,4,'项','shield')+meter('二三四课堂',result.activities,8,'学分','team');
    $('saved').innerHTML=svg('shield')+(readOnly?'仅在当前页面保留':'自动保存在本浏览器');
    $('lost').hidden=!result.lost.length;
    $('lost').textContent='已保留其他方向的 '+result.lost.length+' 门课程，暂不计分。切回相应专业可继续查看。';
    $('nav').innerHTML=result.sections.concat({id:'review',icon:'list',title:names.review}).map(sec=>{
      const sub = sec.id==='review'?failed().length+' 项':sec.id==='major'&&!result.selected?'待选择':sec.score+' / '+sec.target;
      return '<button data-tab="'+sec.id+'" aria-pressed="'+(!query() && tab===sec.id)+'">'+svg(sec.icon)+'<span>'+sec.title+'</span><small>'+sub+'</small></button>';
    }).join('');
  }
  function courseLine(code,r) {
    const c=courses[code], replaced=r.replaced?.includes(code);
    const type=c.group==='core'?' · 通识核心':c.group==='other'?' · 其他通识':'';
    const label='<label class="ac-course" title="培养方案第 '+c.page+' 页">'+
      '<input type="checkbox" data-state="'+code+'" '+(s[code]?'checked ':'')+(replaced?'disabled':'')+'>'+
      '<span><b>'+esc(c.name)+'</b><small>'+code+'　'+c.term+type+'</small></span><strong>'+credit(c.credits)+'</strong></label>';
    const substitution = r.id==='bridge' && !s[code] ? '<div class="ac-substitute">'+check('replace_'+code,'已获准用其他课程等额替换此课')+'</div>' : '';
    return label+substitution;
  }
  function language() {
    const levels = common.language.chooseOneLevel;
    if (!levels[s.level]) return '<button class="textLink" data-focus="level">请先选择外语分层 '+svg('arrow')+'</button>';
    const spec=levels[s.level];
    let html = s.level==='L1' ? courseLine('SIS1002G',{})+note('仅计入'+spec.allowedElectiveModules.join('、')+'三个模块的课程。')+
        num('l1opt','上述模块已获限选学分') :
      check('academic','已通过并确认可计入“四新”学术英语（1.5 学分）');
    if(s.level==='L2') html+=select('l2opt','已通过的限选课程',[['','尚未通过'],...spec.anyElectiveOf.map((n,i)=>['option'+i,n])])+
      (s.l2opt?num('l2credits','限选课已获学分'):'');
    return html+help('对照指导表的外语课号',note('按本人分层和教务认定核对。“新工科学术英语”在指导表重复两次，同一门只计一次。')+
      result.plan.groups.sis.codes.map(c=>note(c+'　'+courses[c].name+'　'+credit(courses[c].credits))).join(''));
  }
  function otherCourses() {
    return s.extra.map((x,i)=>'<div class="ac-extra"><span>'+esc(x.name)+'<small>'+esc(x.code)+'　'+(x.core?'通识核心':'其他通识')+'</small></span>'+credit(x.credits)+
      '<button class="round" data-remove="'+i+'" aria-label="移除'+esc(x.name)+'">'+svg('bin')+'</button></div>').join('')+
      '<form id="ac-extraform"><input name="code" maxlength="28" required placeholder="课号" aria-label="补录课号"><input name="name" required maxlength="60" placeholder="课程名称" aria-label="补录课程名称">'+
      '<input type="number" name="credits" required min="0.01" step="0.01" max="30" placeholder="学分" aria-label="补录学分">'+
      '<select name="type" aria-label="补录类别"><option value="other">其他通识</option><option value="core">通识核心</option></select>'+
      '<button class="secondary">'+svg('plus')+'补录</button><p role="alert" id="ac-extra-error"></p></form>';
  }
  function activities(r) {
    const id = r.id, spec = extracurricular[id];
    let html = '';
    if (id==='second') {
      html = note('总计至少 4 记点，其中基础必修至少 2.5。交流每次 0.1，累计至少 0.5，科研训练至少 2。')+
        num('talks','师生交流已认定次数','次',1000)+num('research','科研训练','记点')+
        num('other2','其他项目（不含以上两项）','记点');
    } else if (id==='third') {
      html = note('累计至少 2 记点，其中基础必修至少 0.5。须完成至少 1 次学院认定、面向重点地区和领域的社会实践，累计一周以上且考核通过。')+
        select('practice','符合上述条件的社会实践',[['','尚未通过'],['passed','考核通过 · 1 记点'],['excellent','校级优秀及以上 · 1.5 记点']])+
        select('star','志愿服务荣誉',[['','暂无'],...spec.volunteerStarPoints.map((p,i)=>[i+1,i+1+' 星 · '+p+' 记点'])])+
        num('other3','其他已认定项目（不含以上两项）','记点');
    } else {
      html = select('path','修读途径',[['','选择一条途径'],...spec.anyOf.map(p=>[p.id,p.id+' · '+p.label])]);
      if (r.path) {
        html += note(r.path.condition);
        if([5,6].includes(r.path.id)) html+=note('国际化模块的要求见'+spec.onlinePolicy+'。');
        const third = allRows().find(x=>x.id==='third');
        for (const k of r.path.allOf) {
          if(k==='thirdCreditsGranted') html+=note('第三课堂已获 '+third.earned+' 学分，超出最低要求 '+third.surplus+' 记点。可替换余点以学院认定为准。');
          else html+=check(k,CreditAudit.conditions[k],k==='twoSurplusPointsApplied' && third.surplus<2);
        }
      }
    }
    return html+'<div class="ac-assess" id="ac-assess-'+id+'"></div>'+
      check(id+'Approved','已正式获认定，记入 '+spec.credits+' 学分',!r.eligible);
  }
  function content(r) {
    if (r.section==='recognition') return note(r.note)+num(r.id,'已认定的'+r.title+(r.unit==='学时'?'学时':'学分'),r.unit,999)+
      '<label class="ac-proof">认定依据<input type="text" maxlength="120" data-state="proof_'+r.id+'" placeholder="课程或项目名称（选填）" value="'+esc(s['proof_'+r.id])+'"></label>';
    if (r.section==='activities') return activities(r);
    const list = r.codes.map(c=>courseLine(c,r)).join('');
    switch(r.id){
      case 'choose': return '<button class="primary" data-focus="major">选择专业方向 '+svg('arrow')+'</button>';
      case 'ideology': return note('建议大一、大二修读。只填思政类选择性必修课程，不含上方 5 门必修。')+num('ideology','已获选择性必修学分');
      case 'sports': return note('大一修游泳，前三年体育选修共 6 学分。免修游泳仍需修其他体育专项。')+
        select('swim','大一游泳',[['','尚未完成'],['passed','游泳已通过'],['exempt','考核免修已获批']])+
        (s.swim==='exempt'?check('replacement','已另修其他体育专项'):'')+
        num('sports','前三年体育选修（含游泳，不含军体必修）')+
        help('学院体育系列课号',Object.entries(common.pe.series).map(([name,ids])=>note(name+'　'+ids.join('、'))).join(''));
      case 'language': return language();
      case 'generalOpt': return note('至少 1 门通识核心。下方列出推荐课，其他已通过的通选课可按课号补录。')+list+otherCourses();
      case 'chem': return list;
      case 'practice': return (s.major==='M'?note('产业前沿实践跨大二、大三两个短学期，大三开课，只计一次。'):'')+list;
      case 'bridge': return note('导师指导下的转段方向课共 9 学分。等额替换须经确认，原课与替代课只计一次。非等额替换请联系学院核实。')+list;
      default: return list;
    }
  }
  function examples() {
    if (tab==='foundation') return help('查看 4 种专业基础选修搭配',db.foundationExamples.map(x=>'<b>'+x.title+' · '+credit(x.credits)+'</b>'+note(namesFor(x.codes))).join(''));
    if (tab==='major' && result.selected) return help('查看两套项目选修搭配',result.plan.examples.map(x=>'<b>'+x.title+' · '+credit(x.credits)+'</b>'+x.picks.map((p,i)=>note('项目 '+(i+1)+'　'+namesFor(p.codes))).join('')).join(''));
    return '';
  }
  function refreshRows() {
    for(const r of allRows()){
      const block=$('row-'+r.id);
      if (!block) continue;
      block.classList.toggle('ac-done',r.ok);
      block.querySelector('.ac-value').innerHTML=(r.ok?svg('tick'):'')+metric(r);
      block.querySelector('.ac-message').textContent=message(r);
      if(r.section==='activities'){
        const stat = r.id==='second' ? '交流 '+r.exchange+' · 基础必修 '+r.basic+' / 2.5 · 预计等级 '+r.grade :
          r.id==='third' ? '基础必修 '+r.practice+' / 0.5 · 预计等级 '+r.grade+' · 超出最低要求 '+r.surplus+' 记点' : '';
        $('assess-'+r.id).textContent=stat;
        const field=block.querySelector('[data-state="'+r.id+'Approved"]');
        field.disabled=!r.eligible;
        field.checked=!!r.earned;
      }
    }
    const was = $('row-fourth');
    if (was && s.path==='7') {
      // 余点和已获学分随三课堂的数字输入同步变化。
      const row=allRows().find(r=>r.id==='fourth');
      was.querySelector('.ac-inside').innerHTML=activities(row);
    }
  }
  const jump = (r,info) => '<button class="ac-jump" data-tab="'+r.section+'" data-to="'+r.id+'"><span><b>'+title(r)+'</b><small>'+esc(info)+'</small></span>'+svg('right')+'</button>';
  function review() {
    return (failed().length ? result.sections.map(sec=>{
      const missing=sec.rows.filter(r=>!r.ok && !r.excluded);
      return missing.length?'<section class="ac-block"><h3>'+sec.title+'</h3>'+missing.map(r=>jump(r,message(r,true))).join('')+'</section>':'';
    }).join('') : note('清单内各项已完成，仍须核对学院认定和总学分。'))+
      '<section class="ac-block"><h3>待学院确认</h3>'+db.needsReview.map(x=>note('<b>'+x.title+'</b>　'+x.question)).join('')+'</section>';
  }
  function find() {
    const q=query();
    const hits=allRows().flatMap(r=>{
      const codes = r.id==='language'?result.plan.groups.sis.codes:r.codes;
      const matches=codes.filter(c=>(courses[c].name+' '+c).toLowerCase().includes(q));
      const extra = r.id==='generalOpt'?s.extra.filter(a=>(a.name+' '+a.code).toLowerCase().includes(q)):[];
      const links = matches.map(c=>jump(r,courses[c].name+' · '+c+' · '+credit(courses[c].credits)+(s[c]?' · 已勾选':''))).concat(extra.map(x=>jump(r,x.name+' · '+x.code)));
      return links.length?links:(title(r)+' '+names[r.section]+(r.note||'')).toLowerCase().includes(q)?[jump(r,metric(r))]:[];
    });
    const info = result.selected?'':'尚未选方向，暂只搜索共同要求。';
    $('intro').textContent=info+'找到 '+hits.length+' 条结果，点击定位到对应分组。';
    return '<div class="ac-block">'+(hits.join('')||note('试试课程名、课号，或先选择对应专业。'))+'<button class="textLink" data-tab="'+tab+'">返回'+names[tab]+'</button></div>';
  }
  function render() {
    const open = [...root.querySelectorAll('details.ac-help[open]')].map(el=>el.querySelector('summary').textContent);
    $('major').value=s.major;
    $('level').value=s.level;
    $('title').textContent=query()?'搜索结果':names[tab];
    $('intro').textContent=tab==='major'&&!result.selected?'选择专业后，系统会按该方向的培养方案核算学分。':intro[tab];
    if(query()) $('content').innerHTML=find();
    else if(tab==='review') $('content').innerHTML=review();
    else {
      const sec=result.sections.find(x=>x.id===tab);
      $('content').innerHTML=examples()+sec.rows.map(r=>{
        const tag = caption(r);
        return '<section class="ac-block" id="ac-row-'+r.id+'"><div class="ac-rowhead"><h3>'+
          (tag?'<span>'+tag+'</span>':'')+r.title+'</h3><b class="ac-value"></b></div><div class="ac-inside">'+content(r)+
          '</div><p class="ac-message"></p></section>';
      }).join('');
      refreshRows();
      root.querySelectorAll('.ac-help').forEach(el=>el.open=open.includes(el.querySelector('summary').textContent));
    }
    const ids=Object.keys(names),next=ids[ids.indexOf(tab)+1];
    $('pages').innerHTML=query()?'':'<a class="textLink" href="#top">回到顶部</a>'+(next?'<button class="secondary" data-tab="'+next+'">'+names[next]+svg('right')+'</button>':'');
  }
  function calculate(write=true) {
    result=CreditAudit.audit(db,s);
    // 记点减少或路径变化后，旧的确认不能在未来自动生效。
    for(const r of result.sections.at(-1).rows) {
      if (!r.eligible) s[r.id+'Approved']=false;
    }
    const third=allRows().find(r=>r.id==='third');
    if (!third.earned || third.surplus<2) s.twoSurplusPointsApplied=false;
    if (!third.earned) s.thirdGradeConfirmed=false;
    if (write) save();
    summary();
  }
  function go(id,to) {
    tab=id;
    $('query').value='';
    summary();
    render();
    const target = to ? $('row-'+to) : $('work');
    target.tabIndex=-1;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start',behavior:'instant'});
  }
  function update(field) {
    const id=field.dataset.state;
    if (!id) return;
    if(field.type==='number' || field.type==='text'){
      if (field.type==='number') {
        if (!field.validity.valid) {
          s[id]=0;
          field.setAttribute('aria-invalid','true');
          field.title='无效数值暂按 0 计。'+field.validationMessage;
        } else {
          field.removeAttribute('aria-invalid');
          field.title='';
          s[id]=field.value===''?'':Number(field.value);
        }
      } else s[id]=field.value;
      calculate();
      refreshRows();
      return;
    }
    s[id]=field.type==='checkbox'?field.checked:field.value;
    if(id==='path'){
      for(const k of Object.keys(CreditAudit.conditions)) delete s[k];
      s.fourthApproved=false;
    }
    if(id==='practice' || id==='star') s.thirdApproved=false;
    if(id==='l2opt') s.l2credits='';
    if(id==='swim') s.replacement=false;
    if(id==='major') $('query').value='';
    calculate();
    // 普通勾选仅更新计数，保留输入焦点和未提交的补录表单。
    if(field.type==='checkbox' && !id.startsWith('replace_') && courses[id]?.group!=='bridge' && !['thirdApproved'].includes(id)) {
      refreshRows();
    } else {
      render();
      root.querySelector('[data-state="'+id+'"]')?.focus({preventScroll:true});
    }
  }
  root.addEventListener('input',e=>{
    const t=e.target;
    if(t===$('query')) {summary();render();}
    else if (['number','text'].includes(t.type)) update(t);
  });
  root.addEventListener('change',e=>{
    if (e.target.matches('select[data-state],input[data-state][type=checkbox]')) update(e.target);
    if (e.target.matches('input[data-state][type=number]') && !e.target.validity.valid) e.target.reportValidity();
  });
  root.addEventListener('click',e=>{
    const btn=e.target.closest('button');
    if(!btn) return;
    const {tab:dest,to,focus,remove}=btn.dataset;
    if(dest) go(dest,to);
    if(focus) {$(focus).focus();$(focus).scrollIntoView({block:'center'});}
    if(remove!=null && confirm('移除补录的《'+s.extra[Number(remove)].name+'》？')){
      s.extra.splice(Number(remove),1);
      calculate();render();
    }
  });
  root.addEventListener('submit',e=>{
    if(e.target.id!=='ac-extraform') return;
    e.preventDefault();
    const data = new FormData(e.target);
    const code=data.get('code').trim().toUpperCase(),name=data.get('name').trim(),credits=Number(data.get('credits'));
    let error='';
    if(!code || !name || !credits) error='请填写课号、名称和实际学分。';
    else if(Object.hasOwn(courses,code) || s.extra.some(x=>x.code===code)) error='该课号已在课程库或补录记录中，请直接勾选原课程。';
    if(error) {$('extra-error').textContent=error;return;}
    s.extra.push({name,code,credits,core:data.get('type')==='core'});
    calculate();render();$('extraform').elements.code.focus({preventScroll:true});
  });
  $('reset').onclick=()=>{
    if(!confirm('清空本浏览器中所有专业的学分自查记录？此操作无法撤销。')) return;
    s=defaults();calculate();go('general');
  };
  $('export').onclick=()=>{
    const text=['EEC Hub · 2026 级本科自查报告',new Date().toLocaleDateString()+'　'+(result.selected?result.plan.name:'暂未定方向')+'　'+(s.level||'外语未分层'),
      '第一课堂 '+result.first+' / 144 学分　认定 '+result.recognized+' / 4 项　二三四课堂 '+result.activities+' / 8 学分',
      '分项合计 146.5，与公布的 144 学分不一致。仅供自查，请以正式审核为准。'];
    for(const sec of result.sections){
      text.push('','【'+sec.title+'】');
      for(const r of sec.rows) {
        text.push(title(r)+'　'+metric(r)+'　'+message(r,true));
        for(const c of r.codes) if(s[c] || r.replaced?.includes(c))
          text.push('  '+(s[c]?'已修':'已等额替换')+'　'+c+'　'+courses[c].name+'　'+credit(courses[c].credits));
        if(r.id==='generalOpt') for(const x of s.extra) text.push('  '+(x.core?'核心':'其他')+'　'+x.code+'　'+x.name+'　'+credit(x.credits));
        if(r.id==='language') text.push('  已核对课程　'+[s.level==='L1'&&s.SIS1002G?'大学英语Ⅳ':'',s.level!=='L1'&&s.academic?'“四新”学术英语':'',s.level==='L2'&&s.l2opt?common.language.chooseOneLevel.L2.anyElectiveOf[s.l2opt==='option1'?1:0]:''].filter(Boolean).join('、'));
        if(s['proof_'+r.id]) text.push('  认定依据　'+s['proof_'+r.id]);
        if(r.earned!=null) text.push('  已获 '+credit(r.earned)+(r.grade?'　预计等级 '+r.grade:'')+(r.path?'　途径 '+r.path.label:''));
        if(r.id==='second') text.push('  师生交流 '+r.exchange+'　科研训练 '+(s.research||0)+'　基础必修 '+r.basic+' 记点');
        if(r.id==='third') text.push('  指定实践 '+r.practice+'　志愿服务 '+r.volunteer+'　超出最低要求 '+r.surplus+' 记点');
      }
    }
    text.push('','【待学院确认】',...db.needsReview.map(x=>x.question));
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob(['\ufeff'+text.join('\r\n')],{type:'text/plain;charset=utf-8'}));
    link.download='EEC-Hub-2026-学分自查报告.txt';
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),15000);
  };
  calculate(false);
  render();
})();

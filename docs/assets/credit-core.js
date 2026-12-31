'use strict';
// 所有计算都从当前选中的方案和记录重算。分组计分、认定进度和课堂记点相互独立。
const CreditAudit = (() => {
  const round = n => Math.round(n * 100) / 100;
  const sum = list => round(list.reduce((a,b) => a + b, 0));
  const value = x => Number.isFinite(+x) && +x > 0 ? round(+x) : 0;
  const grade = (rules,n) => Object.keys(rules.gradeCutoffs).reverse().find(k => n >= rules.gradeCutoffs[k]) || '不合格';

  // 每门课最多选一次。相同学分优先展示门数少的组合。
  function match(courses,codes,gap) {
    if (gap <= 0) return [];
    const choices = new Map([[0,[]]]);
    for (const code of codes) {
      for (const [total,pick] of [...choices]) {
        if (total >= gap) continue;
        const next = round(total + courses[code].credits);
        if (!choices.has(next) || choices.get(next).length > pick.length+1) choices.set(next,[...pick,code]);
      }
    }
    return choices.get(Math.min(...[...choices.keys()].filter(x => x >= gap))) || [];
  }

  function audit(db,s) {
    const {common,totals,plans,extracurricular} = db;
    const selected = Object.hasOwn(plans,s.major);
    const plan = selected ? plans[s.major] : plans.E;
    const {courses,groups} = plan;
    const sections = [];
    let section;
    function start(id,title,icon,target,unit='学分'){
      section = {id,title,icon,target,unit,rows:[]};
      sections.push(section);
    }
    function add(id,title,score,target,options={}){
      const row = {id,title,score:round(score),target,unit:'学分',section:section.id,codes:[],issues:[],...options};
      row.gap = target == null ? 0 : Math.max(0,round(target-row.score));
      row.ok = target != null && !row.gap && !row.issues.length;
      section.rows.push(row);
      return row;
    }
    const points = ids => sum(ids.filter(c => s[c]).map(c => courses[c].credits));
    function group(id,label){
      const g = groups[id], {codes,kind,targetCredits,project} = g;
      const remain = codes.filter(c => !s[c]);
      const row = add(id,label || g.label,points(codes),targetCredits,{kind,codes,project});
      if (kind === 'all') row.missing = remain;
      if (kind === 'pool') row.suggestion = match(courses,remain,row.gap);
      return row;
    }
    start('general','通识课程','book',totals.general);
    group('politics');
    add('ideology','思政选择性必修',value(s.ideology),common.politicsSelective.minCredits);
    group('military');
    const swim = s.swim === 'passed' || (s.swim === 'exempt' && s.replacement);
    add('sports','体育选修与游泳',value(s.sports),common.pe.credits,{
      issues:swim ? [] : [s.swim === 'exempt' ? '免修游泳后仍需修其他体育专项' : '核对大一游泳或免修情况']
    });
    const lang = common.language.chooseOneLevel[s.level];
    if (!Object.hasOwn(common.language.chooseOneLevel,s.level)) {
      add('language','外语分层',0,null,{issues:['请选择外语分层']});
    } else {
      const l1 = s.level === 'L1', l2 = s.level === 'L2';
      const passed = l1 ? s.SIS1002G : s.academic;
      const elective = l1 ? value(s.l1opt) : l2 && s.l2opt ? value(s.l2credits) : 0;
      const issues = [];
      if (!passed) issues.push('缺 '+lang.required[0]);
      if (l1 && !elective) issues.push('需修指定模块限选课');
      if (l2 && !elective) issues.push('核对限选课和已获学分');
      add('language','外语分层 · '+s.level,(passed ? (l1 ? courses.SIS1002G.credits : common.language.chooseOneLevel.L3.credits) : 0)+elective,lang.credits,{issues});
    }
    group('cs');
    group('math');
    const ge = common.generalElectives;
    const core = groups.core.codes, other = groups.other.codes;
    const extra = s.extra || [];
    const coreCount = core.filter(c => s[c]).length + extra.filter(x => x.core).length;
    const otherScore = points(other) + sum(extra.filter(x=>!x.core).map(x=>value(x.credits)));
    const geScore = points([...core,...other]) + sum(extra.map(x=>value(x.credits)));
    const geIssues = [];
    if (coreCount < ge.minCoreCourses) geIssues.push('还缺 1 门通识核心');
    if (otherScore < ge.otherHeadingCredits) geIssues.push('其他通识 '+otherScore+' / '+ge.otherHeadingCredits+' 学分，单列要求待核');
    add('generalOpt','通识选修',geScore,ge.minCredits,{codes:[...core,...other],coreCount,otherScore,issues:geIssues});
    const chem = group('chem','普通化学与实验');
    chem.excluded = true;
    chem.issues.push('正文推荐选修，指导表列为必修，暂不计入总分');
    start('foundation','专业基础','stack',totals.foundation);
    group('base');
    group('baseOpt');
    start('major','专业课程','gear',totals.major);
    if (selected) {
      for (const i of [1,2,3]) {
        group('p'+i+'Req');
        group('p'+i+'Opt');
      }
      group('practice');
      group('thesis');
      const bridge = group('bridge');
      // 替换对应的原课，原课与替代项互斥。
      bridge.replaced = bridge.codes.filter(c => !s[c] && s['replace_'+c]);
      bridge.score = round(bridge.score + sum(bridge.replaced.map(c=>courses[c].credits)));
      bridge.gap = Math.max(0,round(bridge.target - bridge.score));
      bridge.ok = !bridge.gap;
      bridge.missing = bridge.codes.filter(c=>!s[c] && !bridge.replaced.includes(c));
    } else {
      add('choose','专业方向',0,null,{issues:['选择专业后核对项目课、实践、毕业设计和转段课程']});
    }
    for (const part of sections) {
      part.score = sum(part.rows.filter(r=>!r.excluded).map(r=>r.score));
    }
    const first = sum(sections.map(a=>a.score));
    const lost = Object.keys(s).filter(k=>s[k]===true && !sections.some(a=>a.rows.some(r=>r.codes.includes(k))) &&
      Object.values(plans).some(p=>Object.hasOwn(p.courses,k) && p.courses[k].group!=='sis'));
    start('recognition','认定型必修','shield',common.recognition.allOf.length,'项');
    for (const req of common.recognition.allOf) {
      add(req.id,req.label,value(s[req.id]),req.target,{unit:req.unit,note:req.check});
    }
    section.score = section.rows.filter(r=>r.ok).length;
    const recognized = section.score;
    start('activities','二三四课堂','team',totals.otherClassesPublished);
    const {second,third,fourth} = extracurricular;
    const exchange = round(Math.floor(value(s.talks))*second.exchangePointsPerEvent);
    const research = value(s.research);
    const basic = round(exchange+research);
    const total2 = round(basic + value(s.other2));
    const issues2 = [];
    if (exchange < second.minTeacherExchange) issues2.push('师生交流还差 '+round((second.minTeacherExchange-exchange)/second.exchangePointsPerEvent)+' 次');
    if (research < second.minResearch) issues2.push('科研训练还差 '+round(second.minResearch-research)+' 记点');
    if (basic < second.minBasic) issues2.push('基础必修不足 '+second.minBasic+' 记点');
    const activity = (id,title,rules,total,issues) => {
      const eligible = !issues.length && total>=rules.minPoints;
      const confirmed = eligible && !!s[id+'Approved'];
      if (eligible && !confirmed) issues.push('条件已满足，待确认正式认定');
      return add(id,title,total,rules.minPoints,{unit:'记点',issues,eligible,earned:confirmed?rules.credits:0,
        grade:eligible?grade(rules,total):'条件未满足'});
    };
    const a2 = activity('second','第二课堂',second,total2,issues2);
    Object.assign(a2,{basic,exchange});
    const practice = s.practice === 'excellent' ? third.practice.schoolExcellentOrAbove : s.practice === 'passed' ? third.practice.points : 0;
    const volunteer = third.volunteerStarPoints[+s.star-1] || 0;
    const total3 = sum([practice,volunteer,value(s.other3)]);
    const a3 = activity('third','第三课堂',third,total3,practice>=third.minBasic ? [] : ['还缺指定社会实践及考核']);
    const surplus = Math.max(0,round(total3-third.minPoints));
    Object.assign(a3,{practice,volunteer,surplus});
    const path = fourth.anyOf.find(p=>p.id === Number(s.path));
    const issues4 = [];
    if (!path) issues4.push('请选择一种修读途径');
    else for (const key of path.allOf) {
      if (key==='thirdCreditsGranted') {
        if (!a3.earned) issues4.push('需先获第三课堂 2 学分');
      } else if (key==='twoSurplusPointsApplied' && surplus < 2) {
        issues4.push('第三课堂余点不足 2');
      } else if (!s[key]) issues4.push(conditions[key]);
    }
    const eligible = !issues4.length;
    const earned = eligible && s.fourthApproved ? fourth.credits : 0;
    if (eligible && !earned) issues4.push('待确认正式认定');
    add('fourth','第四课堂',earned,fourth.credits,{issues:issues4,eligible,path,earned});
    section.score = a2.earned+a3.earned+earned;
    return {sections,first,recognized,activities:section.score,lost,selected,plan};
  }
  const conditions = {
    jointProgramCompleted:'完成学校共建的联合培养项目',overseasExchange:'已赴国（境）外高校等交流',
    validCourseCredits:'获得有效课程学分',atLeastFourWeeks:'交流至少 4 周',proofProvided:'提供修读证明等材料',
    underFourWeeks:'交流不足 4 周',noValidCourseCredits:'未获得有效课程学分',
    approvedInternationalCoursePassed:'通过 1 门学校认定的国际化课程',onlineOverseasExchange:'参加线上境外交流项目',
    internationalModuleMet:'达到“国际化模块”要求',internationalModuleNotMet:'未达到“国际化模块”要求',
    thirdGradeConfirmed:'第三课堂等级已认定',twoSurplusPointsApplied:'已使用第三课堂多余的 2 记点办理替换'
  };
  return {audit,conditions};
})();
if (typeof module !== 'undefined') module.exports = CreditAudit;

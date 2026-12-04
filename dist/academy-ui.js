import {icon} from './art.js';
import {LESSONS,currentTask,getLesson,lessonKey,lastLessonKey,lessonStateValid} from './academy.js';
import {readSlot} from './campaign-files.js';
import {GAME_VERSION} from './simulation.js';
export function readCourseBook(){
  const book={};
  for(const lesson of LESSONS){
    try{
      const saved=JSON.parse(readSlot(lessonKey(lesson.id)));
      // Practice written by another release is not carried over, just like a campaign.
      if(saved?.version===GAME_VERSION&&lessonStateValid(saved,lesson.id))book[lesson.id]=saved.tutorial;
    }catch{/* A damaged practice chapter cannot prevent access to the others. */}
  }
  return book;
}
export function resumeLesson(book){
  try{
    const last=readSlot(lastLessonKey);
    if(getLesson(last)&&book[last]&&!book[last].certified)return last;
  }catch{/* The first unfinished chapter is also a valid entry point. */}
  return (LESSONS.find(l=>!book[l.id]?.certified)||LESSONS[0]).id;
}
export function nextLesson(course,book){
  const n=LESSONS.indexOf(course);
  return [...LESSONS.slice(n+1),...LESSONS.slice(0,n)].find(l=>!book[l.id]?.certified);
}
export function stranded(s){
  if(s.tutorial?.id==='courier'&&['expired','abandoned'].includes(s.stories.medicine?.ending))return '这趟委托已经失约。可以从鸦冠城重新练习本课，或先学别的课程。';
  if(s.tutorial?.id==='oath'&&s.player.faction&&!s.tutorial.marks.oath)return '你已在练习中自立。这一课要学习向既有势力宣誓，可以重新演练本课。';
  if(s.tutorial?.id==='field'&&!s.tutorial.marks.field&&s.fieldReport?.enemyName===s.npcs.find(n=>n.id==='redlance')?.name&&s.fieldReport?.outcome==='victory'&&s.fieldReport.orders===0)return '你赢下了野战。这一课还要练习下达军令，可以重新演练后命令全军推进。';
  if(s.tutorial?.id==='defense'&&!s.sites.westgate.counterclaim&&!s.npcs.some(n=>n.reclaim)&&!s.tutorial.marks.repulse)return '这次收复行动已经结束。重新演练本课，可以亲自参加守城。';
  if(s.tutorial?.id==='naval'&&!s.sea.fleets.find(f=>f.id==='blackfin')?.ships.length&&!s.tutorial.marks.naval)return '这支海盗船队已经退出海域。重新演练本课，可以练习发出旗语再取得胜利。';
  return '';
}
function button(cmd,label,primary=false){
  return '<button type="button" class="lesson-button'+(primary?' primary':'')+'" data-command="'+cmd+'">'+label+icon('right',14)+'</button>';
}
export function courseHandbook(s,book,selected,confirmReset,exitLabel='返回正式战役'){
  const active=getLesson(s.tutorial?.id),course=getLesson(selected)||active||getLesson(resumeLesson(book));
  const record=book[course.id],marks=record?.marks||{},step=course.steps.find(t=>!Object.hasOwn(marks,t.id)),local=active===course;
  const count=LESSONS.filter(l=>book[l.id]?.certified).length,all=count===LESSONS.length;
  const next=nextLesson(course,book),blocked=local&&stranded(s);
  const items=course.steps.map(t=>'<li class="'+(marks[t.id]?'learned':t===step?'learning':'')+'"><i aria-hidden="true">'+(marks[t.id]?'✓':'')+'</i><span>'+t.title+'</span></li>').join('');
  const route=local?(blocked?button('academyReset',confirmReset?'确认重新演练本课':'重新演练本课',true):
    step?button('academyGo','指引当前操作',true):next?button('academyEnter:'+next.id,'进入下一课 · '+next.title,true):button('academyExit',exitLabel,true)):
    button('academyEnter:'+course.id,record?(step?'继续本课':'打开已完成课程'):'开始本课',true);
  const controls=route+(local&&!blocked?button('academyReset',confirmReset?'确认重新演练本课':'重新演练本课'):'')+(active&&(step||next||!local)?button('academyExit',exitLabel):'');
  const selection=LESSONS.map((l,i)=>{
    const info=book[l.id],status=info?.certified?'已完成':info?'进行中':'未开始';
    return '<button type="button" class="course-item" aria-pressed="'+(l===course)+'" data-command="academySelect:'+l.id+'"><i>'+icon(l.icon,18)+'</i><span><small>第 '+(i+1)+' 课</small><strong>'+l.title+'</strong></span><em class="'+(info?.certified?'mastered':'')+'">'+status+'</em></button>';
  }).join('');
  return '<section class="academy-book"><header class="course-progress"><strong>'+(all?'十课修习完毕':'修习进度')+'</strong><b>'+count+' / '+LESSONS.length+' 课</b><progress max="'+LESSONS.length+'" value="'+count+'" aria-label="已完成课程"></progress></header>'+
    '<div class="course-feature"><div class="course-intro"><i>'+icon(course.icon,31)+'</i><div><small>第 '+(LESSONS.indexOf(course)+1)+' 课 · '+course.mentor+'</small><h3 tabindex="-1">'+course.title+'</h3></div></div>'+
    '<p>'+course.brief+'</p><ol class="course-checklist">'+items+'</ol>'+
    (step?'<p class="course-tip">'+(blocked||step.tip)+'</p>':'<p class="course-tip">'+(all?'十课全部完成。现在可以回到自己的战役，从六名随从起步。':'本课的操作已全部完成。可继续下一课或随时回来复习。')+'</p>')+
    '<div class="course-controls">'+controls+'</div></div><p class="course-storage">每课单独保存。练习使用教习拨给的兵员和物资，可以任选课程，返回正式战役后继续原有进度。</p><h4>课程目录</h4><div class="course-list">'+selection+'</div></section>';
}
export function courseNote(s){
  const course=getLesson(s.tutorial?.id);if(!course)return '';
  const step=currentTask(s),issue=stranded(s);
  return '<aside class="course-note"><i>'+icon(course.icon,16)+'</i><div><b>'+(issue?'本次练习已结束':step?step.title:'本课已完成')+'</b><small>'+(issue||step?.tip||'打开目录继续修习，或返回正式战役。')+'</small></div>'+(step&&!issue?'<button type="button" data-school-route>指路</button>':'')+'<button type="button" data-handbook aria-label="打开新手教程目录">目录</button></aside>';
}

(function(){
const STORE='ipd_final_random_attempts_v1';
const $=id=>document.getElementById(id);
const app=$('app'), main=$('main'), focusGate=$('focusGate'), focusReturn=$('focusReturn');
const modeLabel=$('modeLabel'), timerLabel=$('timerLabel'), scoreLabel=$('scoreLabel');
let state=null, timer=null, focusRequired=false, allowExit=false, focusLog=[];

function esc(s){return String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));}
function norm(s){return String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘]/g,"'").replace(/[^a-z0-9'\s]/g,' ').replace(/\s+/g,' ').trim();}
function seedRand(seed){let h=2166136261>>>0; for(let i=0;i<seed.length;i++){h^=seed.charCodeAt(i); h=Math.imul(h,16777619)} return ()=>{h+=0x6D2B79F5; let t=h; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296};}
function pick(r,arr){return arr[Math.floor(r()*arr.length)]}
function shuffle(r,arr){let a=arr.slice(); for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1)); [a[i],a[j]]=[a[j],a[i]]} return a}
function uid(prefix,max){return prefix+'-'+String(1+Math.floor(Math.random()*max)).padStart(5,'0')+'-'+Date.now().toString(36)}
function isFS(){return !!document.fullscreenElement}
async function requestFS(){focusRequired=true; try{await document.documentElement.requestFullscreen();}catch(e){} focusGate.classList.add('hidden'); app.classList.remove('hidden'); focusReturn.classList.add('hidden'); if(!main.innerHTML.trim()) renderHome();}
function fsChange(){ if(!focusRequired||allowExit)return; if(!isFS()){ focusLog.push({time:new Date().toISOString(), mode:state?.mode||'home', q:state?state.index+1:null}); focusReturn.classList.remove('hidden'); } else focusReturn.classList.add('hidden');}
$('enterFocus').onclick=requestFS; $('restoreFocus').onclick=requestFS; document.addEventListener('fullscreenchange',fsChange);
document.addEventListener('visibilitychange',()=>{ if(document.hidden && state) focusLog.push({time:new Date().toISOString(), mode:state.mode, q:state.index+1, event:'hidden tab'}); });
document.addEventListener('contextmenu',e=>e.preventDefault());

document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{const v=b.dataset.view; if(v==='home')renderHome(); if(v==='review')renderReview(); if(v==='practice')start('practice'); if(v==='exam')start('exam'); if(v==='report')renderReports();});
function nav(v){document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.view===v));}
function status(m,t='--:--',s='0.0 / 5.0'){modeLabel.textContent=m; timerLabel.textContent=t; scoreLabel.textContent=s;}
function top(){main.scrollTo({top:0,behavior:'smooth'});}
function attempts(){try{return JSON.parse(localStorage.getItem(STORE)||'[]')}catch(e){return []}}
function saveAttempt(a){const xs=attempts(); xs.unshift(a); localStorage.setItem(STORE,JSON.stringify(xs.slice(0,80)));}

const REVIEW=[
['Sentence problems',['Fragment: incomplete idea, often dependent on another clause.','Comma splice: two independent clauses joined only by a comma.','Run-on: two independent clauses joined with no punctuation.','Choppy: too many short sentences. Combine with because, although, when, while, and relative clauses.','Stringy: too many ideas chained with and/so/but. Divide and subordinate.','Parallelism: items in lists must have the same grammatical form.']],
['Present perfect vs. simple past',['Present perfect = has/have + past participle. Use it for life experience, unfinished time, or actions that continue to now.','Simple past = finished event in a finished time: in 2019, yesterday, last semester, when she was a student.','Typical trap: since/for usually asks for present perfect; a specific year usually asks for simple past.']],
['Academic e-mails',['Four golden rules: politeness, clarity, relevance, and quantity.','Request, not demand: “I was wondering if you could…” / “Would it be possible to…?”','Organization: subject, greeting, polite opening, context, request, acknowledgement, options, pre-closing, closing.','Avoid: “I stay attent.” Use: “I look forward to hearing from you.”']],
['Concept paragraph and paragraph structure',['Topic sentence defines the concept: X is a type/category/skill that…','Support with circumlocution: paraphrasing, examples, comparison, characteristics, consequences.','Connectors: to begin with, for instance, in addition, similarly, in brief, therefore.','Teacher-style rubric: structure, clear concept, circumlocution, connectors, grammar, details, unity/coherence, punctuation.']],
['Passive voice and process language',['Passive: object + be + past participle. Example: The samples were analyzed.','Process language uses sequence: first, next, then, after this, finally.','Imperatives work for instructions: open, place, check, connect.']]
];

const banks={
fragments:[
 ['Because some students work part-time while taking many courses.','Because some students work part-time while taking many courses, they have little free time.'],
 ['Many researchers who publish articles in international journals.','Many researchers who publish articles in international journals need strong academic writing skills.'],
 ['The book that you recommended last week.','The book that you recommended last week was very useful.'],
 ['For example, the price of public transportation.','For example, the price of public transportation has increased.'],
 ['Although the presentation was clear and organized.','Although the presentation was clear and organized, it needed more examples.']
],
comma:[
 ['She loves music, she plays the piano every day.','She loves music, and she plays the piano every day.'],
 ['The experiment failed, the team repeated the procedure immediately.','The experiment failed, so the team repeated the procedure immediately.'],
 ['The professor explained the task, the students still had questions.','The professor explained the task, but the students still had questions.'],
 ['I missed the deadline, I wrote an email to my professor.','I missed the deadline, so I wrote an email to my professor.']
],
runon:[
 ['We arrived at the hotel the lobby was full of people.','We arrived at the hotel, and the lobby was full of people.'],
 ['He was tired he did not sleep well last night.','He was tired because he did not sleep well last night.'],
 ['The class started late many students had connection problems.','The class started late because many students had connection problems.']
],
choppy:[
 ['She took dance classes. She had no natural grace. She gave up the idea of becoming a dancer.','Although she took dance classes, she gave up the idea of becoming a dancer because she had no natural grace.'],
 ['I like pizza. It is delicious. I eat it often. It is my favorite food.','I like pizza because it is delicious, and I eat it often because it is my favorite food.'],
 ['The speaker was nervous. He practiced a lot. His presentation improved.','Because the speaker practiced a lot, his presentation improved even though he was nervous.']
],
stringy:[
 ['I woke up, and I took a shower, and I ate breakfast, and I packed my bag, and then I walked to class.','After I woke up, I took a shower and ate breakfast. Then I packed my bag and walked to class.'],
 ['The lack of rainfall caused a shortage, so people conserved water, and they reused water, but the situation improved.','Because the lack of rainfall caused a water shortage, people conserved and reused water. However, the situation improved.'],
 ['The students could not do the homework, so they scheduled a meeting, and they worked for hours, and they finally solved the problem.','Because the students could not do the homework, they scheduled a meeting and worked for hours until they solved the problem.']
],
parallel:[
 ['She likes dancing, to swim, and biking.','She likes dancing, swimming, and biking.'],
 ['Before an interview, candidates should research the position, the company, and researching the industry is important too.','Before an interview, candidates should research the position, the company, and the industry.'],
 ['Good researchers are patient, careful, and think critically.','Good researchers are patient, careful, and critical.'],
 ['The project requires collecting data, analysis of results, and writing a report.','The project requires collecting data, analyzing results, and writing a report.']
],
tenses:[
 ['Since 2020, Dr. Rivera ___ several articles on climate change.','has published','published','has published','since + starting point connected to now'],
 ['In 2020, Dr. Rivera ___ her first article on climate change.','published','has published','published','specific finished year'],
 ['The students ___ two emails this week.','have written','wrote','have written','this week can connect to the present'],
 ['Yesterday, the students ___ their final email.','wrote','have written','wrote','yesterday is finished time'],
 ['Over the years, the research group ___ many interviews.','has conducted','conducted','has conducted','over the years connects past to present'],
 ['Last semester, the class ___ a process speech video.','recorded','has recorded','recorded','last semester is finished time'],
 ['She ___ at Universidad de los Andes since 2019.','has worked','worked','has worked','since + year continuing to now'],
 ['They ___ the survey two days ago.','sent','have sent','sent','ago asks for simple past']
],
emailRules:[
 ['Open the quiz again.','Politeness','It sounds like a demand. A better request is: Would it be possible to open the quiz again?'],
 ['I am writing because I need help with something.','Clarity','The request is vague. The reader does not know exactly what help is needed.'],
 ['I missed class because my bus was late, and then it rained, and my cousin called, and I was tired, and I also had breakfast late.','Quantity','There is more information than necessary.'],
 ['I am writing to ask about the deadline for the process speech assignment.','None','The purpose is clear and relevant.'],
 ['I know the deadline is tomorrow, but I am also worried about my scholarship, my cousin, my job, and my trip.','Relevance','Some details may be unrelated to the purpose of the email.']
],
emailParts:['Subject','Greeting','Polite opening','Context/reason','Request','Acknowledgement','Details/options','Pre-closing','Closing'],
connectors:[
 ['To add another idea, choose the best connector.','In addition'],
 ['To give an example, choose the best connector.','For instance'],
 ['To show contrast, choose the best connector.','However'],
 ['To conclude briefly, choose the best connector.','In brief'],
 ['To show sequence in a process, choose the best connector.','First']
],
concepts:[
 ['Information literacy','an academic skill','locating reliable sources, evaluating information, and using it responsibly'],
 ['Academic resilience','an ability','continuing to work despite pressure, failure, or uncertainty'],
 ['Critical thinking','a cognitive skill','analyzing ideas, evaluating evidence, and making reasoned decisions'],
 ['Digital communication','a social and academic practice','sharing information clearly through electronic tools'],
 ['Sustainable design','an engineering approach','creating solutions that reduce environmental impact']
],
passive:[
 ['Researchers collect the samples every week.','The samples are collected every week.'],
 ['Mario Laserna founded Universidad de los Andes in 1948.','Universidad de los Andes was founded in 1948.'],
 ['The committee evaluated the proposals yesterday.','The proposals were evaluated yesterday.'],
 ['Students send the emails before the interview.','The emails are sent before the interview.']
]
};

function qSelect(id,topic,prompt,context,answer,opts,fb){return {id,topic,type:'select',prompt,context,answer,options:shuffle(Math.random,Array.from(new Set([answer,...opts]))),feedback:fb,points:1};}
function makeQuestion(kind,r,n){
 const id=kind+'-'+n+'-'+Math.floor(r()*9999);
 if(kind==='fragment'){let [bad,fix]=pick(r,banks.fragments); return {id,topic:'Sentence problems',type:'select',prompt:'What kind of sentence problem is this?',context:bad,answer:'Sentence fragment',options:['Sentence fragment','Comma splice','Run-on sentence','Correct sentence'],feedback:'This is a dependent or incomplete idea. A complete sentence needs an independent clause.',repair:fix};}
 if(kind==='comma'){let [bad,fix]=pick(r,banks.comma); return {id,topic:'Sentence problems',type:'rewrite',prompt:'Rewrite the sentence fixing the comma splice.',context:bad,accepts:[fix],keywords:fix.split(/\W+/).filter(w=>w.length>3).slice(0,6),feedback:'A comma splice joins two complete ideas with only a comma. Use a period, semicolon, or comma + connector.',model:fix};}
 if(kind==='runon'){let [bad,fix]=pick(r,banks.runon); return {id,topic:'Sentence problems',type:'rewrite',prompt:'Rewrite the sentence fixing the run-on sentence.',context:bad,accepts:[fix],keywords:fix.split(/\W+/).filter(w=>w.length>3).slice(0,6),feedback:'A run-on joins complete ideas without proper punctuation. Separate or connect the clauses.',model:fix};}
 if(kind==='choppy'){let [bad,fix]=pick(r,banks.choppy); return {id,topic:'Sentence problems',type:'rewrite',prompt:'Combine the choppy sentences into a smoother sentence.',context:bad,accepts:[fix],keywords:fix.split(/\W+/).filter(w=>w.length>3).slice(0,7),feedback:'Choppy writing improves when you subordinate less important ideas and combine related ideas.',model:fix};}
 if(kind==='stringy'){let [bad,fix]=pick(r,banks.stringy); return {id,topic:'Sentence problems',type:'rewrite',prompt:'Fix the stringy sentence. Divide or subordinate ideas.',context:bad,accepts:[fix],keywords:fix.split(/\W+/).filter(w=>w.length>3).slice(0,7),feedback:'Stringy sentences have too many ideas in one chain. Divide them and show the logical relationship.',model:fix};}
 if(kind==='parallel'){let [bad,fix]=pick(r,banks.parallel); return {id,topic:'Sentence problems',type:'select',prompt:'Choose the best correction for parallelism.',context:bad,answer:fix,options:shuffle(r,[fix,bad.replace('and','and also'),bad.replace(/ing/g,'ed'),bad+'.']),feedback:'In a list, keep the same grammatical pattern: noun+noun+noun, -ing+-ing+-ing, or to+verb+to+verb.'};}
 if(kind==='tense'){let x=pick(r,banks.tenses); return {id,topic:'Present perfect vs. simple past',type:'fill',prompt:'Complete the sentence with the correct verb form.',context:x[0],answer:x[1],options:shuffle(r,[x[1],x[2],'has '+x[2],x[2]+'ed']),feedback:`Use ${x[3]} because the time expression indicates ${x[4]}.`};}
 if(kind==='emailRule'){let x=pick(r,banks.emailRules); return {id,topic:'Academic e-mails',type:'select',prompt:'Which golden rule is broken?',context:x[0],answer:x[1],options:['Politeness','Clarity','Relevance','Quantity','None'],feedback:x[2]};}
 if(kind==='emailRequest'){return {id,topic:'Academic e-mails',type:'rewrite',prompt:'Rewrite this demand as a polite academic request.',context:pick(r,['Schedule an appointment with me.','Send me the information today.','Open the quiz again.','Give me another opportunity.']),keywords:['would','could'],model:'I was wondering if you could help me schedule an appointment this week.',feedback:'The teacher expects requests, not demands. Use “I was wondering if you could…” or “Would it be possible to…?”'};}
 if(kind==='emailPart'){let ans=pick(r,banks.emailParts); let examples={Subject:'Question about the process speech deadline',Greeting:'Dear Professor Smith,','Polite opening':'I hope this email finds you well.','Context/reason':'I am writing because I missed the final exam due to a medical appointment.','Request':'I was wondering if you could tell me whether there is another option.','Acknowledgement':'I understand if this is not possible.','Details/options':'I am available on Monday or Tuesday after 2 p.m.','Pre-closing':'I look forward to hearing from you.','Closing':'Best regards,'}; return {id,topic:'Academic e-mails',type:'select',prompt:'Identify the part of the e-mail.',context:examples[ans],answer:ans,options:banks.emailParts,feedback:'Recognizing organization helps you write a clear and polite request.'};}
 if(kind==='connector'){let x=pick(r,banks.connectors); return {id,topic:'Paragraph structure',type:'select',prompt:x[0],context:'Choose the connector that fits the relationship.',answer:x[1],options:['In addition','For instance','However','In brief','First','Because'],feedback:'Connectors show the relationship between ideas: addition, example, contrast, conclusion, sequence, or reason.'};}
 if(kind==='paragraphOrder'){return {id,topic:'Paragraph structure',type:'select',prompt:'What should usually come first in a concept paragraph?',context:'A concept paragraph defines and explains a term in a specific academic context.',answer:'A topic sentence that defines the concept',options:['A topic sentence that defines the concept','A random example','A closing phrase','A list without explanation'],feedback:'The topic sentence usually gives the definition of the concept and controls the paragraph.'};}
 if(kind==='conceptTS'){let c=pick(r,banks.concepts); return {id,topic:'Concept paragraph',type:'rewrite',prompt:'Write a topic sentence for a concept paragraph using the information.',context:`Concept: ${c[0]}. Category: ${c[1]}. Main idea: ${c[2]}.`,keywords:[norm(c[0]).split(' ')[0], 'is', 'that'],model:`${c[0]} is ${c[1]} that involves ${c[2]}.`,feedback:'A strong concept topic sentence defines the term with a category and a that-clause or clear explanation.'};}
 if(kind==='pertinence'){return {id,topic:'Paragraph pertinence',type:'select',prompt:'Which sentence does NOT belong in a paragraph about academic resilience?',context:'Topic: Academic resilience helps students continue working despite difficulty.',answer:'My favorite food is pizza because it is delicious.',options:['Students with resilience learn from feedback.','This ability helps learners continue after failure.','My favorite food is pizza because it is delicious.','For instance, a student may revise a paper after receiving criticism.'],feedback:'Paragraph pertinence means every sentence must support the same main idea.'};}
 if(kind==='punctuation'){return {id,topic:'Punctuation',type:'select',prompt:'Choose the sentence with correct punctuation.',context:'Focus on comma + coordinator or semicolon use.',answer:'The professor explained the task, but the students still had questions.',options:['The professor explained the task, the students still had questions.','The professor explained the task but, the students still had questions.','The professor explained the task, but the students still had questions.','The professor explained, the task but the students still had questions.'],feedback:'Use comma before a coordinator when it connects two independent clauses.'};}
 if(kind==='passive'){let [a,p]=pick(r,banks.passive); return {id,topic:'Passive voice',type:'rewrite',prompt:'Rewrite the sentence in passive voice.',context:a,keywords:p.split(/\W+/).filter(w=>w.length>2).slice(0,6),model:p,feedback:'Passive voice uses object + be + past participle.'};}
 if(kind==='process'){return {id,topic:'Process language',type:'select',prompt:'Which connector best shows the final step in a process?',context:'___, check that the file was uploaded correctly.',answer:'Finally',options:['Although','Finally','For example','However'],feedback:'Process paragraphs use sequence connectors such as first, next, then, and finally.'};}
}

const practiceKinds=['fragment','comma','runon','choppy','stringy','parallel','tense','emailRule','emailRequest','emailPart','connector','paragraphOrder','conceptTS','pertinence','punctuation','passive','process'];
const examBlueprint=['fragment','comma','runon','choppy','stringy','parallel','tense','tense','emailRule','emailPart','emailRequest','connector','paragraphOrder','conceptTS','pertinence','punctuation','passive','process','tense','emailRule'];
function generate(mode){
 const max=mode==='exam'?10000:20000;
 const examId=uid(mode,max);
 const r=seedRand(examId);
 const kinds=mode==='exam'?shuffle(r,examBlueprint):shuffle(r,practiceKinds).slice(0,15+Math.floor(r()*6));
 let qs=kinds.map((k,i)=>makeQuestion(k,r,i+1));
 qs.forEach((q,i)=>q.number=i+1);
 return {examId,questions:qs};
}
function grade(q,val){
 const v=norm(val);
 if(q.type==='select'||q.type==='fill') return norm(q.answer)===v;
 if(q.type==='rewrite'){
   if(q.accepts && q.accepts.some(a=>norm(a)===v)) return true;
   const kw=q.keywords||[]; let hits=kw.filter(w=>v.includes(norm(w))).length;
   const polite=q.topic==='Academic e-mails'? (v.includes('could')||v.includes('would')||v.includes('wondering')||v.includes('possible')) : true;
   return polite && hits>=Math.min(4,Math.max(2,kw.length-1));
 }
 return false;
}

function renderHome(extra=''){
 state=null; clearInterval(timer); nav('home'); status('Home');
 main.innerHTML=`<div class="page"><section class="hero"><div class="stamp">Random generator activated</div><h2>Final Exam Practice</h2><p class="subtitle">1 of 10,000 exams · 1 of 20,000 practices every time you click</p><p>This version creates a new randomized practice or final exam each time. It keeps the teacher-style focus: identify the problem, fix it, use polite academic language, and write coherent paragraphs.</p><div class="grid"><div class="metric"><b>10,000</b><span>possible final exams</span></div><div class="metric"><b>20,000</b><span>possible practice sets</span></div><div class="metric"><b>80 min</b><span>final exam timer</span></div></div><div class="actions"><button class="btn secondary" onclick="window.__goReview()">Study review</button><button class="btn good" onclick="window.__startPractice()">Generate practice</button><button class="btn primary" onclick="window.__startExam()">Generate final exam</button></div>${extra}</section><section class="card"><h2>How the generator works</h2><p>Every click creates a new <span class="kbd">Exam ID</span>. That ID selects and shuffles questions from grammar, e-mail, paragraph, punctuation, passive voice, and sentence-problem banks. Your reports store the ID, so you can identify each attempt.</p></section></div>`; top();
}
function renderReview(){nav('review'); status('Review'); main.innerHTML=`<div class="page"><section class="hero"><h2>Review before practice</h2><p class="subtitle">Study first, then generate a practice or final exam.</p></section><div class="topic-list">${REVIEW.map(([t,pts])=>`<article class="topic"><h3>${esc(t)}</h3><ul>${pts.map(p=>`<li>${esc(p)}</li>`).join('')}</ul></article>`).join('')}</div></div>`; top();}
function start(mode){
 const g=generate(mode); focusLog=[]; state={mode,examId:g.examId,questions:g.questions,index:0,answers:{},results:{},started:Date.now(),limit:mode==='exam'?80*60:null,finished:false};
 nav(mode); tick(); clearInterval(timer); timer=setInterval(tick,1000); renderQ();
}
function tick(){ if(!state){timerLabel.textContent='--:--'; return;} const elapsed=Math.floor((Date.now()-state.started)/1000); let label=''; if(state.limit){let left=Math.max(0,state.limit-elapsed); label=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0'); if(left<=0&&!state.finished) finish();} else label=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(elapsed%60).padStart(2,'0'); const sc=scoreNow(); status(state.mode==='exam'?'Final Exam':'Practice',label,sc.toFixed(1)+' / 5.0');}
function scoreNow(){ if(!state)return 0; const done=Object.keys(state.results).length; const ok=Object.values(state.results).filter(Boolean).length; return done?Math.min(5,5*ok/state.questions.length):0;}
function renderInput(q,current){
 if(q.type==='select') return `<div class="options">${q.options.map(o=>`<label class="option"><input type="radio" name="ans" value="${esc(o)}" ${current===o?'checked':''}> <span>${esc(o)}</span></label>`).join('')}</div>`;
 if(q.type==='fill') return `<select id="textAns" class="select"><option value="">Choose an answer</option>${q.options.map(o=>`<option ${current===o?'selected':''}>${esc(o)}</option>`).join('')}</select>`;
 return `<textarea id="textAns" placeholder="Write your answer here...">${esc(current||'')}</textarea>`;
}
function getVal(){ const q=state.questions[state.index]; if(q.type==='select'){let x=document.querySelector('input[name=ans]:checked'); return x?x.value:'';} return $('textAns')?.value||'';}
function renderQ(){
 const q=state.questions[state.index], current=state.answers[q.id]||'', submitted=q.id in state.results;
 const pct=(state.index)/state.questions.length*100;
 main.innerHTML=`<div class="page"><section class="card"><div class="progress"><div style="width:${pct}%"></div></div><div class="question-head"><div><h2>Question ${state.index+1} of ${state.questions.length}</h2><p><span class="pill">${esc(q.topic)}</span><span class="pill">${esc(q.type)}</span><span class="pill">ID: ${esc(state.examId)}</span></p></div><button class="btn secondary" onclick="window.__renderHome()">Exit attempt</button></div><p class="prompt">${esc(q.prompt)}</p><div class="context">${esc(q.context)}</div>${renderInput(q,current)}<div id="fb"></div><div class="actions"><button class="btn primary" id="submitBtn" ${submitted?'disabled':''}>Submit answer</button><button class="btn secondary" id="prevBtn" ${state.index===0?'disabled':''}>Previous</button><button class="btn secondary" id="nextBtn">${state.index===state.questions.length-1?'Finish':'Next question'}</button></div></section></div>`;
 $('submitBtn').onclick=submit; $('prevBtn').onclick=()=>{saveCurrent(); state.index--; renderQ();}; $('nextBtn').onclick=()=>{saveCurrent(); if(state.index===state.questions.length-1) finish(); else {state.index++; renderQ();}};
 if(submitted) showFeedback(q,state.results[q.id]); top();
}
function saveCurrent(){ if(!state)return; const q=state.questions[state.index]; state.answers[q.id]=getVal();}
function submit(){ const q=state.questions[state.index]; const val=getVal(); if(!val.trim()){alert('Please answer before submitting.');return;} state.answers[q.id]=val; const ok=grade(q,val); state.results[q.id]=ok; showFeedback(q,ok); tick(); }
function showFeedback(q,ok){ const val=state.answers[q.id]||''; $('fb').innerHTML=`<div class="feedback ${ok?'ok':'bad'}"><h3>${ok?'Correct':'Needs revision'}</h3><p><strong>Your answer:</strong> ${esc(val)}</p>${q.answer?`<p><strong>Expected answer:</strong> ${esc(q.answer)}</p>`:''}${q.model?`<p><strong>Model answer:</strong> ${esc(q.model)}</p>`:''}${q.repair?`<p><strong>Possible correction:</strong> ${esc(q.repair)}</p>`:''}<p><strong>Feedback:</strong> ${esc(q.feedback)}</p></div>`; $('submitBtn').disabled=true;}
function finish(){ if(!state||state.finished)return; saveCurrent(); state.finished=true; clearInterval(timer); const total=state.questions.length, ok=Object.values(state.results).filter(Boolean).length; const attempt={id:state.examId,mode:state.mode,started:new Date(state.started).toISOString(),ended:new Date().toISOString(),duration:Math.floor((Date.now()-state.started)/1000),total,answered:Object.keys(state.answers).length,correct:ok,score5:+(5*ok/total).toFixed(2),questions:state.questions.map(q=>({id:q.id,number:q.number,topic:q.topic,type:q.type,prompt:q.prompt,context:q.context,answer:state.answers[q.id]||'',correct:!!state.results[q.id],expected:q.answer||q.model||q.repair||'',feedback:q.feedback})),focusLog:focusLog.slice()}; saveAttempt(attempt); renderOneReport(attempt,true);}
function topicStats(a){const m={}; a.questions.forEach(q=>{m[q.topic]??={t:0,c:0};m[q.topic].t++; if(q.correct)m[q.topic].c++;}); return m;}
function renderOneReport(a,justFinished=false){nav('report'); status('Report','--:--',a.score5.toFixed(1)+' / 5.0'); const stats=topicStats(a); const weak=Object.entries(stats).sort((x,y)=>(x[1].c/x[1].t)-(y[1].c/y[1].t)).slice(0,4);
 main.innerHTML=`<div class="page" id="reportPage"><section class="report-card"><div class="book-title"><h1>Informe final</h1><h2>Nota: ${a.score5.toFixed(1)} / 5.0</h2></div><p class="stamp">${a.mode==='exam'?'Final exam simulation':'Practice set'} · ${esc(a.id)}</p><div class="grid"><div class="metric"><b>${a.correct}/${a.total}</b><span>correct answers</span></div><div class="metric"><b>${Math.round(100*a.correct/a.total)}%</b><span>global performance</span></div><div class="metric"><b>${Math.floor(a.duration/60)}m ${a.duration%60}s</b><span>duration</span></div></div></section><section class="report-card"><h2>1. Diagnostic by topic</h2>${Object.entries(stats).map(([t,s])=>{let p=Math.round(100*s.c/s.t); return `<div class="bar-row"><div class="bar-label"><strong>${esc(t)}</strong><span>${s.c}/${s.t} · ${p}%</span></div><div class="bar-track"><div class="bar-fill" style="width:${p}%"></div></div></div>`}).join('')}</section><section class="report-card"><h2>2. Individual improvement plan</h2><ol>${weak.map(([t,s])=>`<li><strong>${esc(t)}:</strong> review the rule, repeat 5 examples, write one corrected version, and compare it with the feedback. Current performance: ${s.c}/${s.t}.</li>`).join('')}</ol><div class="quote"><strong>Teacher-style priority:</strong> clear answer, correct grammar, relevant information, appropriate punctuation, and simple academic English.</div></section><section class="report-card"><h2>3. Time strategy for 80 minutes</h2><ul><li>First 10 minutes: answer recognition questions quickly.</li><li>Next 35 minutes: solve sentence correction and grammar completion.</li><li>Next 25 minutes: write e-mail and paragraph answers carefully.</li><li>Last 10 minutes: check punctuation, connectors, subject lines, verb tenses, and relevance.</li></ul></section><section class="report-card"><h2>4. Focus and security log</h2><table><tr><th>Event</th><th>Amount</th></tr><tr><td>Full-screen exits</td><td>${a.focusLog.filter(x=>!x.event).length}</td></tr><tr><td>Hidden tab / focus changes</td><td>${a.focusLog.filter(x=>x.event).length}</td></tr></table></section><section class="report-card"><h2>5. Question-by-question feedback</h2>${a.questions.map(q=>`<article class="card"><h3>Question ${q.number} · ${esc(q.topic)} · ${q.correct?'Correct':'Needs revision'}</h3><p><strong>Prompt:</strong> ${esc(q.prompt)}</p><div class="context">${esc(q.context)}</div><p><strong>Your answer:</strong> ${esc(q.answer||'No answer')}</p><p><strong>Expected/model:</strong> ${esc(q.expected||'See feedback')}</p><p><strong>Feedback:</strong> ${esc(q.feedback)}</p></article>`).join('')}</section><div class="actions"><button class="btn primary" onclick="window.__downloadReport('${a.id}')">Download this HTML report</button><button class="btn good" onclick="window.__startPractice()">Generate another practice</button><button class="btn primary" onclick="window.__startExam()">Generate another exam</button></div></div>`; top();}
function renderReports(){nav('report'); const xs=attempts(); status('Reports'); if(!xs.length){main.innerHTML=`<div class="page"><section class="hero"><h2>No reports yet</h2><p>Generate a practice or final exam first.</p></section></div>`;return;} main.innerHTML=`<div class="page"><section class="hero"><h2>Saved attempts</h2><p class="subtitle">The browser stores your recent attempts locally.</p><div class="actions"><button class="btn danger" onclick="window.__clearReports()">Clear reports</button></div></section>${xs.map((a,i)=>`<section class="card"><h3>${i+1}. ${esc(a.mode)} · ${esc(a.id)}</h3><p>Score: <strong>${a.score5.toFixed(1)} / 5.0</strong> · Correct: ${a.correct}/${a.total} · Duration: ${Math.floor(a.duration/60)}m ${a.duration%60}s</p><div class="actions"><button class="btn primary" onclick="window.__openReport(${i})">Open report</button></div></section>`).join('')}</div>`; top();}
function downloadReport(id){const a=attempts().find(x=>x.id===id); if(!a)return; const html='<!doctype html><html><head><meta charset="utf-8"><title>English Final Report</title><link rel="stylesheet" href="styles.css"></head><body><main class="main"><div class="page">'+document.getElementById('reportPage').innerHTML+'</div></main></body></html>'; const blob=new Blob([html],{type:'text/html'}); const url=URL.createObjectURL(blob); const x=document.createElement('a'); x.href=url; x.download='English_Final_Report_'+id+'.html'; x.click(); URL.revokeObjectURL(url);}
window.__goReview=renderReview; window.__startPractice=()=>start('practice'); window.__startExam=()=>start('exam'); window.__renderHome=renderHome; window.__openReport=i=>renderOneReport(attempts()[i]); window.__clearReports=()=>{localStorage.removeItem(STORE); renderReports();}; window.__downloadReport=downloadReport;
renderHome();
})();

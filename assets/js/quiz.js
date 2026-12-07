const questions = [
  {title:"Яка основна технологічна операція вам потрібна?",options:[
    ["Ударне буріння отворів або штроблення / демонтаж","🪓","perforator",["perforators","concrete","demolition"]],
    ["Закручування кріплення та звичайне свердління","🔩","drill",["drills","fastening","wood"]],
    ["Розпилювання, відрізання або фігурний виріз","🪚","cut",["saws","wood","cutting"]],
    ["Зняття покриття, зачистка та шліфування","✨","finish",["sanding","finishing"]],
    ["Рівні лінії, площини, заміри чи пошук проводки","📐","measure",["measuring-tools","laser","wires"]],
    ["Фарба, ґрунтовка, суміші або робота на висоті","🎨","paint",["painting","ladder","mixing"]],
    ["Глибоке очищення чи догляд за газоном","💦","clean",["cleaning-garden","pressure","garden"]],
    ["Виведення зображення на великий екран","📽️","projector",["projection","presentation"]]
  ]},
  {title:"З якою твердістю та щільністю матеріалу доведеться працювати?",options:[
    ["Армований бетон, моноліт, цегла, камінь","🧱","hard",["concrete","stone","demolition"]],
    ["Деревина: масив, брус, дошка, фанера, ОСБ","🪵","wood",["wood","drills","saws"]],
    ["Гіпсокартон, ДСП, пластик, тонкий лист","📄","softsheet",["wood","sanding","fastening"]],
    ["Метал, арматура, кераміка або бруківка","⚙️","metal",["metal","cutting","tile"]],
    ["Штукатурка, клей, фарба або пофарбовані стіни","🧱","coating",["painting","mixing","sanding"]],
    ["Текстиль, м’які меблі, кахель, трава або кузов","🧺","soft",["cleaning-garden","pressure","car"]]
  ]},
  {title:"Який характер та точність обробки потрібні?",options:[
    ["Груба силова робота: ударний режим, швидкість","💥","rough",["demolition","concrete","power"]],
    ["Чистий різ або рівна площина без сколів","✂️","clean-cut",["saws","wood","cutting"]],
    ["Гладка поверхня під фарбування або лакування","🌊","smooth",["sanding","finishing"]],
    ["Висока геодезична точність або пошук проводки","🎯","precision",["measuring","wires","laser"]]
  ]},
  {title:"Чи потрібен ударний механізм або регулювання обертів?",options:[
    ["Так, потрібен потужний удар для бетону й каменю","🔨","hammer",["perforator","demolition","concrete"]],
    ["Потрібне обмеження зусилля для кріплення","🎚️","torque",["drills","fastening","torque"]],
    ["Потрібне плавне регулювання обертів або ходу","⚙️","variable",["drills","saws","sanding"]],
    ["Удар чи обертання не потрібні","📏","none",["measuring","cleaning","projection"]]
  ]},
  {title:"У яких умовах проходитиме робота?",options:[
    ["Житлова квартира — важливі пиловідвід і чистота","🏠","indoor",["sanding","drills","indoor"]],
    ["Чорновий ремонт — багато пилу й будівельного сміття","🏗️","roughsite",["vacuum","demolition","concrete"]],
    ["Вулиця, подвір’я, балкон або гараж","🌤️","outdoor",["outdoor","garden","pressure"]],
    ["Під стелею чи на висоті понад 2 метри","🪜","height",["ladder","lightweight","painting"]]
  ]},
  {title:"Яке живлення доступне на об’єкті?",options:[
    ["Є розетка 220В поруч","🔌","corded",["corded","power","pressure"]],
    ["Електрики немає або подовжувач незручний","🔋","battery",["battery","cordless"]],
    ["Підійде механічний або будь-який тип живлення","🔧","any",["manual","any"]]
  ]},
  {title:"Який у вас рівень досвіду?",options:[
    ["Початківець — просте керування та захист","🌱","beginner",["lightweight","simple","safe"]],
    ["Домашній майстер — потрібен комфорт і зрозумілі настройки","🛠️","home",["comfortable","versatile"]],
    ["Досвідчений — потрібна продуктивність під навантаження","🏆","expert",["power","pro","durable"]]
  ]},
  {title:"Який додатковий критерій вирішальний?",options:[
    ["Мінімальна вага та компактність","🪶","light",["lightweight","compact"]],
    ["Максимальна продуктивність і потужність","⚡","power",["power","pro","durable"]],
    ["Універсальність і багата комплектація","🧰","versatile",["versatile","kit","accessories"]],
    ["Максимальна безпека або автостоп","🛡️","safe",["safe","wires","precise"]]
  ]}
];

const state = {index:0,answers:[]};
const wizard = document.querySelector("#quiz-wizard");
const content = document.querySelector("[data-quiz-content]");
const progress = document.querySelector("[data-quiz-progress]");
const stepLabel = document.querySelector("[data-quiz-step]");
const percentLabel = document.querySelector("[data-quiz-percent]");
const back = document.querySelector("[data-quiz-back]");
const selectedLabel = document.querySelector("[data-quiz-selected]");

function render(){
  const q=questions[state.index];
  stepLabel.textContent=`Крок ${state.index+1} з ${questions.length}`;
  const percent=Math.round(((state.index+1)/questions.length)*100); percentLabel.textContent=`${percent}%`;
  progress.style.width=`${percent}%`; back.disabled=state.index===0;
  content.replaceChildren();
  const title=document.createElement("h2"); title.className="text-xl font-extrabold sm:text-2xl"; title.textContent=q.title; content.append(title);
  const grid=document.createElement("div"); grid.className="mt-5 grid gap-3 sm:grid-cols-2";
  q.options.forEach((option,optionIndex)=>{const [label,icon,key,tags]=option; const button=document.createElement("button"); button.type="button"; button.className="quiz-option"+(state.answers[state.index]?.key===key?" selected":""); button.innerHTML=`<span class="mb-3 block text-2xl" aria-hidden="true">${icon}</span><span class="font-bold leading-snug">${label}</span>`; button.addEventListener("click",()=>choose(key,tags,optionIndex)); grid.append(button);});
  content.append(grid); selectedLabel.textContent=state.answers[state.index]?"Відповідь обрана":"Оберіть один варіант";
}

function choose(key,tags,index){state.answers[state.index]={key,tags,index}; if(state.index<questions.length-1){state.index++; render();} else showResults();}

back.addEventListener("click",()=>{if(state.index>0){state.index--; render();}});
document.querySelectorAll("[data-quiz-reset]").forEach(button=>button.addEventListener("click",()=>{state.index=0; state.answers=[]; document.querySelector("#quiz-results").classList.add("hidden"); wizard.classList.remove("hidden"); render();}));

function categoryWeight(tool,answerTags){
  const text=`${tool.category||""} ${tool.categoryLabel||""} ${tool.name||""} ${tool.tags?.join(" ")||""}`.toLowerCase();
  let score=0;
  answerTags.forEach(tag=>{if(text.includes(tag))score+=14;});
  return score;
}
function scoreTool(tool){
  let score=28;
  state.answers.forEach((answer,qIndex)=>{score+=categoryWeight(tool,answer.tags);});
  const text=`${tool.category||""} ${tool.categoryLabel||""} ${tool.name||""} ${tool.tags?.join(" ")||""}`.toLower;
  if(state.answers[5]?.key=== "battery" && /battery|cordless|акум/i.test(text)) score+=18;
  if(state.answers[5]?.key=== "corded" && /corded|bosch|makita|karcher/i.test(text)) score+=8;
  if(state.answers[3]?.key=== "hammer" && /perforator|demolition|concrete/i.test(text)) score+=20;
  if(state.answers[6]?.key=== "beginner" && /lightweight|small|compact/i.test(text)) score+=10;
  if(state.answers[7]?.key=== "light" && /lightweight|compact/i.test(text)) score+=12;
  if(state.answers[7]?.key=== "power" && /power|pro|bosch|dewalt/i.test(text)) score+=10;
  return Math.min(98,score);
}

async function showResults(){
  const tools=await window.NeighborCraftStore.getAllTools();
  const ranked=tools.map(tool=>({...tool,_match:scoreTool(tool)})).sort((a,b)=>b._match-a._match).slice(0,3);
  wizard.classList.add("hidden"); const results=document.querySelector("#quiz-results"); results.classList.remove("hidden");
  const grid=document.querySelector("[data-quiz-results]"); grid.replaceChildren();
  ranked.forEach(tool=>{const card=document.createElement("article"); card.className="quiz-result-card";
    const image=document.createElement("img"); image.src=tool.image||"assets/images/tool-placeholder.svg"; image.alt=tool.imageAlt||tool.name; image.className="h-52 w-full object-contain p-5";
    const body=document.createElement("div"); body.className="border-t border-[#E5E7EB] p-5";
    body.innerHTML=`<div class="flex items-start justify-between gap-3"><h2 class="text-xl font-bold">${tool.name}</h2><span class="shrink-0 rounded-full bg-[#D9FBE8] px-3 py-1 text-sm font-bold text-[#176B3A]">Збіг ${tool._match}%</span></div><p class="mt-3 font-bold">${tool.pricePerDay} ₴ / доба · поворотна застава (гарантія): ${tool.deposit} ₴</p><p class="mt-3 text-sm"><strong>Чому підходить:</strong> Підібрано під ваші матеріали, тип роботи та потреби у живленні або точності.</p><p class="mt-3 text-sm"><strong>Як працювати:</strong> ${tool.howToUse||"Дотримуйтеся інструкції та засобів захисту."}</p><p class="mt-3 text-sm text-[#595959]">📍 ${tool.pickupLocation||tool.meetupSpotName||"Публічна точка передачі у Львові"}</p>`;
    const link=document.createElement("a"); link.href=`booking.html?itemId=${encodeURIComponent(tool.id)}`; link.className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#00E676] px-4 font-bold text-[#121212]"; link.textContent="Забронювати цей інструмент"; link.addEventListener("click",()=>{try{const s=JSON.parse(localStorage.getItem("neighborCraftState")||"{}"); s.toolId=tool.id; s.toolName=tool.name; s.pricePerDay=tool.pricePerDay; s.deposit=tool.deposit; localStorage.setItem("neighborCraftState",JSON.stringify(s));}catch(e){console.error(e)}});
    body.append(link); card.append(image,body); grid.append(card);
  }); results.scrollIntoView({behavior:"smooth",block:"start"});
}
render();

const $ = (id) => document.getElementById(id);
const STORAGE_KEY = "taskflow_tasks_v1";
let tasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let activeView = "all";
let editingId = null;

const today = new Date();
$("todayDate").textContent = today.toLocaleDateString(undefined, {weekday:"short", month:"short", day:"numeric"});
$("taskDate").min = new Date(today.getTime() - today.getTimezoneOffset()*60000).toISOString().slice(0,10);

function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); render(); }
function openDialog(task=null){
  editingId = task ? task.id : null;
  $("dialogTitle").textContent = task ? "Edit task" : "Create a task";
  $("taskName").value = task?.name || "";
  $("taskDescription").value = task?.description || "";
  $("taskDate").value = task?.date || "";
  $("taskPriority").value = task?.priority || "Medium";
  $("taskDialog").showModal();
  $("taskName").focus();
}
function closeDialog(){ $("taskDialog").close(); }
$("openAdd").addEventListener("click",()=>openDialog());
$("emptyAdd").addEventListener("click",()=>openDialog());
$("closeDialog").addEventListener("click",closeDialog);
$("cancelDialog").addEventListener("click",closeDialog);

$("taskForm").addEventListener("submit",(event)=>{
  event.preventDefault();
  const name = $("taskName").value.trim();
  if(!name) return;
  const data = {name, description:$("taskDescription").value.trim(), date:$("taskDate").value, priority:$("taskPriority").value};
  if(editingId){ tasks = tasks.map(t=>t.id===editingId?{...t,...data}:t); }
  else { tasks.unshift({id:crypto.randomUUID(),...data,completed:false,createdAt:Date.now()}); }
  closeDialog(); save();
});

function formatDate(value){
  if(!value) return "No due date";
  return new Date(value+"T00:00:00").toLocaleDateString(undefined,{month:"short",day:"numeric"});
}
function visibleTasks(){
  const q = $("searchInput").value.toLowerCase().trim();
  const priority = $("priorityFilter").value;
  return tasks.filter(t=>{
    const viewMatch = activeView==="today" ? t.date===new Date().toISOString().slice(0,10) && !t.completed : activeView==="completed" ? t.completed : true;
    const searchMatch = (t.name+" "+t.description).toLowerCase().includes(q);
    return viewMatch && searchMatch && (priority==="all" || t.priority===priority);
  });
}
function render(){
  const total=tasks.length, done=tasks.filter(t=>t.completed).length, progress=total-done;
  $("totalStat").textContent=total; $("progressStat").textContent=progress; $("doneStat").textContent=done; $("allCount").textContent=total;
  const labels={all:"All tasks",today:"Due today",completed:"Completed"};
  $("pageTitle").textContent=labels[activeView];
  const list=$("taskList"); list.innerHTML="";
  const shown=visibleTasks();
  $("emptyState").classList.toggle("show",shown.length===0);
  shown.forEach(task=>{
    const row=document.createElement("article"); row.className="task-row"+(task.completed?" done":"");
    const check=document.createElement("input"); check.type="checkbox"; check.className="check"; check.checked=task.completed; check.setAttribute("aria-label","Mark task complete");
    check.addEventListener("change",()=>{task.completed=check.checked;save();});
    const info=document.createElement("div"); info.className="task-info";
    const title=document.createElement("strong"); title.textContent=task.name;
    const desc=document.createElement("p"); desc.textContent=task.description || "No description added";
    info.append(title,desc);
    const meta=document.createElement("div"); meta.className="task-meta";
    const priority=document.createElement("span"); priority.className="priority "+task.priority; priority.textContent=task.priority;
    const due=document.createElement("span"); due.className="due"; due.textContent=formatDate(task.date);
    const edit=document.createElement("button"); edit.className="icon-btn"; edit.textContent="✎"; edit.title="Edit task"; edit.setAttribute("aria-label","Edit "+task.name); edit.addEventListener("click",()=>openDialog(task));
    const del=document.createElement("button"); del.className="icon-btn"; del.textContent="×"; del.title="Delete task"; del.setAttribute("aria-label","Delete "+task.name); del.addEventListener("click",()=>{if(confirm("Delete this task?")){tasks=tasks.filter(t=>t.id!==task.id);save();}});
    meta.append(priority,due,edit,del); row.append(check,info,meta); list.append(row);
  });
}
document.querySelectorAll(".nav-item").forEach(button=>button.addEventListener("click",()=>{
  document.querySelectorAll(".nav-item").forEach(b=>b.classList.remove("active"));
  button.classList.add("active"); activeView=button.dataset.view; render();
}));
$("searchInput").addEventListener("input",render);
$("priorityFilter").addEventListener("change",render);
render();

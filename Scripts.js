(function(){

  var STORAGE_KEY = "todo_tasks_v1";

  // in-memory copy of tasks, loaded from localStorage on startup
  var tasks = [];
  var currentFilter = "all";

  var listEl = document.getElementById("list");
  var formEl = document.getElementById("addForm");
  var inputEl = document.getElementById("taskInput");
  var counterEl = document.getElementById("counter");
  var filterBtns = document.querySelectorAll(".filters button");
  var clearDoneBtn = document.getElementById("clearDone");

  function loadTasks(){
    var raw = localStorage.getItem(STORAGE_KEY);
    if(!raw){
      tasks = [];
      return;
    }
    try{
      tasks = JSON.parse(raw);
    }catch(e){
      // agar kabhi corrupt data mile to fresh start le lo
      console.warn("could not parse saved tasks, starting fresh", e);
      tasks = [];
    }
  }

  function saveTasks(){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }

  function makeId(){
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function addTask(text){
    text = text.trim();
    if(text === "") return;

    tasks.unshift({
      id: makeId(),
      text: text,
      done: false,
      createdAt: Date.now()
    });

    saveTasks();
    render();
  }

  function deleteTask(id){
    tasks = tasks.filter(function(t){ return t.id !== id; });
    saveTasks();
    render();
  }

  function toggleTask(id){
    var t = tasks.find(function(t){ return t.id === id; });
    if(t) t.done = !t.done;
    saveTasks();
    render();
  }

  function editTask(id, newText){
    newText = newText.trim();
    var t = tasks.find(function(t){ return t.id === id; });
    if(!t) return;

    if(newText === ""){
      // khali chhod diya matlab delete karna hai
      deleteTask(id);
      return;
    }
    t.text = newText;
    saveTasks();
    render();
  }

  function clearCompleted(){
    tasks = tasks.filter(function(t){ return !t.done; });
    saveTasks();
    render();
  }

  function getVisibleTasks(){
    if(currentFilter === "active") return tasks.filter(function(t){ return !t.done; });
    if(currentFilter === "completed") return tasks.filter(function(t){ return t.done; });
    return tasks;
  }

  function render(){
    var visible = getVisibleTasks();
    listEl.innerHTML = "";

    if(visible.length === 0){
      var msg = document.createElement("div");
      msg.className = "empty-msg";
      msg.textContent = tasks.length === 0
        ? "list is empty — add your first task above"
        : "nothing here for this filter";
      listEl.appendChild(msg);
    }else{
      visible.forEach(function(task){
        listEl.appendChild(buildTaskItem(task));
      });
    }

    var activeCount = tasks.filter(function(t){ return !t.done; }).length;
    counterEl.textContent = activeCount + (activeCount === 1 ? " task left" : " tasks left");
  }

  function buildTaskItem(task){
    var li = document.createElement("li");
    li.dataset.id = task.id;
    if(task.done) li.classList.add("done");

    var check = document.createElement("span");
    check.className = "check";
    check.title = "mark done / not done";

    var span = document.createElement("span");
    span.className = "task-text";
    span.textContent = task.text;
    span.title = "double click to edit";

    var del = document.createElement("button");
    del.className = "del-btn";
    del.innerHTML = "&times;";
    del.title = "delete task";

    li.appendChild(check);
    li.appendChild(span);
    li.appendChild(del);
    return li;
  }

  // --- events ---

  formEl.addEventListener("submit", function(e){
    e.preventDefault();
    addTask(inputEl.value);
    inputEl.value = "";
    inputEl.focus();
  });

  // delegated listener on the list itself, so it also works
  // for items that get added later
  listEl.addEventListener("click", function(e){
    var li = e.target.closest("li");
    if(!li) return;
    var id = li.dataset.id;

    if(e.target.classList.contains("check")){
      toggleTask(id);
    }else if(e.target.classList.contains("del-btn")){
      // pehle fade-out dikhao, phir actual delete karo
      li.classList.add("removing");
      setTimeout(function(){ deleteTask(id); }, 150);
    }
  });

  listEl.addEventListener("dblclick", function(e){
    if(!e.target.classList.contains("task-text")) return;

    var li = e.target.closest("li");
    var id = li.dataset.id;
    var span = e.target;

    span.contentEditable = "true";
    span.focus();

    // cursor ko end me le jao
    var range = document.createRange();
    range.selectNodeContents(span);
    range.collapse(false);
    var sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);

    function finishEdit(){
      span.contentEditable = "false";
      editTask(id, span.textContent);
    }

    span.addEventListener("blur", finishEdit, { once: true });
    span.addEventListener("keydown", function(ev){
      if(ev.key === "Enter"){
        ev.preventDefault();
        span.blur();
      }
      if(ev.key === "Escape"){
        span.textContent = tasks.find(function(t){ return t.id === id; }).text;
        span.blur();
      }
    });
  });

  filterBtns.forEach(function(btn){
    btn.addEventListener("click", function(){
      filterBtns.forEach(function(b){ b.classList.remove("active"); });
      btn.classList.add("active");
      currentFilter = btn.dataset.filter;
      render();
    });
  });

  clearDoneBtn.addEventListener("click", clearCompleted);

  // boot it up
  loadTasks();
  render();

})();
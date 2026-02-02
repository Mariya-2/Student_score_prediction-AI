function computeResult(i1, i2, i3, assignments) {
  const internalScaled = ((i1 + i2 + i3) / 300) * 75;
  const assignmentScaled = (assignments / 4);
  const finalScore = Math.round((internalScaled + assignmentScaled) * 100)/100;
  const outcome = finalScore >= 50 ? "Pass" : "Fail";
  return {
    Final_Score: finalScore,
    Outcome: outcome
  };
}

function loadStudents() {
  const raw = localStorage.getItem('students');
  return raw ? JSON.parse(raw) : [];
}

function saveStudents(arr) {
  localStorage.setItem('students', JSON.stringify(arr));
}

function renderTable() {
  const tbody = document.querySelector('#studentTable tbody');
  tbody.innerHTML = '';
  const students = loadStudents();
  students.forEach((s, idx)=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${s.id}</td>
      <td contenteditable="true" data-field="name" data-idx="${idx}">${s.name}</td>
      <td contenteditable="true" data-field="Internal-1" data-idx="${idx}">${s["Internal-1"]}</td>
      <td contenteditable="true" data-field="Internal-2" data-idx="${idx}">${s["Internal-2"]}</td>
      <td contenteditable="true" data-field="Internal-3" data-idx="${idx}">${s["Internal-3"]}</td>
      <td contenteditable="true" data-field="Assignments" data-idx="${idx}">${s.Assignments}</td>
      <td id="final-${idx}">${s.Final_Score !== undefined ? s.Final_Score : ''}</td>
      <td id="outcome-${idx}">${s.Outcome !== undefined ? s.Outcome : ''}</td>
      <td>
        <button onclick="predictRow(${idx})" class="btn-main">Predict</button>
        <button onclick="deleteRow(${idx})" class="btn-delete">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  document.querySelectorAll('[contenteditable]').forEach(node=>{
    node.addEventListener('blur',(e)=>{
      const idx = +e.target.dataset.idx;
      const field = e.target.dataset.field;
      const val = e.target.innerText.trim();
      const students = loadStudents();
      if(["Internal-1","Internal-2","Internal-3","Assignments"].includes(field)){
        students[idx][field] = parseFloat(val) || 0;
      } else {
        students[idx][field] = val;
      }
      // Clear previous computed result
      delete students[idx].Final_Score;
      delete students[idx].Outcome;
      saveStudents(students);
      renderTable();
    });
  });
}

function predictRow(idx){
  const students = loadStudents();
  const s = students[idx];
  const res = computeResult(s["Internal-1"], s["Internal-2"], s["Internal-3"], s["Assignments"]);
  s.Final_Score = res.Final_Score;
  s.Outcome = res.Outcome;
  saveStudents(students);
  renderTable();
}

function predictAll(){
  const students = loadStudents();
  students.forEach(s=>{
    const res = computeResult(s["Internal-1"], s["Internal-2"], s["Internal-3"], s["Assignments"]);
    s.Final_Score = res.Final_Score;
    s.Outcome = res.Outcome;
  });
  saveStudents(students);
  renderTable();
}

function refreshResults(){
  const students = loadStudents();
  students.forEach(s=>{
    delete s.Final_Score;
    delete s.Outcome;
  });
  saveStudents(students);
  renderTable();
}

function addStudent(){
  const id = parseInt(document.getElementById('newId').value);
  const name = document.getElementById('newName').value.trim();
  const i1 = parseFloat(document.getElementById('newI1').value) || 0;
  const i2 = parseFloat(document.getElementById('newI2').value) || 0;
  const i3 = parseFloat(document.getElementById('newI3').value) || 0;
  const assign = parseFloat(document.getElementById('newAssign').value) || 0;
  if(!id || !name){ alert("Enter ID and Name"); return; }
  const students = loadStudents();
  students.push({id,name,"Internal-1":i1,"Internal-2":i2,"Internal-3":i3,"Assignments":assign});
  saveStudents(students);
  renderTable();
  document.getElementById('newId').value='';
  document.getElementById('newName').value='';
  document.getElementById('newI1').value='';
  document.getElementById('newI2').value='';
  document.getElementById('newI3').value='';
  document.getElementById('newAssign').value='';
}

function deleteRow(idx){
  const students = loadStudents();
  if(!confirm("Delete this student?")) return;
  students.splice(idx,1);
  saveStudents(students);
  renderTable();
}

function downloadCSV(){
  const students = loadStudents();
  if(students.length===0){ alert("No data"); return; }
  const header = ['id','name','Internal-1','Internal-2','Internal-3','Assignments','Final_Score','Outcome'];
  const rows = [header.join(',')];
  students.forEach(s=>{
    const row = [s.id,s.name,s["Internal-1"],s["Internal-2"],s["Internal-3"],s["Assignments"],s.Final_Score||0,s.Outcome||""].join(',');
    rows.push(row);
  });
  const csv = rows.join('\n');
  const blob = new Blob([csv],{type:'text/csv'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'student_results.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function logout(){
  localStorage.removeItem('logged_in');
  window.location.href = 'login.html';
}

// Buttons
document.getElementById('addBtn').addEventListener('click', addStudent);
document.getElementById('predictAllBtn').addEventListener('click', predictAll);
document.getElementById('downloadBtn').addEventListener('click', downloadCSV);
document.getElementById('logoutBtn').addEventListener('click', logout);
document.getElementById('refreshBtn').addEventListener('click', refreshResults); // New Refresh Button

// CSV Upload
document.getElementById('uploadCSVBtn').addEventListener('click', ()=>{
  const fileInput = document.getElementById('csvFile');
  if(!fileInput.files.length){ alert("Select a CSV file"); return; }
  const file = fileInput.files[0];
  const reader = new FileReader();
  reader.onload = function(e){
    const text = e.target.result;
    const lines = text.trim().split('\n');
    const header = lines[0].split(',');
    const students = loadStudents();
    for(let i=1;i<lines.length;i++){
      const cols = lines[i].split(',');
      const student = {};
      for(let j=0;j<header.length;j++){
        let key = header[j].trim();
        let val = cols[j]?.trim()||0;
        if(["id","Internal-1","Internal-2","Internal-3","Assignments"].includes(key)) val=parseFloat(val)||0;
        student[key] = val;
      }
      if(!students.some(s=>s.id===student.id)) students.push(student);
    }
    saveStudents(students);
    renderTable();
    alert("CSV uploaded successfully!");
  };
  reader.readAsText(file);
});

// Redirect if not logged in
if(localStorage.getItem('logged_in')!=='true') window.location.href='login.html';
else renderTable();

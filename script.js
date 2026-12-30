const CATEGORIES = {
  expense: ["Food & Drink","Shopping","Transport","Education","Entertainment","Healthcare","Bills","Travel","Personal Care","Other"],
  income: ["Salary","Freelance","Allowance","Gift","Investment","Other"]
};
const icons = {"Food & Drink":"☕","Shopping":"🛍","Transport":"🚕","Education":"📚","Entertainment":"🎬","Healthcare":"✚","Bills":"⌂","Travel":"✈","Personal Care":"✿","Other":"◇","Salary":"▣","Freelance":"💻","Allowance":"＋","Gift":"🎁","Investment":"↗"};
const colors = ["#9273df","#e7a0aa","#75bca2","#e8bd72","#78a9d4","#bd91c9","#8ebdca","#d28d73","#9aa5bd","#a4bd83"];
const $ = id => document.getElementById(id);
let transactions = JSON.parse(localStorage.getItem("spendly_transactions") || "[]");
let budget = Number(localStorage.getItem("spendly_budget") || 10000);
let activeType = "expense";
let toastTimer;
const today = new Date().toISOString().slice(0,10);
$("todayLabel").textContent = new Date().toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long"}).toUpperCase();

function money(value){return "₹"+Number(value||0).toLocaleString("en-IN",{maximumFractionDigits:2});}
function save(){localStorage.setItem("spendly_transactions",JSON.stringify(transactions));localStorage.setItem("spendly_budget",String(budget));}
function monthExpenses(){const m=new Date().toISOString().slice(0,7);return transactions.filter(t=>t.type==="expense"&&t.date.startsWith(m)).reduce((s,t)=>s+t.amount,0);}
function totals(){const income=transactions.filter(t=>t.type==="income").reduce((s,t)=>s+t.amount,0);const expense=transactions.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amount,0);return {income,expense,balance:income-expense};}
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.remove("show"),2300);}
function dateText(date){return new Date(date+"T00:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});}
function render(){
 const t=totals();$("totalBalance").textContent=money(t.balance);$("totalIncome").textContent=money(t.income);$("totalExpense").textContent=money(t.expense);
 const spent=monthExpenses(), pct=budget?Math.min(100,spent/budget*100):0, remaining=budget-spent;
 $("budgetSpent").textContent=money(spent);$("budgetLimit").textContent=money(budget);$("budgetProgress").style.width=pct+"%";$("budgetPercent").textContent=Math.round(pct)+"% used";$("budgetRemaining").textContent=money(remaining)+" left";
 $("budgetPageSpent").textContent=money(spent);$("budgetPageText").textContent=remaining>=0?`You have ${money(remaining)} remaining this month.`:`You are ${money(Math.abs(remaining))} over your budget.`;$("budgetPageProgress").style.width=pct+"%";$("budgetPagePercent").textContent=Math.round(pct)+"% used";$("budgetPageLimit").textContent=money(budget)+" budget";$("budgetInput").value=budget;
 renderRecent();renderRows();renderCharts();renderAnalytics();
}
function itemHTML(t){return `<div class="transaction-item"><div class="transaction-icon">${icons[t.category]||"◇"}</div><div class="transaction-main"><strong>${escapeHTML(t.title)}</strong><small>${escapeHTML(t.category)} · ${dateText(t.date)}</small></div><div class="transaction-amount ${t.type==="income"?"positive":"negative"}">${t.type==="income"?"+":"−"}${money(t.amount)}</div></div>`;}
function renderRecent(){$("recentList").innerHTML=transactions.slice().sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id).slice(0,5).map(itemHTML).join("")||'<div class="empty-state">No transactions yet. Add your first one!</div>';}
function renderRows(){
 const query=$("searchInput").value.toLowerCase(), type=$("typeFilter").value, cat=$("categoryFilter").value;
 const rows=transactions.filter(t=>(type==="all"||t.type===type)&&(cat==="all"||t.category===cat)&&(`${t.title} ${t.category} ${t.note||""}`).toLowerCase().includes(query)).sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
 $("transactionRows").innerHTML=rows.map(t=>`<tr><td>${escapeHTML(t.title)}</td><td><span class="category-chip">${escapeHTML(t.category)}</span></td><td>${dateText(t.date)}</td><td class="${t.type==="income"?"positive":"negative"}">${t.type==="income"?"+":"−"}${money(t.amount)}</td><td><div class="row-actions"><button aria-label="Edit" onclick="editTransaction(${t.id})">✎</button><button aria-label="Delete" onclick="deleteTransaction(${t.id})">⌫</button></div></td></tr>`).join("");
 $("emptyTransactions").classList.toggle("hidden",rows.length!==0);
}
function renderCharts(){drawOverview();drawCategory();}
function setupCanvas(canvas){const rect=canvas.getBoundingClientRect(),dpr=window.devicePixelRatio||1;canvas.width=Math.max(1,rect.width*dpr);canvas.height=Math.max(1,rect.height*dpr);const ctx=canvas.getContext("2d");ctx.scale(dpr,dpr);return {ctx,w:rect.width,h:rect.height};}
function drawOverview(){
 const {ctx,w,h}=setupCanvas($("overviewChart"));ctx.clearRect(0,0,w,h);const t=totals(),max=Math.max(t.income,t.expense,1),base=h-22,top=12,barW=Math.min(58,w*.16),gap=Math.min(55,w*.17);
 ctx.strokeStyle=getComputedStyle(document.body).getPropertyValue("--line");ctx.lineWidth=1;
 for(let i=0;i<4;i++){let y=top+(base-top)*i/3;ctx.beginPath();ctx.moveTo(8,y);ctx.lineTo(w-8,y);ctx.stroke();}
 const center=w/2;[[t.income,"#9c82e6",center-gap/2-barW],[t.expense,"#e9a0a9",center+gap/2]].forEach(([v,c,x])=>{let bh=(base-top)*v/max;ctx.fillStyle=c;roundRect(ctx,x,base-bh,barW,Math.max(2,bh),7);ctx.fill();});
 ctx.fillStyle=getComputedStyle(document.body).getPropertyValue("--muted");ctx.font="10px DM Sans";ctx.textAlign="center";ctx.fillText("Income",center-gap/2-barW/2, h-5);ctx.fillText("Expenses",center+gap/2+barW/2,h-5);
}
function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
function drawCategory(){
 const {ctx,w,h}=setupCanvas($("categoryChart"));ctx.clearRect(0,0,w,h);const expenses=transactions.filter(t=>t.type==="expense"),groups={};expenses.forEach(t=>groups[t.category]=(groups[t.category]||0)+t.amount);const entries=Object.entries(groups).sort((a,b)=>b[1]-a[1]);const total=entries.reduce((s,e)=>s+e[1],0);
 if(!total){ctx.fillStyle=getComputedStyle(document.body).getPropertyValue("--line");ctx.beginPath();ctx.arc(w/2,h/2,65,0,Math.PI*2);ctx.fill();ctx.fillStyle=getComputedStyle(document.body).getPropertyValue("--muted");ctx.font="11px DM Sans";ctx.textAlign="center";ctx.fillText("No expenses yet",w/2,h/2+4);$("categoryLegend").innerHTML="";return;}
 let start=-Math.PI/2;entries.forEach(([name,value],i)=>{const end=start+value/total*Math.PI*2;ctx.beginPath();ctx.arc(w/2,h/2,68,start,end);ctx.arc(w/2,h/2,43,end,start,true);ctx.closePath();ctx.fillStyle=colors[i%colors.length];ctx.fill();start=end;});
 $("categoryLegend").innerHTML=entries.map(([name,value],i)=>`<div><i style="background:${colors[i%colors.length]}"></i>${escapeHTML(name)} · ${money(value)}</div>`).join("");
}
function renderAnalytics(){const expenses=transactions.filter(t=>t.type==="expense"),sum=expenses.reduce((s,t)=>s+t.amount,0);$("transactionCount").textContent=transactions.length;$("averageExpense").textContent=money(expenses.length?sum/expenses.length:0);$("insightText").textContent=expenses.length?`You have recorded ${expenses.length} expense${expenses.length===1?"":"s"} totalling ${money(sum)}. Your largest spending category is ${Object.entries(expenses.reduce((o,t)=>(o[t.category]=(o[t.category]||0)+t.amount,o),{})).sort((a,b)=>b[1]-a[1])[0]?.[0]||"not available"}. Keep tracking to spot patterns.`:"Add a few transactions to see your spending insights here.";}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function populateCategories(type,selected){$("transactionCategory").innerHTML=CATEGORIES[type].map(c=>`<option ${c===selected?"selected":""}>${c}</option>`).join("");}
function setType(type){activeType=type;$("transactionType").value=type;document.querySelectorAll(".type-option").forEach(b=>b.classList.toggle("selected",b.dataset.type===type));populateCategories(type);}
function openModal(t){$("transactionForm").reset();$("editId").value=t?.id||"";$("modalTitle").textContent=t?"Edit transaction":"Add transaction";setType(t?.type||"expense");$("amountInput").value=t?.amount||"";$("titleInput").value=t?.title||"";$("transactionDate").value=t?.date||today;$("paymentInput").value=t?.payment||"UPI";$("noteInput").value=t?.note||"";if(t)populateCategories(t.type,t.category);$("transactionModal").classList.remove("hidden");}
function closeModal(){$("transactionModal").classList.add("hidden");}
window.editTransaction=id=>{const t=transactions.find(x=>x.id===id);if(t)openModal(t);};
window.deleteTransaction=id=>{if(confirm("Delete this transaction?")){transactions=transactions.filter(t=>t.id!==id);save();render();toast("Transaction deleted");}};
$("transactionForm").addEventListener("submit",e=>{e.preventDefault();const id=Number($("editId").value);const data={id:id||Date.now(),type:activeType,amount:Number($("amountInput").value),title:$("titleInput").value.trim(),date:$("transactionDate").value,category:$("transactionCategory").value,payment:$("paymentInput").value,note:$("noteInput").value.trim()};if(!data.amount||data.amount<=0||!data.title||!data.date)return;if(id)transactions=transactions.map(t=>t.id===id?data:t);else transactions.push(data);save();render();closeModal();toast(id?"Transaction updated":"Transaction added");});
document.querySelectorAll(".type-option").forEach(b=>b.addEventListener("click",()=>setType(b.dataset.type)));
["addTopBtn","addTransactionBtn"].forEach(id=>$(id).addEventListener("click",()=>openModal()));
$("closeModal").onclick=$("cancelModal").onclick=closeModal;
$("transactionModal").addEventListener("click",e=>{if(e.target===$("transactionModal"))closeModal();});
$("searchInput").addEventListener("input",renderRows);$("typeFilter").addEventListener("change",renderRows);
$("categoryFilter").addEventListener("change",renderRows);
$("budgetForm").addEventListener("submit",e=>{e.preventDefault();const n=Number($("budgetInput").value);if(n>0){budget=n;save();render();toast("Monthly budget updated");}});
function goPage(page){document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+page));document.querySelectorAll(".nav-link[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page));$("pageTitle").textContent=({dashboard:"Overview",transactions:"Transactions",budgets:"Budgets",analytics:"Analytics",settings:"Settings"})[page];$("sidebar").classList.remove("open");if(page==="analytics")renderCharts();}
document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>goPage(b.dataset.page)));
$("mobileMenu").onclick=()=>$("sidebar").classList.toggle("open");
$("themeToggle").addEventListener("change",e=>{document.body.classList.toggle("dark",e.target.checked);renderCharts();});
$("clearDataBtn").addEventListener("click",()=>{if(confirm("This will permanently clear all transactions saved in this browser. Continue?")){transactions=[];save();render();toast("Transaction data cleared");}});
window.addEventListener("resize",()=>{if(!$("page-dashboard").classList.contains("active")&&!$("page-analytics").classList.contains("active"))return;renderCharts();});
populateCategories("expense");render();
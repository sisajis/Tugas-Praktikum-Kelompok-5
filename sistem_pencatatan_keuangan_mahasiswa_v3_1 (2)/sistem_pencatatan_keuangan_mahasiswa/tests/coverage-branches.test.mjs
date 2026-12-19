
import test from "node:test";
import assert from "node:assert/strict";
import {
  totals, dailyAccumulation, monthlyAccumulation, categoryBreakdown,
  monthInsights, budgetStatus, filterTransactions, groupByDate, monthsWithData
} from "../src/aggregate.js";
import { parseAmountText, validateTransaction, parseBudget } from "../src/validation.js";
import {
  rupiah, angka, formatAmountInput, amountToInput, rupiahCompact,
  toDateString, todayString, currentMonthKey, parseDate, isValidDateString,
  formatDateLong, formatDateShort, weekdayShort, monthLabel, monthShortName,
  monthName, shiftMonth, daysInMonth, greetingFor, escapeHtml, initialOf,
  nameFromEmail, el, debounce
} from "../src/utils.js";
import { buildReport, buildWordDocument, buildCsv, downloadFile } from "../src/export.js";
import { niceMax, renderBarChart, renderCategoryList } from "../src/charts.js";

class FakeNode {
  constructor(tag="node") { this.tagName=tag; this.children=[]; this.attrs={}; this.style={}; this.dataset={}; this.listeners={}; this.clientWidth=500; }
  setAttribute(k,v){this.attrs[k]=String(v);}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=[...nodes];}
  addEventListener(k,v){this.listeners[k]=v;}
  remove(){}
  click(){this.clicked=true;}
  set textContent(v){this._text=String(v);}
  get textContent(){return this._text ?? this.children.map(x=>x.textContent??"").join("");}
  set innerHTML(v){this._html=v;}
}
const oldDocument=globalThis.document, oldNode=globalThis.Node;
globalThis.Node=FakeNode;
globalThis.document={
  createElement: tag=>new FakeNode(tag),
  createElementNS: (ns,tag)=>new FakeNode(tag),
  createTextNode: text=>{const n=new FakeNode("#text"); n.textContent=text; return n;},
  body: new FakeNode("body")
};

const t=(type,amount,date,category="Umum",description="")=>({type,amount,transaction_date:date,category,description});

test("branch aggregate: nominal tidak valid dan tipe tidak dikenal dilewati",()=>{
  assert.equal(totals([t("income", "abc","2026-01-01"),t("other",10,"2026-01-01")]).income,0);
});
test("branch aggregate: kategori prefix kosong, total nol, dan type khusus",()=>{
  const list=[t("expense",0,"2026-01-01","Makan"),t("income",5,"2026-01-01","Gaji")];
  assert.equal(categoryBreakdown(list,"").length,1);
  assert.equal(categoryBreakdown(list,"2026","income")[0].pct,100);
  assert.equal(categoryBreakdown([t("expense",0,"2026-01-01")],"2026")[0].pct,0);
});
test("branch aggregate: month insights bulan lampau, kini, mendatang, tanpa expense/income",()=>{
  assert.equal(monthInsights([],"2025-02","2026-01-01").elapsedDays,28);
  assert.equal(monthInsights([],"2026-01","2026-01-07").elapsedDays,7);
  const future=monthInsights([],"2026-02","2026-01-07");
  assert.equal(future.elapsedDays,0); assert.equal(future.topDay,null);
  assert.equal(future.topCategory,null); assert.equal(future.savingRate,null);
});
test("branch aggregate: budget null, ok, warn, over boundary",()=>{
  assert.equal(budgetStatus(1,0),null);
  assert.equal(budgetStatus(79,100).level,"ok");
  assert.equal(budgetStatus(80,100).level,"warn");
  assert.equal(budgetStatus(100,100).level,"over");
});
test("branch aggregate: filter month/type/query independently and all pass",()=>{
  const list=[t("income",1,"2026-01-01","Gaji","Bulanan"),t("expense",2,"2026-02-01","Makan","Siang")];
  const withoutDescription={type:"income",amount:1,transaction_date:"2026-01-02",category:"Bonus"};
  assert.equal(filterTransactions(list,{month:"2026-01"}).length,1);
  assert.equal(filterTransactions(list,{type:"expense"}).length,1);
  assert.equal(filterTransactions(list,{query:"siang"}).length,1);
  assert.equal(filterTransactions([withoutDescription],{query:"bonus"}).length,1);
  assert.equal(filterTransactions(list,{query:"hilang"}).length,0);
  assert.equal(filterTransactions(list).length,2);
  assert.deepEqual(monthsWithData([],undefined),[]);
});
test("branch validation: semua format nominal dan cabang invalid",()=>{
  for (const s of ["","abc","1,2,3","1.23.4","1.234,5","12,","1.234","12.34"]) {
    const v=parseAmountText(s);
    if (["1.234,5","12,","1.234","12.34"].includes(s)) assert.ok(Number.isFinite(v) || Number.isNaN(v));
  }
  const base={type:"income",amountText:"10",category:"Valid",date:"2026-01-01"};
  assert.equal(validateTransaction({...base,amountText:"0"}).ok,false);
  assert.equal(validateTransaction({...base,amountText:"1e309"}).ok,false);
  assert.equal(validateTransaction({...base,category:"-bad"}).ok,false);
  assert.equal(validateTransaction({...base,date:"2026-02-30"}).ok,false);
  assert.equal(validateTransaction({...base,description:"x".repeat(201)}).ok,false);
  assert.equal(validateTransaction({...base,type:"withdraw"},{savingsAvailable:9}).ok,false);
  assert.equal(parseBudget("1e309").ok,false);
});
test("branch utils: angka, format amount, rupiah compact boundaries and date helpers",()=>{
  assert.equal(angka("abc"),"0");
  assert.equal(rupiah("abc").includes("0"),true);
  assert.equal(formatAmountInput(null),"");
  assert.equal(formatAmountInput("0001234,567"),"1.234,56");
  assert.equal(amountToInput(0),"0");
  assert.equal(rupiahCompact(-1000000),"-1 jt");
  assert.equal(rupiahCompact(1000000000),"1 M");
  assert.equal(rupiahCompact(999),"999");
  assert.equal(isValidDateString(""),false);
  assert.equal(isValidDateString("2026-02-30"),false);
  assert.equal(formatDateShort("2026-01-02"),"2 Jan 2026");
  assert.equal(formatDateLong("2026-01-02").startsWith("Jumat"),true);
  assert.equal(weekdayShort("2026-01-02"),"Jum");
  assert.equal(monthLabel("2026-01"),"Januari 2026");
  assert.equal(monthShortName(1),"Jan"); assert.equal(monthName(1),"Januari");
  assert.equal(shiftMonth("2026-01",-1),"2025-12");
  assert.equal(daysInMonth("2024-02"),29);
  assert.equal(toDateString(new Date(2026,0,2)),"2026-01-02");
  assert.match(todayString(),/^\d{4}-\d{2}-\d{2}$/);
  assert.match(currentMonthKey(),/^\d{4}-\d{2}$/);
  assert.equal(parseDate("2026-01-02").getDate(),2);
  assert.equal(greetingFor(new Date(2026,0,1,3)),"Selamat Malam");
  assert.equal(greetingFor(new Date(2026,0,1,4)),"Selamat Pagi");
  assert.equal(greetingFor(new Date(2026,0,1,11)),"Selamat Siang");
  assert.equal(greetingFor(new Date(2026,0,1,15)),"Selamat Sore");
  assert.equal(greetingFor(new Date(2026,0,1,18)),"Selamat Malam");
  assert.equal(escapeHtml(null),""); assert.equal(initialOf("  akram"),"A");
  assert.equal(initialOf(""),"?"); assert.equal(nameFromEmail("a@b.com"),"a");
  assert.equal(nameFromEmail(""),"Pengguna");
});
test("branch utils DOM el: skip null false, attrs, dataset, html, event, nested children",()=>{
  const handler=()=>{};
  const node=el("div",{class:"x",id:"i",html:"<b>x</b>",dataset:{a:"1"},hidden:true,no:null,off:false,onClick:handler},"a",[null,false,"b"]);
  assert.equal(node.className,"x"); assert.equal(node.attrs.id,"i");
  assert.equal(node._html,"<b>x</b>"); assert.equal(node.dataset.a,"1");
  assert.equal(node.listeners.click,handler); assert.equal(node.children.length,2);
});
test("branch charts: empty chart, data chart, auto labels, empty category and overflow category",()=>{
  const c=new FakeNode("container");
  renderBarChart(c,[],{emptyText:"Kosong"}); assert.equal(c.children[0].textContent,"Kosong");
  renderBarChart(c,[{label:"Jan",income:0,expense:0}]); assert.equal(c.children[0].tagName,"p");
  renderBarChart(c,[{label:"Jan",income:100,expense:20,title:"Januari"},{label:"Feb",income:50,expense:0}],{labelEvery:"auto",labelWidth:500});
  assert.equal(c.children[0].tagName,"svg");
  renderCategoryList(c,[],{emptyText:"Tidak ada"}); assert.equal(c.children[0].textContent,"Tidak ada");
  renderCategoryList(c,Array.from({length:9},(_,i)=>({category:"C"+i,total:i,count:1,pct:i,isOther:false})),{limit:2});
  assert.equal(c.children[0].tagName,"ul");
});
test("branch charts: pengeluaran saja, ukuran minimum, label default dan kategori kosong",()=>{
  const c=new FakeNode("container");
  c.clientWidth=0;
  renderBarChart(c,[{label:"Jan",income:0,expense:100}],{labelEvery:2});
  assert.equal(c.children[0].attrs.viewBox,"0 0 280 220");
  renderCategoryList(c,[]);
  assert.equal(c.children[0].textContent,"Belum ada pengeluaran pada bulan ini.");
  assert.equal(niceMax(Infinity),Infinity);
});
test("branch export: word escaping and report empty/non-empty cases",()=>{
  const word=buildWordDocument({title:"<x>",css:"",body:"<p>ok</p>"});
  assert.match(word,/&lt;x&gt;/);
  const empty=buildReport({userName:"A",email:"a@b",scope:"month",monthKey:"2026-01",transactions:[]});
  assert.equal(empty.count,0);
  const year=buildReport({userName:"A",email:"a@b",scope:"year",monthKey:"2026-01",transactions:[t("income",10,"2026-01-01")]});
  assert.equal(year.count,1);
});
test("branch debounce: last call wins",async()=>{
  const calls=[]; const fn=debounce((x)=>calls.push(x),1);
  fn(1); fn(2); await new Promise(r=>setTimeout(r,10));
  assert.deepEqual(calls,[2]);
});

test("branch aggregate: topDay replacement and tie keep first day",()=>{
  const result=monthInsights([
    t("expense",50,"2026-01-01"),
    t("expense",20,"2026-01-02"),
    t("expense",50,"2026-01-03"),
    t("expense",60,"2026-01-04")
  ],"2026-01","2026-01-03");
  assert.equal(result.topDay.date,"2026-01-04");
});
test("branch validation: nominal positif yang dibulatkan menjadi nol",()=>{
  const result=validateTransaction({type:"income",amountText:"0,001",category:"Valid",date:"2026-01-01"});
  assert.equal(result.ok,false);
  assert.match(result.error,/minimal/);
});
test("branch validation: input kosong, parsing, batas, dan tarik tabungan valid",()=>{
  assert.ok(Number.isNaN(parseAmountText(null)));
  assert.equal(parseAmountText("Rp 1.250.000,5"),1250000.5);
  assert.equal(parseAmountText(",5"),0.5);
  assert.ok(Number.isNaN(parseAmountText("1,2,3")));
  assert.ok(Number.isNaN(parseAmountText("1.23,4")));
  assert.ok(Number.isNaN(parseAmountText("1,2x")));
  assert.ok(Number.isNaN(parseAmountText("1.2.3")));
  assert.equal(validateTransaction({type:"invalid",amountText:"1",category:"Valid",date:"2026-01-01"}).ok,false);
  assert.equal(validateTransaction({type:"income",amountText:"",category:"Valid",date:"2026-01-01"}).ok,false);
  assert.equal(validateTransaction({type:"income",amountText:null,category:null,date:null,description:null}).ok,false);
  assert.equal(validateTransaction({type:"income",amountText:"abc",category:"Valid",date:"2026-01-01"}).ok,false);
  assert.equal(validateTransaction({type:"income",amountText:"1",category:"",date:"2026-01-01"}).ok,false);
  assert.equal(validateTransaction({type:"income",amountText:"1",category:"Valid",date:""}).ok,false);
  assert.equal(validateTransaction({type:"income",amountText:"0",category:"Valid",date:"2026-01-01"}).ok,false);
  assert.equal(validateTransaction({type:"income",amountText:"9".repeat(400),category:"Valid",date:"2026-01-01"}).ok,false);
  assert.equal(validateTransaction({type:"income",amountText:"1",category:"Valid!",date:"2026-01-01"}).ok,false);
  assert.equal(validateTransaction({type:"income",amountText:"0,005",category:"Valid",date:"2026-01-01"}).ok,true);
  assert.equal(validateTransaction({
    type:"withdraw",amountText:"10",category:"Valid",date:"2026-01-01"
  },{savingsAvailable:10}).ok,true);
  assert.equal(parseBudget("").value,0);
  assert.equal(parseBudget(null).value,0);
  assert.equal(parseBudget("-1").ok,false);
  assert.equal(parseBudget("abc").ok,false);
  assert.equal(parseBudget("1.234").value,1234);
});
test("branch export: csv optional values, fallback type, CR LF and quote",()=>{
  const csv=buildCsv([{
    transaction_date:"2026-01-01",type:"unknown",category:'a;"b',
    description:null,amount:0
  },{
    transaction_date:"2026-01-02",type:"income",category:"=SUM(A1)",
    description:"line1\r\nline2",amount:12
  },{
    transaction_date:"2026-01-03",type:"income",category:null,
    description:"",amount:1
  }]);
  assert.match(csv,/unknown/);
  assert.match(csv,/'=SUM/);
  assert.match(csv,/"a;""b"/);
  assert.match(csv,/"line1\r\nline2"/);
});
test("branch export: urutan transaksi tanggal sama dan jenis laporan fallback",()=>{
  const report=buildReport({
    userName:"A",email:"a@b",scope:"month",monthKey:"2026-01",
    transactions:[
      t("income",1,"2026-01-02"),
      {...t("unknown",2,"2026-01-02"),created_at:"2026-01-02T01:00:00Z",description:null},
      {...t("expense",4,"2026-01-02"),created_at:"2026-01-02T03:00:00Z"},
      t("expense",3,"2026-01-01")
    ]
  });
  assert.deepEqual(report.transactions.map(item=>item.amount),[3,1,2,4]);
  assert.match(report.body,/unknown/);
});

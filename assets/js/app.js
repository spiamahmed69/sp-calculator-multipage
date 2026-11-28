/* SP Calculator — shared engine. All maths runs in the visitor's browser.
   No eval() anywhere: the scientific calculator uses a shunting-yard parser.
   History/favourites live only in this browser's localStorage and start empty. */
(function(){
"use strict";
function $(s,r){return (r||document).querySelector(s)}
function $all(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
function bn(n,d){ if(n==null||isNaN(n)) return "—"; var s=Number(n).toLocaleString("en-US",{maximumFractionDigits:(d==null?2:d)}); return s; }
function fmt(n,d){ return bn(n,d); }
function num(v){ var n=parseFloat(v); return isNaN(n)?null:n; }
function esc(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
function resRow(k,v){ return '<div class="res-row"><span>'+k+'</span><strong>'+v+'</strong></div>'; }
function err(msg){ return '<p class="error">'+msg+'</p>'; }

/* ---------- theme ---------- */
var themeBtn=$("#themeBtn");
function applyTheme(t){ document.body.classList.toggle("light", t==="light"); try{localStorage.setItem("spc-theme",t);}catch(e){} if(themeBtn) themeBtn.textContent = t==="light" ? "🌙" : "☀️"; }
var savedTheme="dark"; try{ savedTheme=localStorage.getItem("spc-theme")||"dark"; }catch(e){}
applyTheme(savedTheme);
if(themeBtn) themeBtn.addEventListener("click", function(){ applyTheme(document.body.classList.contains("light")?"dark":"light"); });

/* ---------- mobile menu ---------- */
var mb=$("#menuBtn"); if(mb) mb.addEventListener("click", function(){ var n=$("#mainNav"); if(n) n.classList.toggle("open"); });

/* ---------- FAQ accordions ---------- */
$all("[data-faq-q]").forEach(function(b){ b.addEventListener("click", function(){ var a=b.nextElementSibling; if(a) a.style.display = a.style.display==="block" ? "none" : "block"; }); });

/* ---------- search (home + /calculators/) ---------- */
function bindSearch(input, cards){
  if(!input) return;
  input.addEventListener("input", function(){
    var q=input.value.trim().toLowerCase();
    cards.forEach(function(c){ c.style.display = (!q || c.textContent.toLowerCase().indexOf(q)>-1) ? "" : "none"; });
  });
}
bindSearch($("#homeSearch"), $all("[data-calc-card]"));
bindSearch($("#allSearch"), $all("[data-calc-card]"));

/* ---------- category filter chips on /calculators/ ---------- */
$all("[data-filter]").forEach(function(chip){
  chip.addEventListener("click", function(){
    $all("[data-filter]").forEach(function(c){ c.classList.remove("active"); });
    chip.classList.add("active");
    var cat=chip.getAttribute("data-filter");
    $all("[data-calc-card]").forEach(function(c){ c.style.display = (!cat || c.getAttribute("data-cat")===cat) ? "" : "none"; });
    var s=$("#allSearch"); if(s) s.value="";
  });
});

/* ---------- favourites ---------- */
function favs(){ try{ return JSON.parse(localStorage.getItem("spc-favs")||"[]"); }catch(e){ return []; } }
function isFav(slug){ return favs().indexOf(slug)>-1; }
function toggleFav(slug){ var f=favs(); var i=f.indexOf(slug); if(i>-1) f.splice(i,1); else f.push(slug); try{localStorage.setItem("spc-favs",JSON.stringify(f));}catch(e){} return i===-1; }
$all("[data-fav-btn]").forEach(function(b){
  var slug=b.getAttribute("data-fav-btn");
  function paint(){ b.textContent = isFav(slug) ? "★ প্রিয় করা হয়েছে" : "☆ প্রিয় করুন"; b.classList.toggle("on", isFav(slug)); }
  paint();
  b.addEventListener("click", function(){ toggleFav(slug); paint(); });
});
/* favourites page list */
var favList=$("#favList");
if(favList){
  var f=favs();
  if(!f.length){ favList.innerHTML='<p class="muted">এখনো কোনো ক্যালকুলেটর প্রিয় করা হয়নি। যেকোনো ক্যালকুলেটর পেজে গিয়ে ☆ প্রিয় করুন বোতাম চাপুন।</p>'; }
  else{
    var html="";
    f.forEach(function(slug){ var card=$('[data-calc-card][data-slug="'+slug+'"]'); if(card) html+=card.outerHTML; });
    favList.innerHTML = html || '<p class="muted">প্রিয় তালিকার ক্যালকুলেটরগুলো পাওয়া যায়নি।</p>';
  }
}

/* ---------- history (starts empty; only real calculations are saved) ---------- */
function hist(){ try{ return JSON.parse(localStorage.getItem("spc-history")||"[]"); }catch(e){ return []; } }
function saveHist(name, summary){
  try{
    var h=hist();
    h.unshift({name:name, summary:summary, time:new Date().toISOString()});
    h=h.slice(0,30);
    localStorage.setItem("spc-history", JSON.stringify(h));
  }catch(e){}
}
var histList=$("#histList");
if(histList){
  var h=hist();
  if(!h.length){ histList.innerHTML='<p class="muted">এখনো কোনো হিসাব করা হয়নি। হিসাব করলেই সেটি এখানে দেখাবে।</p>'; }
  else{
    histList.innerHTML = h.map(function(e,i){
      return '<div class="hist-item"><div><strong>'+esc(e.name)+'</strong><div class="muted">'+esc(e.summary)+'</div><div class="muted small">'+new Date(e.time).toLocaleString("bn-BD")+'</div></div><button type="button" data-hist-del="'+i+'">মুছুন</button></div>';
    }).join("");
  }
  var clearBtn=$("#histClear");
  if(clearBtn) clearBtn.addEventListener("click", function(){ try{localStorage.removeItem("spc-history");}catch(e){} location.reload(); });
}
document.addEventListener("click", function(ev){
  var b=ev.target.closest ? ev.target.closest("[data-hist-del]") : null;
  if(!b) return;
  try{ var h=hist(); h.splice(parseInt(b.getAttribute("data-hist-del"),10),1); localStorage.setItem("spc-history", JSON.stringify(h)); }catch(e){}
  location.reload();
});

/* ---------- unit tables (base unit = first entry) ---------- */
var UNITS={
  length:{label:"দৈর্ঘ্য", units:[["mm","মিলিমিটার",1],["cm","সেন্টিমিটার",10],["m","মিটার",1000],["km","কিলোমিটার",1000000],["inch","ইঞ্চি",25.4],["ft","ফুট",304.8],["yd","গজ",914.4],["mile","মাইল",1609344]]},
  weight:{label:"ওজন", units:[["mg","মিলিগ্রাম",1],["g","গ্রাম",1000],["kg","কিলোগ্রাম",1000000],["ton","টন",1000000000],["oz","আউন্স",28349.5],["lb","পাউন্ড",453592.37]]},
  volume:{label:"আয়তন", units:[["ml","মিলিলিটার",1],["l","লিটার",1000],["cup","কাপ",240],["gallon","গ্যালন",3785.41],["m3","ঘনমিটার",1000000]]},
  area:{label:"ক্ষেত্রফল", units:[["sqm","বর্গমিটার",1],["sqft","বর্গফুট",0.092903],["sqkm","বর্গকিলোমিটার",1000000],["hectare","হেক্টর",10000],["acre","একর",4046.86],["decimal","শতাংশ/ডেসিমেল",40.4686]]},
  speed:{label:"গতি", units:[["ms","মিটার/সেকেন্ড",1],["kmh","কিমি/ঘণ্টা",0.277778],["mph","মাইল/ঘণ্টা",0.44704],["knot","নট",0.514444]]},
  timeu:{label:"সময়", units:[["sec","সেকেন্ড",1],["min","মিনিট",60],["hour","ঘণ্টা",3600],["day","দিন",86400],["week","সপ্তাহ",604800]]},
  data:{label:"ডেটা", units:[["B","বাইট",1],["KB","কিলোবাইট",1024],["MB","মেগাবাইট",1048576],["GB","গিগাবাইট",1073741824],["TB","টেরাবাইট",1099511627776]]},
  land:{label:"জমি", units:[["sqft","বর্গফুট",1],["decimal","শতাংশ (ডেসিমেল)",435.6],["katha","কাঠা",720],["bigha","বিঘা",14400],["acre","একর",43560],["hectare","হেক্টর",107639]]},
  bhori:{label:"সোনা", units:[["bhori","ভরি",1],["ana","আনা",0.0625],["ratti","রতি",0.0104167],["gram","গ্রাম",0.085735]]}
};
function convert(table, val, from, to){
  var u=UNITS[table].units, f=null, t=null;
  u.forEach(function(x){ if(x[0]===from) f=x[2]; if(x[0]===to) t=x[2]; });
  if(f==null||t==null) return null;
  return val*f/t;
}
function tempConvert(val, from, to){
  var c = from==="C"?val : from==="F"?(val-32)*5/9 : val-273.15;
  return to==="C"?c : to==="F"?c*9/5+32 : c+273.15;
}

/* ---------- safe scientific parser (shunting-yard, no eval) ---------- */
function tokenize(expr){
  var tokens=[], i=0;
  while(i<expr.length){
    var ch=expr[i];
    if(ch===" "){ i++; continue; }
    if(/[0-9.]/.test(ch)){ var s=""; while(i<expr.length && /[0-9.]/.test(expr[i])) s+=expr[i++]; tokens.push({t:"num", v:parseFloat(s)}); continue; }
    if(/[a-z]/.test(ch)){ var w=""; while(i<expr.length && /[a-z]/.test(expr[i])) w+=expr[i++]; tokens.push({t:"fn", v:w}); continue; }
    if("+-*/^%()".indexOf(ch)>-1){ tokens.push({t:"op", v:ch}); i++; continue; }
    throw new Error("অজানা চিহ্ন: "+ch);
  }
  return tokens;
}
function sciEval(expr){
  expr=expr.replace(/π/g,"3.141592653589793").replace(/\be\b/g,"2.718281828459045").replace(/×/g,"*").replace(/÷/g,"/");
  var tokens=tokenize(expr.toLowerCase());
  var prec={"+":1,"-":1,"*":2,"/":2,"%":2,"^":3};
  var out=[], ops=[], prev=null;
  tokens.forEach(function(tk){
    if(tk.t==="num"){ out.push(tk); }
    else if(tk.t==="fn"){ ops.push(tk); }
    else if(tk.v==="("){ ops.push(tk); }
    else if(tk.v===")"){
      while(ops.length && ops[ops.length-1].v!=="(") out.push(ops.pop());
      if(!ops.length) throw new Error("বন্ধনী মেলেনি");
      ops.pop();
      if(ops.length && ops[ops.length-1].t==="fn") out.push(ops.pop());
    }
    else{
      if(tk.v==="-" && (!prev || (prev.t==="op" && prev.v!==")") || prev.t==="fn")){ out.push({t:"num",v:0}); }
      while(ops.length && ops[ops.length-1].t==="op" && ops[ops.length-1].v!=="(" &&
        (prec[ops[ops.length-1].v]>prec[tk.v] || (prec[ops[ops.length-1].v]===prec[tk.v] && tk.v!=="^"))) out.push(ops.pop());
      ops.push(tk);
    }
    prev=tk;
  });
  while(ops.length){ var o=ops.pop(); if(o.v==="(") throw new Error("বন্ধনী মেলেনি"); out.push(o); }
  var st=[];
  out.forEach(function(tk){
    if(tk.t==="num"){ st.push(tk.v); }
    else if(tk.t==="fn"){
      if(!st.length) throw new Error("অসম্পূর্ণ হিসাব");
      var a=st.pop(), r;
      if(tk.v==="sin") r=Math.sin(a*Math.PI/180);
      else if(tk.v==="cos") r=Math.cos(a*Math.PI/180);
      else if(tk.v==="tan") r=Math.tan(a*Math.PI/180);
      else if(tk.v==="log") r=Math.log10(a);
      else if(tk.v==="ln") r=Math.log(a);
      else if(tk.v==="sqrt") r=Math.sqrt(a);
      else throw new Error("অজানা ফাংশন: "+tk.v);
      st.push(r);
    }
    else{
      if(st.length<2) throw new Error("অসম্পূর্ণ হিসাব");
      var b=st.pop(), a2=st.pop(), r2;
      if(tk.v==="+") r2=a2+b; else if(tk.v==="-") r2=a2-b;
      else if(tk.v==="*") r2=a2*b; else if(tk.v==="/"){ if(b===0) throw new Error("শূন্য দিয়ে ভাগ করা যায় না"); r2=a2/b; }
      else if(tk.v==="%") r2=a2%b; else if(tk.v==="^") r2=Math.pow(a2,b);
      st.push(r2);
    }
  });
  if(st.length!==1) throw new Error("অসম্পূর্ণ হিসাব");
  return st[0];
}

/* ---------- grade helpers ---------- */
function gradeLetter(g, scale){
  if(scale===5){ if(g>=5)return "A+"; if(g>=4)return "A"; if(g>=3.5)return "A-"; if(g>=3)return "B"; if(g>=2)return "C"; if(g>=1)return "D"; return "F"; }
  if(g>=4)return "A+"; if(g>=3.75)return "A"; if(g>=3.5)return "A-"; if(g>=3.25)return "B+"; if(g>=3)return "B"; if(g>=2.75)return "B-"; if(g>=2.5)return "C+"; if(g>=2.25)return "C"; if(g>=2)return "D"; return "F";
}
function parseList(v){
  return String(v||"").split(/[,;\s]+/).map(function(x){ return parseFloat(x); }).filter(function(x){ return !isNaN(x); });
}
function daysBetween(d1,d2){ return Math.round((d2-d1)/(1000*60*60*24)); }

/* ---------- main compute dispatch ---------- */
function compute(kind, v){
  var r;
  switch(kind){
    case "gpa_rows": {
      var scale=parseFloat(v._scale||"5");
      var rows=v._rows||[];
      if(!rows.length) return err("অন্তত একটি বিষয় যোগ করুন।");
      var tw=0, tc=0;
      rows.forEach(function(row){ tw+=row.gp*row.cr; tc+=row.cr; });
      if(!tc) return err("ক্রেডিট/নম্বর সঠিকভাবে দিন।");
      var g=tw/tc;
      return resRow("মোট ক্রেডিট", fmt(tc,0)) + resRow(scale===5?"GPA":"CGPA", fmt(g,2)) + resRow("গ্রেড", gradeLetter(g,scale));
    }
    case "gpa_target": {
      var cg=num(v.cg), cc=num(v.cc), tg=num(v.tg), rc=num(v.rc);
      if(cg==null||cc==null||tg==null||rc==null||rc<=0) return err("সব ঘর সঠিকভাবে পূরণ করুন।");
      var need=(tg*(cc+rc)-cg*cc)/rc;
      var note = need>5 ? " — লক্ষ্য পূরণ সম্ভব নয়, কারণ প্রয়োজনীয় GPA ৫.০০-এর বেশি।" : need<0 ? " — লক্ষ্য ইতিমধ্যেই পূরণ হয়েছে।" : "";
      return resRow("বাকি ক্রেডিটে প্রয়োজনীয় GPA", fmt(need,2)+note);
    }
    case "cgpa_target": {
      var cg2=num(v.cg), cc2=num(v.cc), tg2=num(v.tg), rc2=num(v.rc);
      if(cg2==null||cc2==null||tg2==null||rc2==null||rc2<=0) return err("সব ঘর সঠিকভাবে পূরণ করুন।");
      var need2=(tg2*(cc2+rc2)-cg2*cc2)/rc2;
      var note2 = need2>4 ? " — লক্ষ্য পূরণ সম্ভব নয়, কারণ প্রয়োজনীয় CGPA ৪.০০-এর বেশি।" : need2<0 ? " — লক্ষ্য ইতিমধ্যেই পূরণ হয়েছে।" : "";
      return resRow("বাকি ক্রেডিটে প্রয়োজনীয় CGPA", fmt(need2,2)+note2);
    }
    case "combined": {
      var s=num(v.ssc), h=num(v.hsc);
      if(s==null||h==null) return err("SSC ও HSC GPA দুটোই দিন।");
      return resRow("SSC + HSC গড় GPA", fmt((s+h)/2,2)) + resRow("মোট GPA", fmt(s+h,2));
    }
    case "gpa_to_pct": { var g=num(v.gpa); if(g==null) return err("GPA দিন।"); return resRow("শতকরা নম্বর", fmt(g/5*100,2)+" %"); }
    case "pct_to_gpa": { var p=num(v.pct); if(p==null) return err("শতকরা নম্বর দিন।"); return resRow("GPA (৫.০০ স্কেলে)", fmt(p/100*5,2)); }
    case "cgpa_to_pct": { var c=num(v.cgpa); if(c==null) return err("CGPA দিন।"); return resRow("শতকরা নম্বর", fmt(c/4*100,2)+" %"); }
    case "pct_to_cgpa": { var p2=num(v.pct); if(p2==null) return err("শতকরা নম্বর দিন।"); return resRow("CGPA (৪.০০ স্কেলে)", fmt(p2/100*4,2)); }
    case "age": {
      if(!v.dob) return err("জন্ম তারিখ দিন।");
      var dob=new Date(v.dob), now=v.asof?new Date(v.asof):new Date();
      if(isNaN(dob)||isNaN(now)||now<dob) return err("সঠিক তারিখ দিন।");
      var y=now.getFullYear()-dob.getFullYear(), m=now.getMonth()-dob.getMonth(), d=now.getDate()-dob.getDate();
      if(d<0){ m--; d+=new Date(now.getFullYear(),now.getMonth(),0).getDate(); }
      if(m<0){ y--; m+=12; }
      return resRow("বয়স", y+" বছর "+m+" মাস "+d+" দিন") + resRow("মোট দিন", fmt(daysBetween(dob,now),0)+" দিন");
    }
    case "age_limit": {
      if(!v.dob) return err("জন্ম তারিখ দিন।");
      var dob2=new Date(v.dob), now2=v.asof?new Date(v.asof):new Date(), lim=num(v.limit)||32;
      if(isNaN(dob2)||isNaN(now2)||now2<dob2) return err("সঠিক তারিখ দিন।");
      var y2=now2.getFullYear()-dob2.getFullYear(), m2=now2.getMonth()-dob2.getMonth(), d2=now2.getDate()-dob2.getDate();
      if(d2<0){ m2--; d2+=new Date(now2.getFullYear(),now2.getMonth(),0).getDate(); }
      if(m2<0){ y2--; m2+=12; }
      var ageY=y2+m2/12+d2/365;
      var ok=ageY<=lim;
      return resRow("বর্তমান বয়স", y2+" বছর "+m2+" মাস "+d2+" দিন") + resRow("সীমা", lim+" বছর (বর্তমান নিয়ম — আবেদনের আগে অফিসিয়াল বিজ্ঞপ্তি মিলিয়ে নিন)") + resRow("যোগ্যতা", ok?"বয়সসীমার মধ্যে আছেন":"বয়সসীমা পেরিয়ে গেছে");
    }
    case "emi": {
      var P=num(v.p), rate=num(v.rate), n=num(v.n);
      if(P==null||rate==null||n==null||n<=0) return err("সব ঘর সঠিকভাবে পূরণ করুন।");
      var rm=rate/1200, emi = rm===0 ? P/n : P*rm*Math.pow(1+rm,n)/(Math.pow(1+rm,n)-1);
      var total=emi*n;
      return resRow("মাসিক EMI", "৳ "+fmt(emi,2)) + resRow("মোট পরিশোধ", "৳ "+fmt(total,2)) + resRow("মোট সুদ", "৳ "+fmt(total-P,2));
    }
    case "simple": {
      var P3=num(v.p), r3=num(v.rate), y3=num(v.years);
      if(P3==null||r3==null||y3==null) return err("সব ঘর সঠিকভাবে পূরণ করুন।");
      var si=P3*r3*y3/100;
      return resRow("সরল সুদ", "৳ "+fmt(si,2)) + resRow("মোট (আসল + সুদ)", "৳ "+fmt(P3+si,2));
    }
    case "compound": {
      var P4=num(v.p), r4=num(v.rate), y4=num(v.years), fr=num(v.freq)||1;
      if(P4==null||r4==null||y4==null) return err("সব ঘর সঠিকভাবে পূরণ করুন।");
      var fv=P4*Math.pow(1+r4/100/fr, fr*y4);
      return resRow("ভবিষ্যৎ মূল্য", "৳ "+fmt(fv,2)) + resRow("চক্রবৃদ্ধি সুদ", "৳ "+fmt(fv-P4,2));
    }
    case "discount": {
      var pr=num(v.price), dc=num(v.disc);
      if(pr==null||dc==null) return err("দাম ও ছাড়ের হার দিন।");
      var da=pr*dc/100;
      return resRow("ছাড়ের পরিমাণ", "৳ "+fmt(da,2)) + resRow("ছাড়ের পর দাম", "৳ "+fmt(pr-da,2));
    }
    case "vat": {
      var am=num(v.amount), vr=num(v.rate);
      if(am==null||vr==null) return err("পরিমাণ ও ভ্যাটের হার দিন।");
      var vat=am*vr/100;
      return resRow("ভ্যাট", "৳ "+fmt(vat,2)) + resRow("ভ্যাটসহ মোট", "৳ "+fmt(am+vat,2)) + '<p class="muted small">হারটি আপনি নিজে দিয়েছেন — অফিসিয়াল হার সময়ে সময়ে বদলাতে পারে, প্রয়োজনে NBR-এর প্রকাশিত তথ্য মিলিয়ে নিন।</p>';
    }
    case "tax": {
      var inc=num(v.income), tr=num(v.rate);
      if(inc==null||tr==null) return err("আয় ও করের হার দিন।");
      var tax=inc*tr/100;
      return resRow("কর", "৳ "+fmt(tax,2)) + resRow("কর পরবর্তী আয়", "৳ "+fmt(inc-tax,2)) + '<p class="muted small">এটি একটি সরল আনুমানিক হিসাব (আপনার দেওয়া হারে)। অফিসিয়াল কর স্ল্যাব ও ছাড় ভিন্ন হতে পারে — NBR-এর প্রকাশিত তথ্য মিলিয়ে নিন।</p>';
    }
    case "salary": {
      var basic=num(v.basic)||0, allow=num(v.allow)||0, ded=num(v.ded)||0;
      return resRow("মোট বেতন (গ্রস)", "৳ "+fmt(basic+allow,2)) + resRow("হাতে পাবেন (নিট)", "৳ "+fmt(basic+allow-ded,2));
    }
    case "invest": {
      var P5=num(v.p), r5=num(v.rate), y5=num(v.years);
      if(P5==null||r5==null||y5==null) return err("সব ঘর সঠিকভাবে পূরণ করুন।");
      var fv5=P5*Math.pow(1+r5/100, y5);
      return resRow("ভবিষ্যৎ মূল্য", "৳ "+fmt(fv5,2)) + resRow("মুনাফা", "৳ "+fmt(fv5-P5,2)) + '<p class="muted small">এটি গাণিতিক অনুমান — আসল রিটার্ন বাজার ও প্রতিষ্ঠানের শর্তের ওপর নির্ভর করে।</p>';
    }
    case "percentage": {
      var a=num(v.a), pc=num(v.pct), b=num(v.b);
      if(a==null||pc==null) return err("সংখ্যা ও শতকরা হার দিন।");
      var out=resRow(pc+"% of "+fmt(a,2), fmt(a*pc/100,2));
      if(b) out+=resRow(fmt(a,2)+" হলো "+fmt(b,2)+"-এর", fmt(a/b*100,2)+" %");
      return out;
    }
    case "fraction": {
      var n1=num(v.n1), d1=num(v.d1), n2=num(v.n2), d2=num(v.d2), op=v.op||"+";
      if(n1==null||d1==null||n2==null||d2==null||d1===0||d2===0) return err("সব ঘর সঠিকভাবে পূরণ করুন (হর শূন্য নয়)।");
      var rn, rd;
      if(op==="+"){ rn=n1*d2+n2*d1; rd=d1*d2; } else if(op==="-"){ rn=n1*d2-n2*d1; rd=d1*d2; }
      else if(op==="*"){ rn=n1*n2; rd=d1*d2; } else { if(n2===0) return err("শূন্য দিয়ে ভাগ করা যায় না"); rn=n1*d2; rd=d1*n2; }
      function gcd(x,y){ x=Math.abs(x); y=Math.abs(y); while(y){ var t=x%y; x=y; y=t; } return x||1; }
      var g=gcd(rn,rd); rn/=g; rd/=g; if(rd<0){ rd=-rd; rn=-rn; }
      return resRow("ফলাফল (ভগ্নাংশ)", rn+(rd!==1?"/"+rd:"")) + resRow("দশমিক মান", fmt(rn/rd,4));
    }
    case "ratio": {
      var ra=num(v.a), rb=num(v.b), tot=num(v.total);
      if(ra==null||rb==null) return err("অনুপাতের দুটি সংখ্যা দিন।");
      function gcd2(x,y){ x=Math.abs(Math.round(x)); y=Math.abs(Math.round(y)); while(y){ var t=x%y; x=y; y=t; } return x||1; }
      var g2=gcd2(ra,rb);
      var out=resRow("সরল অনুপাত", Math.round(ra/g2)+" : "+Math.round(rb/g2));
      if(tot) out+=resRow("ভাগ", fmt(tot*ra/(ra+rb),2)+" ও "+fmt(tot*rb/(ra+rb),2));
      return out;
    }
    case "average": {
      var arr=parseList(v.list);
      if(!arr.length) return err("কমা দিয়ে আলাদা করে সংখ্যাগুলো দিন।");
      var sum=arr.reduce(function(x,y){return x+y;},0);
      return resRow("গড়", fmt(sum/arr.length,2)) + resRow("মোট", fmt(sum,2)) + resRow("সংখ্যা", fmt(arr.length,0)) + resRow("সর্বোচ্চ / সর্বনিম্ন", fmt(Math.max.apply(null,arr),2)+" / "+fmt(Math.min.apply(null,arr),2));
    }
    case "quadratic": {
      var qa=num(v.a), qb=num(v.b), qc=num(v.c);
      if(qa==null||qb==null||qc==null||qa===0) return err("a, b, c দিন (a শূন্য নয়)।");
      var disc=qb*qb-4*qa*qc;
      var out=resRow("নির্ণায়ক (D)", fmt(disc,2));
      if(disc<0) out+=resRow("মূল", "বাস্তব মূল নেই (জটিল মূল)");
      else if(disc===0) out+=resRow("মূল (দ্বিগুণ)", "x = "+fmt(-qb/(2*qa),4));
      else out+=resRow("মূল", "x₁ = "+fmt((-qb+Math.sqrt(disc))/(2*qa),4)+", x₂ = "+fmt((-qb-Math.sqrt(disc))/(2*qa),4));
      return out;
    }
    case "log": {
      var lv=num(v.val), lb=num(v.base)||10;
      if(lv==null||lv<=0||lb<=0||lb===1) return err("ধনাত্মক সংখ্যা ও সঠিক ভিত্তি দিন।");
      return resRow("log₍"+lb+"₎("+lv+")", fmt(Math.log(lv)/Math.log(lb),4)) + resRow("ln("+lv+")", fmt(Math.log(lv),4));
    }
    case "power": {
      var pb=num(v.base), pe=num(v.exp);
      if(pb==null||pe==null) return err("ভিত্তি ও ঘাত দিন।");
      return resRow(fmt(pb,2)+"^"+fmt(pe,2), fmt(Math.pow(pb,pe),4));
    }
    case "matrix": {
      var a11=num(v.a11),a12=num(v.a12),a21=num(v.a21),a22=num(v.a22);
      if(a11==null||a12==null||a21==null||a22==null) return err("৪টি সংখ্যাই দিন।");
      var det=a11*a22-a12*a21;
      return resRow("নির্ণায়ক", fmt(det,2)) + resRow("ট্রেস", fmt(a11+a22,2)) + (det!==0?resRow("বিপরীত ম্যাট্রিক্স (1/det)·[d −b; −c a]", "[ "+fmt(a22/det,3)+", "+fmt(-a12/det,3)+"; "+fmt(-a21/det,3)+", "+fmt(a11/det,3)+" ]"):'<p class="muted small">নির্ণায়ক শূন্য, তাই বিপরীত ম্যাট্রিক্স নেই।</p>');
    }
    case "stats": {
      var sarr=parseList(v.list);
      if(!sarr.length) return err("কমা দিয়ে আলাদা করে সংখ্যাগুলো দিন।");
      var sorted=sarr.slice().sort(function(x,y){return x-y;});
      var mean=sarr.reduce(function(x,y){return x+y;},0)/sarr.length;
      var med=sorted.length%2?sorted[(sorted.length-1)/2]:(sorted[sorted.length/2-1]+sorted[sorted.length/2])/2;
      var freq={}, mode=null, mf=0;
      sarr.forEach(function(x){ freq[x]=(freq[x]||0)+1; if(freq[x]>mf){ mf=freq[x]; mode=x; } });
      var sd=Math.sqrt(sarr.reduce(function(x,y){return x+Math.pow(y-mean,2);},0)/sarr.length);
      return resRow("গড়", fmt(mean,2)) + resRow("মধ্যমা", fmt(med,2)) + resRow("প্রচুরক (Mode)", mf>1?fmt(mode,2):"কোনোটি নয়") + resRow("আদর্শ বিচ্যুতি", fmt(sd,2)) + resRow("সংখ্যা", fmt(sarr.length,0));
    }
    case "scientific": {
      try{ var val=sciEval(v.expr||""); if(!isFinite(val)) return err("ফলাফল অসীম — হিসাবটি দেখে নিন।"); return resRow("ফলাফল", fmt(val,6)); }
      catch(e){ return err(e.message||"হিসাবটি সম্পূর্ণ নয়।"); }
    }
    case "datediff": {
      if(!v.d1||!v.d2) return err("দুটি তারিখই দিন।");
      var dd1=new Date(v.d1), dd2=new Date(v.d2);
      if(isNaN(dd1)||isNaN(dd2)) return err("সঠিক তারিখ দিন।");
      var days=Math.abs(daysBetween(dd1,dd2));
      return resRow("পার্থক্য", fmt(days,0)+" দিন") + resRow("সপ্তাহ", fmt(days/7,1)+" সপ্তাহ") + resRow("আনুমানিক মাস", fmt(days/30.44,1)+" মাস");
    }
    case "workingdays": {
      if(!v.d1||!v.d2) return err("দুটি তারিখই দিন।");
      var w1=new Date(v.d1), w2=new Date(v.d2);
      if(isNaN(w1)||isNaN(w2)||w2<w1) return err("শেষ তারিখ প্রথমটির পরে হতে হবে।");
      var count=0, cur=new Date(w1);
      while(cur<=w2){ var dw=cur.getDay(); if(dw!==5&&dw!==6) count++; cur.setDate(cur.getDate()+1); }
      return resRow("কর্মদিবস", fmt(count,0)+" দিন") + '<p class="muted small">শুক্রবার ও শনিবার (বাংলাদেশের সাপ্তাহিক ছুটি) বাদ দেওয়া হয়েছে; সরকারি ছুটি ধরা হয়নি।</p>';
    }
    case "countdown": {
      if(!v.target) return err("লক্ষ্য তারিখ ও সময় দিন।");
      var t=new Date(v.target), now3=new Date();
      var diff=t-now3;
      if(diff<=0) return resRow("অবস্থা","লক্ষ্য সময় পেরিয়ে গেছে");
      var dd=Math.floor(diff/86400000), hh=Math.floor(diff%86400000/3600000), mm=Math.floor(diff%3600000/60000), ss=Math.floor(diff%60000/1000);
      return resRow("বাকি সময়", dd+" দিন "+hh+" ঘণ্টা "+mm+" মিনিট "+ss+" সেকেন্ড");
    }
    case "timeduration": {
      if(!v.start||!v.end) return err("শুরু ও শেষ সময় দিন।");
      var s1=v.start.split(":").map(Number), e1=v.end.split(":").map(Number);
      var mins=(e1[0]*60+e1[1])-(s1[0]*60+s1[1]);
      if(mins<0) mins+=1440;
      return resRow("সময়কাল", Math.floor(mins/60)+" ঘণ্টা "+(mins%60)+" মিনিট") + resRow("মোট মিনিট", fmt(mins,0)+" মিনিট");
    }
    case "dateadd": {
      if(!v.date) return err("তারিখ দিন।");
      var da=new Date(v.date), add=num(v.days)||0;
      if(isNaN(da)) return err("সঠিক তারিখ দিন।");
      da.setDate(da.getDate()+add);
      return resRow("নতুন তারিখ", da.toLocaleDateString("bn-BD",{weekday:"long",year:"numeric",month:"long",day:"numeric"}));
    }
    case "leap": {
      var yr=num(v.year);
      if(yr==null) return err("সাল দিন।");
      var isLeap=(yr%4===0 && yr%100!==0)||yr%400===0;
      return resRow(yr+" সাল", isLeap?"অধিবর্ষ (লিপ ইয়ার) — ফেব্রুয়ারিতে ২৯ দিন":"অধিবর্ষ নয় — ফেব্রুয়ারিতে ২৮ দিন");
    }
    case "converter": {
      var cv=num(v.val);
      if(cv==null) return err("মান দিন।");
      if(v.table==="temp"){
        var t2=tempConvert(cv, v.from, v.to);
        return resRow("ফলাফল", fmt(t2,2)+" "+v.to);
      }
      var cr=convert(v.table, cv, v.from, v.to);
      if(cr==null) return err("একক নির্বাচন করুন।");
      return resRow("ফলাফল", fmt(cr,4)+" "+v.to);
    }
    case "currency": {
      var ca=num(v.amount), cr2=num(v.rate);
      if(ca==null||cr2==null||cr2<=0) return err("পরিমাণ ও বিনিময় হার দিন।");
      return resRow("রূপান্তরিত পরিমাণ", fmt(ca*cr2,2)) + '<p class="muted small">এটি আপনার দেওয়া হার অনুযায়ী হিসাব — এখানে কোনো লাইভ মুদ্রা হার দেখানো হয় না।</p>';
    }
    case "taka_paisa": {
      var ta=num(v.amount), dir=v.dir||"t2p";
      if(ta==null) return err("পরিমাণ দিন।");
      if(dir==="t2p") return resRow("পয়সা", fmt(ta*100,0)+" পয়সা");
      return resRow("টাকা", "৳ "+fmt(ta/100,2));
    }
    case "bmi": {
      var h=num(v.height), w=num(v.weight);
      if(h==null||w==null||h<=0||w<=0) return err("উচ্চতা ও ওজন দিন।");
      var bmi=w/Math.pow(h/100,2);
      var cat=bmi<18.5?"কম ওজন":bmi<25?"স্বাভাবিক ওজন":bmi<30?"অতিরিক্ত ওজন":"স্থূলতা";
      return resRow("BMI", fmt(bmi,1)) + resRow("অবস্থা", cat) + '<p class="muted small">BMI একটি শিক্ষামূলক অনুমান, চিকিৎসা পরামর্শ নয়।</p>';
    }
    case "bmr": {
      var g3=v.gender||"male", age3=num(v.age), h3=num(v.height), w3=num(v.weight);
      if(age3==null||h3==null||w3==null) return err("সব ঘর পূরণ করুন।");
      var bmr=g3==="female" ? 10*w3+6.25*h3-5*age3-161 : 10*w3+6.25*h3-5*age3+5;
      return resRow("BMR (বিশ্রামে দৈনিক ক্যালরি)", fmt(bmr,0)+" ক্যালরি") + '<p class="muted small">Mifflin-St Jeor সূত্র অনুযায়ী আনুমানিক মান; ব্যক্তিভেদে ভিন্ন হতে পারে।</p>';
    }
    case "calorie": {
      var age4=num(v.age), h4=num(v.height), w4=num(v.weight), act=num(v.activity)||1.2, gen4=v.gender||"male";
      if(age4==null||h4==null||w4==null) return err("সব ঘর পূরণ করুন।");
      var bmr4=gen4==="female" ? 10*w4+6.25*h4-5*age4-161 : 10*w4+6.25*h4-5*age4+5;
      return resRow("দৈনিক প্রয়োজনীয় ক্যালরি (আনুমানিক)", fmt(bmr4*act,0)+" ক্যালরি") + '<p class="muted small">শিক্ষামূলক অনুমান, চিকিৎসা পরামর্শ নয়।</p>';
    }
    case "water": {
      var ww=num(v.weight);
      if(ww==null||ww<=0) return err("ওজন দিন।");
      var ml=ww*35;
      return resRow("দৈনিক পানি (আনুমানিক)", fmt(ml/1000,2)+" লিটার ("+fmt(ml,0)+" মি.লি.)") + '<p class="muted small">সাধারণ নির্দেশিকা (৩৫ মি.লি./কেজি); আবহাওয়া ও শারীরিক পরিশ্রমে চাহিদা বদলায়।</p>';
    }
    case "tri_area": { var b1=num(v.base), hh=num(v.height); if(b1==null||hh==null) return err("ভূমি ও উচ্চতা দিন।"); return resRow("ত্রিভুজের ক্ষেত্রফল", fmt(0.5*b1*hh,2)+" বর্গ একক"); }
    case "circle_area": { var rad=num(v.radius); if(rad==null) return err("ব্যাসার্ধ দিন।"); return resRow("বৃত্তের ক্ষেত্রফল", fmt(Math.PI*rad*rad,2)+" বর্গ একক") + resRow("পরিধি", fmt(2*Math.PI*rad,2)+" একক"); }
    case "rect_area": { var l=num(v.length), wd=num(v.width); if(l==null||wd==null) return err("দৈর্ঘ্য ও প্রস্থ দিন।"); return resRow("আয়তক্ষেত্রের ক্ষেত্রফল", fmt(l*wd,2)+" বর্গ একক") + resRow("পরিসীমা", fmt(2*(l+wd),2)+" একক"); }
    case "square_area": { var sd2=num(v.side); if(sd2==null) return err("বাহুর দৈর্ঘ্য দিন।"); return resRow("বর্গক্ষেত্রের ক্ষেত্রফল", fmt(sd2*sd2,2)+" বর্গ একক") + resRow("পরিসীমা", fmt(4*sd2,2)+" একক"); }
    case "pythag": {
      var pa=num(v.a), pb2=num(v.b), mode=v.mode||"hyp";
      if(mode==="hyp"){ if(pa==null||pb2==null) return err("দুটি বাহু দিন।"); return resRow("অতিভুজ", fmt(Math.sqrt(pa*pa+pb2*pb2),2)+" একক"); }
      if(pa==null||pb2==null||pb2<=pa) return err("অতিভুজ বড় বাহু হতে হবে।");
      return resRow("অন্য বাহু", fmt(Math.sqrt(pb2*pb2-pa*pa),2)+" একক");
    }
    case "volume": {
      var shape=v.shape||"box";
      if(shape==="box"){ var bl=num(v.l), bw=num(v.w), bh=num(v.h); if(bl==null||bw==null||bh==null) return err("তিনটি মাপই দিন।"); return resRow("আয়তন (বাক্স)", fmt(bl*bw*bh,2)+" ঘন একক"); }
      if(shape==="cylinder"){ var cr3=num(v.r), ch=num(v.h); if(cr3==null||ch==null) return err("ব্যাসার্ধ ও উচ্চতা দিন।"); return resRow("আয়তন (সিলিন্ডার)", fmt(Math.PI*cr3*cr3*ch,2)+" ঘন একক"); }
      var sr=num(v.r); if(sr==null) return err("ব্যাসার্ধ দিন।"); return resRow("আয়তন (গোলক)", fmt(4/3*Math.PI*Math.pow(sr,3),2)+" ঘন একক");
    }
    case "perimeter": {
      var pshape=v.shape||"rect";
      if(pshape==="rect"){ var pl=num(v.length), pw=num(v.width); if(pl==null||pw==null) return err("দৈর্ঘ্য ও প্রস্থ দিন।"); return resRow("পরিসীমা (আয়তক্ষেত্র)", fmt(2*(pl+pw),2)+" একক"); }
      if(pshape==="circle"){ var pr2=num(v.radius); if(pr2==null) return err("ব্যাসার্ধ দিন।"); return resRow("পরিধি (বৃত্ত)", fmt(2*Math.PI*pr2,2)+" একক"); }
      var ta=num(v.a), tb=num(v.b), tc=num(v.c); if(ta==null||tb==null||tc==null) return err("তিনটি বাহুই দিন।"); return resRow("পরিসীমা (ত্রিভুজ)", fmt(ta+tb+tc,2)+" একক");
    }
    default: return err("এই ক্যালকুলেটরটি এখনো তৈরি হয়নি।");
  }
}

/* ---------- GPA/CGPA dynamic rows ---------- */
function gradeOptions(scale){
  var opts = scale===5 ? [5,4,3.5,3,2,1,0] : [4,3.75,3.5,3.25,3,2.75,2.5,2.25,2,0];
  return opts.map(function(g){ return '<option value="'+g+'">'+g+'</option>'; }).join("");
}
$all("[data-gpa-rows]").forEach(function(box){
  var scale=parseFloat(box.getAttribute("data-scale")||"5");
  var body=box.querySelector("[data-rows-body]");
  function addRow(){
    var div=document.createElement("div");
    div.className="gpa-row";
    div.innerHTML='<input type="text" placeholder="বিষয়ের নাম (ঐচ্ছিক)" class="gpa-subject"><select class="gpa-grade">'+gradeOptions(scale)+'</select><input type="number" class="gpa-credit" min="0" step="0.5" value="1" placeholder="ক্রেডিট"><button type="button" class="gpa-del" title="মুছুন">×</button>';
    div.querySelector(".gpa-del").addEventListener("click", function(){ div.remove(); });
    body.appendChild(div);
  }
  for(var i=0;i<4;i++) addRow();
  var addBtn=box.querySelector("[data-add-row]");
  if(addBtn) addBtn.addEventListener("click", addRow);
  box._collect=function(){
    var rows=[];
    $all(".gpa-row", body).forEach(function(r){
      var gp=parseFloat(r.querySelector(".gpa-grade").value);
      var cr=parseFloat(r.querySelector(".gpa-credit").value);
      if(!isNaN(gp)&&!isNaN(cr)&&cr>0) rows.push({gp:gp, cr:cr});
    });
    return rows;
  };
});

/* ---------- scientific keypad ---------- */
var sciDisplay=$("#sciDisplay");
if(sciDisplay){
  $all("[data-sci-key]").forEach(function(k){
    k.addEventListener("click", function(){
      var key=k.getAttribute("data-sci-key");
      if(key==="C"){ sciDisplay.value=""; }
      else if(key==="⌫"){ sciDisplay.value=sciDisplay.value.slice(0,-1); }
      else if(key==="="){ document.querySelector("[data-calc-form]").requestSubmit(); }
      else{ sciDisplay.value+=key; }
      sciDisplay.focus();
    });
  });
}

/* test hook (harmless in production): lets automated checks call the engine */
if(typeof window!=="undefined"){ window.__spc={compute:compute, sciEval:sciEval, convert:convert}; }

/* ---------- form wiring ---------- */
$all("[data-calc-form]").forEach(function(form){
  var kind=form.getAttribute("data-kind");
  var resultBox=form.parentElement ? form.parentElement.querySelector("[data-result]") : null;
  var pageName=form.getAttribute("data-name")||document.title;
  form.addEventListener("submit", function(ev){
    ev.preventDefault();
    var v={};
    $all("input,select,textarea", form).forEach(function(el){ if(el.name) v[el.name]=el.value; });
    var gpaBox=form.querySelector("[data-gpa-rows]");
    if(gpaBox && gpaBox._collect){ v._rows=gpaBox._collect(); v._scale=gpaBox.getAttribute("data-scale"); }
    if(kind==="scientific" && sciDisplay) v.expr=sciDisplay.value;
    var html=compute(kind, v);
    if(resultBox){
      resultBox.innerHTML='<div class="res-box">'+html+'</div>';
      var plain=resultBox.textContent.replace(/\s+/g," ").trim().slice(0,120);
      if(html.indexOf("error")===-1){
        saveHist(pageName, plain);
        var copyBtn=document.createElement("button");
        copyBtn.type="button"; copyBtn.className="btn ghost"; copyBtn.textContent="ফলাফল কপি করুন";
        copyBtn.addEventListener("click", function(){
          var txt=resultBox.textContent;
          if(navigator.clipboard) navigator.clipboard.writeText(txt).then(function(){ copyBtn.textContent="কপি হয়েছে ✓"; });
        });
        resultBox.appendChild(copyBtn);
      }
    }
  });
  var resetBtn=form.querySelector("[data-reset]");
  if(resetBtn) resetBtn.addEventListener("click", function(){
    form.reset();
    if(sciDisplay) sciDisplay.value="";
    if(resultBox) resultBox.innerHTML='<p class="muted">মান দিয়ে "হিসাব করুন" চাপুন — ফলাফল এখানে দেখাবে।</p>';
  });
  /* countdown auto-tick */
  if(kind==="countdown"){
    setInterval(function(){
      var v2={}; $all("input,select", form).forEach(function(el){ if(el.name) v2[el.name]=el.value; });
      if(v2.target && resultBox) resultBox.innerHTML='<div class="res-box">'+compute("countdown", v2)+'</div>';
    }, 1000);
  }
});
})();

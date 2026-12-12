// STADES 3M – contrôle des prestations de ménage (marché M0D0037DS, lots 2 Mosson et 3 Yves-du-Manoir) – réservé à l'administrateur
// Utilise les fonctions et variables globales de app.js : sb, me, sites, $, esc, siteN, nm, role, tab, render, errMsg, O, sOpts, phCompress, PHMAX, fdate.
const MN={ctr:[],man:[],mod:[],pen:[],cl:[],ent:[],loaded:false,loading:false,err:"",vue:"ech",site:"",all:false,ms:""};
const MNT={inter:"Mosson – stade intermédiaire",complet:"Mosson – stade complet",normal:"Yves-du-Manoir – stade A (normal)",huis_clos:"Yves-du-Manoir – stade A (huis clos)",stade_c:"Yves-du-Manoir – stade C Éric Béchu"};
const MNPH={avj1:"Avant match – constat J-1 (sièges et sols des tribunes)",avh6:"Avant match – constat H-6 (autres parties)",apr:"Après match",rep:"Repasse de finition (H-6)"};
const MNDEC={admission:"Admission",ajournement:"Ajournement",refaction:"Réfaction",rejet_partiel:"Rejet partiel",rejet_total:"Rejet total"};
const MNLOT=t=>["inter","complet"].includes(t)?"2":"3";
const MNOK=()=>typeof role==="function"&&me&&role()==="admin";
const mnNorm=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().trim();
const mnTypesSite=id=>{const n=mnNorm(siteN(id));return n.includes("mosson")?["inter","complet"]:n.includes("manoir")?["normal","huis_clos","stade_c"]:Object.keys(MNT)};
const mnEur=v=>Number(v||0).toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})+" €";
const mnP2=n=>String(n).padStart(2,"0"),mnYmd=d=>`${d.getFullYear()}-${mnP2(d.getMonth()+1)}-${mnP2(d.getDate())}`;
const mnLoc=d=>`${mnYmd(d)}T${mnP2(d.getHours())}:${mnP2(d.getMinutes())}`;
const mnDt=d=>d?d.toLocaleString("fr-FR",{weekday:"short",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}):"—";
const mnDd=d=>d?d.toLocaleDateString("fr-FR",{weekday:"short",day:"2-digit",month:"2-digit",year:"2-digit"}):"—";

// ---------- calendrier : jours fériés et jours ouvrés ----------
const MNF={};
function mnFeries(y){if(MNF[y])return MNF[y];const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=((h+l-7*m+114)%31)+1,P=new Date(y,mo-1,da),S=new Set(),add=(d0,n)=>{const x=new Date(d0.getFullYear(),d0.getMonth(),d0.getDate()+n);S.add(mnYmd(x))};
 [[0,1],[4,1],[4,8],[6,14],[7,15],[10,1],[10,11],[11,25]].forEach(([mm,dd])=>S.add(mnYmd(new Date(y,mm,dd))));add(P,1);add(P,39);add(P,50);return MNF[y]=S}
const mnWd=d=>d.getDay()!==0&&d.getDay()!==6&&!mnFeries(d.getFullYear()).has(mnYmd(d));
const mnAdd=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const mnNext=d=>{let x=mnAdd(d,1);while(!mnWd(x))x=mnAdd(x,1);return x};
const mnAddWd=(d,n)=>{let x=mnWd(d)?d:mnNext(d);for(let i=0;i<n;i++)x=mnNext(x);return x};
const mnD=m=>{const [y,mo,d]=m.date_match.split("-").map(Number);return new Date(y,mo-1,d)};
const mnK=m=>{if(!m.heure)return null;const [h,mi]=m.heure.split(":").map(Number),D=mnD(m);return new Date(D.getFullYear(),D.getMonth(),D.getDate(),h,mi)};
const mnEod=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate(),23,59),mnAt=(d,h,mi=0)=>new Date(d.getFullYear(),d.getMonth(),d.getDate(),h,mi);

// Phases contractuelles d'une manifestation (CCTP lot 2 art. 2 et lot 3 art. 2.1 à 2.3)
function mnPhases(m){const D=mnD(m),K=mnK(m),t=m.type,P=[],h6=K?new Date(K.getTime()-6*36e5):null;
 if(t==="inter"||t==="complet"){const n=t==="complet"?4:3,d1=mnNext(D),fin=mnAddWd(d1,n-1);
  P.push({c:"apr",debut:d1,fin:mnEod(fin),ctrl:mnAt(mnNext(fin),9)});
  P.push({c:"rep",debut:mnAdd(D,-1),fin:h6,ctrl:h6,approx:!K})}
 else if(t==="stade_c")P.push({c:"apr",debut:mnAdd(D,1),fin:mnEod(mnAdd(D,3)),ctrl:mnAt(mnAdd(D,4),9)});
 else{P.push({c:"avj1",debut:mnAdd(D,-2),fin:mnAt(mnAdd(D,-1),14),ctrl:mnAt(mnAdd(D,-1),14)});
  P.push({c:"avh6",debut:mnAdd(D,-2),fin:h6,ctrl:h6,approx:!K});
  P.push({c:"apr",debut:mnAdd(D,1),fin:mnEod(mnAdd(D,4)),ctrl:mnAt(mnAdd(D,5),9)})}
 P.forEach(p=>{p.m=m;p.sort=p.ctrl||mnAt(D,12);p.warn=[];
  });
 return P}
const mnCtl=(m,c)=>MN.cl.find(x=>x.manifestation_id==m.id&&x.phase==c&&!x.parent_id);
function mnSt(p,c){if(c)return c.statut==="termine"?"fait":"cours";const n=new Date();if(n<p.debut)return"venir";if(!p.ctrl)return"conf";
 const same=n.toDateString()===p.ctrl.toDateString();if(n<p.ctrl)return same?"aujour":"presta";return same?"aujour":"retard"}
const MNSTL={venir:["À venir",""],presta:["Prestation en cours","bl"],aujour:["À contrôler aujourd'hui","or"],retard:["Contrôle en retard","rd"],conf:["Heure à confirmer","or"],cours:["Contrôle en cours","bl"],fait:["Contrôle terminé","gr"]};
function mnEchs(){return MN.man.filter(m=>m.statut!=="annulee").flatMap(m=>mnPhases(m)).map(p=>{p.ctl=mnCtl(p.m,p.c);p.st=mnSt(p,p.ctl);return p})}

// ---------- chargement ----------
async function mnLoad(){if(MN.loading||!MNOK())return;MN.loading=true;MN.err="";
 try{const q=t=>sb.from(t).select("*");
  const [c,m,o,p,k,e]=await Promise.all([q("mn_contrats").order("lot"),q("mn_manifestations").order("date_match"),q("mn_modeles").order("ordre"),q("mn_penalites").order("ordre"),q("mn_controles").order("controle_at",{ascending:false}),sb.from("entreprises").select("*").order("entreprise")]);
  const bad=[c,m,o,p,k].find(x=>x.error);if(bad)throw bad.error;
  MN.ctr=c.data||[];MN.man=m.data||[];MN.mod=o.data||[];MN.pen=p.data||[];MN.cl=k.data||[];MN.ent=(e.data||[]).filter(x=>x.actif!==false);MN.loaded=true}
 catch(e){const t=String((e&&e.message)||e);MN.err=/does not exist|schema cache|42P01|mn_/i.test(t)?"Le module n'est pas installé sur cette base : exécutez migration_4_32_0.sql.":errMsg(e)}
 MN.loading=false;renderMn()}

// ---------- affichage général ----------
function mnInit(){if($("mv"))return;
 const b=document.createElement("button");b.className="btn sec hide";b.id="tabm";b.title="Contrôle des prestations de ménage";b.setAttribute("aria-label","Contrôle des prestations de ménage");b.innerHTML='<span class="f">Mé</span><span class="r">nage</span> <span id="mnbdg" class="bdg"></span>';
 $("tabc").insertAdjacentElement("afterend",b);b.onclick=()=>{tab="m";render()};
 const v=document.createElement("div");v.id="mv";v.className="hide";v.innerHTML=`<div class="row mn-sub" style="margin:8px 0;flex-wrap:wrap;align-items:end">
  <div class="mn-nav" id="mn_nav"></div><div style="margin-left:auto"><label for="mn_s" style="margin:0">Site</label><select id="mn_s"></select></div></div><div id="mn_b"></div>`;
 $("cv").insertAdjacentElement("afterend",v);
 $("mn_nav").onclick=e=>{const a=e.target.closest("[data-v]");if(!a)return;MN.vue=a.dataset.v;renderMn()};
 $("mn_s").onchange=()=>{MN.site=$("mn_s").value;renderMn()};
 v.addEventListener("click",mnClick);v.addEventListener("change",mnChange);
 const d=document.createElement("div");d.innerHTML=`
 <dialog id="dMm"><button type="button" class="sec ic xc" data-close title="Fermer" aria-label="Fermer">✕</button><h2 id="mm_t" style="margin-top:0;padding-right:38px">Manifestation</h2>
  <label for="mm_s">Site</label><select id="mm_s"></select><div class="row"><div><label for="mm_d">Date</label><input type="date" id="mm_d"></div><div><label for="mm_h">Coup d'envoi</label><input type="time" id="mm_h"></div></div>
  <label for="mm_l">Libellé (adversaire, événement)</label><input id="mm_l" maxlength="120"><div class="row"><div><label for="mm_c">Compétition</label><input id="mm_c" maxlength="120"></div><div><label for="mm_j">Journée</label><input id="mm_j" type="number" min="1" max="99"></div></div>
  <label for="mm_b">N° de bon de commande</label><input id="mm_b" maxlength="60"><label for="mm_y">Type de manifestation</label><select id="mm_y"></select><label for="mm_e">Statut</label><select id="mm_e"><option value="prevue">Prévue</option><option value="reportee">Reportée</option><option value="annulee">Annulée</option></select>
  <label for="mm_n">Notes</label><textarea id="mm_n" rows="2"></textarea><p class="msg" id="mm_m"></p><div class="row xfoot"><button type="button" id="mm_ok">Enregistrer</button><button type="button" class="sec hide" id="mm_del">Supprimer</button><button type="button" class="sec" data-close>Annuler</button></div></dialog>
 <dialog id="dMi" class="phv"><button type="button" class="sec ic xc" data-close title="Fermer" aria-label="Fermer">✕</button><h2 style="margin-top:0;padding-right:38px">Import du calendrier</h2><div id="mi_b"></div><p class="msg" id="mi_m"></p><div class="row xfoot"><button type="button" id="mi_ok">Importer la sélection</button><button type="button" class="sec" data-close>Annuler</button></div></dialog>
 <dialog id="dMc" class="phv"><button type="button" class="sec ic xc" data-close title="Fermer" aria-label="Fermer">✕</button><div id="mc_b"></div></dialog>
 <dialog id="dMp"><button type="button" class="sec ic xc" data-close title="Fermer" aria-label="Fermer">✕</button><img id="mp_i" alt="Photo du contrôle" style="max-width:100%;max-height:70vh;display:block;margin:30px auto 8px"><p class="meta" id="mp_t"></p><div class="row xfoot"><button type="button" class="sec hide" id="mp_del">Supprimer cette photo</button><button type="button" class="sec" data-close>Fermer</button></div></dialog>`;
 [...d.children].forEach(x=>document.body.appendChild(x));
 $("mm_s").onchange=()=>{$("mm_y").innerHTML=O(mnTypesSite($("mm_s").value).map(t=>[t,MNT[t]]),$("mm_y").value)};
 $("dMc").addEventListener("close",()=>{MC=null;renderMn()});$("mm_ok").onclick=mnSaveMan;$("mm_del").onclick=mnDelMan;$("mi_ok").onclick=mnImportGo;$("mp_del").onclick=mnPhDel}
function renderMn(){mnInit();const ok=MNOK(),inAdm=!$("ad").classList.contains("hide");
 $("tabm").classList.toggle("hide",!ok);$("tabm").classList.toggle("sec",tab!=="m");$("mv").classList.toggle("hide",inAdm||tab!=="m"||!ok);
 if(!ok)return;if(!MN.loaded&&!MN.loading&&!MN.err){mnLoad();return}
 if(MN.loaded){const E=mnEchs(),nr=E.filter(p=>p.st==="retard").length,na=E.filter(p=>p.st==="aujour"||p.st==="conf").length;
  $("tabm").classList.toggle("alrt",nr>0);$("tabm").classList.toggle("alrt2",!nr&&na>0);$("mnbdg").textContent=nr||na||"";$("tabm").title=nr?`Ménage : ${nr} contrôle(s) en retard`:na?`Ménage : ${na} contrôle(s) à faire`:"Contrôle des prestations de ménage"}
 if(tab!=="m"||inAdm)return;
 $("mn_s").innerHTML=sOpts("Tous les sites");$("mn_s").value=MN.site;
 $("mn_nav").innerHTML=[["ech","Échéances"],["man","Manifestations"],["ctl","Contrôles"],["par","Paramètres"]].map(([v,l])=>`<button type="button" class="${MN.vue===v?"":"sec"}" data-v="${v}">${l}</button>`).join("");
 if(MN.err){$("mn_b").innerHTML=`<p class="empty">${esc(MN.err)}</p>`;return}
 if(!MN.loaded){$("mn_b").innerHTML='<p class="empty">Chargement…</p>';return}
 $("mn_b").innerHTML=MN.vue==="ech"?mnVEch():MN.vue==="man"?mnVMan():MN.vue==="ctl"?mnVCtl():mnVPar()}
const mnSite=m=>!MN.site||m.site_id==MN.site;
const mnMtxt=m=>`${esc(mnDd(mnD(m)))}${m.heure?" "+esc(m.heure.slice(0,5)):""} – ${esc(m.libelle)}<br><span class="meta">${esc(siteN(m.site_id))}</span>`;

// ----- échéances -----
function mnVEch(){const lim=new Date(Date.now()+60*864e5),old=new Date(Date.now()-30*864e5);
 let E=mnEchs().filter(p=>mnSite(p.m));if(!MN.all)E=E.filter(p=>p.sort<lim&&(p.sort>old||(p.st!=="fait"&&p.st!=="venir")));
 E.sort((a,b)=>a.sort-b.sort);
 return `<p class="meta" style="margin:0 0 8px">Les dates sont calculées d'après le CCTP (jours ouvrés à la Mosson, jours calendaires à Yves-du-Manoir) ; ce sont des cibles : un contrôle peut être fait à tout moment (par exemple à H-2).</p>
 <label class="ck" style="margin:0 0 8px"><input type="checkbox" id="mn_all"${MN.all?" checked":""}> Afficher toutes les échéances</label>
 <div class="table"><table><thead><tr><th>Manifestation</th><th>Phase</th><th>Prestation</th><th>Contrôle prévu</th><th>État</th><th></th></tr></thead><tbody>${E.map(p=>{const [l,c]=MNSTL[p.st];
  return `<tr><td>${mnMtxt(p.m)}</td><td>${esc(MNPH[p.c])}<br><span class="meta">${esc(MNT[p.m.type])}</span></td><td class="nw">${mnDt(p.debut)}<br>→ ${mnDt(p.fin)}</td><td class="nw">${p.ctrl?mnDt(p.ctrl):"à confirmer"}${p.approx?`<br><label class="mn-w" style="display:inline-flex;gap:4px;align-items:center">Heure du match <input type="time" class="mn-ti" data-mh="${p.m.id}" aria-label="Heure du coup d'envoi"></label>`:""}</td><td><span class="mn-chip ${c}">${l}</span></td><td class="nw"><button type="button" class="${p.st==="fait"?"sec":""}" data-ctl="${p.m.id}|${p.c}">${p.st==="fait"?"Voir":p.ctl?"Reprendre":"Contrôler"}</button></td></tr>`}).join("")||`<tr><td colspan="6" class="empty">Aucune échéance dans cette période. Ajoutez ou importez des manifestations dans l'onglet « Manifestations ».</td></tr>`}</tbody></table></div>`}

// ----- manifestations -----
function mnVMan(){const L=MN.man.filter(mnSite).slice().sort((a,b)=>a.date_match.localeCompare(b.date_match));const now=mnYmd(new Date());
 return `<div class="row" style="margin:0 0 8px"><button type="button" id="mn_new" style="flex:0 0 auto">Ajouter une manifestation</button><button type="button" class="sec" id="mn_imp" style="flex:0 0 auto">Importer un calendrier (Excel / CSV)</button><input type="file" id="mn_file" accept=".xlsx,.csv,.txt" class="hide"><button type="button" class="sec" id="mn_sync" style="flex:0 0 auto">Mettre à jour depuis les calendriers en ligne</button><a class="lnk" id="mn_html" style="align-self:center">ou depuis des pages enregistrées</a><input type="file" id="mn_htmlf" accept=".html,.htm" multiple class="hide"></div>
 <p class="meta" style="margin:0 0 8px">Nombre de manifestations : ${L.length}. Colonnes attendues à l'import : Site, Date, Journée, Adversaire, Compétition, Coup d'envoi.</p>
 <div class="table"><table><thead><tr><th>Date</th><th>Heure</th><th>Site</th><th>Libellé</th><th>N° bon de commande</th><th>Type</th><th>Statut</th><th></th></tr></thead><tbody>${L.map(m=>`<tr class="${m.date_match<now?"arc":""}"><td class="nw">${esc(mnDd(mnD(m)))}</td><td>${m.heure?esc(m.heure.slice(0,5)):`<input type="time" class="mn-ti" data-mh="${m.id}" aria-label="Heure du coup d'envoi" title="Heure à saisir">`}</td><td>${esc(siteN(m.site_id))}</td><td>${esc(m.libelle)}${m.competition?`<br><span class="meta">${esc(m.competition)}</span>`:""}</td><td class="ac"><input class="mn-bc" data-mb="${m.id}" value="${esc(m.bon_commande||"")}" maxlength="60" placeholder="N° BC" aria-label="Numéro de bon de commande"></td><td>${esc(MNT[m.type])}</td><td>${m.statut==="prevue"?"Prévue":m.statut==="annulee"?"Annulée":"Reportée"}</td><td class="nw"><a class="lnk" data-me="${m.id}">modifier</a></td></tr>`).join("")||'<tr><td colspan="8" class="empty">Aucune manifestation.</td></tr>'}</tbody></table></div>`}
function mnEditMan(id){const m=id?MN.man.find(x=>x.id==id):null;$("mm_t").textContent=m?"Modifier la manifestation":"Nouvelle manifestation";
 $("mm_s").innerHTML=sOpts();$("mm_s").value=m?m.site_id:(MN.site||(sites[0]||{}).id);$("mm_s").onchange();
 $("mm_d").value=m?m.date_match:"";$("mm_h").value=m&&m.heure?m.heure.slice(0,5):"";$("mm_l").value=m?m.libelle:"";$("mm_c").value=m&&m.competition||"";$("mm_j").value=m&&m.journee||"";$("mm_b").value=m&&m.bon_commande||"";
 if(m)$("mm_y").value=m.type;$("mm_e").value=m?m.statut:"prevue";$("mm_n").value=m&&m.notes||"";$("mm_m").textContent="";$("mm_ok").dataset.id=m?m.id:"";$("mm_del").classList.toggle("hide",!m);$("dMm").showModal()}
async function mnSaveMan(){const id=$("mm_ok").dataset.id,o={site_id:+$("mm_s").value,date_match:$("mm_d").value,heure:$("mm_h").value||null,libelle:$("mm_l").value.trim(),competition:$("mm_c").value.trim()||null,journee:$("mm_j").value?+$("mm_j").value:null,bon_commande:$("mm_b").value.trim()||null,type:$("mm_y").value,statut:$("mm_e").value,notes:$("mm_n").value.trim()||null};
 if(!o.date_match||!o.libelle){$("mm_m").textContent="Indiquez au minimum la date et le libellé.";return}
 const r=id?await sb.from("mn_manifestations").update(o).eq("id",id):await sb.from("mn_manifestations").insert(o);
 if(r.error){$("mm_m").textContent=/duplicate|unique/i.test(r.error.message)?"Cette manifestation existe déjà (même site, même date et même libellé).":errMsg(r.error);return}
 $("dMm").close();await mnLoad()}
async function mnDelMan(){const id=$("mm_ok").dataset.id;if(!id||!confirm("Supprimer cette manifestation et ses contrôles en brouillon ?"))return;
 const r=await sb.from("mn_manifestations").delete().eq("id",id);if(r.error){$("mm_m").textContent=/terminé/i.test(r.error.message)?"Impossible : un contrôle terminé est rattaché à cette manifestation.":errMsg(r.error);return}$("dMm").close();await mnLoad()}

// ----- import xlsx / csv -----
async function mnZip(buf){const dv=new DataView(buf),u=new Uint8Array(buf);let e=u.length-22;while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error("Fichier Excel illisible");
 const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const out={};
 for(let i=0;i<n;i++){if(dv.getUint32(p,true)!==0x02014b50)break;const meth=dv.getUint16(p+10,true),csz=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),el=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lo=dv.getUint32(p+42,true),name=new TextDecoder().decode(u.subarray(p+46,p+46+nl)),ln=dv.getUint16(lo+26,true),le=dv.getUint16(lo+28,true),ds=lo+30+ln+le;out[name]={meth,data:u.subarray(ds,ds+csz)};p+=46+nl+el+cl}
 return out}
async function mnInfl(z){if(z.meth===0)return z.data;if(typeof DecompressionStream==="undefined")throw new Error("Ce navigateur ne sait pas lire les fichiers Excel : enregistrez le tableau en CSV.");
 return new Uint8Array(await new Response(new Blob([z.data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer())}
async function mnXlsx(buf){const z=await mnZip(buf),txt=async n=>z[n]?new TextDecoder().decode(await mnInfl(z[n])):"",P=s=>new DOMParser().parseFromString(s,"application/xml");
 const ss=[];const sx=await txt("xl/sharedStrings.xml");if(sx)P(sx).querySelectorAll("si").forEach(si=>ss.push([...si.querySelectorAll("t")].map(t=>t.textContent).join("")));
 const sn=Object.keys(z).filter(k=>/^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a,b)=>parseInt(a.match(/\d+/))-parseInt(b.match(/\d+/)))[0];if(!sn)throw new Error("Aucune feuille trouvée dans ce fichier");
 const rows=[];P(await txt(sn)).querySelectorAll("sheetData row").forEach(r=>{const row=[];r.querySelectorAll("c").forEach(c=>{const ref=c.getAttribute("r")||"",col=ref.replace(/\d+/g,"").split("").reduce((a,ch)=>a*26+ch.charCodeAt(0)-64,0)-1,t=c.getAttribute("t"),v=c.querySelector("v");
  let val=null;if(t==="s"&&v)val=ss[+v.textContent];else if(t==="inlineStr")val=[...c.querySelectorAll("t")].map(x=>x.textContent).join("");else if(v)val=t==="str"||t==="b"||t==="e"?v.textContent:+v.textContent;row[col]=val});rows.push(row)});
 return rows}
function mnCsv(s){const sep=(s.split("\n")[0].match(/;/g)||[]).length>=(s.split("\n")[0].match(/,/g)||[]).length?";":",",rows=[];let row=[],f="",q=false;
 for(let i=0;i<s.length;i++){const c=s[i];if(q){if(c==='"'){if(s[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===sep){row.push(f);f=""}else if(c==="\n"||c==="\r"){if(c==="\r"&&s[i+1]==="\n")i++;row.push(f);rows.push(row);row=[];f=""}else f+=c}
 if(f!==""||row.length){row.push(f);rows.push(row)}return rows}
const mnDate=v=>{if(typeof v==="number"&&v>20000){const d=new Date(Date.UTC(1899,11,30)+Math.round(v)*864e5);return`${d.getUTCFullYear()}-${mnP2(d.getUTCMonth()+1)}-${mnP2(d.getUTCDate())}`}
 const s=String(v||"").trim();let m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return`${m[1]}-${m[2]}-${m[3]}`;m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/);if(m)return`${m[3].length==2?"20"+m[3]:m[3]}-${mnP2(m[2])}-${mnP2(m[1])}`;return null};
const mnHeure=v=>{if(typeof v==="number"&&v>0&&v<1){const mi=Math.round(v*1440);return`${mnP2(Math.floor(mi/60))}:${mnP2(mi%60)}`}const m=String(v||"").match(/(\d{1,2})\s*[h:]\s*(\d{2})?/i);return m?`${mnP2(m[1])}:${mnP2(m[2]||"00")}`:null};
let MNI=[],MNS=[],mnMode="imp";
async function mnImportFile(f){mnMode="imp";document.querySelector("#dMi h2").textContent="Import du calendrier";const m=$("mi_m");m.textContent="";$("mi_b").innerHTML="Lecture du fichier…";$("dMi").showModal();
 try{const rows=/\.xlsx$/i.test(f.name)?await mnXlsx(await f.arrayBuffer()):mnCsv(new TextDecoder("utf-8").decode(await f.arrayBuffer()));
  const hi=rows.findIndex(r=>r&&r.some(c=>mnNorm(c)==="date")&&r.some(c=>mnNorm(c)==="site")),H=(rows[hi]||[]).map(mnNorm);if(hi<0)throw new Error("En-têtes introuvables : le tableau doit contenir au moins les colonnes « Site » et « Date ».");
  const ix=k=>H.findIndex(h=>h.startsWith(k)),iS=ix("site"),iD=ix("date"),iJ=ix("journee"),iA=ix("adversaire")>=0?ix("adversaire"):ix("libelle"),iC=ix("competition"),iH=H.findIndex(h=>h.includes("envoi")||h.startsWith("heure"));
  MNI=[];rows.slice(hi+1).forEach(r=>{if(!r)return;const date=mnDate(r[iD]),sc=mnNorm(r[iS]);if(!date||!sc)return;
   const st=sites.find(s=>{const n=mnNorm(s.nom);return n===sc||(sc.includes("mosson")&&n.includes("mosson"))||(sc.includes("manoir")&&n.includes("manoir"))||n.includes(sc)}),lib=String(r[iA]||"").trim()||"Match";
   const o={site_id:st?st.id:null,site_txt:String(r[iS]).trim(),date_match:date,heure:iH>=0?mnHeure(r[iH]):null,libelle:lib,competition:iC>=0&&r[iC]?String(r[iC]).trim():null,journee:iJ>=0&&+r[iJ]?+r[iJ]:null,statut:"prevue"};
   o.type=st?mnTypesSite(st.id)[0]:"inter";o.dup=!!st&&MN.man.some(x=>x.site_id==st.id&&x.date_match===date);o.on=!!st&&!o.dup;MNI.push(o)});
  if(!MNI.length)throw new Error("Aucune ligne exploitable dans ce fichier.");mnImpRender()}
 catch(e){$("mi_b").innerHTML="";m.textContent=e.message||String(e)}}
function mnImpRender(){$("mi_b").innerHTML=`<p class="meta">${MNI.length} ligne(s) lue(s). Les manifestations déjà présentes (même site, même date) sont décochées. Vérifiez le type : « intermédiaire » et « normal » sont proposés par défaut.</p><div class="table"><table><thead><tr><th></th><th>Site</th><th>Date</th><th>Heure</th><th>Libellé</th><th>Type</th></tr></thead><tbody>${MNI.map((o,i)=>`<tr class="${o.dup?"arc":""}"><td><input type="checkbox" data-ii="${i}" data-k="on"${o.on?" checked":""} aria-label="Importer"></td><td>${o.site_id?esc(siteN(o.site_id)):`<select data-ii="${i}" data-k="site_id"><option value="">— ${esc(o.site_txt)} ? —</option>${sOpts()}</select>`}</td><td class="nw">${esc(o.date_match.split("-").reverse().join("/"))}</td><td>${o.heure?esc(o.heure):'<span class="mn-w">à saisir</span>'}</td><td>${esc(o.libelle)}${o.dup?' <span class="meta">(déjà présent)</span>':""}</td><td><select data-ii="${i}" data-k="type">${O((o.site_id?mnTypesSite(o.site_id):Object.keys(MNT)).map(t=>[t,MNT[t]]),o.type)}</select></td></tr>`).join("")}</tbody></table></div>`}
async function mnImportGo(){if(mnMode==="sync")return mnSyncGo();const L=MNI.filter(o=>o.on&&o.site_id);if(!L.length){$("mi_m").textContent="Aucune ligne sélectionnée (site à préciser ?).";return}
 const rows=L.map(o=>({site_id:o.site_id,date_match:o.date_match,heure:o.heure,libelle:o.libelle,competition:o.competition,journee:o.journee,type:o.type,statut:"prevue"}));
 const r=await sb.from("mn_manifestations").upsert(rows,{onConflict:"site_id,date_match,libelle",ignoreDuplicates:true});if(r.error){$("mi_m").textContent=errMsg(r.error);return}
 $("dMi").close();await mnLoad();MN.vue="man";renderMn()}

// ----- mise à jour depuis les calendriers en ligne (calendrier_auto.json, tenu à jour par une tâche GitHub) -----
const MNS_CLUB={mhr:"manoir",mhsc:"mosson"},MNS_STOP=new Set(["stade","aviron","club","olympique","union","section","football","rugby","saint","real","atletico","sporting"]);
const mnWords=s=>mnNorm(s).replace(/[^a-z0-9 ]/g," ").split(/\s+/).filter(w=>w.length>=3&&!MNS_STOP.has(w));
function mnSameTeam(a,b){const A=mnWords(a),B=mnWords(b);return A.some(x=>B.some(y=>x===y||(x.length>=5&&y.length>=5&&x.slice(0,5)===y.slice(0,5))))}
const mnDays=(a,b)=>Math.abs(Math.round((new Date(a+"T12:00")-new Date(b+"T12:00"))/864e5));
async function mnSync(files){mnMode="sync";document.querySelector("#dMi h2").textContent="Mise à jour du calendrier";$("mi_m").textContent="";$("mi_b").innerHTML="Lecture du calendrier en ligne…";$("dMi").showModal();
 try{let src,info="";
  if(files){const L=[];for(const f of files){const h=await f.text(),c=calDevine(h);if(!c)throw new Error("« "+f.name+" » n'est pas une page de calendrier reconnue (MHR ou MHSC).");L.push(...calParse(h,c).filter(m=>m.domicile&&!/amical/i.test(m.competition)))}
   src={matchs:L.map(m=>({club:m.club,date:m.date,heure:m.heure,adversaire:m.adversaire,competition:m.competition,journee:m.journee,approx:m.approx})),sources:{}};info="Pages enregistrées lues."}
  else{const r=await fetch("calendrier_auto.json?t="+Date.now(),{cache:"no-store"});if(!r.ok)throw new Error("Calendrier en ligne indisponible (fichier calendrier_auto.json introuvable).");src=await r.json()}
  const today=mnYmd(new Date()),sites_={};for(const c of ["mhr","mhsc"])sites_[c]=sites.find(s=>mnNorm(s.nom).includes(MNS_CLUB[c]));
  MNS=[];const vus=new Set();
  src.matchs.filter(m=>m.date>=today).forEach(m=>{const st=sites_[m.club];if(!st)return;
   const ex=MN.man.find(x=>x.site_id==st.id&&x.statut!=="annulee"&&!vus.has(x.id)&&(x.date_match===m.date||(mnDays(x.date_match,m.date)<=10&&mnSameTeam(x.libelle,m.adversaire))));
   const o={site_id:st.id,club:m.club,date_match:m.date,heure:m.heure||null,libelle:m.adversaire,competition:m.competition||null,journee:m.journee||null,approx:!!m.approx,type:mnTypesSite(st.id)[0]};
   if(ex){vus.add(ex.id);o.ex=ex;const exH=ex.heure?ex.heure.slice(0,5):null;
    const dChg=ex.date_match!==m.date,hChg=!!m.heure&&m.heure!==exH;
    if(m.approx&&ex.date_match!==m.date){o.kind="same"}else if(dChg||hChg){o.kind="chg";o.dChg=dChg;o.hChg=hChg;o.ctl=MN.cl.some(c=>c.manifestation_id===ex.id);o.on=!o.ctl}else o.kind="same"}
   else{o.kind="new";o.on=!m.approx}
   MNS.push(o)});
  const manquants=MN.man.filter(x=>x.date_match>=today&&x.statut==="prevue"&&!vus.has(x.id)&&MN.man&&src.matchs.some(m=>sites_[m.club]&&sites_[m.club].id==x.site_id));
  MNS.manquants=manquants;MNS.src=src;MNS.info=info;mnSyncRender()}
 catch(e){$("mi_b").innerHTML="";$("mi_m").textContent=e.message||String(e)}}
function mnSyncRender(){const N=MNS.filter(o=>o.kind==="new"),C=MNS.filter(o=>o.kind==="chg"),S=MNS.filter(o=>o.kind==="same").length,src=MNS.src||{},srcs=src.sources||{};
 const etat=["mhr","mhsc"].map(c=>{const s=srcs[c];return s?`${c==="mhr"?"MHR":"MHSC"} : ${s.ok?"à jour":'<span class="mn-w">échec de la dernière lecture, données anciennes</span>'}${s.maj?" ("+new Date(s.maj).toLocaleDateString("fr-FR")+")":""}`:""}).filter(Boolean).join(" · ");
 const row=o=>`<tr><td><input type="checkbox" data-sy="${MNS.indexOf(o)}"${o.on?" checked":""} aria-label="Appliquer"></td><td>${esc(siteN(o.site_id))}</td><td class="nw">${o.kind==="chg"&&o.dChg?`<s class="meta">${esc(o.ex.date_match.split("-").reverse().join("/"))}</s> `:""}${esc(o.date_match.split("-").reverse().join("/"))}${o.approx?' <span class="mn-w">date indicative (week-end)</span>':""}</td><td class="nw">${o.kind==="chg"&&o.hChg&&o.ex.heure?`<s class="meta">${esc(o.ex.heure.slice(0,5))}</s> `:""}${o.heure?esc(o.heure):'<span class="mn-w">à saisir</span>'}</td><td>${esc(o.libelle)}<br><span class="meta">${esc(o.competition||"")}${o.journee?" · J"+o.journee:""}</span>${o.ctl?'<br><span class="mn-w">un contrôle existe déjà : vérifier avant de modifier</span>':""}</td></tr>`;
 const T=(L)=>`<div class="table"><table><thead><tr><th></th><th>Site</th><th>Date</th><th>Heure</th><th>Match</th></tr></thead><tbody>${L.map(row).join("")}</tbody></table></div>`;
 $("mi_b").innerHTML=`<p class="meta">${etat}${MNS.info?" "+MNS.info:""} Seuls les matchs à domicile à venir sont pris en compte (hors matchs amicaux). ${S} match(s) déjà à jour.</p>
  <h3>Modifications de date ou d'heure (${C.length})</h3>${C.length?T(C):'<p class="meta">Aucune.</p>'}
  <h3>Nouveaux matchs (${N.length})</h3>${N.length?T(N)+`<p class="meta">Type par défaut : ${esc(MNT[mnTypesSite(N[0].site_id)[0]])} (modifiable ensuite). Les matchs à date « indicative » sont décochés : leur date n'est pas encore fixée par la ligue.</p>`:'<p class="meta">Aucun.</p>'}
  ${MNS.manquants&&MNS.manquants.length?`<h3>Présents ici mais absents du calendrier en ligne (${MNS.manquants.length})</h3><p class="meta">Match reporté, annulé ou nom différent : à vérifier à la main, rien n'est modifié.</p><ul class="meta">${MNS.manquants.map(x=>`<li>${esc(mnDd(mnD(x)))} – ${esc(siteN(x.site_id))} – ${esc(x.libelle)}</li>`).join("")}</ul>`:""}`}
document.addEventListener("change",e=>{const t=e.target;if(t.dataset&&t.dataset.sy!==undefined){const o=MNS[+t.dataset.sy];if(o)o.on=t.checked}});
async function mnSyncGo(){const L=MNS.filter(o=>o.on&&o.kind!=="same");if(!L.length){$("mi_m").textContent="Aucune ligne sélectionnée.";return}
 for(const o of L.filter(o=>o.kind==="chg")){const p={date_match:o.date_match};if(o.heure)p.heure=o.heure;const r=await sb.from("mn_manifestations").update(p).eq("id",o.ex.id);if(r.error){$("mi_m").textContent=errMsg(r.error);return}}
 const nw=L.filter(o=>o.kind==="new").map(o=>({site_id:o.site_id,date_match:o.date_match,heure:o.heure,libelle:o.libelle,competition:o.competition,journee:o.journee,type:o.type,statut:"prevue"}));
 if(nw.length){const r=await sb.from("mn_manifestations").upsert(nw,{onConflict:"site_id,date_match,libelle",ignoreDuplicates:true});if(r.error){$("mi_m").textContent=errMsg(r.error);return}}
 $("dMi").close();await mnLoad();MN.vue="man";renderMn()}

// ----- contrôles terminés / en cours -----
function mnVCtl(){const L=MN.cl.map(c=>({c,m:MN.man.find(x=>x.id==c.manifestation_id)})).filter(x=>x.m&&mnSite(x.m));
 return `<div class="table"><table><thead><tr><th>Manifestation</th><th>Phase</th><th>Contrôle</th><th>Décision</th><th>Non-conformités</th><th>Pénalités</th><th>Réfaction</th><th></th></tr></thead><tbody>${L.map(({c,m})=>`<tr><td>${mnMtxt(m)}</td><td>${esc(MNPH[c.phase])}</td><td class="nw">${mnDt(new Date(c.controle_at))}<br><span class="meta">${esc(c.controleur_nom||"")}</span></td><td>${c.statut==="termine"?esc(MNDEC[c.decision]||"—")+(c.mise_en_demeure?'<br><span class="mn-chip rd">Mise en demeure</span>':""):'<span class="mn-chip bl">Brouillon</span>'}</td><td>${c.statut==="termine"?c.nb_nc||0:"—"}</td><td class="nw">${c.statut==="termine"?mnEur(c.penalites_eur):"—"}</td><td class="nw">${c.statut==="termine"?mnEur(c.refaction_totale_eur):"—"}</td><td class="nw"><button type="button" class="sec" data-ctl="${m.id}|${c.phase}">${c.statut==="termine"?"Voir":"Reprendre"}</button></td></tr>`).join("")||'<tr><td colspan="8" class="empty">Aucun contrôle pour le moment.</td></tr>'}</tbody></table></div>`}

// ----- paramètres -----
function mnVPar(){return `<h3>Contrats</h3><p class="meta">Marché M0D0037DS du 31/12/2021. Le titulaire est choisi dans l'annuaire des entreprises (Paramètres › Annuaire des entreprises) ; renseignez-y son adresse et son e-mail pour les courriers. Le n° de bon de commande se saisit pour chaque manifestation (onglet Manifestations).</p>
 ${MN.ctr.map(c=>{const e=MN.ent.find(x=>x.id==c.entreprise_id);return `<div class="mn-card" data-ct="${c.id}"><b>Lot ${esc(c.lot)} – ${esc(c.intitule||"")}</b><div class="row" style="margin-top:8px"><div><label>Site</label><select data-f="site_id"><option value="">—</option>${sOpts().replace(`value="${c.site_id}"`,`value="${c.site_id}" selected`)}</select></div>
  <div><label>Titulaire (annuaire)</label><select data-f="entreprise_id"><option value="">— non renseigné —</option>${O(MN.ent.map(x=>[x.id,x.entreprise]),c.entreprise_id)}</select></div></div>
  ${e?`<p class="meta" style="margin:6px 0 0">${esc(e.contact||"")} ${e.email?"· "+esc(e.email):'· <span class="mn-w">e-mail manquant</span>'} ${e.adresse?"· "+esc(e.adresse):'· <span class="mn-w">adresse manquante</span>'}</p>`:'<p class="meta" style="margin:6px 0 0"><span class="mn-w">Aucun titulaire choisi.</span></p>'}</div>`}).join("")}
 <h3>Pénalités du CCAP (art. 12.1)</h3><div class="table"><table><thead><tr><th>Motif</th><th>Montant (€)</th><th>Unité</th></tr></thead><tbody>${MN.pen.map(p=>`<tr data-pc="${esc(p.code)}"><td>${esc(p.libelle)}</td><td><input type="number" step="0.01" min="0" data-f="montant" value="${p.montant==null?"":p.montant}" style="max-width:120px" placeholder="libre"></td><td>${esc(p.unite)}</td></tr>`).join("")}</tbody></table></div>
 <h3>Checklists</h3><p class="meta">Issues des CCTP : ${[["2","Lot 2 Mosson"],["3","Lot 3 Yves-du-Manoir"]].map(([l,n])=>`${n} : ${MN.mod.filter(x=>x.lot===l).length} lignes`).join(" · ")}. La modification des checklists dans l'application sera proposée dans une prochaine version.</p><p class="msg" id="mn_pm"></p>`}
async function mnChange(e){const t=e.target;
 if(t.dataset&&t.dataset.mh!==undefined){if(!t.value)return;const r=await sb.from("mn_manifestations").update({heure:t.value}).eq("id",t.dataset.mh);if(r.error){alert(errMsg(r.error));return}await mnLoad();return}
 if(t.dataset&&t.dataset.mb!==undefined){const v=t.value.trim()||null,r=await sb.from("mn_manifestations").update({bon_commande:v}).eq("id",t.dataset.mb);if(r.error){alert(errMsg(r.error));return}const m=MN.man.find(x=>x.id==t.dataset.mb);if(m)m.bon_commande=v;return}
 if(t.id==="mn_all"){MN.all=t.checked;renderMn();return}
 const ct=t.closest("[data-ct]");if(ct&&t.dataset.f){const v=t.value===""?null:(t.dataset.f==="bon_commande"?t.value.trim():+t.value);const r=await sb.from("mn_contrats").update({[t.dataset.f]:v}).eq("id",ct.dataset.ct);if(r.error){alert(errMsg(r.error));return}await mnLoad();return}
 const pc=t.closest("[data-pc]");if(pc&&t.dataset.f==="montant"){const r=await sb.from("mn_penalites").update({montant:t.value===""?null:+t.value}).eq("code",pc.dataset.pc);if(r.error)alert(errMsg(r.error));else{const p=MN.pen.find(x=>x.code===pc.dataset.pc);if(p)p.montant=t.value===""?null:+t.value}return}
 if(t.id==="mn_file"&&t.files[0]){const f=t.files[0];t.value="";mnImportFile(f);return}
 if(t.id==="mn_htmlf"&&t.files.length){const fs=[...t.files];t.value="";mnSync(fs);return}}
document.addEventListener("change",e=>{const t=e.target;if(!t.dataset||t.dataset.ii===undefined)return;const o=MNI[+t.dataset.ii];if(!o)return;
 if(t.dataset.k==="on")o.on=t.checked;else if(t.dataset.k==="site_id"){o.site_id=+t.value||null;if(o.site_id){o.type=mnTypesSite(o.site_id)[0];o.dup=MN.man.some(x=>x.site_id==o.site_id&&x.date_match===o.date_match);o.on=!o.dup}mnImpRender()}else if(t.dataset.k==="type")o.type=t.value});
function mnClick(e){const a=e.target.closest("[data-ctl],[data-me],#mn_new,#mn_imp,#mn_sync,#mn_html");if(!a)return;
 if(a.id==="mn_new")return mnEditMan(0);if(a.id==="mn_imp")return $("mn_file").click();if(a.id==="mn_sync")return mnSync();if(a.id==="mn_html")return $("mn_htmlf").click();if(a.dataset.me)return mnEditMan(a.dataset.me);
 const [mid,ph]=a.dataset.ctl.split("|");mnOpen(+mid,ph)}

// ---------- contrôle sur le terrain ----------
let MC=null;const MNU={};
const mnPh=()=>MC.ph;
async function mnOpen(mid,ph){const m=MN.man.find(x=>x.id==mid);if(!m)return;let c=mnCtl(m,ph);
 if(!c){const lbl={avj1:"J-1",avh6:"H-6",apr:"Après match",rep:"H-6"}[ph];
  const r=await sb.from("mn_controles").insert({manifestation_id:mid,phase:ph,moment:lbl,controleur_nom:nm()}).select().single();if(r.error){alert("Création du contrôle impossible : "+errMsg(r.error));return}c=r.data;
  const lines=MN.mod.filter(x=>x.actif&&x.lot===MNLOT(m.type)&&x.phase===ph&&x.types.includes(m.type)).map((x,i)=>({controle_id:c.id,zone:x.zone,libelle:x.libelle,ordre:i}));
  if(lines.length){const q=await sb.from("mn_resultats").insert(lines);if(q.error){await sb.from("mn_controles").delete().eq("id",c.id);alert("Création de la checklist impossible : "+errMsg(q.error));return}}
  MN.cl.unshift(c)}
 const [rs,ps]=await Promise.all([sb.from("mn_resultats").select("*").eq("controle_id",c.id).order("ordre").order("id"),sb.from("mn_photos").select("*").eq("controle_id",c.id).order("created_at")]);
 if(rs.error||ps.error){alert(errMsg(rs.error||ps.error));return}
 MC={c,m,res:rs.data||[],ph:ps.data||[],ro:c.statut==="termine",pads:{}};await mnPhUrls(MC.ph);mnCtlRender();$("dMc").showModal()}
async function mnPhUrls(l){const need=l.filter(p=>!MNU[p.chemin]);if(!need.length)return;const r=await sb.storage.from("menage").createSignedUrls(need.map(p=>p.chemin),3600);(r.data||[]).forEach(x=>{if(x.signedUrl)MNU[x.path]=x.signedUrl})}
const mnPen=code=>MN.pen.find(p=>p.code===code);
function mnLine(r){const ro=MC.ro,nc=r.resultat==="non_conforme",ph=MC.ph.filter(p=>p.resultat_id===r.id),dis=ro?" disabled":"";
 return `<div class="mnl ${r.resultat||""}" data-r="${r.id}"><div class="mnl-t">${esc(r.libelle)}${r.libre?' <span class="meta">(ajout)</span>':""}</div>
 <div class="mnl-b">${[["conforme","✓ Conforme"],["non_conforme","✗ Non conforme"],["sans_objet","Sans objet"]].map(([v,l])=>`<button type="button" data-v="${v}" class="${r.resultat===v?"on":""}"${dis}>${l}</button>`).join("")}${ro?"":`<label class="mn-cam" title="Ajouter des photos" aria-label="Ajouter des photos">📷<input type="file" accept="image/*" multiple data-pf="${r.id}"></label>`}</div>
 ${ph.length?`<div class="mnph">${ph.map(p=>`<button type="button" data-ph="${p.id}" aria-label="Agrandir la photo"><img src="${esc(MNU[p.chemin]||"")}" alt="Photo"></button>`).join("")}</div>`:""}
 ${nc||r.commentaire?`<div class="mnl-x"><textarea data-rf="commentaire" rows="2" placeholder="Constat (obligatoire si non conforme)"${dis}>${esc(r.commentaire||"")}</textarea>${nc?`<div class="row" style="margin-top:6px;align-items:end"><div style="flex:2 1 220px"><label>Pénalité (CCAP)</label><select data-rf="penalite_code"${dis}><option value="">Aucune</option>${MN.pen.map(p=>`<option value="${esc(p.code)}"${p.code===r.penalite_code?" selected":""}>${esc(p.libelle.length>70?p.libelle.slice(0,68)+"…":p.libelle)}${p.montant!=null?" – "+p.montant+" €":""}</option>`).join("")}</select></div><div style="flex:0 1 80px"><label>Quantité</label><input type="number" min="0" step="1" data-rf="penalite_qte" value="${r.penalite_qte??""}"${dis}></div><div style="flex:0 1 110px"><label>Pénalité (€)</label><input type="number" min="0" step="0.01" data-rf="penalite_eur" value="${r.penalite_eur??""}"${dis}></div><div style="flex:0 1 110px"><label>Réfaction (€)</label><input type="number" min="0" step="0.01" data-rf="refaction_eur" value="${r.refaction_eur??""}"${dis}></div></div>`:""}</div>`:""}</div>`}
function mnZones(){const z=[];MC.res.forEach(r=>{let g=z.find(x=>x.n===r.zone);if(!g)z.push(g={n:r.zone,l:[]});g.l.push(r)});return z}
function mnTot(){const R=MC.res,nc=R.filter(r=>r.resultat==="non_conforme"),pen=nc.reduce((s,r)=>s+(+r.penalite_eur||0),0),ref=nc.reduce((s,r)=>s+(+r.refaction_eur||0),0)+(+MC.c.refaction_eur||0);return{nc:nc.length,rep:R.filter(r=>r.resultat).length,tot:R.length,pen,ref}}
function mnCtlRender(){const {c,m}=MC,ro=MC.ro,ct=MN.ctr.find(x=>x.lot===MNLOT(m.type)),en=ct&&MN.ent.find(x=>x.id==ct.entreprise_id),dis=ro?" disabled":"";
 const T=mnTot(),sg=(k)=>ro&&c[k]?`<img class="mn-sig" src="${c[k]}" alt="Signature">`:ro?'<p class="meta">—</p>':`<canvas class="mn-pad" id="pad_${k}"></canvas><button type="button" class="sec" data-pc="${k}">Effacer</button>`;
 $("mc_b").innerHTML=`<h2 style="margin:0;padding-right:38px">Contrôle – ${esc(MNPH[c.phase])}</h2><p class="meta" style="margin:2px 0 8px">${esc(m.libelle)} · ${esc(mnDd(mnD(m)))}${m.heure?" "+esc(m.heure.slice(0,5)):""} · ${esc(siteN(m.site_id))} · ${esc(MNT[m.type])}<br>Titulaire : ${en?esc(en.entreprise):'<span class="mn-w">non renseigné (Paramètres)</span>'}${m.bon_commande?" · BC "+esc(m.bon_commande):' · <span class="mn-w">n° de bon de commande à renseigner</span>'} · Marché M0D0037DS</p>
 ${ro?`<p class="msg ok">Contrôle terminé le ${esc(new Date(c.termine_at).toLocaleString("fr-FR"))} : verrouillé (valeur contractuelle).</p>`:""}
 <fieldset${dis} style="border:0;padding:0;margin:0"><div class="row"><div><label for="mc_mo">Moment du contrôle</label><input id="mc_mo" list="mc_ml" data-cf="moment" value="${esc(c.moment||"")}"><datalist id="mc_ml"><option value="J-1"><option value="H-6"><option value="H-2"><option value="J+4"><option value="J+5"><option value="Après match"></datalist></div>
  <div><label for="mc_at">Date et heure du contrôle</label><input type="datetime-local" id="mc_at" data-cf="controle_at" value="${mnLoc(c.controle_at?new Date(c.controle_at):new Date())}"></div>
  <div><label for="mc_fin">Fin de prestation constatée</label><input type="datetime-local" id="mc_fin" data-cf="fin_constatee_at" value="${c.fin_constatee_at?mnLoc(new Date(c.fin_constatee_at)):""}"></div></div></fieldset>
 <div class="mn-sum" id="mc_sum"></div>
 <div id="mc_l">${mnZones().map((g,i)=>`<details class="mn-z" data-z="${i}" open><summary><b>${esc(g.n)}</b> <span class="mn-zc" data-zc="${i}"></span>${ro?"":` <button type="button" class="sec" data-allok="${i}">Tout conforme</button>`}</summary>${g.l.map(mnLine).join("")}</details>`).join("")||'<p class="empty">Aucune ligne de checklist pour ce type de manifestation.</p>'}</div>
 ${ro?"":`<div class="row" style="margin:8px 0"><input id="mc_az" placeholder="Zone (ajout libre)" style="flex:1 1 160px"><input id="mc_al" placeholder="Prestation à contrôler" style="flex:2 1 240px"><button type="button" class="sec" id="mc_add" style="flex:0 0 auto">Ajouter une ligne</button></div>`}
 <h3>Présence du prestataire</h3><fieldset${dis} style="border:0;padding:0;margin:0"><div class="row" style="align-items:end"><div><label for="mc_pn">Représentant présent (nom)</label><input id="mc_pn" data-cf="present_nom" value="${esc(c.present_nom||"")}" maxlength="80"${c.prestataire_absent?" disabled":""}></div><label class="ck" style="flex:0 0 auto;margin:0 0 8px"><input type="checkbox" id="mc_abs" data-cf="prestataire_absent"${c.prestataire_absent?" checked":""}> Prestataire absent (constat établi en son absence)</label></div></fieldset>
 <h3>Décision (CCTP art. 5)</h3><fieldset${dis} style="border:0;padding:0;margin:0"><div class="row" style="align-items:end"><div><label for="mc_dc">Décision</label><select id="mc_dc" data-cf="decision"><option value="">— choisir —</option>${O(Object.entries(MNDEC),c.decision)}</select></div>
  <label class="ck" style="flex:0 0 auto;margin:0 0 8px"><input type="checkbox" id="mc_md" data-cf="mise_en_demeure"${c.mise_en_demeure?" checked":""}> Mise en demeure</label><div><label for="mc_dl">Délai laissé pour reprise (jours)</label><input type="number" min="0" id="mc_dl" data-cf="delai_reprise_j" value="${c.delai_reprise_j??""}"></div><div><label for="mc_rf">Réfaction globale complémentaire (€)</label><input type="number" min="0" step="0.01" id="mc_rf" data-cf="refaction_eur" value="${c.refaction_eur??""}"></div></div>
  <label for="mc_cm">Observations générales</label><textarea id="mc_cm" rows="3" data-cf="commentaire">${esc(c.commentaire||"")}</textarea></fieldset>
 <h3>Signatures</h3><div class="row mn-sigs"><div><b>${esc(c.controleur_nom||nm())}</b> <span class="meta">(Métropole)</span>${sg("signature_controleur")}</div><div id="mc_sp"${c.prestataire_absent?' class="hide"':""}><b>${esc(c.present_nom||"Représentant du prestataire")}</b> <span class="meta">(titulaire)</span>${sg("signature_prestataire")}</div></div>
 ${ro&&window.mnDocsHtml?mnDocsHtml():""}
 <p class="msg" id="mc_msg"></p>
 <div class="row xfoot">${ro?"":`<button type="button" id="mc_fin_btn">Terminer et signer</button><button type="button" class="sec" id="mc_save">Enregistrer le brouillon</button>`}<button type="button" class="sec" data-close>Fermer</button></div>`;
 mnSum();mnZc();if(!ro)["signature_controleur","signature_prestataire"].forEach(k=>{const cv=$("pad_"+k);if(cv){MC.pads[k]=mnPad(cv);if(c[k])MC.pads[k].load(c[k])}})}
function mnSum(){const T=mnTot();$("mc_sum").innerHTML=`<span>Lignes contrôlées : <b>${T.rep}/${T.tot}</b></span><span>Non-conformités : <b>${T.nc}</b></span><span>Pénalités : <b>${mnEur(T.pen)}</b></span><span>Réfaction : <b>${mnEur(T.ref)}</b></span>`}
function mnZc(){mnZones().forEach((g,i)=>{const e=document.querySelector(`[data-zc="${i}"]`);if(e){const nc=g.l.filter(r=>r.resultat==="non_conforme").length;e.textContent=`${g.l.filter(r=>r.resultat).length}/${g.l.length}${nc?` · ${nc} NC`:""}`;e.className="mn-zc"+(nc?" nc":"")}})}
function mnPad(cv){cv.width=520;cv.height=180;const c=cv.getContext("2d");c.lineWidth=3;c.lineCap="round";c.lineJoin="round";c.strokeStyle="#102d69";let d=false,ink=false;
 const pos=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height]};
 cv.onpointerdown=e=>{d=true;try{cv.setPointerCapture(e.pointerId)}catch(_){}const[x,y]=pos(e);c.beginPath();c.moveTo(x,y);c.lineTo(x+.1,y+.1);c.stroke();ink=true;e.preventDefault()};
 cv.onpointermove=e=>{if(!d)return;const[x,y]=pos(e);c.lineTo(x,y);c.stroke();e.preventDefault()};cv.onpointerup=cv.onpointercancel=()=>{d=false};
 return{clear(){c.clearRect(0,0,cv.width,cv.height);ink=false},has:()=>ink,data:()=>cv.toDataURL("image/png"),load(u){const im=new Image();im.onload=()=>{c.drawImage(im,0,0,cv.width,cv.height);ink=true};im.src=u}}}
async function mnUpdRes(id,o){const r=MC.res.find(x=>x.id==id);if(!r)return;const q=await sb.from("mn_resultats").update(o).eq("id",id);if(q.error){$("mc_msg").textContent=errMsg(q.error);return false}Object.assign(r,o);return true}
function mnRepl(id){const el=document.querySelector(`.mnl[data-r="${id}"]`),r=MC.res.find(x=>x.id==id);if(el&&r){const tmp=document.createElement("div");tmp.innerHTML=mnLine(r);el.replaceWith(tmp.firstElementChild)}mnSum();mnZc()}
document.addEventListener("click",async e=>{const mc=e.target.closest("#dMc");if(!mc||!MC)return;
 const v=e.target.closest("[data-v]");if(v&&!MC.ro){const id=v.closest("[data-r]").dataset.r,r=MC.res.find(x=>x.id==id),nv=r.resultat===v.dataset.v?null:v.dataset.v;if(await mnUpdRes(id,{resultat:nv}))mnRepl(id);return}
 const ao=e.target.closest("[data-allok]");if(ao){const g=mnZones()[+ao.dataset.allok];e.preventDefault();for(const r of g.l)if(!r.resultat)await mnUpdRes(r.id,{resultat:"conforme"});mnCtlKeep();return}
 const ph=e.target.closest("[data-ph]");if(ph){mnPhOpen(+ph.dataset.ph);return}
 const pc=e.target.closest("[data-pc]");if(pc){MC.pads[pc.dataset.pc].clear();return}
 if(e.target.id==="mc_add"){const z=$("mc_az").value.trim()||"Ajouts",l=$("mc_al").value.trim();if(!l)return;const q=await sb.from("mn_resultats").insert({controle_id:MC.c.id,zone:z,libelle:l,ordre:MC.res.length+1000,libre:true}).select().single();if(q.error){$("mc_msg").textContent=errMsg(q.error);return}MC.res.push(q.data);mnCtlKeep();return}
 if(e.target.id==="mc_save"){await mnSaveDraft(true);return}
 if(e.target.id==="mc_fin_btn"){await mnFinish();return}});
function mnCtlKeep(){const s=$("dMc").scrollTop;mnCtlRender();$("dMc").scrollTop=s}
function mnCollect(){const c=MC.c,g=i=>$(i),o={moment:g("mc_mo").value.trim()||null,controle_at:g("mc_at").value?new Date(g("mc_at").value).toISOString():(c.controle_at||new Date().toISOString()),fin_constatee_at:g("mc_fin").value?new Date(g("mc_fin").value).toISOString():null,
  present_nom:g("mc_abs").checked?null:g("mc_pn").value.trim()||null,prestataire_absent:g("mc_abs").checked,decision:g("mc_dc").value||null,mise_en_demeure:g("mc_md").checked,delai_reprise_j:g("mc_dl").value===""?null:+g("mc_dl").value,refaction_eur:g("mc_rf").value===""?null:+g("mc_rf").value,commentaire:g("mc_cm").value.trim()||null};return o}
async function mnSaveDraft(msg){if(MC.ro)return true;const o=mnCollect();for(const k of ["signature_controleur","signature_prestataire"]){const p=MC.pads[k];if(p&&p.has())o[k]=p.data()}
 const q=await sb.from("mn_controles").update(o).eq("id",MC.c.id).select().single();if(q.error){$("mc_msg").textContent=errMsg(q.error);return false}Object.assign(MC.c,q.data);const i=MN.cl.findIndex(x=>x.id===MC.c.id);if(i>=0)MN.cl[i]=MC.c;if(msg)$("mc_msg").textContent="Brouillon enregistré.";mnSum();return true}
document.addEventListener("change",async e=>{const t=e.target;if(!MC||!t.closest||!t.closest("#dMc")||MC.ro)return;
 if(t.dataset.rf){const id=t.closest("[data-r]").dataset.r,f=t.dataset.rf,r=MC.res.find(x=>x.id==id);let v=t.value;
  if(["penalite_qte","penalite_eur","refaction_eur"].includes(f))v=v===""?null:+v;else if(f==="penalite_code")v=v||null;else v=v.trim()||null;
  const o={[f]:v};if(f==="penalite_code"||f==="penalite_qte"){const p=mnPen(f==="penalite_code"?v:r.penalite_code);const qte=f==="penalite_qte"?v:(r.penalite_qte==null?1:r.penalite_qte);if(f==="penalite_code"&&v){o.penalite_qte=r.penalite_qte==null?1:r.penalite_qte}
   if(p&&p.montant!=null)o.penalite_eur=Math.round(p.montant*(o.penalite_qte??qte??1)*100)/100;else if(f==="penalite_code"&&!v){o.penalite_eur=null;o.penalite_qte=null}}
  if(await mnUpdRes(id,o))mnRepl(id);return}
 if(t.dataset.pf){const id=+t.dataset.pf,fs=[...t.files];t.value="";await mnPhAdd(id,fs);return}
 if(t.dataset.cf){if(t.id==="mc_abs"){$("mc_pn").disabled=t.checked;$("mc_sp").classList.toggle("hide",t.checked)}await mnSaveDraft(false)}});
async function mnPhAdd(rid,fs){const m=$("mc_msg");let ok=0;for(let i=0;i<fs.length;i++){m.textContent=`Photo ${i+1}/${fs.length} : compression…`;
  try{const {blob,w,h}=await phCompress(fs[i],PHMAX),path=`c${MC.c.id}/${crypto.randomUUID()}.jpg`;m.textContent=`Photo ${i+1}/${fs.length} : envoi…`;
   const up=await sb.storage.from("menage").upload(path,blob,{contentType:"image/jpeg",upsert:false});if(up.error)throw up.error;
   const ins=await sb.from("mn_photos").insert({controle_id:MC.c.id,resultat_id:rid,chemin:path,taille_octets:blob.size,largeur:w,hauteur:h}).select().single();if(ins.error){await sb.storage.from("menage").remove([path]);throw ins.error}
   MC.ph.push(ins.data);ok++}catch(err){m.textContent=`${fs[i].name||"photo"} : ${errMsg(err)}`;break}}
 await mnPhUrls(MC.ph);mnRepl(rid);if(ok)m.textContent=`${ok} photo(s) ajoutée(s).`}
let MNPI=null;
function mnPhOpen(id){const p=MC.ph.find(x=>x.id===id);if(!p)return;MNPI=p;$("mp_i").src=MNU[p.chemin]||"";const r=MC.res.find(x=>x.id===p.resultat_id);$("mp_t").textContent=(r?r.libelle:"")+" – "+new Date(p.created_at).toLocaleString("fr-FR");$("mp_del").classList.toggle("hide",MC.ro);$("dMp").showModal()}
async function mnPhDel(){const p=MNPI;if(!p||!confirm("Supprimer cette photo ?"))return;const q=await sb.from("mn_photos").delete().eq("id",p.id);if(q.error){alert(errMsg(q.error));return}await sb.storage.from("menage").remove([p.chemin]);MC.ph=MC.ph.filter(x=>x.id!==p.id);$("dMp").close();mnRepl(p.resultat_id)}
async function mnFinish(){const m=$("mc_msg"),o=mnCollect(),T=mnTot(),R=MC.res;m.textContent="";
 if(!R.length){m.textContent="La checklist est vide.";return}
 const sans=R.filter(r=>!r.resultat);if(sans.length){m.textContent=`${sans.length} ligne(s) restent à renseigner (conforme, non conforme ou sans objet).`;return}
 const nsc=R.filter(r=>r.resultat==="non_conforme"&&!(r.commentaire||"").trim());if(nsc.length){m.textContent=`Décrivez le constat de chaque non-conformité (${nsc.length} sans commentaire).`;return}
 if(!o.decision){m.textContent="Choisissez la décision (admission, ajournement, réfaction ou rejet).";return}
 if(o.decision==="admission"&&T.nc&&!confirm(`${T.nc} non-conformité(s) relevée(s) : confirmer l'admission ?`))return;
 if(o.mise_en_demeure&&!(o.delai_reprise_j>0)){m.textContent="Indiquez le délai (en jours) laissé au titulaire pour la reprise.";return}
 const pc=MC.pads.signature_controleur,pp=MC.pads.signature_prestataire;
 if(!pc.has()&&!MC.c.signature_controleur){m.textContent="Signature du contrôleur manquante.";return}
 if(!o.prestataire_absent){if(!o.present_nom){m.textContent="Indiquez le nom du représentant du prestataire, ou cochez « Prestataire absent ».";return}if(!pp.has()&&!MC.c.signature_prestataire){m.textContent="Signature du représentant du prestataire manquante.";return}}
 if(!confirm("Terminer et verrouiller ce contrôle ? Il ne pourra plus être modifié."))return;
 if(!await mnSaveDraft(false))return;
 const q=await sb.from("mn_controles").update({statut:"termine",termine_at:new Date().toISOString(),nb_nc:T.nc,penalites_eur:T.pen,refaction_totale_eur:T.ref}).eq("id",MC.c.id).select().single();
 if(q.error){m.textContent=errMsg(q.error);return}Object.assign(MC.c,q.data);const i=MN.cl.findIndex(x=>x.id===MC.c.id);if(i>=0)MN.cl[i]=MC.c;
 MC.ro=true;mnCtlRender();renderMn()}
mnInit();if(typeof me!=="undefined"&&me&&typeof render==="function")render();

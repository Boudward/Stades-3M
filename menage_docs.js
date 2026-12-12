/* Documents du contrôle de ménage : rapport (photos), constat contradictoire, mise en demeure, notification de décision, e-mail.
   Chargé après menage.js (globales : MN, MC, sb, siteN, MNDEC, MNT, MNPH, MNLOT, mnEur, mnDd, mnD, nm, esc, $, errMsg). */
const MOA={nom:"Montpellier Méditerranée Métropole",serv:"Direction des Sports – Service Ressources",adr:["Hôtel de la Métropole","50 place Zeus – CS 39556","34961 Montpellier CEDEX 2"]};
const dS=s=>String(s==null?"":s).replace(/[‘’′]/g,"'").replace(/[“”]/g,'"').replace(/→/g,"->").replace(/[✓✔]/g,"conforme").replace(/[✗✘]/g,"non conforme").replace(/[   ]/g," ");
const dDate=(x,o)=>new Date(x).toLocaleDateString("fr-FR",o||{day:"numeric",month:"long",year:"numeric"}),dHeure=x=>new Date(x).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}).replace(":","h");
const dRES={conforme:"Conforme",non_conforme:"Non conforme",sans_objet:"Sans objet"};

function mnPdf(titre){const {jsPDF}=window.jspdf,d=new jsPDF({unit:"mm",format:"a4"}),M=18,CW=174,B=279;let y=M;
 const lh=s=>s*.3528*1.32,A={d,M,CW,get y(){return y},set y(v){y=v},
  need(h){if(y+h>B){d.addPage();y=M;return true}return false},
  t(x,o={}){const s=o.s||10;d.setFont("helvetica",o.b?"bold":o.i?"italic":"normal");d.setFontSize(s);const L=d.splitTextToSize(dS(x),o.w||CW);if(o.c)d.setTextColor(...o.c);else d.setTextColor(0);
   for(const l of L){A.need(lh(s));d.text(l,(o.x==null?M:o.x),y+lh(s)*.78,o.al?{align:o.al}:undefined);y+=lh(s)}y+=o.after==null?1.6:o.after;d.setTextColor(0)},
  h(x){A.need(14);y+=3;d.setFont("helvetica","bold");d.setFontSize(11.5);d.setTextColor(16,45,105);d.text(dS(x),M,y+4);d.setDrawColor(16,45,105);d.setLineWidth(.3);d.line(M,y+6,M+CW,y+6);d.setTextColor(0);y+=10},
  kv(rows){rows.filter(r=>r[1]!=null&&r[1]!=="").forEach(([k,v])=>{const L=d.splitTextToSize(dS(v),CW-52),n=L.length;A.need(lh(9.5)*n+1);d.setFont("helvetica","bold");d.setFontSize(9.5);d.text(dS(k),M,y+lh(9.5)*.78);d.setFont("helvetica","normal");L.forEach((l,i)=>d.text(l,M+52,y+lh(9.5)*(i+.78)));y+=lh(9.5)*n+1})},
  table(cols,rows,o={}){const fs=o.s||9,hd=()=>{A.need(8);d.setFillColor(232,237,247);d.setDrawColor(170,178,195);d.setLineWidth(.2);d.setFont("helvetica","bold");d.setFontSize(fs);let x=M;d.rect(M,y,CW,6.2,"FD");cols.forEach(c=>{d.text(dS(c.h),x+1.5,y+4.3);x+=c.w});y+=6.2};
   hd();rows.forEach(r=>{d.setFont("helvetica",r.b?"bold":"normal");d.setFontSize(fs);const cells=(r.c||r).map((v,i)=>d.splitTextToSize(dS(v),cols[i].w-3)),n=Math.max(...cells.map(c=>c.length)),h=lh(fs)*n+2.4;
    if(y+h>B){d.addPage();y=M;hd();d.setFont("helvetica",r.b?"bold":"normal");d.setFontSize(fs)}
    d.setDrawColor(170,178,195);d.setLineWidth(.2);if(r.b)d.setFillColor(245,247,252);else d.setFillColor(255,255,255);d.rect(M,y,CW,h,r.b?"FD":"S");let x=M;cells.forEach((c,i)=>{c.forEach((l,j)=>d.text(l,x+1.5+(cols[i].r?cols[i].w-3-d.getTextWidth(l):0),y+lh(fs)*(j+.78)+1.2));if(i)d.line(x,y,x,y+h);x+=cols[i].w});y+=h});y+=2},
  img(u,w,h,x){d.addImage(u,u.startsWith("data:image/png")?"PNG":"JPEG",x==null?M:x,y,w,h,undefined,"FAST")},
  fin(){const n=d.getNumberOfPages();for(let i=1;i<=n;i++){d.setPage(i);d.setFont("helvetica","normal");d.setFontSize(8);d.setTextColor(120);d.text(dS(titre),M,291);d.text(`Page ${i} / ${n}`,M+CW,291,{align:"right"})}d.setTextColor(0)}};
 return A}

function mnDocCtx(){const {c,m,res,ph}=MC,ct=MN.ctr.find(x=>x.lot===MNLOT(m.type)),en=ct&&MN.ent.find(x=>x.id==ct.entreprise_id),lot=MNLOT(m.type),
  nc=res.filter(r=>r.resultat==="non_conforme"),pen=nc.filter(r=>+r.penalite_eur>0||+r.refaction_eur>0),T=mnTot(),dateEnv=c.termine_at||c.controle_at||new Date().toISOString();
 const site=siteN(m.site_id),manif=`${m.libelle} du ${dDate(m.date_match+"T12:00")}${m.heure?" à "+m.heure.slice(0,5).replace(":","h"):""}`,bc=m.bon_commande||"",
  ref=`Marché M0D0037DS – Lot ${lot} – ${site}${bc?" – Bon de commande n° "+bc:""}`;
 return {c,m,res,ph,ct,en,lot,nc,pen,T,site,manif,bc,ref,dateEnv,pres:c.prestataire_absent?"en l'absence de votre représentant":c.present_nom?"en présence de "+c.present_nom:"",
  ctl:`${dDate(c.controle_at)} à ${dHeure(c.controle_at)}${c.moment?" ("+c.moment+")":""}`,dec:c.decision}}

async function mnDocImg(p){try{const r=await sb.storage.from("menage").download(p.chemin);if(r.error||!r.data)throw r.error||0;const du=await new Promise((ok,ko)=>{const f=new FileReader();f.onload=()=>ok(f.result);f.onerror=ko;f.readAsDataURL(r.data)}),im=await new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=du});return{u:du,w:im.naturalWidth,h:im.naturalHeight}}catch(e){console.error("photo",e);return null}}

function dTitre(A,x,sub){A.t(x,{s:15,b:1,c:[16,45,105],after:1});if(sub)A.t(sub,{s:10,c:[90,90,90],after:3})}
function dInfos(A,X){const {c,m,en}=X;A.kv([["Maître d'ouvrage",MOA.nom+" – "+MOA.serv],["Marché","M0D0037DS – Prestations de nettoyage et d'entretien des équipements sportifs – Lot "+X.lot],["Titulaire",en?en.entreprise:"(non renseigné)"],["Site",X.site],["Manifestation",X.manif+" – "+MNT[m.type]],["Bon de commande",X.bc||"(non renseigné)"],
 ["Phase contrôlée",MNPH[c.phase]+(c.moment?" – "+c.moment:"")],["Date et heure du contrôle",X.ctl.replace(/ \(.*/,"")],["Fin de prestation constatée",c.fin_constatee_at?dDate(c.fin_constatee_at)+" à "+dHeure(c.fin_constatee_at):""],["Contrôleur",c.controleur_nom||""],
 ["Représentant du titulaire",c.prestataire_absent?"Absent (constat établi en son absence)":c.present_nom||""]])}
function dSynth(A,X){const R=X.res,n=k=>R.filter(r=>r.resultat===k).length;A.table([{h:"Lignes contrôlées",w:35},{h:"Conformes",w:30},{h:"Non conformes",w:32},{h:"Sans objet",w:28},{h:"Pénalités",w:24,r:1},{h:"Réfaction",w:25,r:1}],[[String(R.length),String(n("conforme")),String(n("non_conforme")),String(n("sans_objet")),mnEur(X.T.pen),mnEur(X.T.ref)]])}
function dNC(A,X,photos){if(!X.nc.length){A.t("Aucune non-conformité constatée.",{i:1});return}
 A.table([{h:"Zone",w:34},{h:"Prestation",w:62},{h:"Constat",w:78}],X.nc.map(r=>[r.zone||"",r.libelle,r.commentaire||""]))}
function dPen(A,X){const L=X.pen;if(!L.length&&!(+X.c.refaction_eur)){A.t("Aucune pénalité ni réfaction.",{i:1});return}
 const rows=L.map(r=>{const p=r.penalite_code?MN.pen.find(x=>x.code===r.penalite_code):null;return[(p?p.libelle:"Non-conformité")+" ("+r.libelle+")",r.penalite_qte?String(r.penalite_qte):"",+r.penalite_eur?mnEur(+r.penalite_eur):"",+r.refaction_eur?mnEur(+r.refaction_eur):""]});
 if(+X.c.refaction_eur)rows.push(["Réfaction globale complémentaire","","",mnEur(+X.c.refaction_eur)]);
 rows.push({b:1,c:["Total","",mnEur(X.T.pen),mnEur(X.T.ref)]});A.table([{h:"Motif (CCAP art. 12.1)",w:100},{h:"Qté",w:14,r:1},{h:"Pénalité",w:30,r:1},{h:"Réfaction",w:30,r:1}],rows)}
function dDecision(A,X){const c=X.c,l=[];l.push("Décision (CCTP article 5) : "+(MNDEC[c.decision]||"—")+".");if(c.mise_en_demeure)l.push("Mise en demeure : oui"+(c.delai_reprise_j!=null?", délai de reprise "+c.delai_reprise_j+" jour(s)":"")+".");A.t(l.join(" "),{b:1});if(c.commentaire)A.t("Observations : "+c.commentaire)}
function dSign(A,X){const c=X.c;A.need(52);const y0=A.y,w=84;
 [["signature_controleur","Le contrôleur (maître d'ouvrage)",c.controleur_nom||"",A.M],["signature_prestataire","Le représentant du titulaire",c.prestataire_absent?"Absent":c.present_nom||"",A.M+90]].forEach(([k,t,n,x])=>{const d=A.d;d.setFont("helvetica","bold");d.setFontSize(9.5);d.text(dS(t),x,y0+4);d.setFont("helvetica","normal");d.text(dS(n),x,y0+9);d.setDrawColor(170,178,195);d.rect(x,y0+11,w,30);if(X.sg&&X.sg[k]){try{d.addImage(X.sg[k],"JPEG",x+2,y0+12,w-4,(w-4)*180/520>28?28:(w-4)*180/520,undefined,"FAST")}catch(e){}}else if(k==="signature_prestataire"&&c.prestataire_absent){d.setFontSize(9);d.text("Absent lors du constat",x+3,y0+27)}});
 A.y=y0+44}
async function dPhotos(A,X,L){const out=[];for(const r of L){const ps=X.ph.filter(p=>p.resultat_id===r.id);if(!ps.length)continue;out.push([r,await Promise.all(ps.map(mnDocImg))])}
 if(!out.length)return false;
 for(const [r,imgs] of out){A.need(20);A.t((r.zone?r.zone+" – ":"")+r.libelle,{b:1,s:10,after:.6});if(r.commentaire)A.t("Constat : "+r.commentaire,{s:9,after:1.5});
  for(let i=0;i<imgs.length;i+=2){const row=imgs.slice(i,i+2).map(im=>{if(!im)return{w:0,h:6};const k=Math.min(82/im.w,62/im.h);return{im,w:im.w*k,h:im.h*k}}),hh=Math.max(...row.map(x=>x.h));A.need(hh+3);
   row.forEach((x,j)=>{if(x.im)A.img(x.im.u,x.w,x.h,A.M+j*88);else{A.d.setFontSize(8);A.d.text("Photo indisponible",A.M+j*88,A.y+4)}});A.y+=hh+3}
  A.y+=2}
 return true}

async function mnDocRapport(X){const A=mnPdf("Rapport de contrôle – "+X.ref);dTitre(A,"RAPPORT DE CONTRÔLE DES PRESTATIONS DE NETTOYAGE",X.ref);dInfos(A,X);
 A.h("Synthèse");dSynth(A,X);A.h("Non-conformités constatées");dNC(A,X);A.h("Pénalités et réfaction");dPen(A,X);A.h("Décision et observations");dDecision(A,X);A.need(72);A.h("Signatures");dSign(A,X);
 const L=X.res.filter(r=>r.resultat==="non_conforme");let has=X.ph.some(p=>L.some(r=>r.id===p.resultat_id));
 if(has){A.h("Photographies des non-conformités");await dPhotos(A,X,L)}
 const O=X.res.filter(r=>r.resultat!=="non_conforme"&&X.ph.some(p=>p.resultat_id===r.id));if(O.length){A.h("Autres photographies");await dPhotos(A,X,O)}
 A.h("Annexe – checklist complète");const zs=[];X.res.forEach(r=>{let g=zs.find(z=>z.n===r.zone);if(!g)zs.push(g={n:r.zone,l:[]});g.l.push(r)});
 zs.forEach(g=>{A.need(24);A.t(g.n||"Sans zone",{b:1,s:9.5,after:.8});A.table([{h:"Prestation",w:124},{h:"Résultat",w:50}],g.l.map(r=>[r.libelle,dRES[r.resultat]||"—"]),{s:8.5})});
 A.fin();return A.d}

function mnDocConstat(X){const A=mnPdf("Constat contradictoire – "+X.ref);dTitre(A,"CONSTAT CONTRADICTOIRE",X.ref);
 A.t(`Constat établi le ${dDate(X.c.controle_at)} à ${dHeure(X.c.controle_at)} au ${X.site}, ${X.c.prestataire_absent?"en l'absence du représentant du titulaire":X.c.present_nom?"en présence de "+X.c.present_nom+" (représentant du titulaire)":""}, conformément à l'article 5 du CCTP du lot ${X.lot}.`,{after:3});
 dInfos(A,X);A.h("Synthèse");dSynth(A,X);A.h("Non-conformités constatées");dNC(A,X);A.h("Pénalités et réfaction");dPen(A,X);A.h("Décision et observations");dDecision(A,X);
 A.t("Les photographies correspondantes figurent dans le rapport de contrôle.",{i:1,s:9});A.need(72);A.h("Signatures");dSign(A,X);A.fin();return A.d}

function dLettre(X,kind){const c=X.c,en=X.en,A=mnPdf((kind==="med"?"Mise en demeure – ":"Notification de décision – ")+X.ref),d=A.d;
 d.setFont("helvetica","bold");d.setFontSize(10);d.text(dS(MOA.nom),A.M,A.y+4);d.setFont("helvetica","normal");d.setFontSize(9);[MOA.serv,...MOA.adr].forEach((l,i)=>d.text(dS(l),A.M,A.y+9+i*4.2));
 const rx=112;d.setFontSize(10);let yy=A.y+4;[en?en.entreprise:"(titulaire non renseigné)",en&&en.contact?"À l'attention de "+en.contact:null,...(en&&en.adresse?String(en.adresse).split(/\r?\n|,\s*(?=\d{5})/):[]),en&&en.email?en.email:null].filter(Boolean).forEach((l,i)=>{d.setFont("helvetica",i?"normal":"bold");d.text(dS(l),rx,yy);yy+=4.8});
 A.y+=34;A.t("Montpellier, le "+dDate(X.dateEnv),{al:"right",x:A.M+A.CW,after:5});
 A.t("Objet : "+(kind==="med"?"Mise en demeure – ":"Notification de décision – ")+"contrôle des prestations de nettoyage du "+dDate(c.controle_at),{b:1,after:.6});A.t("Référence : "+X.ref+" – manifestation : "+X.manif,{s:9.5,after:1});A.t("Envoi par courrier électronique"+(en&&en.email?" ("+en.email+")":"")+" et, le cas échéant, par courrier.",{s:9,i:1,after:4});
 A.t("Madame, Monsieur,",{after:3});
 A.t(`À la suite du contrôle des prestations de nettoyage réalisé le ${X.ctl}${X.pres?", "+X.pres+",":""} au ${X.site}, dans le cadre du marché M0D0037DS (lot ${X.lot}) relatif à la manifestation « ${X.m.libelle} » du ${dDate(X.m.date_match+"T12:00")}, ${X.nc.length?"les non-conformités suivantes ont été constatées :":"aucune non-conformité n'a été constatée."}`,{after:2});
 if(X.nc.length)dNC(A,X);
 const dl=c.delai_reprise_j;
 if(kind==="med"){A.t(`Conformément à l'article 5 du CCTP du lot ${X.lot}, je vous mets en demeure ${X.nc.length?"de reprendre et d'achever les prestations non conformes ci-dessus":"d'achever les prestations"} dans un délai de ${dl!=null?dl+" jour(s)":"[délai à préciser]"} à compter de la réception du présent courrier.`,{b:1,after:2.5});
  A.t("À défaut de reprise conforme dans ce délai, les pénalités prévues à l'article 12.1 du CCAP seront appliquées, notamment pour la mauvaise réalisation d'une tâche constatée conjointement et après deux mises en demeure restées infructueuses (500 euros par tâche). Je vous rappelle que, si la même pénalité est appliquée trois fois de manière successive, le pouvoir adjudicateur pourra décider de résilier le marché sans indemnité.",{after:2.5})}
 const D={admission:"À l'issue des opérations de vérification, j'ai décidé d'admettre les prestations contrôlées.",ajournement:`À l'issue des opérations de vérification, j'ai décidé l'ajournement de l'admission des prestations : je vous invite à les présenter de nouveau${dl!=null?" dans un délai de "+dl+" jour(s)":" dans un délai déterminé"} après avoir effectué les mises au point nécessaires. Vous devez faire connaître votre acceptation dans un délai de dix jours.`,
  refaction:`À l'issue des opérations de vérification, j'ai décidé d'admettre les prestations avec une réfaction, c'est-à-dire une réduction de prix selon l'étendue des imperfections constatées${X.T.ref>0?", d'un montant de "+mnEur(X.T.ref):""}.`,rejet_partiel:"À l'issue des opérations de vérification, j'ai décidé le rejet partiel des prestations, qui ne peuvent être admises en l'état, même avec réfaction.",rejet_total:"À l'issue des opérations de vérification, j'ai décidé le rejet total des prestations, qui ne peuvent être admises en l'état, même avec réfaction."}[c.decision];
 if(D)A.t(D.replace(/\.$/,"")+" (CCTP, article 5).",{after:2.5});
 if(X.pen.length||+c.refaction_eur){A.t("Au titre de ce contrôle, les montants suivants sont retenus :",{after:1.5});dPen(A,X)}
 if(c.commentaire)A.t("Observations : "+c.commentaire,{after:2.5});
 A.t("Le rapport de contrôle (avec photographies) et le constat contradictoire sont joints au présent courrier.",{after:3});
 A.t("Je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées.",{after:6});
 A.need(30);A.t("Pour le maître d'ouvrage,",{after:1});A.t(c.controleur_nom||"",{b:1,after:1});A.t(MOA.serv,{s:9,after:1});A.fin();return d}

let mnMailto=u=>{location.href=u};
const mnDocNom=(X,k)=>`${k} - M0D0037DS lot ${X.lot} - ${X.site} - ${X.m.date_match} - ${MNPH[X.c.phase]}.pdf`.replace(/[\\/:*?"<>|]/g,"-");
async function mnSigJ(u){if(!u)return null;try{const im=await new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=u}),cv=document.createElement("canvas");cv.width=390;cv.height=135;const g=cv.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,390,135);g.drawImage(im,0,0,390,135);return cv.toDataURL("image/jpeg",.85)}catch(e){return null}}
async function mnDocBuild(k,X){X.sg={signature_controleur:await mnSigJ(X.c.signature_controleur),signature_prestataire:await mnSigJ(X.c.signature_prestataire)};return k==="rapport"?mnDocRapport(X):k==="constat"?mnDocConstat(X):dLettre(X,k)}
const MNDK={rapport:"Rapport de contrôle",constat:"Constat contradictoire",med:"Mise en demeure",dec:"Notification de décision"};
function mnDocsHtml(){const c=MC.c;if(!c.decision)return"";const mail=MC.m&&MN.ent.find(e=>e.id==(MN.ctr.find(x=>x.lot===MNLOT(MC.m.type))||{}).entreprise_id);
 return `<h3>Documents</h3><p class="meta" style="margin:0 0 6px">Générés à partir du contrôle verrouillé (PDF).</p><div class="row" style="gap:6px;flex-wrap:wrap"><button type="button" class="sec" data-dc="rapport" style="flex:0 0 auto">Rapport complet (photos)</button><button type="button" class="sec" data-dc="constat" style="flex:0 0 auto">Constat contradictoire</button>${c.mise_en_demeure?`<button type="button" class="sec" data-dc="med" style="flex:0 0 auto">Mise en demeure</button>`:""}<button type="button" class="sec" data-dc="dec" style="flex:0 0 auto">Notification de décision</button><button type="button" data-dc="mail" style="flex:0 0 auto">Envoyer par e-mail…</button></div>
 <p class="meta" style="margin:6px 0 0">${mail&&mail.email?"Destinataire : "+esc(mail.email)+".":'<span class="mn-w">E-mail du titulaire manquant dans l\'annuaire des entreprises.</span>'} Le bouton e-mail télécharge les PDF puis ouvre votre messagerie : joignez-y les fichiers téléchargés.</p>`}
async function mnDocClick(k){const m=$("mc_msg");if(!MC||!MC.ro)return;m.style.color="";const X=mnDocCtx();
 try{const lst=k==="mail"?(X.c.mise_en_demeure?["med","rapport","constat"]:["dec","rapport","constat"]):[k];
  for(const q of lst){m.textContent="Génération : "+MNDK[q]+"…";const d=await mnDocBuild(q,X);d.save(mnDocNom(X,MNDK[q]))}
  if(k==="mail"){const to=X.en&&X.en.email||"",sub=`${X.ref} – ${X.c.mise_en_demeure?"Mise en demeure – ":"Notification de décision – "}contrôle du ${dDate(X.c.controle_at)}`;
   const body=`Madame, Monsieur,\n\nVeuillez trouver ci-joint, pour le marché M0D0037DS (lot ${X.lot}), manifestation « ${X.m.libelle} » du ${dDate(X.m.date_match+"T12:00")} (${X.site}${X.bc?", bon de commande n° "+X.bc:""}) :\n- ${X.c.mise_en_demeure?"la mise en demeure":"la notification de décision"} ;\n- le rapport de contrôle avec photographies ;\n- le constat contradictoire.\n\nDécision : ${MNDEC[X.c.decision]}.${X.c.mise_en_demeure&&X.c.delai_reprise_j!=null?" Délai de reprise : "+X.c.delai_reprise_j+" jour(s).":""}\n\nCordialement,\n${nm()}\n${MOA.nom} – ${MOA.serv}`;
   mnMailto(`mailto:${encodeURIComponent(to).replace(/%40/g,"@")}?subject=${encodeURIComponent(sub)}&body=${encodeURIComponent(body)}`);m.style.color="var(--ok)";m.textContent="Messagerie ouverte : joignez les PDF téléchargés."}
  else{m.style.color="var(--ok)";m.textContent="Document téléchargé."}}
 catch(e){m.textContent="Génération impossible : "+(e&&e.message||e)}}
document.addEventListener("click",e=>{const b=e.target.closest("[data-dc]");if(b)mnDocClick(b.dataset.dc)});

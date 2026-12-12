/* Lecteur des calendriers en ligne (MHR rugby, MHSC foot). Commun navigateur / Node.
   calParse(html, "mhr"|"mhsc") -> [{club,date:"AAAA-MM-JJ",heure:"HH:MM"|null,adversaire,competition,journee,domicile,approx,lien}] */
(function(root){
const T=s=>(s||"").replace(/<[^>]*>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&#0?38;/g,"&").replace(/&#0?39;|&#8217;|&rsquo;/g,"'").replace(/&quot;/g,'"').replace(/\s+/g," ").trim();
const P2=n=>String(n).padStart(2,"0");
const norm=s=>(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
const MOIS=["janvier","fevrier","mars","avril","mai","juin","juillet","aout","septembre","octobre","novembre","decembre"];
const moisIdx=s=>{const n=norm(s).replace(/[.\s]/g,"");return n.length<3?-1:MOIS.findIndex(m=>m.startsWith(n))};
const firstGrp=(re,s)=>{const m=re.exec(s);return m?m[1]:""};

const compN=c=>(c||"").replace(/\s*\d{4}\s*[-–\/]\s*\d{2,4}\s*$/,"").replace(/^Ligue 2.*$/i,"Ligue 2").replace(/^Ligue 1.*$/i,"Ligue 1").replace(/^Investec Champions Cup.*$/i,"Champions Cup").trim();
function heureOk(h){const m=/(\d{1,2})\s*[h:]\s*(\d{2})/i.exec(h||"");if(!m)return null;const v=P2(m[1])+":"+m[2];return v==="00:00"?null:v}

function parseMhr(html){
 const i=html.indexOf('class="matchs-list"');if(i<0)throw new Error("Liste des matchs introuvable (mise en page du site modifiée ?)");
 const body=html.slice(i),out=[];
 body.split('<div class="groupe-mois">').slice(1).forEach(g=>{
  const hm=/<div class="h4">([^<]+)<\/div>/.exec(g);if(!hm)return;const mm=/^\s*([^\d\s]+)\s+(\d{4})/.exec(T(hm[1]));if(!mm)return;const mo=moisIdx(mm[1]),an=+mm[2];if(mo<0)return;
  g.split('<div class="match match--').slice(1).forEach(b=>{
   const lieu=firstGrp(/data-lieu="([^"]*)"/,b),jour=+T(firstGrp(/<div class="day-number">([\s\S]*?)<\/div>/,b)),dn=T(firstGrp(/<span class="day-name">([\s\S]*?)<\/span>/,b));
   const il=firstGrp(/<div class="info-lieu">([\s\S]*?)<\/div>/,b).split(/<br\s*\/?>/i).map(T),comp=il[0]||"",lien=firstGrp(/href="([^"]*\/match\/[^"]*)"/,b);
   const adv=T(firstGrp(/team--adv[\s\S]*?<div class="team-name">([\s\S]*?)<\/div>/,b));
   if(!jour||!adv)return;
   const approx=/week/i.test(dn);
   out.push({club:"mhr",date:`${an}-${P2(mo+1)}-${P2(jour)}`,heure:null,adversaire:adv,competition:compN(comp),journee:null,domicile:lieu==="domicile",approx,lien,lieu:il[1]||""});
  })});
 return out}

function parseMhsc(html){
 const out=[];let an=0,mo=-1;
 const parts=html.split('<div class="mois_rencontre">').slice(1);
 if(!parts.length)throw new Error("Liste des rencontres introuvable (mise en page du site modifiée ?)");
 parts.forEach(pt=>{
  const hm=/^([^<]*)<span>(\d{4})<\/span>/.exec(pt);if(!hm)return;mo=moisIdx(T(hm[1]).replace(/\./g,""));an=+hm[2];if(mo<0)return;
  pt.split('<div class="tr_grid">').slice(1).forEach(r=>{
   const j=+firstGrp(/<span class="date">[^<]*?(\d{1,2})\s*<\/span>/,r),h=T(firstGrp(/<span class="heure">([\s\S]*?)<\/span>/,r));
   const comp=T(firstGrp(/<span class="nom_competition">([\s\S]*?)<\/span>/,r)),jn=T(firstGrp(/<span class="journee">([\s\S]*?)<\/span>/,r)),dom=T(firstGrp(/<div class="cl_name dom[^"]*">([\s\S]*?)<\/div>/,r)),ext=T(firstGrp(/<div class="cl_name ext[^"]*">([\s\S]*?)<\/div>/,r));
   const lien=firstGrp(/<div class="resultat[\s\S]*?href="([^"]*)"/,r);
   if(!j||!dom||!ext)return;
   const home=/montpellier/i.test(dom);
   out.push({club:"mhsc",date:`${an}-${P2(mo+1)}-${P2(j)}`,heure:heureOk(h),adversaire:home?ext:dom,competition:compN(comp),journee:+(jn.match(/\d+/)||[0])[0]||null,domicile:home,approx:false,lien})
  })});
 return out}

/* heure depuis une fiche de match du MHR (JSON-LD startDate ou add-to-calendar starttime) */
function mhrHeureFiche(html){let m=/starttime="(\d{1,2}:\d{2})"/i.exec(html)||/"startDate"\s*:\s*"\d{4}-\d{2}-\d{2}T(\d{2}:\d{2})/.exec(html);return m?heureOk(m[1]):null}

function calParse(html,club){return club==="mhr"?parseMhr(html):parseMhsc(html)}
/* devine le club d'après le contenu (pour une page enregistrée à la main) */
function calDevine(html){return /class="matchs-list"/.test(html)?"mhr":/mois_rencontre/.test(html)?"mhsc":null}
const api={calParse,calDevine,mhrHeureFiche};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else Object.assign(root,api);
})(typeof window!=="undefined"?window:globalThis);

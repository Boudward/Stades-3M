#!/usr/bin/env node
/* Met à jour calendrier_auto.json (matchs à domicile du MHR et du MHSC) à partir des sites officiels.
   Usage : node tools/maj_calendrier.js [--mhr page.html] [--mhsc page.html]   (fichiers locaux pour test) */
const fs=require("fs"),path=require("path"),{calParse,mhrHeureFiche}=require("../calsrc.js");
const SRC={mhr:"https://www.montpellier-rugby.com/equipes/equipe-pro/calendrier",mhsc:"https://mhscfoot.com/calendrier-resultat/2026-2027/equipe-pro/complet/"};
const OUT=path.join(__dirname,"..","calendrier_auto.json");
const arg=k=>{const i=process.argv.indexOf("--"+k);return i>0?process.argv[i+1]:null};
const UA="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
async function get(u){const r=await fetch(u,{headers:{"User-Agent":UA,"Accept":"text/html","Accept-Language":"fr-FR,fr;q=0.9"},redirect:"follow"});if(!r.ok)throw new Error("HTTP "+r.status);return r.text()}
(async()=>{
 let old={matchs:[],sources:{}};try{old=JSON.parse(fs.readFileSync(OUT,"utf8"))}catch(e){}
 const today=new Date().toISOString().slice(0,10),res={matchs:[],sources:{}};let ko=0;
 for(const club of ["mhr","mhsc"]){
  try{
   const f=arg(club),html=f?fs.readFileSync(f,"utf8"):await get(SRC[club]);
   let L=calParse(html,club).filter(m=>m.domicile&&m.date>=today&&!/amical/i.test(m.competition));
   if(club==="mhr"){ // l'heure n'est que sur la fiche du match
    for(const m of L){if(m.approx||!m.lien)continue;
     const prev=(old.matchs||[]).find(o=>o.club==="mhr"&&o.date===m.date&&o.adversaire===m.adversaire);
     try{if(f)throw 0;m.heure=mhrHeureFiche(await get(m.lien))}catch(e){m.heure=prev?prev.heure:null}}}
   if(!L.length)throw new Error("aucun match à domicile trouvé");
   res.matchs.push(...L.map(({club,date,heure,adversaire,competition,journee,approx})=>({club,date,heure,adversaire,competition,journee,approx})));
   res.sources[club]={ok:true,n:L.length,maj:new Date().toISOString()}
  }catch(e){ko++;console.error(club,"échec :",e.message||e);
   res.matchs.push(...(old.matchs||[]).filter(m=>m.club===club&&m.date>=today));
   res.sources[club]={ok:false,erreur:String(e.message||e),maj:(old.sources[club]||{}).maj||null,n:(old.matchs||[]).filter(m=>m.club===club).length}}}
 res.matchs.sort((a,b)=>a.date.localeCompare(b.date)||a.club.localeCompare(b.club));
 const js=JSON.stringify({maj:new Date().toISOString(),sources:res.sources,matchs:res.matchs},null,1)+"\n";
 const strip=s=>s.replace(/"maj": "[^"]*",?\n/g,"");
 if(!fs.existsSync(OUT)||strip(fs.readFileSync(OUT,"utf8"))!==strip(js))fs.writeFileSync(OUT,js);else console.log("Aucun changement");
 console.log(res.matchs.length,"match(s) à domicile");
 if(ko===2)process.exit(1)
})();

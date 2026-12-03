import {getLesson} from './academy.js';
import {screenRoute,campaignFile} from './campaign-files.js';

const {slot,lesson}=screenRoute(location.hash);
const course=getLesson(lesson);
const file=!course&&slot?campaignFile(slot):null;
const version=document.querySelector('#release-version').textContent;
document.querySelector('#game-version').textContent=version;
if(course||file?.status==='ready'){
  document.querySelector('#main-menu').hidden=true;
  document.querySelector('#game').hidden=false;
  const {openCampaign}=await import('./app.js');
  openCampaign(file);
}else{
  let panel=['#load','#tutorial','#settings'].includes(location.hash)?location.hash.slice(1):null;
  if(slot){
    panel='load';
    const url=new URL(location.href);url.hash='load';history.replaceState(history.state,'',url);
  }
  document.title+=' '+version;
  const {openMainMenu}=await import('./main-menu.js');
  openMainMenu(panel);
}

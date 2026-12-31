import { createRoot } from 'react-dom/client'
import Planner from './src/layout/Planner'
import api from './src/services/apiService'
import './src/index.css'
const data={
  'enseignants/':[{id:3,name_compet:'ENS3',statut:'titulaire',matieres_ids:[1,2],service_normal_minutes:1080}],
  'matieres/':[{id:1,libelle:'Anglais'},{id:2,libelle:'EDHC',facultative:true}],
  'classes/':[{id:10,niveau:'6EME',libelle:'6EMEA1'},{id:20,niveau:'5EME',libelle:'5EMEB'}],
  'affectations/3/':{classes_ids:[],volumes:[]},'disponibilites/3/':{}
}
api.get=async path=>data[path]??Promise.reject({status:404})
api.patch=async (path,fields)=>data[path]=fields
const wait=()=>new Promise(resolve=>setTimeout(resolve,300))
const get=s=>document.querySelector('.plan-settings '+s)
async function select(i,id){
  const el=document.querySelectorAll('.plan-settings select')[i]
  el.value=id
  el.dispatchEvent(new Event('change',{bubbles:true}))
  await wait()
}
async function run(){
  createRoot(document.querySelector('#root')).render(<Planner account={{id:1}}/>)
  await wait()
  await select(0,3)
  for(const id of [1,2]){
    await select(1,id)
    if(get('form button[aria-pressed=true]')) throw Error('unexpected selection')
    document.querySelectorAll('form button[aria-pressed]')[id-1].click()
    await wait()
    get('form button.primary').click()
    await wait()
  }
  await select(1,1)
  const saved=data['affectations/3/']
  if(saved.volumes.length!==2 || !get('form button[aria-pressed=true]').textContent.includes('6EMEA1') ||
    !get('output').textContent.includes('4 h')) throw Error(JSON.stringify(saved))
  return 'PASS '+JSON.stringify(saved)
}
run().catch(e=>String(e)).then(msg=>document.querySelector('#out').textContent=msg)

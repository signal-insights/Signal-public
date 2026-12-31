import {ticketDrawerContent} from '../src/ui.js'

export default {title:'Signal/States/Ticket details',id:'signal-ticket-details'}

// Synthetic fixture only: the catalog never includes the application dataset.
const example={id:'DEMO-001',client:'Example company',date:'2026-12-15',status:'open',priority:'Blocker',topic:'Интеграция с почтой',message:'An integration stops working when an email attachment is added.',contactName:'Demo contact',contactEmail:'contact@example.test'}

export const Mobile={
 name:'Mobile ticket details · Back to tickets',
 render:()=>{
  const dialog=document.createElement('dialog')
  dialog.id='drawer'
  dialog.open=true
  dialog.setAttribute('aria-labelledby','drawer-title')
  dialog.style.cssText='position:relative;margin:0;width:375px;height:min(844px,calc(100dvh - 32px));max-width:100%;'
  dialog.innerHTML=ticketDrawerContent(example,{otherCount:26,mobile:true})
  return dialog
 },
}

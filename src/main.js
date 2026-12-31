import {analyze,ExportMetadataError,analysisPeriod,filterTopics,filterTickets,sortTopics,ticketPriority} from './analytics.js'
import {CsvError,parseTicketsCsv} from './csv.js'
import {topicLabel} from './topic-labels.js'
import {createSignalClient} from './supabase.js'
import {escapeHtml,formatDate as fmt,importanceSelect,ticketDrawerContent,ticketListHeader,ticketPagination,ticketRow,ticketSelect,topicRow,topicSearch,indicators,importantTopicsCard,tableHeader,topicsPanel,dashboardPeriod,pageHeader} from './ui.js'
import {enhanceControls,focusDropdown} from './controls.js'
import {initializeTheme} from './theme.js'
import {bindDemoCopy} from './demo-copy.js'
const $=s=>document.querySelector(s)
$('#page-header').innerHTML=pageHeader()
initializeTheme(document.documentElement,$('#theme-toggle'))
const board=$('#dashboard'), drawer=$('#drawer')
const noOpenTickets='No open tickets during this period'
let previousFilters=null
let searchQuery=''
let importance=''
const defaultTicketControls={company:'',priority:'',order:'newest'}
const priorityFilterPrefix='priority:'
let ticketControls={...defaultTicketControls}
let topSort='label',topDescending=true
let data,coverage,topic='',page=1,view,selectedTicket=null,ticketReturnScroll=null
const desktopTicketView=matchMedia('(min-width:651px)')
const loadPanel=$('#dashboard-load'), loadStatus=$('#dashboard-status'), retry=$('#dashboard-retry')
let supabase,currentUser=null,authReady=false,authEpoch=0
retry.onclick=loadDashboard
async function loadDashboard(){
 if(!currentUser)return
 const epoch=authEpoch
 loadPanel.hidden=false
 retry.hidden=true
 loadStatus.textContent='Loading tickets…'
 try{
  const [res,metadata]=await Promise.all([
   fetch(import.meta.env.BASE_URL+'tickets.csv',{cache:'no-cache'}),
   fetch(import.meta.env.BASE_URL+'metadata.json',{cache:'no-cache'})
    .then(response=>response.ok?response.json():null)
    .catch(()=>null)
  ])
  if(!res.ok)throw Error()
  const parsed=parseTicketsCsv(await res.text())
  if(epoch!==authEpoch||!currentUser)return
  coverage=analysisPeriod(metadata)
  data=parsed
  render()
  loadPanel.hidden=true
  board.hidden=false
 }catch(e){
  if(epoch!==authEpoch||!currentUser)return
  console.error(e)
  let message='Could not load the CSV. Please try again.'
  if(e instanceof CsvError)message=`Could not read the CSV: ${e.message}`
  if(e instanceof ExportMetadataError)message=e.message
  loadStatus.textContent=message
  retry.hidden=false
 }
}
function setMethodOpen(open,{restoreFocus=false}={}){
 const method=$('#method'),trigger=$('#info')
 if(!method||!trigger)return
 method.hidden=!open
 trigger.setAttribute('aria-expanded',String(open))
 if(restoreFocus)trigger.focus({preventScroll:true})
}
document.addEventListener('pointerdown',event=>{
 const method=$('#method'),trigger=$('#info')
 if(method&&!method.hidden&&!method.contains(event.target)&&!trigger.contains(event.target))setMethodOpen(false)
})
document.addEventListener('keydown',event=>{
 if(event.defaultPrevented)return
 const method=$('#method')
 if(event.key==='Escape'&&method&&!method.hidden){
  event.preventDefault()
  setMethodOpen(false,{restoreFocus:true})
  return
 }
 if(event.key==='Escape'&&selectedTicket&&!drawer.open){
  event.preventDefault()
  closeTicket()
 }
})
function render({opening=false}={}){
 const {start,end,exportedAt}=coverage
 view=analyze(data,start,end)
 const {rows,groups}=view
 if(selectedTicket)selectedTicket=rows.find(r=>r.id===selectedTicket.id&&r.topic===topic)??null
 const splitTicket=Boolean(selectedTicket&&desktopTicketView.matches)
 const previousScrollLeft=$('#topics-scroll')?.scrollLeft??0
 const filtered=filterTopics(view,searchQuery,importance)
 const visible=sortTopics(filtered.groups,topSort,topDescending)
 const filtering=Boolean(searchQuery.trim()||importance)
 const topicTickets=topic?rows.filter(r=>r.topic===topic):[]
 const matchingTickets=topic?filtered.rows.filter(row=>row.topic===topic):[]
 const tickets=filterTickets(matchingTickets,{
  ...ticketControls,priority:ticketControls.priority?ticketControls.priority.slice(priorityFilterPrefix.length):null
 })
 const perPage=10
 const pages=Math.ceil(tickets.length/perPage)
 const listedTickets=tickets.slice((page-1)*perPage,page*perPage)
 board.innerHTML=`
 ${dashboardPeriod(start,end)}
 <div class="overview">
 ${indicators({rows:rows.length,companies:view.companies,groups:groups.length})}
 ${importantTopicsCard(groups)}
 </div>
 ${topicsPanel({content:`

 ${data.length&&data[0].priority===null?'<p class="priority-note">The CSV has no priority column. Topic importance cannot be determined.</p>':''}
 <div class="topic-filters" role="search" aria-label="Search tickets">
  ${topicSearch(searchQuery)}
  ${importanceSelect(importance,groups.some(group=>group.priority==='unknown'))}
  ${filtering?'<button id="clear-topics">Reset</button>':''}
 </div>
 ${previousFilters?'<button id="restore-filters">← Back to search</button>':''}
 ${filtering?`<p class="search-results" role="status">Topics: ${visible.length} of ${groups.length}.${searchQuery.trim()?' Importance, companies and priorities are for the entire period.':''}</p>`:''}
 ${visible.length?`<div class="scroll" id="topics-scroll"><table class="topics-table" id="topics-table" role="table" aria-label="Ticket topics">
 ${tableHeader(topSort,topDescending)}
 ${visible.map((g,index)=>{
  const expanded=topic===g.topic
  const detailsId=`topic-tickets-${index}`
  return `<tbody role="rowgroup">
   ${topicRow(g,{expanded,opening,detailsId,matchCount:searchQuery.trim()?filtered.matchCounts.get(g.topic):undefined})}
   <tr role="row" class="topic-details" id="${detailsId}"${expanded?'':' hidden'}><td role="cell" colspan="5">${expanded?ticketList(matchingTickets,g,listedTickets,tickets.length,pages,topicTickets.length):''}</td></tr>
  </tbody>`
 }).join('')}</table></div>`:`<p>${groups.length?'No topics found. Try resetting the filters.':noOpenTickets}</p>`}
 `,ticketContent:splitTicket?selectedTicketContent():''})}
 <footer class="data-source">Simulated Jira export · <time datetime="${exportedAt}">${fmt(exportedAt)}</time></footer>`
 enhanceControls(document)
 if(splitTicket&&$('#topics-scroll'))$('#topics-scroll').scrollLeft=previousScrollLeft
 const sidePanel=$('#ticket-panel')
 if(sidePanel)sidePanel.querySelector('button').onclick=()=>closeTicket()
 syncTicketModal()
 const search=$('#topic-search')
 search.oninput=event=>{
  if(event.isComposing)return
  const caret=search.selectionStart
  previousFilters=null
  searchQuery=search.value
  setTopic('')
  const field=$('#topic-search')
  field.focus({preventScroll:true})
  field.setSelectionRange(caret,caret)
 }
 $('#importance').onchange=event=>{
  previousFilters=null
  importance=event.target.value
  setTopic('')
  focusDropdown($('#importance'))
 }
 const clearTopics=$('#clear-topics')
 if(clearTopics)clearTopics.onclick=()=>{
  previousFilters=null
  searchQuery=''
  importance=''
  setTopic('')
  $('#topic-search').focus({preventScroll:true})
 }
 const showImportant=selected=>{
  const keepFilters=selected&&visible.some(group=>group.topic===selected)
  if(!keepFilters){
   if(filtering&&(searchQuery.trim()||importance!=='high')&&!previousFilters)previousFilters={searchQuery,importance}
   searchQuery=''
   importance='high'
  }
  setTopic(selected)
  if(selected&&keepFilters){
   $('#tickets-heading').focus({preventScroll:true})
   $('.topic-row.active').scrollIntoView({block:'start'})
  }else{
   focusDropdown($('#importance'))
   $('.topic-filters').scrollIntoView({block:'start'})
  }
 }
 const moreTopics=$('#more-topics')
 if(moreTopics)moreTopics.onclick=()=>showImportant('')
 const restore=$('#restore-filters')
 if(restore)restore.onclick=()=>{
  searchQuery=previousFilters.searchQuery
  importance=previousFilters.importance
  previousFilters=null
  setTopic('')
  $('#topic-search').focus()
 }
 $('#info').onclick=()=>setMethodOpen($('#method').hidden)
 board.querySelectorAll('[data-top-sort]').forEach(btn=>btn.onclick=()=>{
  const key=btn.dataset.topSort
  topDescending=key===topSort?!topDescending:true
  topSort=key
  render()
  $(`[data-top-sort="${key}"]`).focus({preventScroll:true})
 })
 const setTopic=selected=>{
  topic=selected
  page=1
  ticketControls={...defaultTicketControls}
  render({opening:Boolean(selected)})
 }
 board.querySelectorAll('.topic-row').forEach(row=>row.onclick=event=>{
  const selected=row.querySelector('[data-topic]').dataset.topic
  const previousTop=row.getBoundingClientRect().top
  setTopic(selected===topic?'':selected)
  const toggle=[...board.querySelectorAll('[data-topic]')].find(button=>button.dataset.topic===selected)
  // Re-rendering replaces the button; retain its focus without drawing a keyboard ring for a pointer click.
  if(event.detail>0){
   toggle.classList.add('pointer-focus')
   const clearPointerFocus=()=>toggle.classList.remove('pointer-focus')
   toggle.addEventListener('keydown',clearPointerFocus,{once:true})
   toggle.addEventListener('blur',clearPointerFocus,{once:true})
  }
  toggle.focus({preventScroll:true})
  // The selected row may move when a different topic above it collapses. Keep the
  // tapped row at its previous position rather than sending the user back up.
  const newTop=toggle.closest('.topic-row').getBoundingClientRect().top
  window.scrollBy({top:newTop-previousTop,left:0,behavior:'instant'})
 })
 const mainTopic=$('[data-main-topic]')
 if(mainTopic)mainTopic.onclick=()=>showImportant(mainTopic.dataset.mainTopic)
 board.querySelectorAll('[data-ticket-control]').forEach(select=>select.onchange=()=>{
  const key=select.dataset.ticketControl
  ticketControls[key]=select.value
  page=1
  render()
  focusDropdown($(`[data-ticket-control="${key}"]`))
 })
 const reset=$('#reset-ticket-filters')
 if(reset)reset.onclick=()=>{
  ticketControls={...defaultTicketControls,order:ticketControls.order}
  page=1
  render()
  focusDropdown($('[data-ticket-control="company"]'))
 }
 board.querySelectorAll('[data-ticket]').forEach(btn=>btn.onclick=()=>openTicket(listedTickets[Number(btn.dataset.ticket)]))
 if(pages>1)for(const step of ['back','next'])$('#'+step).onclick=()=>{
  page+=step==='next'?1:-1
  render()
  $('#tickets-heading').focus()
 }
}
function ticketList(topicTickets,group,tickets,matchCount,pages,totalCount){
 const companies=[...new Set(topicTickets.map(r=>r.client))].sort((a,b)=>a.localeCompare(b,'ru'))
 const priorities=group.visiblePriorities.filter(([name])=>topicTickets.some(ticket=>ticketPriority(ticket)===name)).map(([value])=>[priorityFilterPrefix+value,value])
 if(topicTickets.some(r=>!ticketPriority(r)))priorities.push([priorityFilterPrefix,'No priority'])
 const select=(key,label,options)=>ticketSelect(key,label,options,ticketControls[key])
 const canReset=Boolean(ticketControls.company||ticketControls.priority)
 return `<h3 id="tickets-heading" tabindex="-1">Tickets in “${escapeHtml(topicLabel(topic))}”</h3>
 <div class="ticket-controls" role="group" aria-label="Ticket filters and sorting">
  ${select('company','Company',[['','All companies'],...companies.map(value=>[value,value])])}
  ${select('priority','Jira priority',[['','All priorities'],...priorities])}
  ${select('order','Sort by',[['newest','Newest first'],['oldest','Oldest first'],['priority','Jira priority']])}
 </div>
 <div class="ticket-results"><p role="status">Found ${matchCount} of ${totalCount}</p>
 ${canReset?'<button id="reset-ticket-filters">Reset filters</button>':''}</div>
 ${matchCount?`<div class="topic-ticket-list-wrap">${ticketListHeader()}<ul class="topic-ticket-list">${tickets.map((r,index)=>ticketRow(r,index,searchQuery,r.id===selectedTicket?.id)).join('')}</ul></div>`:'<p class="ticket-empty">No matching tickets</p>'}
 ${pages>1?ticketPagination(page,pages):''}`
}
function selectedTicketContent({mobile=false}={}){
 return ticketDrawerContent(selectedTicket,{query:searchQuery,otherCount:view.rows.filter(t=>t.topic===selectedTicket.topic).length-1,mobile})
}
function syncTicketModal(){
 if(!selectedTicket||desktopTicketView.matches){
  if(drawer.open)drawer.close()
  drawer.replaceChildren()
  return
 }
 drawer.innerHTML=selectedTicketContent({mobile:true})
 drawer.querySelector('.drawer-back').onclick=()=>closeTicket()
 // Focus the modal itself instead of automatically highlighting its close control.
 if(!drawer.open)drawer.showModal()
}
function focusTicketPanel(){
 if(desktopTicketView.matches)$('#ticket-panel')?.querySelector('button')?.focus({preventScroll:true})
 else drawer.focus({preventScroll:true})
}
function openTicket(r){
 if(!currentUser||!r)return
 ticketReturnScroll={x:window.scrollX,y:window.scrollY}
 selectedTicket=r
 render()
 focusTicketPanel()
}
function closeTicket(){
 if(!selectedTicket)return
 const {id,topic:ticketTopic}=selectedTicket
 const restoreScroll=drawer.open?ticketReturnScroll:null
 ticketReturnScroll=null
 selectedTicket=null
 if(drawer.open)drawer.close()
 render()
 const trigger=[...board.querySelectorAll('[data-ticket-id]')].find(button=>button.dataset.ticketId===id)
 const topicToggle=[...board.querySelectorAll('[data-topic]')].find(button=>button.dataset.topic===ticketTopic)
 ;(trigger??topicToggle??$('#topic-search'))?.focus({preventScroll:true})
 if(restoreScroll)window.scrollTo({left:restoreScroll.x,top:restoreScroll.y,behavior:'instant'})
}
drawer.addEventListener('cancel',event=>{event.preventDefault();closeTicket()})
drawer.onclick=e=>{if(e.clientX<drawer.getBoundingClientRect().left)closeTicket()}
desktopTicketView.addEventListener('change',()=>{
 if(!selectedTicket||!currentUser)return
 if(!desktopTicketView.matches)ticketReturnScroll={x:window.scrollX,y:window.scrollY}
 render()
 focusTicketPanel()
})

const authPanel=$('#auth-panel'),authForm=$('#auth-form'),authStatus=$('#auth-status')
const accountControls=$('#account-controls'),accountStatus=$('#account-status')
const loginButton=$('#sign-in'),logoutButton=$('#sign-out')
const profileButton=$('#account-profile'),profilePopover=$('#account-popover')
const mobileHeader=matchMedia('(max-width:650px)')
function showProfile(open){
 const visible=Boolean(open&&mobileHeader.matches&&!accountControls.hidden)
 profilePopover.hidden=!visible
 profileButton.setAttribute('aria-expanded',String(visible))
}
profileButton.addEventListener('click',()=>showProfile(profilePopover.hidden))
document.addEventListener('pointerdown',event=>{
 if(!profilePopover.hidden&&!profileButton.contains(event.target)&&!profilePopover.contains(event.target))showProfile(false)
})
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&!profilePopover.hidden){
  showProfile(false)
  profileButton.focus({preventScroll:true})
 }
})
mobileHeader.addEventListener('change',()=>showProfile(false))
const emailInput=authForm.elements.namedItem('email'),passwordInput=authForm.elements.namedItem('password')

const passwordToggle=$('#toggle-password')
function showPassword(visible){
 passwordInput.type=visible?'text':'password'
 passwordToggle.setAttribute('aria-pressed',String(visible))
 const label=visible?'Hide password':'Show password'
 passwordToggle.setAttribute('aria-label',label)
 passwordToggle.title=label
 passwordToggle.querySelector('.eye-slash').toggleAttribute('hidden',!visible)
}
passwordToggle.onclick=()=>showPassword(passwordInput.type==='password')

let demoEmail='',demoPassword='',loginBusy=false
const hasDemoCredentials=()=>Boolean(demoEmail&&demoPassword)
const syncLoginButton=()=>{
 loginButton.disabled=loginBusy||!supabase||!authReady||Boolean(currentUser)||!emailInput.value.trim()||!passwordInput.value
 if(hasDemoCredentials()){
  loginButton.textContent=loginBusy?'Entering demo…':'Enter demo'
  loginButton.setAttribute('aria-busy',String(loginBusy))
 }
}
authForm.addEventListener('input',syncLoginButton)
authForm.addEventListener('change',syncLoginButton)

const resetDemoCopy=bindDemoCopy($('#auth-demo'),hasDemoCredentials)

// Публичный демонстрационный аккаунт: включается только явно.
if(import.meta.env.VITE_PUBLIC_DEMO==='true'){
 const email=import.meta.env.VITE_DEMO_EMAIL,password=import.meta.env.VITE_DEMO_PASSWORD
 if(email&&password){
  if(email===password){
   $('#demo-shared-value').textContent=email
   $('#demo-shared').hidden=false
  }else{
   $('#demo-email').textContent=email
   $('#demo-password').textContent=password
   $('#demo-separate').hidden=false
  }
  $('#auth-demo').hidden=false
  $('#auth-instructions').textContent='Use only the demo credentials below to sign in. You do not need to enter your own personal details.'
  demoEmail=email
  demoPassword=password
  $('#auth-heading').textContent='Enter the Signal demo'
  syncLoginButton()
 }
}

function applySession(session){
 const next=session?.user&&!session.user.is_anonymous?session.user:null
 if(authReady&&next?.id===currentUser?.id)return
 authReady=true
 currentUser=next
 authEpoch++
 selectedTicket=null
 if(drawer.open)drawer.close()
 drawer.replaceChildren()
 board.replaceChildren()
 board.hidden=true
 loadPanel.hidden=true
 previousFilters=null
 searchQuery=''
 importance=''
 ticketControls={...defaultTicketControls}
 topSort='label'
 topDescending=true
 topic=''
 page=1
 data=coverage=view=undefined
 accountStatus.textContent=''
 accountControls.hidden=!next
 showProfile(false)
 $('#account-email').textContent=$('#account-popover-email').textContent=next?.email??''
 showPassword(false)
 passwordInput.value=next?'':demoPassword
 if(!next)emailInput.value=demoEmail
 authPanel.hidden=Boolean(next)
 authForm.hidden=Boolean(next)
 resetDemoCopy()
 $('#page-header').classList.toggle('login-logo-wave',!next)
 authStatus.textContent=''
 authStatus.removeAttribute('data-state')
 syncLoginButton()
 if(next)loadDashboard()
}
authForm.onsubmit=async event=>{
 event.preventDefault()
 if(!supabase||loginButton.disabled)return
 loginBusy=true
 syncLoginButton()
 emailInput.disabled=passwordInput.disabled=true
 authStatus.removeAttribute('data-state')
 authStatus.textContent=hasDemoCredentials()?'':'Signing in…'
 try{
  const {data,error}=await supabase.auth.signInWithPassword({email:emailInput.value.trim(),password:passwordInput.value})
  if(error)throw error
  if(!data.session||data.session.user?.is_anonymous)throw new Error('Sign-in unavailable.')
  applySession(data.session)
 }catch(error){
  if(!currentUser){
   authStatus.dataset.state='error'
   authStatus.textContent=error?.code==='invalid_credentials'?(hasDemoCredentials()?'Copy the demo credentials provided below and try again.':'Incorrect email or password.'):
    error?.code==='email_not_confirmed'?'The account email is not confirmed. Contact your administrator.':
    hasDemoCredentials()?'Could not sign in right now. Check your connection and try again.':'Could not sign in. Check your credentials and internet connection.'
  }
 }finally{
  if(currentUser)passwordInput.value=''
  loginBusy=false
  emailInput.disabled=passwordInput.disabled=false
  syncLoginButton()
 }
}
logoutButton.onclick=async()=>{
 showProfile(false)
 logoutButton.disabled=true
 accountStatus.textContent='Signing out…'
 try{
  const {error}=await supabase.auth.signOut({scope:'local'})
  if(error)throw error
  applySession(null)
 }catch{
  if(currentUser)accountStatus.textContent='Could not sign out. Please try again.'
 }finally{logoutButton.disabled=false}
}
try{
 supabase=createSignalClient()
 supabase.auth.onAuthStateChange((_event,session)=>applySession(session))
}catch{
 authStatus.dataset.state='error'
 authStatus.textContent='Could not configure the connection. Check .env.local and restart the app.'
}

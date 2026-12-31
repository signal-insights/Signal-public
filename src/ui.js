import {searchable,ticketPriority} from './analytics.js'
import {topicLabel} from './topic-labels.js'

export const formatDate=date=>date.split('-').reverse().join('.')
export const escapeHtml=value=>value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char])
export const importanceLabels={high:'High',medium:'Medium',low:'Low',unknown:'No data'}
export const noPriorityData='No priority data'

const closeIcon='<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M3 3l10 10M13 3 3 13"/></svg>'
const backIcon='<svg class="drawer-back-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M13 8H3m0 0 4-4M3 8l4 4"/></svg>'
const jiraPriorityStyles=new Set(['blocker','critical','major','minor'])

export function priorityChip(name,count){
 const level=name.trim().toLowerCase()
 const style=jiraPriorityStyles.has(level)?level:'other'
 const text=`${escapeHtml(name)}${count==null?'':` <span class="jira-priority-count">${count}</span>`}`
 const content=style==='other'?text:`<span class="jira-priority-dot" aria-hidden="true"></span><span class="jira-priority-text">${text}</span>`
 return `<span class="jira-priority jira-priority--${style}">${content}</span>`
}

export function importanceBadge(priority){
 return `<span class="priority-badge priority-badge--${priority}">${importanceLabels[priority]}</span>`
}

function topicPriorities(group){
 if(!group.hasPriorityData)return `<span class="inner-priorities-empty">${noPriorityData}</span>`
 return group.visiblePriorities.map(([name,count])=>priorityChip(name,count)).join(' ')
}

export function renderOptions(options,selected=''){
 return options.map(([value,name])=>`<option value="${escapeHtml(value)}"${selected===value?' selected':''}>${escapeHtml(name)}</option>`).join('')
}

export function topicSearch(value=''){
 return `<div class="search-field"><svg class="topic-search-icon" aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="7" cy="7" r="4"/><path d="M10 10l3 3"/></svg><input class="control" type="search" id="topic-search" placeholder="Search topics and tickets" aria-label="Search topics and tickets" value="${escapeHtml(value)}"><button type="button" class="search-clear" aria-label="Clear search"${value?'':' hidden'}>${closeIcon}</button></div>`
}

export function dropdown({id='',label,options,selected='',key='',controls=''}){
 return `<select class="control" ${id?`id="${escapeHtml(id)}"`:''} aria-label="${escapeHtml(label)}"${key?` data-ticket-control="${escapeHtml(key)}"`:''}${controls?` aria-controls="${escapeHtml(controls)}"`:''}>${renderOptions(options,selected)}</select>`
}

export function importanceSelect(value='',includeUnknown=false){
 const labels=Object.entries(importanceLabels).filter(([level])=>level!=='unknown'||includeUnknown||value==='unknown')
 return dropdown({id:'importance',label:'Topic importance',options:[['','Any importance'],...labels],selected:value})
}

export function dropdownOption(name,index,selected=false,id=''){
 return `<div class="dropdown-option" role="option" id="${escapeHtml(id)}" data-option="${index}" aria-selected="${selected}"><span>${escapeHtml(name)}</span><span class="dropdown-check" aria-hidden="true">✓</span></div>`
}
export function dropdownMenu(options,selectedIndex,id,label){
 return `<div class="dropdown-menu" id="${escapeHtml(id)}" role="listbox" aria-label="${escapeHtml(label)}" hidden>${options.map((name,i)=>dropdownOption(name,i,i===selectedIndex,`${id}-${i}`)).join('')}</div>`
}

export function ticketSelect(key,label,options,selected=''){
 return `<div class="ticket-control"><span>${escapeHtml(label)}</span>${dropdown({label,options,selected,key})}</div>`
}

export function ticketPagination(page,pages){
 return `<nav aria-label="Ticket pages"><button id="back" ${page===1?'disabled':''}>← Back</button> ${page} of ${pages} <button id="next" ${page===pages?'disabled':''}>Next →</button></nav>`
}

export function ticketMessage(message,query='',preview=false){
 const term=searchable(query.trim())
 if(!term)return escapeHtml(message)
 const text=searchable(message)
 let match=text.indexOf(term)
 if(match<0)return escapeHtml(message)

 let cursor=0
 let html=''
 if(preview&&match>18){
  const context=message.slice(match-16,match)
  const boundary=context.search(/\s/)
  cursor=boundary<0?match:match-16+boundary+1
  html='… '
 }
 while(match>=0){
  html+=escapeHtml(message.slice(cursor,match))
  cursor=match+term.length
  html+='<mark>'+escapeHtml(message.slice(match,cursor))+'</mark>'
  match=text.indexOf(term,cursor)
 }
 return html+escapeHtml(message.slice(cursor))
}

// Accept ordinary addresses for mailto, never a URL, header parameters, or control characters.
const safeContactEmail=email=>/^[A-Za-z0-9][A-Za-z0-9._+-]{0,63}@(?!-)(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/.test(email)

export function ticketDrawerContent(ticket,{query='',otherCount=0,mobile=false}={}){
 const priority=ticketPriority(ticket)
 const name=ticket.contactName?.trim()??'',email=ticket.contactEmail?.trim()??''
 const contactEmail=email?(safeContactEmail(email)?`<a class="drawer-value drawer-contact-email" href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>`:`<div class="drawer-value">${escapeHtml(email)}</div>`):''
 const content=`<div class="drawer-header">
  <div class="line"><span class="drawer-ticket-id">${escapeHtml(ticket.id)}</span>${mobile?'':`<button type="button" aria-label="Close">${closeIcon}</button>`}</div>
  <h2 id="drawer-title">${escapeHtml(ticket.client)}</h2>
  <p class="drawer-ticket-meta"><time datetime="${escapeHtml(ticket.date)}">${formatDate(ticket.date)}</time><span>Status: ${escapeHtml(ticket.status.charAt(0).toUpperCase()+ticket.status.slice(1))}</span>${priority?priorityChip(priority):`<span>${noPriorityData}</span>`}</p>
 </div>
 <div class="drawer-body">
  <section class="drawer-section" aria-labelledby="drawer-topic-heading">
   <h3 id="drawer-topic-heading">Topic</h3><div class="drawer-value">${escapeHtml(topicLabel(ticket.topic))}</div>
  </section>
  <section class="drawer-section" aria-labelledby="drawer-message-heading">
   <h3 id="drawer-message-heading">Description</h3><article>${ticketMessage(ticket.message,query)}</article>
  </section>
  <section class="drawer-section drawer-contact" aria-labelledby="drawer-contact-heading">
   <h3 id="drawer-contact-heading">Contact</h3>
   <div class="drawer-contact-details">${name||email?`${name?`<div class="drawer-value">${escapeHtml(name)}</div>`:''}${contactEmail}`:'<div class="drawer-value drawer-contact-empty">No contact specified</div>'}</div>
  </section>
 </div>
 <p>Other tickets in this topic — ${otherCount}</p>`
 return mobile?`<div class="drawer-content">${content}</div><div class="drawer-actions"><button type="button" class="drawer-back">${backIcon}<span>Back to tickets</span></button></div>`:content
}

export function topicRow(group,{expanded=false,opening=false,detailsId,matchCount}){
 return `<tr role="row" class="topic-row${opening&&expanded?' opening':''}${expanded?' active':''}">
  <th scope="row" role="rowheader"><button class="topic-toggle" data-topic="${escapeHtml(group.topic)}" aria-controls="${escapeHtml(detailsId)}" aria-expanded="${expanded}">
   <span class="topic-chevron" aria-hidden="true"></span>
   <span>${escapeHtml(topicLabel(group.topic))}</span>
  </button></th>
  <td role="cell" class="topic-importance">${importanceBadge(group.priority)}</td>
  <td role="cell" class="topic-metric"><span class="mobile-label">Companies</span>${group.companies}</td>
  <td role="cell" class="topic-metric"><span class="mobile-label">Tickets</span>${matchCount===undefined?group.count:`${matchCount} of ${group.count}`}</td>
  <td role="cell" class="topic-priorities"><span class="inner-priorities">${topicPriorities(group)}</span></td>
 </tr>`
}

export function ticketListHeader(){
 return `<div class="topic-ticket-header" aria-hidden="true"><span>Ticket</span><span>Company</span><span>Description</span><span>Date</span><span>Jira priority</span></div>`
}

export function ticketRow(ticket,index,query='',selected=false){
 const priority=ticketPriority(ticket)
 return `<li><button class="topic-ticket" data-ticket="${index}" data-ticket-id="${escapeHtml(ticket.id)}"${selected?' aria-current="true"':''}>
  <span class="ticket-id">${escapeHtml(ticket.id)}</span>
  <span class="ticket-company">${escapeHtml(ticket.client)}</span>
  <span class="ticket-preview">${ticketMessage(ticket.message,query,true)}</span>
  <span class="ticket-date">${formatDate(ticket.date)}</span>
  <span class="ticket-meta">
   ${priority?priorityChip(priority):'<span class="inner-priorities-empty">—</span>'}
  </span>
 </button></li>`
}

function metricCard([label,value]){
 return `<div class="stat">
  <span class="stat-label">${label}</span>
  <strong>${value}</strong>
 </div>`
}
const pluralRules=new Intl.PluralRules('en')
function quantity(count,forms){
 return `${count} ${forms[pluralRules.select(count)]}`
}
export function importantTopicsCard(groups){
 const important=groups.filter(group=>group.priority==='high')
  .sort((a,b)=>b.companies-a.companies||
   b.count-a.count||a.topic.localeCompare(b.topic,'ru'))
 const first=important[0]
 const blockers=first?.visiblePriorities.reduce((count,[name,total])=>
  name.trim().toLowerCase()==='blocker'?count+total:count,0)
 return `<section class="important-topics" aria-labelledby="important-topics-heading">
  <div class="line">
   <h2 id="important-topics-heading">High importance</h2>
   ${important.length>1?`<button id="more-topics" aria-label="Show all high-importance topics in the table (${important.length})">All ${important.length} →</button>`:''}
  </div>
  ${first?`<button class="main-topic" type="button" data-main-topic="${escapeHtml(first.topic)}">
   <span class="main-topic-content">
    <span class="main-topic-title"><strong>${escapeHtml(topicLabel(first.topic))}</strong></span>
    <span class="main-topic-meta">
     ${blockers?priorityChip('Blocker',blockers):''}
     <span>${quantity(first.count,{one:'ticket',other:'tickets'})}</span>
    </span>
   </span>
  </button>`:'<p class="important-topics-empty">No topics with Blocker during this period</p>'}
 </section>`
}
export function indicators({rows,companies,groups}){
 return `<div class="stats" role="group" aria-label="Period summary">${[
  ['Tickets',rows],['Companies',companies],['Topics',groups]
 ].map(metricCard).join('')}</div>`
}

export function tableHeader(topSort='label',topDescending=true){
 const rankHeader=(key,label)=>{
  const active=key===topSort
  const order=topDescending?'descending':'ascending'
  const path=active?(topDescending?'M6 2v8M3.5 7.5 6 10l2.5-2.5':'M6 10V2M3.5 4.5 6 2l2.5 2.5'):'M6 2v8M3.5 4.5 6 2l2.5 2.5M3.5 7.5 6 10l2.5-2.5'
  return `<button data-top-sort="${key}" aria-label="${label}${active?', '+order:''}">${label}<svg class="sort-icon" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg></button>`
 }
 const sortDirection=key=>topSort===key?(topDescending?'descending':'ascending'):'none'
 return `<thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">Topic</th><th scope="col" role="columnheader" aria-sort="${sortDirection('label')}">${rankHeader('label','Importance')}</th><th scope="col" role="columnheader" aria-sort="${sortDirection('companies')}">${rankHeader('companies','Companies')}</th><th scope="col" role="columnheader" aria-sort="${sortDirection('count')}">${rankHeader('count','Tickets')}</th><th scope="col" role="columnheader">Jira priorities</th></tr></thead>`
}

const shortEnglishMonth=new Intl.DateTimeFormat('en-US',{month:'short',timeZone:'UTC'})
function formatPeriodDate(date,showYear){
 const [year,,day]=date.split('-')
 return `${Number(day)} ${shortEnglishMonth.format(new Date(date+'T00:00:00Z'))}${showYear?' '+year:''}`
}
export function dashboardPeriod(start,end){
 const sameYear=start.slice(0,4)===end.slice(0,4)
 return `<div class="dashboard-period">
  <h1 id="dashboard-title" class="visually-hidden" tabindex="-1">Tickets</h1>
  <div class="period-line">
   <p class="period-description">Open tickets <span aria-hidden="true">·</span> <span class="period-dates" aria-label="Data period"><time datetime="${start}">${formatPeriodDate(start,!sameYear)}</time> – <time datetime="${end}">${formatPeriodDate(end,true)}</time></span> <span aria-hidden="true">·</span> <span class="period-demo">Synthetic demo data</span></p>
  </div>
 </div>`
}

export function topicsPanel({content,ticketContent=''}){
 return `<div class="workspace${ticketContent?' has-ticket':''}"><section class="panel" aria-labelledby="topics-heading"><div class="panel-heading">
  <h2 id="topics-heading">Ticket topics</h2>
  <button id="info" type="button" aria-controls="method" aria-expanded="false">How is importance determined?</button>
 <aside id="method" aria-label="Importance rules" hidden>
  <p>Topic importance is based on the most severe Jira priority among open tickets:</p>
  <ul>
   <li><b>High</b> — at least one Blocker.</li>
   <li><b>Medium</b> — at least one Critical, but no Blocker.</li>
   <li><b>Low</b> — only Major or Minor.</li>
  </ul>
  <p>The number of tickets and companies does not affect importance. If priorities are missing or unknown and there is no Blocker or Critical, we show “No data”.</p>
 </aside>
 </div>
  ${content}
 </section>${ticketContent?`<aside id="ticket-panel" class="ticket-panel" aria-labelledby="drawer-title">${ticketContent}</aside>`:''}</div>`
}

export function pageHeader(){
 return `<header><div class="wrap"><a href="./" aria-label="Signal, home"><svg width="35" height="36" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="5.6" stroke-linecap="round"><path d="M4 17v4"/><path d="M13 8v20"/><path d="M22 4v23"/><path d="M31 13v6"/></svg>Signal</a><span>Open ticket analytics</span><button type="button" id="theme-toggle" hidden aria-label="Dark theme" aria-pressed="true" title="Switch to light theme"><svg class="theme-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg><svg class="theme-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20.9 13.35A9 9 0 0 1 10.65 3.1a9 9 0 1 0 10.25 10.25Z"/></svg></button><div id="account-controls" hidden><span id="account-email"></span><button type="button" id="account-profile" aria-label="Profile" aria-expanded="false" aria-controls="account-popover"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="8" r="3"/><path d="M5 20v-1a7 7 0 0 1 14 0v1"/></svg></button><button type="button" id="sign-out">Sign out</button><div id="account-popover" hidden><span id="account-popover-email"></span></div><span id="account-status" role="status"></span></div></div></header>`
}

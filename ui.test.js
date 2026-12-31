import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {dropdown,dropdownMenu,dropdownOption,topicSearch,tableHeader,indicators,topicsPanel,dashboardPeriod,pageHeader,importanceSelect,importanceBadge,importantTopicsCard,priorityChip,ticketDrawerContent,ticketListHeader,ticketRow} from './src/ui.js'

test('dropdown retains selected value and escapes options',()=>{
 const html=dropdown({id:'importance',label:'Важность',options:[['','Любая'],['other','<Другое>']],selected:'other'})
 assert.match(html,/value="other" selected/)
 assert.match(html,/&lt;Другое&gt;/)
 assert.match(html,/aria-label="Важность"/)
})

test('custom menu contains all options and one selected option',()=>{
 const html=dropdownMenu(['Любая важность','Высокая','Средняя','Низкая'],2,'importance-options','Важность')
 assert.equal((html.match(/role="option"/g)||[]).length,4)
 assert.equal((html.match(/aria-selected="true"/g)||[]).length,1)
 assert.match(html,/id="importance-options-2".*aria-selected="true"/)
 assert.ok(!dropdownOption('<script>',0).includes('<script>'))
})

test('search has an explicit clear control for both empty and filled states',()=>{
 assert.match(topicSearch(),/<svg class="topic-search-icon" aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 16 16"/)
 assert.match(topicSearch(),/aria-label="Clear search" hidden/)
 assert.match(topicSearch('Почта'),/value="Почта"/)
 assert.match(topicSearch('Почта'),/aria-label="Clear search"><svg width="16" height="16"/)
 assert.doesNotMatch(topicSearch('Почта'),/aria-label="Clear search" hidden/)
})

test('shared components have the expected structure and dynamic data',()=>{
 assert.equal((indicators({rows:0,companies:0,groups:0}).match(/class="stat"/g)||[]).length,3)
 assert.equal((tableHeader().match(/role="columnheader"/g)||[]).length,5)
 assert.match(tableHeader('companies',false),/aria-sort="ascending"/)
 assert.match(dashboardPeriod('2026-11-16','2026-12-15'),/16 Nov/)
 assert.match(pageHeader(),/Open ticket analytics/)
})

test('table sort displays compact accessible SVG icons for all three sort states',()=>{
 const paths={none:'M6 2v8M3.5 4.5 6 2l2.5 2.5M3.5 7.5 6 10l2.5-2.5',ascending:'M6 10V2M3.5 4.5 6 2l2.5 2.5',descending:'M6 2v8M3.5 7.5 6 10l2.5-2.5'}
 for(const [active,descending] of [['label',true],['companies',false],['count',true]]){
  const html=tableHeader(active,descending)
  const headers=[...html.matchAll(/aria-sort="(none|ascending|descending)"><button data-top-sort="(\w+)" aria-label="([^"]+)">[^<]+<svg class="sort-icon" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" focusable="false"[^>]+><path d="([^"]+)"/g)]
  assert.equal(headers.length,3)
  for(const [,state,key,label,path] of headers){
   assert.equal(state,key===active?(descending?'descending':'ascending'):'none')
   assert.equal(path,paths[state])
   if(state!=='none')assert.ok(label.includes(descending?'descending':'ascending'))
  }
 }
})

test('header no longer includes a period selector',()=>{
 assert.doesNotMatch(pageHeader(),/period-select|dashboard-header/)
 assert.match(pageHeader(),/id="sign-out"/)
})

test('ticket card shows full escaped request, theme, contact and context without keywords',()=>{
 const ticket={id:'CRM-0496',client:'Клевер',date:'2026-12-15',status:'open',priority:'Blocker',topic:'Интеграция с почтой',message:'Привет! <script>Письма</script>\nВторой абзац',hits:['почтой'],contactName:'Анна Соколова',contactEmail:'anna.sokolova@klever.example'}
 const html=ticketDrawerContent(ticket,{query:'Письма',otherCount:26})
 assert.match(html,/CRM-0496/);assert.match(html,/Клевер/);assert.match(html,/15\.12\.2026/)
 assert.match(html,/Status: Open/);assert.match(html,/Blocker/)
 assert.match(html,/Topic<\/h3><div class="drawer-value">Email integration/)
 assert.match(html,/Description<\/h3><article>Привет! &lt;script&gt;<mark>Письма<\/mark>&lt;\/script&gt;\nВторой абзац/)
 assert.match(html,/href="mailto:anna.sokolova@klever.example"/)
 assert.match(html,/Анна Соколова/);assert.match(html,/Other tickets in this topic — 26/)
 assert.doesNotMatch(html,/Keywords|<script>/)
 const mobile=ticketDrawerContent(ticket,{mobile:true})
 assert.doesNotMatch(mobile,/aria-label="Close"/)
 assert.match(mobile,/<button type="button" class="drawer-back"><svg class="drawer-back-icon" width="16" height="16"[^>]*aria-hidden="true" focusable="false"><path d="M13 8H3m0 0 4-4M3 8l4 4"\/><\/svg><span>Back to tickets<\/span><\/button>/)
 assert.match(mobile,/<div class="drawer-content">/)
 assert.doesNotMatch(html,/drawer-back|drawer-content/)
 assert.match(ticketRow(ticket,0),/data-ticket-id="CRM-0496"/)
 assert.doesNotMatch(ticketRow(ticket,0),/aria-current=/)
 assert.match(ticketRow(ticket,0,'',true),/data-ticket-id="CRM-0496" aria-current="true"/)
 const panel=topicsPanel({content:'table',ticketContent:html})
 assert.match(panel,/class="workspace has-ticket"/)
 assert.match(panel,/<aside id="ticket-panel" class="ticket-panel" aria-labelledby="drawer-title">/)
 assert.doesNotMatch(topicsPanel({content:'table'}),/ticket-panel|has-ticket/)
})

test('ticket contact safely supports missing or partial details and does not create unsafe mailto URLs',()=>{
 const ticket={id:'A',client:'А',date:'2026-12-15',status:'open',priority:'Major',topic:'Другое',message:'Текст',hits:[]}
 assert.match(ticketDrawerContent(ticket),/No contact specified/)
 const name=ticketDrawerContent({...ticket,contactName:'Анна <img src=x>'})
 assert.match(name,/Анна &lt;img src=x&gt;/);assert.doesNotMatch(name,/<img|href="mailto|No contact specified/)
 const email=ticketDrawerContent({...ticket,contactEmail:'hello+support@demo.example'})
 assert.match(email,/href="mailto:hello\+support@demo.example"/);assert.doesNotMatch(email,/No contact specified/)
 for(const malicious of ['attacker@demo.example?bcc=other@demo.example','attacker@demo.example%0D%0ABcc:other@demo.example','javascript:alert(1)','x" onclick="alert(1)@demo.example']){
  const html=ticketDrawerContent({...ticket,contactEmail:malicious})
  assert.doesNotMatch(html,/href="mailto:|<a class="drawer-value drawer-contact-email"/)
 }
})

test('unknown importance has a neutral state and only appears in the filter when needed',()=>{
 assert.match(importanceBadge('unknown'),/No data/)
 assert.doesNotMatch(importanceSelect(),/No data/)
 assert.match(importanceSelect('',true),/No data/)
})
test('important topics widget is empty when there is no Blocker even with many tickets',()=>{
 assert.match(importantTopicsCard([{topic:'Много',priority:'low',count:50,companies:30}]),/No topics with Blocker/)
})

test('Jira badges separate the aggregate count without brackets and omit it on individual tickets',()=>{
 const summary=priorityChip('Critical',3)
 assert.match(summary,/Critical <span class="jira-priority-count">3<\/span>/)
 assert.doesNotMatch(summary,/\(3\)/)
 assert.doesNotMatch(priorityChip('Blocker'),/jira-priority-count/)
})


test('the four established Jira priorities have one decorative dot and a single text block',()=>{
 for(const severity of ['Blocker','Critical','Major','Minor']){
  const html=priorityChip(severity,3)
  assert.match(html,new RegExp(`jira-priority--${severity.toLowerCase()}"`))
  assert.equal((html.match(/class="jira-priority-dot" aria-hidden="true"/g)||[]).length,1)
  assert.ok(html.includes(`<span class="jira-priority-text">${severity} <span class="jira-priority-count">3</span></span>`))
 }
 assert.doesNotMatch(priorityChip('Custom'),/jira-priority-dot/)
 assert.doesNotMatch(importanceBadge('high'),/jira-priority-dot/)
})

test('one shared period sits outside the topics panel and explains the scope',()=>{
 const period=dashboardPeriod('2026-09-17','2026-12-15')
 const panel=topicsPanel({content:'example'})
 assert.match(period,/Data period/)
 assert.match(period,/<h1 id="dashboard-title" class="visually-hidden" tabindex="-1">Tickets<\/h1>/)
 assert.match(period,/<p class="period-description">Open tickets <span aria-hidden="true">·<\/span> <span class="period-dates" aria-label="Data period"><time datetime="2026-09-17">17 Sep<\/time> – <time datetime="2026-12-15">15 Dec 2026<\/time><\/span> <span aria-hidden="true">·<\/span> <span class="period-demo">Synthetic demo data<\/span><\/p>/)
 assert.match(dashboardPeriod('2026-12-05','2027-01-03'),/<time datetime="2026-12-05">5 Dec 2026<\/time> – <time datetime="2027-01-03">3 Jan 2027<\/time>/)
 assert.doesNotMatch(panel,/<time|Data period/)
 assert.match(panel,/<h2 id="topics-heading">Ticket topics<\/h2>/)
 assert.match(panel,/aria-controls="method" aria-expanded="false"/)
 assert.match(panel,/<aside id="method" aria-label="Importance rules" hidden>/)
 assert.match(panel,/No data/)
})

test('metrics present labels before values',()=>{
 const html=indicators({rows:261,companies:40,groups:13})
 assert.match(html,/<span class="stat-label">Tickets<\/span>\s*<strong>261<\/strong>/)
 assert.match(html,/<span class="stat-label">Companies<\/span>\s*<strong>40<\/strong>/)
 assert.match(html,/<span class="stat-label">Topics<\/span>\s*<strong>13<\/strong>/)
})

test('important topic card shows blocker and ticket count without company count',()=>{
 const html=importantTopicsCard([{topic:'Импорт и экспорт',priority:'high',count:30,companies:22,visiblePriorities:[['Blocker',1]]}])
 assert.match(html,/Blocker/)
 assert.match(html,/30 tickets/)
 assert.match(html,/<span class="main-topic-title"><strong>Import and export<\/strong><\/span>/)
 assert.doesNotMatch(html,/main-topic-arrow/)
 assert.doesNotMatch(html,/22 companies/)
})

test('important topics link explains the destination and retains its count',()=>{
 const groups=[1,2].map(n=>({topic:'Тема '+n,priority:'high',count:10,companies:n,visiblePriorities:[['Blocker',1]]}))
 const html=importantTopicsCard(groups)
 assert.match(html,/aria-labelledby="important-topics-heading"/)
 assert.match(html,/<h2 id="important-topics-heading">High importance<\/h2>/)
 assert.match(html,/All 2 →/)
 assert.match(html,/Show all high-importance topics in the table \(2\)/)
})

test('ticket list provides lightweight non-sortable column headings in display order',()=>{
 const html=ticketListHeader()
 assert.match(html,/<span>Ticket<\/span><span>Company<\/span><span>Description<\/span><span>Date<\/span><span>Jira priority<\/span>/)
 assert.doesNotMatch(html,/<button|data-top-sort/)
})


test('approved radius scale is generated and used by component styles',()=>{
 const read=name=>fs.readFileSync(new URL(name,import.meta.url),'utf8')
 const radii=JSON.parse(read('./tokens/signal.tokens.json')).radius
 const values=Object.entries(radii).filter(([key])=>key!=='$type')
 assert.deepEqual(values.map(([key])=>Number(key)),[4,8,12,16,20,24])
 const css=read('./src/design-tokens.css'), components=read('./src/style.css')
 for(const [key,token] of values)assert.ok(css.includes('--radius-'+key+':'+token.$value.value+token.$value.unit+';'))
 for(const match of components.matchAll(/border-(?:[\w-]+-)?radius\s*:\s*([^;}\n]+)/g)){
  assert.doesNotMatch(match[1],/(?<![\w-])(?:4|8|12|16|20|24)px\b/,'Scale radii must use generated variables')
  for(const [,key] of match[1].matchAll(/var\(--radius-(\d+)\)/g))assert.ok(radii[key])
 }
})

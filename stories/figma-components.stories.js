import {dropdown,dropdownMenu,dropdownOption,topicSearch,pageHeader,tableHeader,topicRow,ticketRow,topicsPanel,priorityChip,importanceBadge,importantTopicsCard,indicators,importanceSelect} from '../src/ui.js'
import {preview} from './examples.js'

export default {
 title:'Signal/Components',

}
const names=['Any importance','High','Medium','Low']
const options=names.map((name,i)=>[String(i),name])
const group={topic:'Интеграция с почтой',priority:'high',count:16,companies:14,hasPriorityData:true,hasBlocker:true,visiblePriorities:[['Blocker',1],['Critical',3],['Major',12]]}
const ticket={id:'CRM-0496',client:'Клевер',date:'2026-12-15',message:'Привет! Письма из корпоративной почты не попадают в сделки.',priority:'Blocker'}
const menu=()=>dropdownMenu(names,0,'example-options','Importance').replace(' hidden>','>')
const table=(body='')=>`<table class="topics-table">${tableHeader()}${body}</table>`
const row=(expanded=false)=>`<tbody>${topicRow(group,{detailsId:'example-details',expanded})}</tbody>`

export const Dropdown={name:'01 · Dropdown',render:()=>preview(dropdown({label:'Importance',options,selected:'0'}),{width:195})}
export const DropdownMenu={name:'02 · Dropdown Menu',render:()=>preview(`<div class="dropdown-menu-example">${menu()}</div>`,{width:195})}
export const DropdownOption={name:'03 · Dropdown Option',render:()=>preview(`<div class="dropdown-menu-example" role="listbox" aria-label="Options">${dropdownOption('Any importance',0,true,'example-selected')}${dropdownOption('High',1,false,'example-unselected')}</div>`,{width:195})}
export const SearchField={name:'04 · Search Field',render:()=>preview(topicSearch(),{width:308})}
export const PageHeader={name:'05 · Page Header',render:()=>preview(pageHeader(),{width:1440})}
export const TableHeader={name:'06 · Table Header',render:()=>preview(table())}
export const TableRow={name:'07 · Table Row',render:()=>preview(`<table class="topics-table">${row()}</table>`)}
export const TableRowExpanded={name:'07a · Table Row Expanded',render:()=>preview(`<table class="topics-table">${row(true)}</table>`)}
export const TicketRow={name:'08 · Ticket Row',render:()=>preview(`<ul class="topic-ticket-list">${ticketRow(ticket,0)}</ul>`)}
export const TopicsPanel={name:'09 · Ticket topics panel',render:()=>preview(topicsPanel({content:`<div class="topic-filters">${topicSearch()}${importanceSelect()}</div>${table(row())}`}))}
export const Jira={name:'10 · Jira',render:()=>preview(group.visiblePriorities.map(([name,count])=>priorityChip(name,count)).join(' '),{width:370})}
export const Priority={name:'11 · Priority',render:()=>preview(['high','medium','low'].map(importanceBadge).join(' '),{width:370})}
export const ImportantTopic={name:'12 · Important topic',render:()=>preview(importantTopicsCard([group]),{width:472})}
export const Indicators={name:'13 · Indicators',render:()=>preview(indicators({rows:74,companies:33,groups:13}),{width:710})}

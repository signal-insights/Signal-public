import {importanceSelect,ticketSelect,topicSearch} from '../src/ui.js'
import {preview} from './examples.js'

export default {
 title:'Signal/States/Fields',
 id:'signal-fields',

 render:({query='',importance=''})=>preview(`<div class="topic-filters">${topicSearch(query)}${importanceSelect(importance)}</div>`,{width:580}),
}

export const Empty={name:'Empty search and filter',args:{query:'',importance:''}}
export const Filled={name:'Filled search and selected importance',args:{query:'почта',importance:'high'}}
export const TicketFilters={
 name:'Ticket filters',

 render:()=>preview(`<div class="ticket-controls">
  ${ticketSelect('company','Company',[['','All companies'],['clover','Клевер']])}
  ${ticketSelect('priority','Jira priority',[['','All priorities'],['priority:Blocker','Blocker']], 'priority:Blocker')}
  ${ticketSelect('order','Sort by',[['newest','Newest first'],['oldest','Oldest first'],['priority','Jira priority']], 'newest')}
 </div>`,{width:700}),
}

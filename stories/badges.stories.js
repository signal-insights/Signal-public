import {importanceBadge,importanceLabels,noPriorityData,priorityChip} from '../src/ui.js'
import {preview} from './examples.js'

export default {
 title:'Signal/States/Badges',
 id:'signal-badges',
}

const priorities=[['Blocker',1],['Critical',3],['Major',12],['Minor',2]]

export const TopicImportance={
 name:'Topic importance',

 render:()=>preview(Object.keys(importanceLabels).map(importanceBadge).join(' ')),
}
export const JiraSummary={
 name:'Jira priorities with counts',

 render:()=>preview(`<div class="inner-priorities">${priorities.map(([name,count])=>priorityChip(name,count)).join(' ')}</div>`),
}
export const JiraTicket={
 name:'Individual ticket priorities',

 render:()=>preview(priorities.map(([name])=>priorityChip(name)).join(' ')),
}
export const Missing={
 name:'No priority data',

 render:()=>preview(`<span class="inner-priorities-empty">${noPriorityData}</span>`),
}

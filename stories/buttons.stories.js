import {ticketPagination} from '../src/ui.js'
import {preview} from './examples.js'

export default {
 title:'Signal/States/Buttons',
 id:'signal-buttons',
}

export const Pagination={
 name:'Pagination · first page',

 render:()=>preview(ticketPagination(1,4),{width:440}),
}
export const LastPage={
 name:'Pagination · last page',

 render:()=>preview(ticketPagination(4,4),{width:440}),
}

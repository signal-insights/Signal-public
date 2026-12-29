import {topicLabel} from './topic-labels.js'

const rules = [
 ['Импорт и экспорт','импорт экспорт загрузка_файла выгруз csv excel загрузить_файл'],
 ['Дублирование данных','дубл задво повторяющ объединить_контакт'],
 ['Права доступа','разрешен прав доступ видит_чужие'],
 ['Интеграция с почтой','письм почт синхронизация_почты ящик'],
 ['Отчёты и аналитика','отчет показател неверная_сумма конверси'],
 ['Фильтры и поиск','поиск фильтр найти_сделк'],
 ['Массовые операции','массов сразу_несколько выбрать_все'],
 ['Автоматизация','триггер автоматическая_задача сценари автоматизац'],
 ['Карточка сделки','поля_сделки история_изменений карточк'],
 ['Уведомления','оповещен уведомлен напоминан'],
 ['Производительность','тормоз зависа долго_загружается медленно'],
 ['Авторизация','не_могу_войти парол код_подтверждения авторизац']
]
export const other='Другое'
export function classify(message){
 const words=message.toLowerCase().replaceAll('ё','е').match(/[a-zа-я0-9]+/g)||[]
 let result={topic:other,hits:[]}, best=0
 for(const [topic,keys] of rules){
  const hits=new Set()
  let score=0
  for(const key of keys.split(' ')){
   const parts=key.split('_')
   const i=words.findIndex((_,i)=>parts.every((p,j)=>words[i+j]?.startsWith(p)))
   if(i<0)continue
   hits.add(words.slice(i,i+parts.length).join(' '))
   score+=parts.length>1?3:1
  }
  if(score>best){best=score;result={topic,hits:[...hits]}}
 }
 return result
}
export const shift=(day,n)=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10)
export function periodBounds(days,end){
 return {start:shift(end,1-days),end}
}
export function isCalendarDate(date){
 return typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&
  Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date
}
export class ExportMetadataError extends Error {}

// The dashboard uses the complete date range of the Jira export,
// regardless of how many days or tickets the range contains.
export function analysisPeriod(metadata){
 const {exportedAt,coverageStart}=metadata??{}
 if(!isCalendarDate(exportedAt)||!isCalendarDate(coverageStart)||coverageStart>exportedAt){
  throw new ExportMetadataError('Provide valid exportedAt and coverageStart dates in metadata.json.')
 }
 return {start:coverageStart,end:exportedAt,exportedAt}
}
const excludedStatuses=new Set(['resolved','closed'])
const priorityOrder=new Map(['blocker','critical','major','minor'].map((name,index)=>[name,index]))
const labelOrder={high:3,medium:2,low:1,unknown:0}
const priorityRank=name=>priorityOrder.get(name?.trim().toLowerCase())??priorityOrder.size
export const ticketPriority=ticket=>ticket.priority?.trim()?ticket.priority:''

// The urgency label is about Jira severity, not the volume of feedback.
export function topicImportance(tickets){
 const levels=tickets.map(ticket=>ticketPriority(ticket).trim().toLowerCase())
 if(levels.includes('blocker'))return 'high'
 if(levels.includes('critical'))return 'medium'
 // Missing and custom priority values must not silently become low urgency.
 if(levels.length&&levels.every(level=>level==='major'||level==='minor'))return 'low'
 return 'unknown'
}

function companyCount(rows){
 return new Set(rows.map(row=>row.companyId||row.client).filter(Boolean)).size
}

export function analyze(data,start,end){
 const rows=data.filter(r=>r.status&&!excludedStatuses.has(r.status)&&r.date>=start&&r.date<=end)
 const groups=[...new Set(rows.map(r=>r.topic))].map(topic=>{
  const list=rows.filter(r=>r.topic===topic)
  const count=list.length
  const priorities=new Map()
  for(const {priority} of list){
   if(priority?.trim())priorities.set(priority,(priorities.get(priority)??0)+1)
  }
  const hasBlocker=[...priorities.keys()].some(priority=>priority.trim().toLowerCase()==='blocker')
  const visiblePriorities=[...priorities].sort(([a],[b])=>{
   return priorityRank(a)-priorityRank(b)||a.localeCompare(b)
  })
  return {
   topic,count,companies:companyCount(list),hasBlocker,visiblePriorities,hasPriorityData:priorities.size>0,
   priority:topicImportance(list)
  }
 })
 return {rows,groups,companies:companyCount(rows)}
}

export const searchable=value=>value.toLowerCase().replaceAll('ё','е')

export function filterTopics({rows,groups},query,importance){
 const term=searchable(query.trim())
 const matchingRows=term?rows.filter(row=>
  searchable(row.topic).includes(term)||searchable(topicLabel(row.topic)).includes(term)||searchable(row.message).includes(term)
 ):rows
 const matchCounts=new Map()
 for(const row of matchingRows)matchCounts.set(row.topic,(matchCounts.get(row.topic)??0)+1)
 return {
  groups:groups.filter(group=>matchCounts.has(group.topic)&&(!importance||group.priority===importance)),
  matchCounts,rows:matchingRows
 }
}

export function filterTickets(tickets,{company='',priority=null,order='newest'}={}){
 return tickets.filter(ticket=>
  (!company||ticket.client===company)&&
  (priority===null||ticketPriority(ticket)===priority)
 ).sort((a,b)=>{
  const newest=b.date.localeCompare(a.date)||b.id.localeCompare(a.id,'ru')
  if(order==='priority')return priorityRank(ticketPriority(a))-priorityRank(ticketPriority(b))||newest
  return order==='oldest'?-newest:newest
 })
}

export function sortTopics(groups,key='label',descending=true){
 const direction=descending?1:-1
 return [...groups].sort((a,b)=>{
  const otherLast=Number(a.topic===other)-Number(b.topic===other)
  if(otherLast)return otherLast
  if(key==='label'&&(a.priority==='unknown')!==(b.priority==='unknown'))return Number(a.priority==='unknown')-Number(b.priority==='unknown')
  const label=labelOrder[b.priority]-labelOrder[a.priority]
  const count=b.count-a.count
  const blocker=Number(b.hasBlocker)-Number(a.hasBlocker)
  const alphabetical=a.topic.localeCompare(b.topic,'ru')
  if(key==='companies'){
   return direction*(b.companies-a.companies)||label||blocker||count||alphabetical
  }
  return key==='count'
   ?direction*count||label||blocker||alphabetical
   :direction*label||blocker||count||alphabetical
 })
}


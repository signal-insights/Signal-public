import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {analyze,classify,ExportMetadataError,analysisPeriod,filterTopics,filterTickets,periodBounds,shift,sortTopics} from './src/analytics.js'
import {parseTicketsCsv} from './src/csv.js'

const demo=parseTicketsCsv(readFileSync(new URL('./public/tickets.csv',import.meta.url),'utf8'))
const header='id,created,company,priority,status,text'

test('demo CSV preserves coverage and priorities by topic',()=>{
 assert.equal(demo.length,261)
 assert.deepEqual(new Set(demo.map(r=>r.priority)),new Set(['Blocker','Critical','Major','Minor']))
 assert.equal(new Set(demo.map(r=>r.id)).size,261)
 assert.ok(demo.every(r=>r.companyId))
 assert.ok(demo.every(r=>r.status==='open'),'The supplied export contains open tickets only')
 assert.equal(shift(demo[0].date,89),demo.at(-1).date)
 const {rows,groups}=analyze(demo,'2026-11-16','2026-12-15')
 assert.equal(rows.length,74)
 assert.equal(groups.length,13)
 for(const key of ['label','count'])for(const descending of [true,false]){
  const sorted=sortTopics(groups,key,descending)
  assert.equal(sorted.length,13)
  assert.equal(sorted.at(-1).topic,'Другое')
 }
 const expected=[
  ['Интеграция с почтой',16,'high'],
  ['Права доступа',8,'medium'],
  ['Импорт и экспорт',5,'medium']
 ]
 for(const [name,count,priority] of expected){
  assert.deepEqual(groups.filter(g=>g.topic===name).map(g=>[g.count,g.priority]),[[count,priority]])
 }
 const prioritiesByTopic=new Map(groups.map(g=>[g.topic,g.visiblePriorities]))
 assert.deepEqual(prioritiesByTopic.get('Интеграция с почтой'),[['Blocker',1],['Critical',3],['Major',12]])
 assert.deepEqual(prioritiesByTopic.get('Права доступа'),[['Critical',2],['Major',6]])
 assert.deepEqual(prioritiesByTopic.get('Отчёты и аналитика'),[['Critical',1],['Major',5]])
 assert.deepEqual(prioritiesByTopic.get('Массовые операции'),[['Major',7],['Minor',2]])
 assert.deepEqual(prioritiesByTopic.get('Импорт и экспорт'),[['Critical',1],['Major',1],['Minor',3]])
 const mail=rows.filter(r=>r.topic==='Интеграция с почтой')
 assert.deepEqual(filterTickets(mail,{company:'Промснаб'}).map(r=>r.id),['CRM-0468','CRM-0341'])
})

test('dashboard uses the full export coverage irrespective of its duration',()=>{
 const metadata=JSON.parse(readFileSync(new URL('./public/metadata.json',import.meta.url),'utf8'))
 const {exportedAt}=metadata
 assert.deepEqual(analysisPeriod(metadata),{start:'2026-09-17',end:'2026-12-15',exportedAt})
 assert.deepEqual(analysisPeriod({...metadata,coverageStart:'2026-12-02'}),{start:'2026-12-02',end:exportedAt,exportedAt})
 assert.deepEqual(analysisPeriod({...metadata,coverageStart:exportedAt}),{start:exportedAt,end:exportedAt,exportedAt})
})

test('export metadata rejects missing, impossible and reversed dates',()=>{
 for(const metadata of [
  null,
  {exportedAt:'2026-12-15'},
  {exportedAt:'2026-02-29',coverageStart:'2026-02-01'},
  {exportedAt:'2026-12-15',coverageStart:'2026-12-16'}
 ])assert.throws(()=>analysisPeriod(metadata),ExportMetadataError)
})

test('CSV supports an optional theme, Unicode BOM, commas, escaped quotes and multiline text',()=>{
 const message='Сломался поиск, пишет "ошибка".\r\nВторой пример.'
 const csv='\uFEFF'+header+',theme\r\nA,2026-12-15,Пилот,High,In Progress,"'+message.replaceAll('"','""')+'","A, Б"\r\n'+
  'B,2026-12-15,Альфа,Normal,Waiting,Не могу войти,\r\n'
 const [explicit,classified]=parseTicketsCsv(csv)
 assert.deepEqual(explicit,{id:'A',date:'2026-12-15',client:'Пилот',priority:'High',status:'in progress',message,topic:'A, Б',hits:[]})
 assert.equal(classified.topic,'Авторизация')
 assert.equal(parseTicketsCsv(header+'\nC,2026-12-15,А,Low,Open,Помогите')[0].topic,'Другое')
 assert.equal(classify('НЕ МОГУ ВОЙТИ в почту').topic,'Авторизация')
})

test('CSV contact columns are optional and preserve independently available values',()=>{
 const raw=header+',contact_name,contact_email\nA,2026-12-15,А,Major,Open,Текст, Анна Соколова ,anna.sokolova@klever.example\n'+
  'B,2026-12-15,А,Major,Open,Текст,Имя,\nC,2026-12-15,А,Major,Open,Текст,,support@demo.example\nD,2026-12-15,А,Major,Open,Текст,,'
 const [both,nameOnly,emailOnly,empty]=parseTicketsCsv(raw)
 assert.deepEqual([both.contactName,both.contactEmail],['Анна Соколова','anna.sokolova@klever.example'])
 assert.equal(nameOnly.contactName,'Имя');assert.equal(nameOnly.contactEmail,undefined)
 assert.equal(emailOnly.contactName,undefined);assert.equal(emailOnly.contactEmail,'support@demo.example')
 assert.equal(empty.contactName,undefined);assert.equal(empty.contactEmail,undefined)
 const [legacy]=parseTicketsCsv(header+'\nE,2026-12-15,А,Major,Open,Текст')
 assert.equal(legacy.contactName,undefined);assert.equal(legacy.contactEmail,undefined)
 assert.equal(both.topic,legacy.topic)
})

test('demo contacts are synthetic, use reserved domains and agree across company records',()=>{
 const contacts=new Map()
 for(const row of demo){
  const pair=[row.contactName,row.contactEmail]
  if(contacts.has(row.companyId))assert.deepEqual(pair,contacts.get(row.companyId))
  contacts.set(row.companyId,pair)
  if(row.contactEmail)assert.match(row.contactEmail,/@[a-z0-9-]+\.example$/)
 }
 assert.deepEqual(contacts.get('DEMO-015'),['Анна Соколова','anna.sokolova@klever.example'])
 assert.ok(demo.some(r=>!r.contactName&&!r.contactEmail))
 assert.ok(demo.some(r=>r.contactName&&!r.contactEmail))
 assert.ok(demo.some(r=>!r.contactName&&r.contactEmail))
})

test('CSV rejects missing headers instead of showing false zero, but valid header-only data is empty',()=>{
 for(const bad of ['', '\uFEFF', ' \r\n \n', null])assert.throws(()=>parseTicketsCsv(bad),/missing CSV header|invalid CSV text/)
 assert.deepEqual(parseTicketsCsv(header),[])
 assert.deepEqual(parseTicketsCsv('\uFEFF'+header+'\r\n\r\n'),[])
})
test('CSV reports missing columns or malformed records',()=>{
 assert.deepEqual(parseTicketsCsv(header+'\n'),[])
 assert.throws(()=>parseTicketsCsv(header+',\n'),/empty column name/)
 assert.throws(()=>parseTicketsCsv(header+',ID\n'),/duplicate column names/)
 assert.throws(()=>parseTicketsCsv(header+'\n""'),/incorrect number of fields/)
 assert.throws(()=>parseTicketsCsv(header+'\nA,2026-12-15,А,Major,Open'),/incorrect number of fields/)
 assert.throws(()=>parseTicketsCsv(header+'\nA,2026-12-15,А,Major,Open,"text"x'),/invalid quotes/)
 assert.throws(()=>parseTicketsCsv(header+'\nA,2026-12-15,А,Major,Open,te\0xt'),/invalid CSV text/)
 for(const row of [',2026-12-15,А,Major,Open,Text','A,2026-12-15, ,Major,Open,Text','A,2026-12-15,А,Major, ,Text'])assert.throws(()=>parseTicketsCsv(header+'\n'+row),/empty required field/)
 assert.equal(parseTicketsCsv(header+'\nA,2026-12-15,А,Major,Open,')[0].message,'')
 assert.throws(()=>parseTicketsCsv('id,created,status,text'),{message:'missing column company'})
 assert.throws(()=>parseTicketsCsv(header+'\nA,2026-12-15,А,Low,Open,"сломан'),/unclosed quotes/)
 assert.throws(()=>parseTicketsCsv(header+'\nA,2026-02-30,А,Low,Open,Текст'),/invalid created date/)
})

test('theme labels use Jira priority rather than ticket count, leaving Jira values intact',()=>{
 const make=(topic,client,priority='Major',status='open',date='2026-12-15')=>({topic,client,priority,status,date})
 const data=[
  ...Array.from({length:6},(_,i)=>make('Шесть',String(i))),
  make('Блокировка','a','Blocker'),make('Блокировка','b'),make('Блокировка','c','Minor'),
  make('Блокировка','a','Critical','in progress'),
  make('Высокий','a','Critical','waiting'),make('Высокий','b'),make('Высокий','c'),
  make('Мало','a','Minor'),
  make('Мало','b','Critical','closed'),
  make('Мало','c','Critical','open','2026-12-14'),
  make('Мало','d','Critical','open','2026-12-16'),
  make('Критичный','a','Critical')
 ]
 const {rows,groups}=analyze(data,'2026-12-15','2026-12-15')
 assert.equal(rows.length,15)
 assert.deepEqual(sortTopics(groups).map(g=>[g.topic,g.count,g.priority]),[
  ['Блокировка',4,'high'],
  ['Высокий',3,'medium'],
  ['Критичный',1,'medium'],
  ['Шесть',6,'low'],
  ['Мало',1,'low']
 ])
 const blocker=groups.find(g=>g.topic==='Блокировка')
 assert.equal(blocker.count,4)
 assert.deepEqual(blocker.visiblePriorities,[['Blocker',1],['Critical',1],['Major',1],['Minor',1]])
 assert.deepEqual(groups.find(g=>g.topic==='Мало').visiblePriorities,[['Minor',1]])
 assert.equal(sortTopics(groups,'count')[0].topic,'Шесть')
 assert.equal(rows.find(r=>r.priority==='Critical').priority,'Critical')
 assert.deepEqual(analyze(data,'2026-12-17','2026-12-17'),{rows:[],groups:[],companies:0})
})

test('missing priority column keeps tickets with unknown importance',()=>{
 const csv='id,created,company,status,text,theme\n'+Array.from({length:5},(_,i)=>
  `A-${i},2026-12-15,Одна компания,Open,Помогите,Сбой`
 ).join('\n')
 const tickets=parseTicketsCsv(csv)
 const {rows,groups}=analyze(tickets,'2026-12-15','2026-12-15')
 assert.ok(rows.every(r=>r.priority===null))
 assert.equal(rows.length,5)
 assert.equal(groups[0].count,5)
 assert.equal(groups[0].priority,'unknown')
 assert.equal(groups[0].hasPriorityData,false)
 assert.deepEqual(groups[0].visiblePriorities,[])
})

test('expanded tickets support combined filters and sort by date or Jira priority',()=>{
 const tickets=[
  {id:'1',date:'2026-12-10',client:'А',status:'open',priority:'Blocker'},
  {id:'2',date:'2026-12-12',client:'А',status:'waiting',priority:'Major'},
  {id:'3',date:'2026-12-15',client:'Б',status:'waiting',priority:'Major'},
  {id:'4',date:'2026-12-14',client:'А',status:'in progress',priority:null}
 ]
 const ids=controls=>filterTickets(tickets,controls).map(r=>r.id)
 assert.deepEqual(ids({company:'А',priority:'Major'}),['2'])
 assert.deepEqual(ids({company:'Б',priority:'Blocker'}),[])
 assert.deepEqual(ids({priority:''}),['4'])
 assert.deepEqual(ids({order:'newest'}),['3','4','2','1'])
 assert.deepEqual(ids({order:'oldest'}),['1','2','4','3'])
 assert.deepEqual(ids({order:'priority'}),['1','3','2','4'])
})

test('calendar window includes the export date and only open tickets created inside it affect the label',()=>{
 const {start,end}=periodBounds(7,'2026-12-15')
 assert.deepEqual({start,end},{start:'2026-12-09',end:'2026-12-15'})
 const data=parseTicketsCsv(header+',theme\n'+[
  'A,2026-12-09,Одна,Major,Open,Помогите,Свежая',
  'B,2026-12-15,Другая,Minor,In Progress,Помогите,Свежая',
  'C,2026-12-08,Третья,Blocker,Open,Помогите,Свежая',
  'D,2026-12-10,Третья,Blocker,Resolved,Помогите,Свежая',
  'E,2026-12-10,Третья,Blocker,Closed,Помогите,Свежая',
  'F,2026-12-16,Третья,Blocker,Open,Помогите,Свежая',
  'G,2026-12-14,Одна,Blocker,Waiting,Помогите,С блокировкой',
  'H,2026-12-15,Одна,Critical,Reopened,Помогите,Свежая'
 ].join('\n'))
 const {rows,groups}=analyze(data,start,end)
 assert.deepEqual(rows.map(r=>r.id),['A','B','G','H'])
 assert.deepEqual(groups.map(g=>[g.topic,g.count,g.priority]),[['Свежая',3,'medium'],['С блокировкой',1,'high']])
})

test('repeat tickets from one company do not change importance',()=>{
 const expected=[[4,'medium'],[5,'medium'],[9,'medium'],[10,'medium']]
 const csv=header+',theme,company_id\n'+expected.flatMap(([count])=>
  Array.from({length:count},(_,i)=>`R${count}-${i},2026-12-15,Компания ${i},Critical,Open,Повтор,Тема ${count},shared`)
 ).join('\n')
 const {groups}=analyze(parseTicketsCsv(csv),'2026-12-09','2026-12-15')
 assert.deepEqual(groups.map(g=>[g.count,g.priority]),expected)
})

test('one company can have multiple individually filterable tickets in the same topic',()=>{
 const data=['A','B','C'].map((id,i)=>({
  id,topic:'Тема',companyId:i<2?'same':'other',client:i<2?'Одна':'Другая',
  date:'2026-12-15',status:'open',priority:i===0?'Critical':'Major'
 }))
 const {rows,groups}=analyze(data,'2026-12-15','2026-12-15')
 assert.equal(groups[0].count,3)
 assert.deepEqual(groups[0].visiblePriorities,[['Critical',1],['Major',2]])
 assert.deepEqual(filterTickets(rows,{company:'Одна'}).map(r=>r.id),['B','A'])
 assert.deepEqual(filterTickets(rows,{company:'Одна',priority:'Critical'}).map(r=>r.id),['A'])
})

test('company totals use stable IDs or names and count repeated tickets separately',()=>{
 const rows=[
  ['A','Первый','Почта'],['A','Новое имя','Почта'],['B','Первый','Почта'],
  ['','Клиент','Почта'],['','Клиент','Почта'],['A','Первый','Доступ']
 ].map(([companyId,client,topic])=>({companyId,client,topic,status:'open',date:'2026-12-01'}))
 const result=analyze(rows,'2026-12-01','2026-12-01')
 assert.equal(result.companies,3)
 assert.deepEqual(result.groups.map(g=>[g.topic,g.companies,g.count,g.priority]),[
  ['Почта',3,5,'unknown'],['Доступ',1,1,'unknown']
 ])
})

test('sorting by companies works in both directions and keeps Другое last',()=>{
 const groups=[
  {topic:'А',companies:2,count:7,priority:'medium'},
  {topic:'Б',companies:4,count:5,priority:'medium'},
  {topic:'Другое',companies:8,count:8,priority:'medium'}
 ]
 assert.deepEqual(sortTopics(groups,'companies').map(g=>g.topic),['Б','А','Другое'])
 assert.deepEqual(sortTopics(groups,'companies',false).map(g=>g.topic),['А','Б','Другое'])
})

test('search filters ticket text or entire topics while preserving period priorities',()=>{
 const rows=[
  {topic:'Почта',message:'Сбой',priority:'Blocker'},
  {topic:'Почта',message:'Нет письма',priority:'Major'},
  {topic:'Отчёты',message:'Нет файла',priority:'Minor'}
 ].map(row=>({...row,status:'open',date:'2026-12-01'}))
 const view=analyze(rows,'2026-12-01','2026-12-01')
 const result=filterTopics(view,'  НЕТ ','high')
 assert.equal(result.groups.length,1)
 assert.equal(result.groups[0].count,2)
 assert.equal(result.matchCounts.get('Почта'),1)
 assert.equal(filterTopics(view,'почта','').matchCounts.get('Почта'),2)
 assert.equal(result.groups[0].priority,'high')
 assert.deepEqual(result.rows.filter(row=>row.topic==='Почта'),[rows[1]])
 assert.equal(filterTopics(view,'почта','').rows.length,2)
 assert.equal(filterTopics(view,'отчет','').groups.length,1)
 assert.equal(filterTopics(view,'сбой','low').groups.length,0)
})

test('full export period supports coverage longer than 90 days and empty datasets',()=>{
 const period=analysisPeriod({coverageStart:'2026-01-01',exportedAt:'2026-12-15'})
 assert.equal(period.start,'2026-01-01')
 assert.deepEqual(analyze([],period.start,period.end),{rows:[],groups:[],companies:0})
})

test('any number of Major or Minor tickets remains low, one Critical is medium, one Blocker is high',()=>{
 const make=(topic,priority,count=1)=>Array.from({length:count},(_,i)=>({topic,priority,client:String(i),status:'open',date:'2026-12-15'}))
 const data=[...make('Много', 'Major',50),...make('Много','Minor',20),...make('Критичный',' Critical '),...make('Блокировка','BLOCKER'),...make('Неизвестный','Custom'),...make('Неизвестный','Major'),...make('Пустой','')]
 const {groups}=analyze(data,'2026-12-15','2026-12-15')
 assert.deepEqual(groups.map(({topic,priority,count})=>[topic,priority,count]),[['Много','low',70],['Критичный','medium',1],['Блокировка','high',1],['Неизвестный','unknown',2],['Пустой','unknown',1]])
 assert.deepEqual(sortTopics(groups,'label',false).map(g=>g.priority),['low','medium','high','unknown','unknown'])
})

test('highest known Jira priority wins even if some tickets lack a classification',()=>{
 const make=(topic,priority)=>({topic,priority,client:'Клиент',status:'open',date:'2026-12-15'})
 const {groups}=analyze([make('A','Blocker'),make('A',null),make('B','Critical'),make('B','Other'),make('C','Major'),make('C',null)],'2026-12-15','2026-12-15')
 assert.deepEqual(groups.map(g=>g.priority),['high','medium','unknown'])
})

test('full synthetic export covers all three importance levels without changing volume',()=>{
 const {start,end}=analysisPeriod(JSON.parse(readFileSync(new URL('./public/metadata.json',import.meta.url),'utf8')))
 const {rows,groups,companies}=analyze(demo,start,end)
 assert.equal(demo.length,261)
 assert.equal(rows.length,261)
 assert.equal(companies,40)
 assert.equal(groups.length,13)
 assert.deepEqual(['high','medium','low','unknown'].map(level=>groups.filter(g=>g.priority===level).length),[5,5,3,0])
 const importExport=groups.find(g=>g.topic==='Импорт и экспорт')
 assert.deepEqual([importExport.count,importExport.companies,importExport.priority],[30,22,'high'])
 assert.deepEqual(importExport.visiblePriorities,[['Blocker',1],['Critical',7],['Major',13],['Minor',9]])
})

test('English topic names are searchable without altering Russian source keys or ticket messages',()=>{
 const rows=[{id:'one',topic:'Интеграция с почтой',message:'Письма не загружаются',status:'open',date:'2026-12-15',client:'Компания',priority:'Blocker'}]
 const view=analyze(rows,'2026-12-01','2026-12-15')
 for(const query of ['Email integration','email','Интеграция с почтой','Письма']){
  const result=filterTopics(view,query,'')
  assert.equal(result.groups[0].topic,'Интеграция с почтой')
  assert.equal(result.rows[0].message,'Письма не загружаются')
 }
})

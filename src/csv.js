import {classify,isCalendarDate} from './analytics.js'

const requiredColumns=['id','created','company','status','text']

export class CsvError extends Error {}

function readRecords(source){
 const records=[]
 let row=[],field='',quoted=false,afterQuote=false,rowWasQuoted=false
 const pushField=()=>{
  row.push(field)
  field=''
  afterQuote=false
 }
 const pushRow=()=>{
  pushField()
  if(row.length>1||row[0].trim()||rowWasQuoted)records.push(row)
  row=[]
  rowWasQuoted=false
 }
 const input=source.replace(/^\uFEFF/,'')
 for(let i=0;i<input.length;i++){
  const char=input[i]
  if(quoted){
   if(char==='"'&&input[i+1]==='"'){field+='"';i++}
   else if(char==='"'){quoted=false;afterQuote=true}
   else field+=char
  }else if(char===','){
   pushField()
  }else if(char==='\r'||char==='\n'){
   pushRow()
   if(char==='\r'&&input[i+1]==='\n')i++
  }else if(char==='"'&&!field&&!afterQuote){
   quoted=true
   rowWasQuoted=true
  }else if(char==='"'||afterQuote){
   throw new CsvError(`invalid quotes in record ${records.length+1}`)
  }else{
   field+=char
  }
 }
 if(quoted)throw new CsvError(`unclosed quotes in record ${records.length+1}`)
 pushRow()
 return records
}

export function parseTicketsCsv(source){
 if(typeof source!=='string'||source.includes('\0'))throw new CsvError('invalid CSV text')
 const [header,...records]=readRecords(source)
 if(!header)throw new CsvError('missing CSV header')
 const columns=header.map(name=>name.trim().toLowerCase())
 if(columns.some(name=>!name))throw new CsvError('empty column name')
 const missing=requiredColumns.filter(name=>!columns.includes(name))
 if(missing.length)throw new CsvError(missing.length===1?`missing column ${missing[0]}`:`missing columns ${missing.join(', ')}`)
 if(new Set(columns).size!==columns.length)throw new CsvError('duplicate column names')
 return records.map((row,index)=>{
  const record=index+2
  if(row.length!==columns.length)throw new CsvError(`incorrect number of fields in record ${record}`)
  const get=column=>row[columns.indexOf(column)]??''
  const id=get('id').trim(),date=get('created').trim(),client=get('company').trim()
  const companyId=get('company_id').trim()
  const contactName=get('contact_name').trim(),contactEmail=get('contact_email').trim()
  const priority=columns.includes('priority')?get('priority'):null
  const status=get('status').trim().toLowerCase()
  if(!id||!client||!status)throw new CsvError(`empty required field in record ${record}`)
  if(!isCalendarDate(date)){
   throw new CsvError(`invalid created date in record ${record}; expected YYYY-MM-DD`)
  }
  const message=get('text')
  const topic=get('theme').trim()
  return {id,date,client,...(companyId?{companyId}:{}),...(contactName?{contactName}:{}),...(contactEmail?{contactEmail}:{}),priority,status,message,...(topic?{topic,hits:[]}:classify(message))}
 })
}

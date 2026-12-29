import {dropdownMenu} from './ui.js'

let nextId=0
const documents=new WeakMap()

// Preserve the select as the source of value and change events. The visible
// control follows the Figma dropdown, including keyboard navigation.
function enhanceDropdown(select){
 if(select.dataset.enhanced)return
 select.dataset.enhanced='true'
 const doc=select.ownerDocument
 if(!documents.has(doc)){
  const state={active:null}
  doc.addEventListener('pointerdown',event=>{
   if(state.active&&!state.active.wrapper.contains(event.target))state.active.close()
  })
  documents.set(doc,state)
 }
 const state=documents.get(doc)
 const wrapper=doc.createElement('div')
 wrapper.className='dropdown'
 select.before(wrapper)
 wrapper.append(select)
 const id='signal-dropdown-'+(++nextId)
 const label=select.getAttribute('aria-label')||'Choose a value'
 const button=doc.createElement('button')
 button.type='button'
 button.className='control dropdown-trigger'
 button.setAttribute('role','combobox')
 button.setAttribute('aria-label',label)
 button.setAttribute('aria-haspopup','listbox')
 button.setAttribute('aria-expanded','false')
 button.setAttribute('aria-controls',id)
 button.innerHTML='<span class="dropdown-value"></span><span class="dropdown-chevron" aria-hidden="true"></span>'
 wrapper.append(button)
 wrapper.insertAdjacentHTML('beforeend',dropdownMenu([...select.options].map(option=>option.textContent),select.selectedIndex,id,label))
 const menu=wrapper.lastElementChild
 const options=[...menu.children]
 const value=button.firstElementChild
 let active=select.selectedIndex,open=false,typeahead='',lastTyped=0
 const sync=()=>{
  value.textContent=select.selectedOptions[0]?.textContent??''
  button.setAttribute('aria-label',label+': '+value.textContent)
  options.forEach((option,i)=>option.setAttribute('aria-selected',String(i===select.selectedIndex)))
 }
 const highlight=(index)=>{
  if(!options.length)return
  active=Math.max(0,Math.min(options.length-1,index))
  options.forEach((option,i)=>option.classList.toggle('is-active',i===active))
  button.setAttribute('aria-activedescendant',options[active].id)
  const item=options[active],top=item.offsetTop,bottom=top+item.offsetHeight
  if(top<menu.scrollTop)menu.scrollTop=top
  if(bottom>menu.scrollTop+menu.clientHeight)menu.scrollTop=bottom-menu.clientHeight
 }
 const close=()=>{
  open=false;menu.hidden=true
  button.setAttribute('aria-expanded','false')
  button.removeAttribute('aria-activedescendant')
  options.forEach(option=>option.classList.remove('is-active'))
  if(state.active?.wrapper===wrapper)state.active=null
 }
 const show=(index=select.selectedIndex)=>{
  if(state.active?.wrapper!==wrapper)state.active?.close()
  state.active={wrapper,close}
  open=true;menu.hidden=false;button.setAttribute('aria-expanded','true')
  highlight(index)
 }
 const choose=index=>{
  if(index<0||index>=options.length)return
  const previous=select.selectedIndex
  select.selectedIndex=index;sync();close()
  button.focus({preventScroll:true})
  if(previous!==index)select.dispatchEvent(new Event('change',{bubbles:true}))
 }
 button.addEventListener('click',()=>open?close():show())
 button.addEventListener('blur',close)
 button.addEventListener('keydown',event=>{
  const {key}=event
  if(key==='Tab'){close();return}
  if(key==='Escape'&&open){event.preventDefault();close();return}
  if(['Enter',' ','ArrowDown','ArrowUp','Home','End'].includes(key)){
   event.preventDefault()
   if(key==='Enter'||key===' '){if(open)choose(active);else show();return}
   if(!open){show(key==='Home'?0:key==='End'?options.length-1:select.selectedIndex);return}
   highlight(key==='Home'?0:key==='End'?options.length-1:active+(key==='ArrowDown'?1:-1))
   return
  }
  if(key.length===1&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
   if(Date.now()-lastTyped>650)typeahead=''
   typeahead+=key.toLocaleLowerCase('ru');lastTyped=Date.now()
   const index=options.findIndex(option=>option.textContent.trim().toLocaleLowerCase('ru').startsWith(typeahead))
   if(index>=0){event.preventDefault();if(!open)show(index);else highlight(index)}
  }
 })
 options.forEach((option,index)=>{
  option.addEventListener('pointerdown',event=>event.preventDefault())
  option.addEventListener('click',()=>choose(index))
  option.addEventListener('pointermove',()=>{if(open&&active!==index)highlight(index)})
 })
 select.addEventListener('change',sync)
 select.hidden=true
 sync()
}
export function focusDropdown(select){
 const target=select.closest('.dropdown')?.querySelector('.dropdown-trigger')||select
 target.focus({preventScroll:true})
}
export function enhanceControls(root){
 root.querySelectorAll('select.control').forEach(enhanceDropdown)
 root.querySelectorAll('.search-field').forEach(field=>{
  if(field.dataset.enhanced)return
  field.dataset.enhanced='true'
  const input=field.querySelector('input'),clear=field.querySelector('button')
  input.addEventListener('input',()=>{clear.hidden=!input.value})
  clear.onclick=()=>{
   input.value=''
   input.focus({preventScroll:true})
   input.dispatchEvent(new Event('input',{bubbles:true}))
  }
 })
}

// The caller supplies only the visible demo region. Copy happens on an explicit click.
export function bindDemoCopy(root,enabled=()=>true){
 const status=root.querySelector('#demo-copy-status')
 const buttons=[...root.querySelectorAll('.demo-copy')]
 let timer,request=0
 function reset(){
  ++request
  clearTimeout(timer)
  for(const button of buttons){
   button.querySelector('.demo-copy-icon').removeAttribute('hidden')
   button.querySelector('.demo-copy-check').setAttribute('hidden','')
  }
  status.classList.add('visually-hidden')
  status.textContent=''
 }
 for(const button of buttons)button.onclick=async()=>{
  if(!enabled()||root.hidden||button.closest('[hidden]'))return
  const value=root.querySelector('#'+button.dataset.copyDemo)
  if(!value?.textContent)return
  reset()
  const id=request
  try{
   await navigator.clipboard.writeText(value.textContent)
   if(id!==request)return
   button.querySelector('.demo-copy-icon').setAttribute('hidden','')
   button.querySelector('.demo-copy-check').removeAttribute('hidden')
   status.textContent='Copied.'
   timer=setTimeout(reset,1500)
  }catch{
   if(id!==request)return
   const selection=window.getSelection()
   if(selection){const range=document.createRange();range.selectNodeContents(value);selection.removeAllRanges();selection.addRange(range)}
   status.classList.remove('visually-hidden')
   status.textContent='Could not copy automatically. Copy the selected text manually.'
  }
 }
 return reset
}

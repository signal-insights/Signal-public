import {enhanceControls} from '../src/controls.js'
export function preview(markup,{width=1160}={}){
 const root=document.createElement('section')
 root.id='dashboard'
 root.style.maxWidth=`${width}px`
 root.innerHTML=markup
 enhanceControls(root)
 return root
}

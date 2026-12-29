import {importanceSelect,ticketSelect,topicSearch} from '../src/ui.js'
import {preview} from './examples.js'
import {bindDemoCopy} from '../src/demo-copy.js'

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


const demoAccessPreview=markup=>{
 const root=preview(`<section class="auth-panel">${markup}</section>`,{width:420})
 bindDemoCopy(root.querySelector('.auth-demo'))
 return root
}
export const DemoAccess={
 name:'Demo access',
 render:()=>demoAccessPreview(`<aside class="auth-demo" id="auth-demo" aria-label="Demo access">
  <div class="demo-shared" id="demo-shared">
   <p id="demo-shared-note">Use the following for both email and password:</p>
   <div class="demo-copy-value"><code id="demo-shared-value" aria-describedby="demo-shared-note">visitor@example.test</code><button type="button" class="demo-copy" data-copy-demo="demo-shared-value" aria-label="Copy demo credentials" title="Copy demo credentials"><svg class="demo-copy-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 3.5V3a.5.5 0 0 0-.5-.5H3a.5.5 0 0 0-.5.5v7a.5.5 0 0 0 .5.5h.5"/></svg><svg class="demo-copy-check" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" hidden><path d="M3.5 8 6.5 11 12.5 5"/></svg></button></div>
  </div>
  <div id="demo-separate" hidden>
   <p class="demo-separate-note">Use these demo credentials:</p>
   <p><span class="demo-credential-label">Email:</span><span class="demo-copy-value"><code id="demo-email"></code><button type="button" class="demo-copy" data-copy-demo="demo-email" aria-label="Copy demo email" title="Copy demo email"><svg class="demo-copy-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 3.5V3a.5.5 0 0 0-.5-.5H3a.5.5 0 0 0-.5.5v7a.5.5 0 0 0 .5.5h.5"/></svg><svg class="demo-copy-check" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" hidden><path d="M3.5 8 6.5 11 12.5 5"/></svg></button></span></p>
   <p><span class="demo-credential-label">Password:</span><span class="demo-copy-value"><code id="demo-password"></code><button type="button" class="demo-copy" data-copy-demo="demo-password" aria-label="Copy demo password" title="Copy demo password"><svg class="demo-copy-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 3.5V3a.5.5 0 0 0-.5-.5H3a.5.5 0 0 0-.5.5v7a.5.5 0 0 0 .5.5h.5"/></svg><svg class="demo-copy-check" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" hidden><path d="M3.5 8 6.5 11 12.5 5"/></svg></button></span></p>
  </div>
  <span id="demo-copy-status" class="visually-hidden" role="status" aria-live="polite"></span>
 </aside>`),
}
export const DemoAccessSeparate={
 name:'Demo access · Different credentials',
 render:()=>demoAccessPreview(`<aside class="auth-demo" id="auth-demo" aria-label="Demo access">
  <div class="demo-shared" id="demo-shared" hidden>
   <p id="demo-shared-note">Use the following for both email and password:</p>
   <div class="demo-copy-value"><code id="demo-shared-value" aria-describedby="demo-shared-note"></code><button type="button" class="demo-copy" data-copy-demo="demo-shared-value" aria-label="Copy demo credentials" title="Copy demo credentials"><svg class="demo-copy-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 3.5V3a.5.5 0 0 0-.5-.5H3a.5.5 0 0 0-.5.5v7a.5.5 0 0 0 .5.5h.5"/></svg><svg class="demo-copy-check" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" hidden><path d="M3.5 8 6.5 11 12.5 5"/></svg></button></div>
  </div>
  <div id="demo-separate">
   <p class="demo-separate-note">Use these demo credentials:</p>
   <p><span class="demo-credential-label">Email:</span><span class="demo-copy-value"><code id="demo-email">visitor@example.test</code><button type="button" class="demo-copy" data-copy-demo="demo-email" aria-label="Copy demo email" title="Copy demo email"><svg class="demo-copy-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 3.5V3a.5.5 0 0 0-.5-.5H3a.5.5 0 0 0-.5.5v7a.5.5 0 0 0 .5.5h.5"/></svg><svg class="demo-copy-check" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" hidden><path d="M3.5 8 6.5 11 12.5 5"/></svg></button></span></p>
   <p><span class="demo-credential-label">Password:</span><span class="demo-copy-value"><code id="demo-password">fixture-only</code><button type="button" class="demo-copy" data-copy-demo="demo-password" aria-label="Copy demo password" title="Copy demo password"><svg class="demo-copy-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 3.5V3a.5.5 0 0 0-.5-.5H3a.5.5 0 0 0-.5.5v7a.5.5 0 0 0 .5.5h.5"/></svg><svg class="demo-copy-check" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" hidden><path d="M3.5 8 6.5 11 12.5 5"/></svg></button></span></p>
  </div>
  <span id="demo-copy-status" class="visually-hidden" role="status" aria-live="polite"></span>
 </aside>`),
}

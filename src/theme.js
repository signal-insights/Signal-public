const themeKey='signal-theme'

// The default remains dark, even if the browser blocks storage or the stored value is invalid.
export function readTheme(storage){
 try{return (storage??globalThis.localStorage).getItem(themeKey)==='light'?'light':'dark'}
 catch{return 'dark'}
}

export function applyTheme(theme,root,button){
 const selected=theme==='light'?'light':'dark'
 root.dataset.theme=selected
 button.setAttribute('aria-pressed',String(selected==='dark'))
 button.title=selected==='dark'?'Switch to light theme':'Switch to dark theme'
 return selected
}

export function toggleTheme(root,button,storage){
 const selected=applyTheme(root.dataset.theme==='light'?'dark':'light',root,button)
 // The theme can still be changed for the current page if persistence is unavailable.
 try{(storage??globalThis.localStorage).setItem(themeKey,selected)}catch{}
 return selected
}

export function initializeTheme(root,button,storage){
 const enabled=root.dataset.themeSwitch==='enabled'
 button.hidden=!enabled
 applyTheme(enabled?readTheme(storage):'dark',root,button)
 if(enabled)button.addEventListener('click',()=>toggleTheme(root,button,storage))
}

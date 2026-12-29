import '../src/style.css'

export default {
 decorators: [story=>{
  document.documentElement.dataset.theme='dark'
  return story()
 }],
 parameters:{layout:'padded'},
}

import {defineMain} from '@storybook/html-vite/node'

export default defineMain({
 framework: '@storybook/html-vite',
 stories: ['../stories/*.stories.js'],
 staticDirs: [{from: '../public/fonts', to: '/fonts'}],
 async viteFinal(config){
  // The catalog is served at /storybook/ beneath the app's public base path.
  // Import only the component stories, never the application's env or public data.
  const fontPath={
   name:'storybook-relative-inter-font',
   enforce:'post',
   generateBundle(_options,bundle){
    // CSS assets live in assets/, while Storybook copies the font to fonts/.
    for(const asset of Object.values(bundle)){
     if(asset.type==='asset'&&asset.fileName.endsWith('.css')&&typeof asset.source==='string')
      asset.source=asset.source.replaceAll('/fonts/inter-variable.ttf','../fonts/inter-variable.ttf')
    }
   }
  }
  return {...config,base:'./',publicDir:false,envFile:false,envPrefix:'STORYBOOK_PUBLIC_',plugins:[...(config.plugins||[]),fontPath]}
 },
})

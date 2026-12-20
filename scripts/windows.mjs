import {packager} from '@electron/packager'
import {cp,readFile} from 'node:fs/promises'
const electron = JSON.parse(await readFile('node_modules/electron/package.json','utf8'))
await cp('desktop','build/source',{recursive:true,force:true})
await cp('dist','build/source/dist',{recursive:true,force:true})
await packager({dir:'build/source',name:'Luup',platform:'win32',arch:'x64',electronVersion:electron.version,
  icon:'desktop/luup.ico',out:'build',overwrite:true,asar:true,prune:false,win32metadata:{ProductName:'Luup',FileDescription:'Luup planner'}})

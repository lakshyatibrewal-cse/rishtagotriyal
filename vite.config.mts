import {viteSingleFile} from 'vite-plugin-singlefile'
export default ({mode}:{mode:string})=>({base:'./',plugins:mode==='preview'?[viteSingleFile()]:[],build:{outDir:mode==='preview'?'preview':'dist'},esbuild:{jsx:'automatic'}})

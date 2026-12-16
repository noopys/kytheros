import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';

export async function buildMiniatures(){
  const result=await build({
    absWorkingDir:fileURLToPath(new URL('.',import.meta.url)),
    entryPoints:['miniatures/index.js'],bundle:true,format:'esm',
    minify:true,legalComments:'inline',outfile:'dist/miniatures.js',write:false,metafile:true
  });
  if(Object.keys(result.metafile.inputs).some(path=>!path.startsWith('miniatures/')&&!path.includes('node_modules/')))
    throw new Error('The art bundle may import only miniatures and packages');
  return result.outputFiles[0];
}
if(fileURLToPath(import.meta.url)===process.argv[1]){
  const {mkdir,writeFile}=await import('node:fs/promises');
  const {contents,path}=await buildMiniatures();
  await mkdir(new URL('dist/',import.meta.url),{recursive:true});
  await writeFile(path,contents);
}

import {build} from 'esbuild';
import {execFileSync} from 'node:child_process';
import {writeFileSync,existsSync} from 'node:fs';
const bundle=await build({stdin:{contents:"export * from './src/utils/planGeometry'; export {projectConfig} from './src/config/projectConfig'",resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const {getParsedApartment,projectConfig}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const local=process.env.HOME+'/.local/blender/blender';
for(const code of process.argv.length>2?process.argv.slice(2):['3S','2S','1S59','1S58','1K']){
 const apt={...getParsedApartment(code),views:projectConfig.apartments[code].stops};
 writeFileSync('blender/'+code+'.json', JSON.stringify(apt));
 execFileSync(process.env.BLENDER || (existsSync(local)?local:'blender'),['-b','--factory-startup','-t','16','--python-exit-code','1','-P','scripts/residence.py','--',code],{stdio:'inherit'});
}

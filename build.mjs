import {build} from 'esbuild';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const result=await build({entryPoints:['src/main.js'],bundle:true,write:false,minify:true,loader:{'.jpg':'dataurl','.mp3':'dataurl'},legalComments:'inline'});
const css=readFileSync('src/style.css','utf8').replace('POSTER','data:image/jpeg;base64,'+readFileSync('assets/first.jpg').toString('base64'));
const html=readFileSync('index.html','utf8').replace('/*STYLES*/',()=>css).replace('</head>','<!--\n'+readFileSync('node_modules/three/LICENSE','utf8')+'-->\n</head>').replace('/*APP*/',()=>result.outputFiles[0].text);
mkdirSync('dist',{recursive:true});
writeFileSync('dist/index.html',html);
console.log('Built dist/index.html', (html.length/1048576).toFixed(2),'MiB');

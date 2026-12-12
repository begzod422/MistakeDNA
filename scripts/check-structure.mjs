import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const required=[
'package.json','.gitignore','README.md','backend/package.json','backend/src/server.js',
'backend/src/storage.js','backend/src/postgres-connection.js',
'frontend/package.json','frontend/next.config.mjs','frontend/app/layout.jsx','frontend/app/globals.css',
'frontend/app/page.jsx','frontend/app/api/[...path]/route.js','frontend/components/Workspace.jsx',
'frontend/components/AuthForm.jsx','frontend/components/Support.jsx',
'frontend/lib/api.js','frontend/lib/i18n.js','frontend/public/robots.txt','docs/architecture.md',
'backend/src/v19-core.js','backend/src/v19-routes.js','backend/src/v19-weekly.js','backend/test/v19-core.test.js','backend/test/v19-routes.test.js',
'frontend/components/V19Student.jsx','frontend/components/V19Teacher.jsx','frontend/components/V19Settings.jsx','frontend/lib/v19.js','frontend/test/v19.test.mjs','docs/v19-features.md'];
let issues=[];
for(const file of required)if(!fs.existsSync(path.join(root,file)))issues.push(`Отсутствует: ${file}`);
function walk(dir){
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  if(['node_modules','.next','.data','.git'].includes(entry.name))continue;
  const full=path.join(dir,entry.name);
  if(entry.isDirectory())walk(full);
  else if(/\.(js|jsx|mjs)$/.test(entry.name)){
   const text=fs.readFileSync(full,'utf8');
   for(const m of text.matchAll(/\b(?:from\s*|import\s*\()\s*['"](\.{1,2}\/[^'"]+)['"]/g)){
    let target=path.resolve(path.dirname(full),m[1]);
    if(![target,target+'.js',target+'.jsx',target+'.mjs',path.join(target,'index.js')].some(fs.existsSync))issues.push(`${path.relative(root,full)}: не найден импорт ${m[1]}`);
   }
  }
 }
}
for(const d of ['backend/src','backend/scripts','frontend/app','frontend/components','frontend/lib'])walk(path.join(root,d));
if(issues.length){for(const issue of issues)console.error('❌',issue);process.exitCode=1}
else console.log(`✅ Структура и локальные импорты проверены (${required.length} обязательных файлов).`);

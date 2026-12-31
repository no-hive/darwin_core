import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {adminDatabase,operatorFailure} from './operator.mjs';
const schema=await readFile(new URL('../schema.sql',import.meta.url),'utf8');
if(process.argv.length>3||(process.argv[2]&&process.argv[2]!=='--apply'))throw Error('Usage: npm run api:initialize [-- --apply]');
if(process.argv[2]!=='--apply'){
 console.log('Initial v1 schema plan only; no database connection.');
 console.log('schema.sql '+createHash('sha256').update(schema).digest('hex'));
}else try{
 const sql=adminDatabase();
 const encoding=await sql.query("SELECT current_setting('server_encoding') AS value");
 if(encoding[0]?.value!=='UTF8')throw Error('UTF8 database required.');
 await sql.query(schema);
 console.log('Initialized v1 schema.');
}catch{operatorFailure();}

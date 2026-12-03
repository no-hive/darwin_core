import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {MantineProvider} from '@mantine/core';
import {SearchWorkspace} from '../../app/src/SearchWorkspace';
import {Table} from '../../app/src/DataTable';
import {createLocalRepository} from '../../app/src/repository';
import {PROTOTYPE} from '../src/content/prototype.mjs';
const repository=createLocalRepository(PROTOTYPE,'en');
const render=(child:any)=>renderToStaticMarkup(<MantineProvider>{child}</MantineProvider>);
for(const category of ['records','profiles','groups','research']){
 const html=render(<SearchWorkspace repository={repository} locale="en" location={{pathname:'/en/app/search/',search:'?types='+category,hash:''}} navigate={()=>{}}/>);
 assert.equal((html.match(/aria-pressed="true"/g)||[]).length,1);
 assert.ok(html.includes('Apply filters'));
 assert.ok(html.includes(category==='records'?'Observation date':'Related observation date'));
 assert.ok(!html.includes('catalog-selection-summary'));
 assert.ok(!html.includes('Clear search &amp; filters'));
}
const initial=render(<SearchWorkspace repository={repository} locale="en" location={{pathname:'/en/app/search/',search:'',hash:''}} navigate={()=>{}}/>);
assert.equal((initial.match(/aria-pressed="true"/g)||[]).length,0,'The untouched catalogue has no active category');
const legacy=render(<SearchWorkspace repository={repository} locale="en" location={{pathname:'/en/app/search/',search:'?types=profiles,records',hash:''}} navigate={()=>{}}/>);assert.equal((legacy.match(/aria-pressed="true"/g)||[]).length,1);
const table=render(<Table><Table.Thead><Table.Tr><Table.Th>Name</Table.Th><Table.Th>Count</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{Array.from({length:61},(_,i)=><Table.Tr key={i}><Table.Td>Specimen {i}</Table.Td><Table.Td>{i}</Table.Td></Table.Tr>)}</Table.Tbody></Table>);
assert.ok(table.includes('1–25'));assert.ok(table.includes('61'));assert.ok(!table.includes('Specimen 25'));assert.ok(table.includes('numeric-cell'));assert.ok(table.includes('Rows per page'));
console.log('SSR checks passed: four exclusive categories, legacy URL, category-specific dates, advanced controls, 25/61 pagination and numeric cells.');

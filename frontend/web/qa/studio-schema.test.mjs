import {test} from 'node:test';
import assert from 'node:assert/strict';
import {schemaTypes} from '../../studio/schemaTypes/index.ts';

test('post slugs are unique within a locale and exclude both document IDs',async () => {
  const post = schemaTypes.find(type => type.name === 'post');
  const slug = post.fields.find(field => field.name === 'slug');
  for (const count of [0,1]) {
    const unique = await slug.options.isUnique('example', {
      document:{_id:'drafts.current',locale:'en'},
      getClient:()=>({fetch:async (query,params)=>{
        assert.match(query,/locale == \$locale/);
        assert.deepEqual(params,{id:'current',draft:'drafts.current',locale:'en',slug:'example'});
        return count;
      }})
    });
    assert.equal(unique,count===0);
  }
});

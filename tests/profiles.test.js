const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { configs, parse, serialize } = require('../web/profiles.js');

for(const name of ['1','2','4','8','4-wave','8-wave']){
 const text=readFileSync(join(__dirname,'../examples/arc-'+name+'.json'),'utf8');
 const { count,C }=parse('\uFEFF'+text);
 assert.equal(C.gait,name.includes('wave')?'wave':'paired');
 assert.deepEqual(JSON.parse(serialize(count,C)),JSON.parse(text));
}
const base=require('../examples/arc-8-wave.json');
const from=obj=>parse(JSON.stringify({...base,...obj}));
for(const sample of ['{','null','""','[]','{}'])assert.throws(()=>parse(sample));
for(const change of [{count:1},{count:2},{count:3},{count:'8'},{gait:'Wave'},
 {schema:'ThemyArc/1'},{schema:'ThemyArc/3'},{gait:undefined},{gait:null}])assert.throws(()=>from(change));
for(const [key,,min,max] of configs){
 for(const value of [min,max])assert.equal(from({[key]:value}).C[key],value);
 for(const value of [min-0.01,max+0.01,'100',false,null,undefined])assert.throws(()=>from({[key]:value}));
}
const { C }=from({gait:'paired',height:171.25,period:.34789,extra:'ignore'});
assert.equal(C.extra,undefined);
assert.deepEqual(parse(serialize(8,C)),{count:8,C});
assert.throws(()=>serialize(2,{...C,gait:'wave'}));
console.log('Altı profil, iki şema, aralıklar, hatalı veri ve kesirli ölçüler geçti.');

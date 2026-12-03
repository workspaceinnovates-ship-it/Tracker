import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,validateState} from '../public/core.mjs';
import {money,toPaise,normalizeRecord,normalizeRecords,totals,filterRecords,makeCSV,assertVideo} from '../public/earnings-core.mjs';
const record=(id,type='Reel',ratePaise=50000,payment='Pending',date='2026-10-18')=>({id,title:'Edit '+id,type,ratePaise,payment,date,client:'Test client',notes:'',fileName:'',fileSize:0,link:'',fingerprint:''});
test('two reels at ₹500 each equal ₹1,000 with one item counted per row',()=>{
 const t=totals([record('1'),record('2')]);assert.equal(t.reels,2);assert.equal(t.videos,0);assert.equal(t.earned,100000);assert.equal(money(t.earned),'₹1,000');assert.equal(t.pending,100000);
});
test('custom video rates, decimal paise, paid/pending and zero rates reconcile exactly',()=>{
 const rows=[record('a'),record('b','Reel',50000,'Paid'),record('c','Video',toPaise('1250.50'),'Paid'),record('d','Video',0)];const t=totals(rows);
 assert.equal(t.reels,2);assert.equal(t.videos,2);assert.equal(t.earned,225050);assert.equal(t.received,175050);assert.equal(t.pending,50000);assert.equal(t.earned,t.received+t.pending);
 for(const v of ['-500','1.001','NaN','1e3','',Infinity])assert.throws(()=>toPaise(v));assert.equal(toPaise('0.01'),1);
});
test('date, kind and client search filters select matching records for export',()=>{
 const rows=[record('a'),record('b','Video',75000,'Paid','2026-09-30'),{...record('c'),client:'Acme'}];
 assert.equal(filterRecords(rows,{from:'2026-10-01',to:'2026-10-31'}).length,2);assert.equal(filterRecords(rows,{type:'Video'}).length,1);assert.equal(filterRecords(rows,{query:'acme'})[0].id,'c');
});
test('CSV includes exact totals, every detail row, UTF-8 and escaped formula-like text',()=>{
 const rows=[{...record('a'),title:'=HYPERLINK("evil")',client:'Client, with comma',notes:'First line\nSecond line'},record('b'),record('c','Video',75000,'Paid')];
 const csv=makeCSV(rows,{period:'October 2026',generated:'2026-10-18'});
 assert(csv.startsWith('\uFEFF'));assert(csv.includes('"Total reels","2"'));assert(csv.includes('"Total other videos","1"'));assert(csv.includes('"Total earnings (INR)","1750"'));assert(csv.includes("\"'=HYPERLINK(\"\"evil\"\")\""));assert(csv.includes('"Client, with comma"'));assert(csv.includes('"First line\nSecond line"'));assert(csv.includes('"TOTAL","","","","3","","1750"'));
 const empty=makeCSV([]);assert(empty.includes('"Total edited items","0"'));assert(empty.includes('"Total earnings (INR)","0"'));
});
test('earnings survive roadmap backups and invalid/duplicate record backups are rejected',()=>{
 const s=defaults();s.topics.syntax='confident';s.earnings=[record('1'),record('2','Video',80000,'Paid')];const restored=validateState(JSON.parse(JSON.stringify(s)));
 assert.equal(restored.earnings.length,2);assert.equal(totals(restored.earnings).earned,130000);assert.equal(restored.topics.syntax,'confident');
 assert.throws(()=>validateState({...s,earnings:[record('1'),record('1')]}));assert.throws(()=>validateState({...s,earnings:[{...record('x'),ratePaise:-1}]}));
 assert.equal(normalizeRecord({...record('x'),link:'javascript:alert(1)'}).link,'');assert.equal(normalizeRecord({...record('x'),date:'2026-02-31'}),null);assert.equal(normalizeRecords(null).length,0);
});
test('upload validation rejects wrong formats, empty files and oversized files',()=>{
 assert.doesNotThrow(()=>assertVideo({name:'reel.mov',type:'video/quicktime',size:100}));
 assert.throws(()=>assertVideo({name:'image.jpg',type:'image/jpeg',size:100}));assert.throws(()=>assertVideo({name:'reel.mp4',type:'video/mp4',size:0}));assert.throws(()=>assertVideo({name:'huge.mp4',type:'video/mp4',size:501*1024*1024}));
});
test('report period includes 14 October and 14 November and survives backup restore',()=>{
 const s=defaults();assert.deepEqual(s.earningsReport,{period:'custom',from:'2026-10-14',to:'2026-11-14'});
 const rows=[record('before','Reel',50000,'Pending','2026-10-13'),record('start','Reel',50000,'Pending','2026-10-14'),record('end','Reel',50000,'Pending','2026-11-14'),record('after','Reel',50000,'Pending','2026-11-15')];
 const selected=filterRecords(rows,s.earningsReport);assert.deepEqual(selected.map(r=>r.id).sort(),['end','start']);assert.equal(totals(selected).earned,100000);
 s.earningsReport={period:'custom',from:'2026-11-15',to:'2026-12-14'};assert.deepEqual(validateState(JSON.parse(JSON.stringify(s))).earningsReport,s.earningsReport);
});

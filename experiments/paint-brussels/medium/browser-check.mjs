import {chromium} from '../node_modules/playwright/index.mjs';
import {mkdtemp,rm,readFile} from 'node:fs/promises';import {tmpdir} from 'node:os';import path from 'node:path';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
import {startServer} from '../serve.mjs';import {createReviewStore} from '../pool/review-store.mjs';
import {POOL_ID} from '../pool/contract.mjs';
const id=process.argv[2];if(!POOL_ID.test(id))throw Error('Expected completed medium pool ID');
const root=await mkdtemp(path.join(tmpdir(),'brussels-medium-ui-')),poolRoot=fileURLToPath(new URL('../../../local/paint-brussels/pools/',import.meta.url));
const server=await startServer({reviewRoot:root,poolRoot}),base=`http://127.0.0.1:${server.address().port}`,store=createReviewStore({root,poolRoot});
let browser;
try{
 browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:1440,height:1050}}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const open=async p=>{await p.goto(`${base}/explore.html?pool=${id}&source=1`);await p.waitForFunction(()=>window.exploration?.ready);};await open(page);
 assert.equal(await page.locator('.gallery-card').count(),2);assert.equal(await page.locator('.variation-controls span').first().textContent(),'Stage 3 / 3');
 assert.match(await page.locator('#study-subtitle').textContent(),/two real media/);
 // Every stage's actual image must load; browsing does not submit a judgment.
 for(const style of ['ink-wash','oils']){const card=page.locator(`[data-style="${style}"]`);for(let i=0;i<3;i++){await card.getByRole('button',{name:/Previous variation/}).click();await page.waitForFunction(()=>window.exploration?.ready);assert.ok(await card.locator('img').evaluate(el=>el.complete&&el.naturalWidth===600));}}
 assert.equal((await store.list(id)).length,0);
 await page.getByRole('button',{name:'Keep approach A',exact:true}).click();await page.getByRole('button',{name:'Keep approach B',exact:true}).click();await page.getByRole('button',{name:/^Keep these →/}).click();await page.waitForFunction(()=>window.exploration?.sync?.currentSaved===1&&window.exploration.sync.pending===0);
 const receipts=await store.list(id);assert.equal(receipts.length,1);assert.equal(receipts[0].event.selected.length,2);assert.equal(receipts[0].event.viewed.length,6);
 const second=await browser.newContext({viewport:{width:390,height:844}}),mobile=await second.newPage();await open(mobile);assert.equal(await mobile.locator('[aria-pressed="true"]').count(),2);assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 // Lua downloads are plain text and never exposed under a JS file name.
 const pool=JSON.parse(await readFile(path.join(poolRoot,id,'manifest.json'),'utf8')),oil=pool.candidates.find(c=>c.medium==='oils');
 const lua=await fetch(`${base}/pool-data/${id}/candidates/${oil.id}/r0/program.lua`);assert.equal(lua.status,200);assert.match(lua.headers.get('content-type'),/text\/plain/);assert.equal(lua.headers.get('content-disposition'),'attachment');assert.match(await lua.text(),/--@ engine 9/);assert.equal((await fetch(`${base}/pool-data/${id}/candidates/${oil.id}/r0/program.js`)).status,404);
 await context.setOffline(true);await page.goto('about:blank');await context.setOffline(false);await open(page);assert.equal(await page.locator('[aria-pressed="true"]').count(),2);assert.equal(errors.length,0);
 console.log('MEDIUM BROWSER PASS: six stages, no browse votes, two selections, server receipt, fresh mobile restore, Lua attachment. All receipts synthetic in temporary ledger.');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(root,{recursive:true,force:true});}

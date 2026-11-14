// Inside the offline renderer only. No generated code executes on the host.
import {chromium} from '/node_modules/playwright/index.mjs';
import {readFile} from 'node:fs/promises';
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:'/ms-playwright/chromium-1217/chrome-linux64/chrome',args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--js-flags=--max-old-space-size=256']});
 const page=await browser.newPage({viewport:{width:600,height:600}});
 await page.setContent('<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; connect-src \'none\'; img-src data:"><div id="canvas"></div>');
 await page.addScriptTag({path:'/app/brush.js'});
 await page.evaluate(()=>{const b=window.brush;window.mediumCanvas=b.createCanvas(600,600,{parent:'#canvas',pixelDensity:1});b.seed(1701);b.noiseSeed(1701);b.clear('#f4efdf');b.noField();b.noHatch();b.noWash();b.translate(-300,-300);b.scale(.6);});
 const program=await readFile('/input/program.txt','utf8');
 // Program and render execute in one browser task: preserve WebGL drawing buffer.
 const png=await page.evaluate(program=>{(0,eval)(`const b=window.brush;\n${program}`);window.brush.render();return window.mediumCanvas.toDataURL('image/png').split(',')[1];},program);
 console.log(JSON.stringify({png}));
}finally{if(browser)await browser.close();}

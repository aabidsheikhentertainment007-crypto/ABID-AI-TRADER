import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const html = readFileSync(new URL('../index.html', import.meta.url));
const manifest = readFileSync(new URL('../manifest.webmanifest', import.meta.url));
const serviceWorker = readFileSync(new URL('../service-worker.js', import.meta.url));
const icon = readFileSync(new URL('../icon.svg', import.meta.url));
const appleIcon = readFileSync(new URL('../apple-touch-icon.png', import.meta.url));
test('V4.0 dashboard works with demo candles on desktop and mobile', async () => {
  const server = createServer((req,res) => { const path=new URL(req.url,'http://localhost').pathname;const files={'/':'text/html','/index.html':'text/html','/manifest.webmanifest':'application/manifest+json','/service-worker.js':'text/javascript','/icon.svg':'image/svg+xml','/apple-touch-icon.png':'image/png'};const bodies={'/':html,'/index.html':html,'/manifest.webmanifest':manifest,'/service-worker.js':serviceWorker,'/icon.svg':icon,'/apple-touch-icon.png':appleIcon};if(files[path]){res.writeHead(200,{'content-type':files[path]});res.end(bodies[path]);}else{res.writeHead(404);res.end('not found');} });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const browser = await chromium.launch({headless:true});
  const errors=[];
  try {
    const page=await browser.newPage({viewport:{width:1280,height:900}});
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/.netlify/functions/auth*',async route=>{const action=new URL(route.request().url()).searchParams.get('action');if(action==='status')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({authenticated:true})});return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({authenticated:false})});});\n    await page.goto('http://127.0.0.1:'+server.address().port);\n    await page.waitForFunction(()=>document.querySelector('#appShell')?.hidden===false);\n    assert.equal(await page.locator('#appShell').isVisible(),true);
    await page.locator('#demoBtn').click();
    assert.equal(await page.locator('#candleCount').textContent(),'260');
    for (const id of ['paStructure','paSupport','paResistance','paVolatility','paPattern','paBreakout','btTrades','btWinRate','btExpectancy','btProfitFactor','btMaxDD']) {
      assert.notEqual((await page.locator('#'+id).textContent()).trim(),'—',id+' should render');
    }
    assert.equal(await page.locator('#mtfM1').count(),1);
    assert.equal(await page.locator('#mtfM5').count(),1);
    assert.equal(await page.locator('#mtfM15').count(),1);
    await page.locator('#pair').selectOption('GBP/USD');
    assert.equal(await page.locator('#candleCount').textContent(),'0');
    assert.equal(await page.locator('#signal').textContent(),'WAIT');
    assert.equal(await page.locator('#paperOpen').isDisabled(),true);
    let mtfRequests=0;
    const risingCandles=Array.from({length:250},(_,i)=>{const close=1.08+i*0.0001;return {time:'2026-01-'+String(i+1).padStart(3,'0'),open:close-0.00002,high:close+0.00005,low:close-0.00005,close,volume:100};});
    await page.route('**/.netlify/functions/market-data*',async route=>{mtfRequests++;const interval=new URL(route.request().url()).searchParams.get('interval');await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({source:'Twelve Data',symbol:'GBP/USD',interval,candles:risingCandles})});});
    await page.locator('#source').selectOption('live');
    await page.locator('#mtfBtn').click();
    await page.waitForFunction(()=>!document.querySelector('#mtfBtn').disabled);
    assert.equal(mtfRequests,3,await page.locator('#mtfStatus').textContent());
    assert.equal(await page.locator('#mtfM1').textContent(),'BUY');
    assert.equal(await page.locator('#mtfM5').textContent(),'BUY');
    assert.equal(await page.locator('#mtfM15').textContent(),'BUY');
    assert.equal(await page.locator('#mtfCombined').textContent(),'BUY');
    assert.notEqual(await page.locator('#mtfEntry').textContent(),'—');
    assert.equal(await page.locator('link[rel="manifest"]').getAttribute('href'),'/manifest.webmanifest');
    assert.equal(await page.locator('link[rel="apple-touch-icon"]').getAttribute('href'),'/apple-touch-icon.png');
    assert.equal((await page.request.get('http://127.0.0.1:'+server.address().port+'/apple-touch-icon.png')).status(),200);
    await page.waitForFunction(()=>navigator.serviceWorker?.controller!==null,null,{timeout:5000}).catch(()=>{});
    await page.locator('#market').selectOption('OTC');
    assert.equal(await page.locator('#pair option').count(),5);
    assert.equal(await page.locator('#pair').inputValue(),'EURUSD_otc');
    let otcRequests=0;
    await page.route('**/.netlify/functions/otc-market-data*',async route=>{otcRequests++;const timeframe=new URL(route.request().url()).searchParams.get('timeframe');await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({source:'OTCharts',venue:'quotex',symbol:'EURUSD_otc',timeframe,isOpen:true,gaps:{runs:0,missingBars:0},candles:risingCandles})});});
    await page.locator('#liveBtn').click();
    await page.waitForFunction(()=>document.querySelector('#liveBtn').disabled===false);
    assert.equal(otcRequests,1);
    assert.match(await page.locator('#feedStatus').textContent(),/QUOTEX OTC/);
    await page.locator('#mtfBtn').click();
    await page.waitForFunction(()=>!document.querySelector('#mtfBtn').disabled);
    assert.equal(otcRequests,4,await page.locator('#mtfStatus').textContent());
    assert.equal(await page.locator('#mtfCombined').textContent(),'BUY');
    await page.setViewportSize({width:390,height:844});
    assert.equal(await page.locator('.grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),1);
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); await new Promise(resolve=>server.close(resolve)); }
});

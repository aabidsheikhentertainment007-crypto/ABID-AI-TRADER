import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const html = readFileSync(new URL('../index.html', import.meta.url));
test('V4.0 dashboard works with demo candles on desktop and mobile', async () => {
  const server = createServer((req,res) => { res.writeHead(200, {'content-type':'text/html'});res.end(html); });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const browser = await chromium.launch({headless:true});
  const errors=[];
  try {
    const page=await browser.newPage({viewport:{width:1280,height:900}});
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:'+server.address().port);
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
    await page.setViewportSize({width:390,height:844});
    assert.equal(await page.locator('.grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),1);
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); await new Promise(resolve=>server.close(resolve)); }
});

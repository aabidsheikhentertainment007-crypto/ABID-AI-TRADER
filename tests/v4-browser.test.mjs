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
    await page.setViewportSize({width:390,height:844});
    assert.equal(await page.locator('.grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),1);
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); await new Promise(resolve=>server.close(resolve)); }
});

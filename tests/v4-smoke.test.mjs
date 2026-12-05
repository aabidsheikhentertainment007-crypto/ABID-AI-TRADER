import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const scriptStart = html.indexOf('<script>');
const scriptEnd = html.indexOf('</script>');
const script = scriptStart >= 0 && scriptEnd > scriptStart ? html.slice(scriptStart + 8, scriptEnd) : '';
test('dashboard inline JavaScript parses', () => {
  assert.ok(script, 'inline dashboard script exists');
  assert.doesNotThrow(() => new vm.Script(script));
});
test('V4.0 price-action and backtest panels exist', () => {
  for (const id of ['paStructure','paSupport','paResistance','paVolatility','paPattern','paBreakout','btTrades','btWinsLosses','btWinRate','btExpectancy','btProfitFactor','btMaxDD','btSkipped','btWindow','mtfEntry','mtfStop','mtfTarget']) {
    assert.ok(html.includes('id="' + id + '"'), id + ' should exist');
  }
  assert.ok(html.includes('ABID AI TRADER V4.0'));
});
test('M1 M5 M15 confirmation is configured', () => {
  assert.ok(script.includes("[['M1','1min'],['M5','5min'],['M15','15min']]"));
  for (const id of ['mtfM1','mtfM5','mtfM15']) assert.ok(html.includes('id="' + id + '"'));
  assert.equal((html.match(/id="mtfM15"/g) || []).length, 1);
});
test('walk-forward backtest uses chronological holdout and risk levels', () => {
  assert.ok(script.includes('Math.max(200,Math.floor(candles.length*.7))'));
  assert.ok(script.includes('ind.atr[i]*1.5'));
  assert.ok(script.includes('entry+sign*risk*2'));
});

test('dashboard exposes only requested M1 M5 M15 choices and no fake custom pair', () => {
  const timeframe = html.match(/<select id="tf">([\s\S]*?)<\/select>/)?.[1] || '';
  assert.match(timeframe, /<option>M1<\/option>/);
  assert.match(timeframe, /<option selected>M5<\/option>/);
  assert.match(timeframe, /<option>M15<\/option>/);
  assert.doesNotMatch(timeframe, /M30|H1|H4/);
  assert.doesNotMatch(html.match(/<select id="pair">([\s\S]*?)<\/select>/)?.[1] || '', /Custom/);
});
test('signal score is shown as a confluence count, not a probability percentage', () => {
  assert.ok(html.includes('CONFLUENCE SCORE'));
  assert.ok(script.includes("$('confidence').textContent=Math.abs(d.votes)+'/'+(i>=199?6:5)"));
  assert.ok(!script.includes("Math.round(Math.abs(d.votes)/(i>=199?6:5)*100)+'%'"));
});
test('browser-stored history strings are escaped before HTML rendering', () => {
  assert.ok(script.includes('function escHtml(value)'));
  assert.ok(script.includes('escHtml(x.time)'));
  assert.ok(script.includes('escHtml(t.symbol)'));
});
test('Quotex OTC uses its own independent endpoint, not Twelve Data Forex', () => {
  assert.ok(html.includes('Quotex OTC'));
  assert.ok(script.includes('/.netlify/functions/otc-market-data?symbol='));
  assert.ok(script.includes("isOtc?('/.netlify/functions/otc-market-data"));
  assert.ok(script.includes("OTC candle feed has "));
  assert.ok(!script.includes("setInterval(()=>refreshOtc"));
});
test('PWA install metadata and offline app-shell support are wired', () => {
  assert.ok(html.includes('rel="manifest" href="/manifest.webmanifest"'));
  assert.ok(html.includes('apple-mobile-web-app-capable'));
  assert.ok(html.includes('id="pwaInstall"'));
  assert.ok(script.includes("navigator.serviceWorker.register('/service-worker.js')"));
});


test('changing market, pair, timeframe or source invalidates stale candle analysis', () => {
  assert.ok(script.includes('function clearAnalysisForSelectionChange()'));
  assert.ok(script.includes("$('pair').onchange=()=>clearAnalysisForSelectionChange()"));
  assert.ok(script.includes("$('tf').onchange=()=>clearAnalysisForSelectionChange()"));
  assert.ok(script.includes("clearAnalysisForSelectionChange();") && script.includes("$('manualArea')"));
});
test('paper trade marks cannot be updated from a different selected pair or feed', () => {
  assert.ok(script.includes("paperTrade.symbol!==$('pair').value"));
  assert.ok(script.includes("paperTrade.market&&paperTrade.market!==$('market').value"));
  assert.ok(script.includes("paperTrade.source&&paperTrade.source!==$('source').value"));
  assert.ok(script.includes('const sameFeed=paperTrade.symbol==='));
  assert.ok(script.includes('const currentMark=sameFeed?'));
  assert.ok(script.includes('paperTrade.lastMark??paperTrade.entry'));
});


test('legacy paper positions with unknown feed metadata are isolated safely', () => {
  assert.ok(script.includes("if(paperTrade&&(!paperTrade.market||!paperTrade.source))"));
  assert.ok(script.includes("paperTrade.market='unknown';paperTrade.source='unknown'"));
});

test('dashboard has no duplicate HTML ids', () => {
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]);
  const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert.deepEqual([...new Set(duplicates)], []);
});

test('PWA includes a dedicated 180px PNG iOS home-screen icon', () => {
  assert.ok(html.includes('rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png"'));
  assert.ok(html.includes('apple-touch-icon.png'));
  const manifest = JSON.parse(readFileSync(new URL('../manifest.webmanifest', import.meta.url), 'utf8'));
  assert.ok(manifest.icons.some(icon => icon.src === '/apple-touch-icon.png' && icon.sizes === '180x180'));
  const png = readFileSync(new URL('../apple-touch-icon.png', import.meta.url));
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(png.readUInt32BE(16), 180);
  assert.equal(png.readUInt32BE(20), 180);
});

test('owner login UI gates the dashboard and provides logout', () => {
  assert.ok(html.includes('id="ownerLoginForm"'));
  assert.ok(html.includes('id="ownerEmail"'));
  assert.ok(html.includes('id="ownerPassword"'));
  assert.ok(html.includes('id="appShell" hidden'));
  assert.ok(html.includes('id="ownerLogout"'));
  assert.ok(script.includes("ownerRequest('status')"));
  assert.ok(script.includes("ownerRequest('login'"));
  assert.ok(script.includes("ownerRequest('logout'"));
});

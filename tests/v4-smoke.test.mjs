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
test('dashboard has no duplicate HTML ids', () => {
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]);
  const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert.deepEqual([...new Set(duplicates)], []);
});

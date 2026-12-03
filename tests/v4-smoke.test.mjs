import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\\s\\S]*?)<\\/script>/)?.[1];
test('dashboard inline JavaScript parses', () => {
  assert.ok(script, 'inline dashboard script exists');
  assert.doesNotThrow(() => new vm.Script(script));
});
test('V4.0 price-action and backtest panels exist', () => {
  for (const id of ['paStructure','paSupport','paResistance','paVolatility','paPattern','paBreakout','btTrades','btWinsLosses','btWinRate','btExpectancy','btProfitFactor','btMaxDD','btSkipped','btWindow']) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  assert.match(html, /ABID AI TRADER V4\\.0/);
});
test('M1 M5 M15 confirmation is configured', () => {
  assert.match(script, /\\[\\['M1','1min'\\],\\['M5','5min'\\],\\['M15','15min'\\]\\]/);
  assert.match(html, /id="mtfM1"/);
  assert.match(html, /id="mtfM5"/);
  assert.match(html, /id="mtfM15"/);
  assert.equal((html.match(/id="mtfM15"/g) || []).length, 1);
});
test('walk-forward backtest uses chronological holdout and risk levels', () => {
  assert.match(script, /Math\\.max\\(200,Math\\.floor\\(candles\\.length\\*\\.7\\)\\)/);
  assert.match(script, /ind\\.atr\\[i\\]\\*1\\.5/);
  assert.match(script, /entry\\+sign\\*risk\\*2/);
});
test('dashboard has no duplicate HTML ids', () => {
  const ids = [...html.matchAll(/\\bid="([^"]+)"/g)].map(m => m[1]);
  const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert.deepEqual([...new Set(duplicates)], []);
});

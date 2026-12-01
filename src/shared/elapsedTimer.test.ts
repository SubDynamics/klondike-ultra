/* eslint-disable @typescript-eslint/explicit-function-return-type, no-magic-numbers */
import { describe, expect, it } from 'vitest';
import { ElapsedTimer, formatElapsedTime } from './elapsedTimer';

describe('elapsed timer', () => {
  it('starts immediately and measures real elapsed time between reads', () => {
    let now = 10000;
    const timer = new ElapsedTimer(() => now);
    expect(timer.formatted).toBe('00:00');
    now += 125999;
    expect(timer.elapsed).toBe(125999);
    expect(timer.formatted).toBe('02:05');
  });

  it.each([
    [0, '00:00'],
    [59999, '00:59'],
    [60000, '01:00'],
    [3599999, '59:59'],
    [3600000, '60:00'],
    [6000000, '100:00']
  ])('formats %i milliseconds as %s', (elapsed, expected) => {
    expect(formatElapsedTime(elapsed)).toBe(expected);
  });

  it('freezes on the first stop and starts afresh on reset', () => {
    let now = 1000;
    const timer = new ElapsedTimer(() => now);
    now = 62000;
    timer.stop();
    now = 200000;
    timer.stop();
    expect(timer.stopped).toBe(true);
    expect(timer.formatted).toBe('01:01');
    timer.reset();
    expect(timer.stopped).toBe(false);
    expect(timer.formatted).toBe('00:00');
    now += 2000;
    expect(timer.formatted).toBe('00:02');
  });
});

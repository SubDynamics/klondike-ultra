/* eslint-disable @typescript-eslint/explicit-function-return-type, no-magic-numbers */
import { Container } from 'pixi.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Card } from './Card';
import { KlondikeGame } from './KlondikeGame';
import { SpiderGame } from './SpiderGame';
import { defaultTheme } from './themes/defaultTheme';
import { alternateTheme01 } from './themes/alternateTheme01';

vi.mock('pixi.js', async (importOriginal) => {
  const pixi = await importOriginal<typeof import('pixi.js')>();
  return {
    ...pixi,
    Text: class extends pixi.Container {
      text: string;
      anchor = { set: vi.fn() };
      constructor(options: { text: string }) {
        super();
        this.text = options.text;
      }
    }
  };
});

vi.mock('./shared/cardSprites', () => ({
  makeCardFace: () => new Container(),
  makeCardBack: () => new Container(),
  makeEmptySlot: () => new Container(),
  CardView: class extends Container {
    card: Card;
    constructor(card: Card) {
      super();
      this.card = card;
    }
  }
}));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe.each(['Klondike', 'Spider'] as const)('%s timer integration', (kind) => {
  it('survives redraws and rebuilds, freezes on win, and resets for a new deal', () => {
    let now = 10000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const documentEvents = new EventTarget();
    vi.stubGlobal('document', documentEvents);
    const callbacks = new Set<() => void>();
    let tickerDestroyed = false;
    const ticker = {
      get count() {
        return tickerDestroyed ? 0 : callbacks.size;
      },
      add: vi.fn((callback: () => void) => callbacks.add(callback)),
      remove: vi.fn((callback: () => void) => {
        if (tickerDestroyed) throw new Error('Ticker has been destroyed');
        callbacks.delete(callback);
      }),
      destroy: () => {
        tickerDestroyed = true;
        callbacks.clear();
      }
    };
    const stage = new Container();
    const app = {
      stage,
      ticker,
      destroy: () => {
        ticker.destroy();
        stage.destroy();
      },
      canvas: new EventTarget(),
      screen: { width: 750, height: 900 }
    };
    const game = (kind === 'Klondike'
      ? new KlondikeGame(app as never, [defaultTheme, alternateTheme01])
      : new SpiderGame(app as never, [defaultTheme, alternateTheme01], 1)) as unknown as {
      state: { foundations: Card[][]; completedSequences: number; suitMode: number };
      timerHUD: { timer: { formatted: string; stopped: boolean } };
      mainLayer: Container;
      drag: unknown;
      renderAll: () => void;
      onResize: () => void;
      cycleTheme: () => void;
      newGame: () => void;
      checkWin: () => void;
      settingsOpen: boolean;
    };
    const label = () => game.mainLayer.children.find(
      (child) => 'text' in child && String(child.text).startsWith('Time:')
    ) as unknown as { text: string };
    expect(label().text).toBe('Time: 00:00');
    expect(callbacks.size).toBe(1);
    const redraw = vi.spyOn(game, 'renderAll');
    const drag = {};
    game.drag = drag;
    now += 65000;
    callbacks.forEach((callback) => callback());
    expect(label().text).toBe('Time: 01:05');
    expect(game.drag).toBe(drag);
    expect(redraw).not.toHaveBeenCalled();

    game.renderAll();
    game.onResize();
    game.cycleTheme();
    if (kind === 'Klondike') {
      game.settingsOpen = true;
      game.renderAll();
      game.settingsOpen = false;
      game.renderAll();
    }
    expect(label().text).toBe('Time: 01:05');
    expect(callbacks.size).toBe(1);
    now += 3600000;
    documentEvents.dispatchEvent(new Event('visibilitychange'));
    expect(label().text).toBe('Time: 61:05');

    if (kind === 'Klondike') {
      game.state.foundations = Array.from({ length: 4 }, () =>
        Array.from({ length: 13 }, () => new Card('spades', 1, true))
      );
    } else {
      game.state.completedSequences = 8;
    }
    game.checkWin();
    expect(game.timerHUD.timer.stopped).toBe(true);
    expect(callbacks.size).toBe(0);
    now += 60000;
    game.onResize();
    expect(game.timerHUD.timer.formatted).toBe('61:05');
    const overlay = stage.children.at(-1)!;
    expect(overlay.children.some((child) =>
      'text' in child && child.text === 'Time: 61:05'
    )).toBe(true);
    const playAgain = overlay.children.at(-1)!;
    playAgain.emit('pointerdown', {} as never);
    expect(game.timerHUD.timer.formatted).toBe('00:00');
    expect(label().text).toBe('Time: 00:00');
    expect(callbacks.size).toBe(1);
    now += 3000;
    game.newGame();
    expect(game.timerHUD.timer.formatted).toBe('00:00');
    expect(callbacks.size).toBe(1);
    const removeVisibilityListener = vi.spyOn(documentEvents, 'removeEventListener');
    expect(() => app.destroy()).not.toThrow();
    expect(callbacks.size).toBe(0);
    expect(removeVisibilityListener).toHaveBeenCalledWith(
      'visibilitychange',
      expect.any(Function)
    );
  });
});

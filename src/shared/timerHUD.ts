import { Text, Ticker } from 'pixi.js';
import { ElapsedTimer } from './elapsedTimer';

/** Connects an elapsed timer to one replaceable HUD label and a Pixi ticker. */
export class TimerHUD {
  readonly timer = new ElapsedTimer();
  private label: Text | null = null;
  private listening = false;
  private readonly ticker: Ticker;

  /**
   * Starts updates for a new game.
   *
   * @param ticker - The application's rendering ticker.
   */
  constructor(ticker: Ticker) {
    this.ticker = ticker;
    this.listen();
  }

  /** Replaces the label after a scene redraw and immediately refreshes it. */
  bind(label: Text): void {
    this.label = label;
    this.update();
  }

  /** Starts a fresh game without adding duplicate callbacks. */
  reset(): void {
    this.timer.reset();
    this.listen();
    this.update();
  }

  /** Freezes the final time and removes update resources. */
  stop(): void {
    this.timer.stop();
    this.update();
    this.unlisten();
  }

  /** Releases callbacks and the current display reference. */
  destroy(): void {
    this.unlisten();
    this.label = null;
  }

  private update = (): void => {
    if (this.label) {
      const text = `Time: ${this.timer.formatted}`;
      if (this.label.text !== text) this.label.text = text;
    }
  };

  private listen(): void {
    if (this.listening) return;
    this.listening = true;
    this.ticker.add(this.update);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.update);
    }
  }

  private unlisten(): void {
    if (!this.listening) return;
    this.listening = false;
    if (this.ticker.count > 0) this.ticker.remove(this.update);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.update);
    }
  }
}

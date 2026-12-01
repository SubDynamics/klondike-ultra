const MILLISECONDS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;

function twoDigitLeadingZeros(value: number): string {
  const LEADING_ZEROS = 2;
  return String(value).padStart(LEADING_ZEROS, '0');
}

/**
 * Formats elapsed milliseconds as minutes and seconds, without wrapping hours.
 *
 * @param milliseconds - Elapsed time in milliseconds.
 * @returns The elapsed time in MM:SS format.
 */
export function formatElapsedTime(milliseconds: number): string {
  const seconds = Math.floor(
    Math.max(0, milliseconds) / MILLISECONDS_PER_SECOND
  );
  const minutes = Math.floor(seconds / SECONDS_PER_MINUTE);
  return `${twoDigitLeadingZeros(minutes)}:${twoDigitLeadingZeros(seconds % SECONDS_PER_MINUTE)}`;
}

/** Tracks elapsed real time independently of rendering and game rules. */
export class ElapsedTimer {
  private startedAt: number;
  private stoppedAt: number | null = null;
  private readonly now: () => number;

  /**
   * Starts a timer using the supplied clock.
   *
   * @param now - Clock returning milliseconds; defaults to wall-clock time.
   */
  constructor(now: () => number = Date.now) {
    this.now = now;
    this.startedAt = now();
  }

  /** Starts a fresh timer. */
  reset(): void {
    this.startedAt = this.now();
    this.stoppedAt = null;
  }

  /** Stops the timer, preserving the first stop time. */
  stop(): void {
    if (this.stoppedAt === null) this.stoppedAt = this.now();
  }

  /** Whether the timer has been stopped. */
  get stopped(): boolean {
    return this.stoppedAt !== null;
  }

  /** Returns elapsed milliseconds, including time between display updates. */
  get elapsed(): number {
    return Math.max(0, (this.stoppedAt ?? this.now()) - this.startedAt);
  }

  /** Returns the current formatted elapsed time. */
  get formatted(): string {
    return formatElapsedTime(this.elapsed);
  }
}

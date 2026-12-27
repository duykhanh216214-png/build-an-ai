// A slow recovery threshold avoids cycling between two buffer sizes near a refresh-rate cap.
export class Resolution {
  cap = 1;
  fps = 0;
  private count = 0;
  private duration = 0;
  private healthy = 0;
  step(dt: number, auto: boolean, idle: boolean) {
    if (idle || dt > 2 || dt <= 0) {
      this.count = this.duration = this.healthy = 0;
      return false;
    }
    this.duration += dt;
    this.count++;
    if (this.duration < 1.4 || this.count < 4) return false;
    this.fps = this.count / this.duration;
    this.count = this.duration = 0;
    const before = this.cap;
    if (!auto) {
      this.healthy = 0;
      return false;
    }
    if (this.fps < 42) {
      this.cap = Math.max(0.625, this.cap - (this.fps < 27 ? 0.25 : 0.125));
      this.healthy = 0;
    } else if (this.fps > 57) {
      if (++this.healthy >= 4) {
        this.cap = Math.min(1, this.cap + 0.125);
        this.healthy = 0;
      }
    } else this.healthy = 0;
    return before !== this.cap;
  }
}

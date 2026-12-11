import { describe, it, expect, vi } from "vitest";
import { backsoundTracks, pickNextTrack, playSfx, syncSfx } from "./audio";

describe("Playlist backsound acak", () => {
  it("memuat ketiga lagu backsound baru", () => {
    expect(backsoundTracks.map((t) => t.title)).toEqual([
      "Pockets Full of Marbles",
      "Counting On The Porch",
      "Climbing the Garden Ladder",
    ]);
  });

  it("memutar semua lagu secara acak tanpa mengulang lagu yang sama berturut-turut", () => {
    let state = pickNextTrack(-1, [], 3, () => 0.2);
    const played = [state.index];
    for (let i = 0; i < 6; i++) {
      const next = pickNextTrack(state.index, state.bag, 3, () => 0.6);
      expect(next.index).not.toBe(state.index);
      state = next;
      played.push(state.index);
    }
    expect(new Set(played.slice(0, 3))).toEqual(new Set([0, 1, 2]));
  });

  it("menjalankan playSfx dan syncSfx dengan aman saat dimatikan atau tanpa AudioContext", () => {
    expect(() => syncSfx(false, 0)).not.toThrow();
    expect(() => playSfx("roll", false, 0.8)).not.toThrow();
    expect(() => playSfx("victory", true, 0)).not.toThrow();
    expect(() => playSfx("click", true, 0.8)).not.toThrow();
  });

  it("mendukung efek geser keluar dok tanpa error", () => {
    expect(() => playSfx("dockSlide", false, 0.8)).not.toThrow();
    expect(() => playSfx("dockSlide", true, 0)).not.toThrow();
    expect(() => playSfx("dockSlide", true, 0.8)).not.toThrow();
  });

  it("membuat 11 ketukan dadu pendek dengan noise terfilter dan klik body", () => {
    class FakeParam {
      value = 0;
      setValueAtTime(value: number) { this.value = value; }
      exponentialRampToValueAtTime(value: number) { this.value = value; }
    }
    class FakeNode {
      connect() { return this; }
    }
    class FakeGain extends FakeNode {
      gain = new FakeParam();
    }
    class FakeOscillator extends FakeNode {
      frequency = new FakeParam();
      type = "triangle";
      starts: number[] = [];
      start(when: number) { this.starts.push(when); }
      stop() {}
    }
    class FakeSource extends FakeNode {
      buffer: unknown;
      starts: number[] = [];
      start(when: number) { this.starts.push(when); }
    }
    class FakeAudioContext {
      static instance: FakeAudioContext | undefined;
      currentTime = 1;
      sampleRate = 48000;
      state = "running";
      destination = {};
      oscillators: FakeOscillator[] = [];
      sources: FakeSource[] = [];
      filters: { frequency: FakeParam; Q: FakeParam }[] = [];
      constructor() { FakeAudioContext.instance = this; }
      createGain() { return new FakeGain(); }
      createOscillator() {
        const node = new FakeOscillator();
        this.oscillators.push(node);
        return node;
      }
      createBuffer(_channels: number, length: number) {
        return { getChannelData: () => new Float32Array(length) };
      }
      createBufferSource() {
        const node = new FakeSource();
        this.sources.push(node);
        return node;
      }
      createBiquadFilter() {
        const node = { frequency: new FakeParam(), Q: new FakeParam() };
        this.filters.push(node);
        return node;
      }
    }

    vi.stubGlobal("window", { AudioContext: FakeAudioContext });
    try {
      playSfx("roll", true, 0.8);
      const context = FakeAudioContext.instance!;
      expect(context.sources).toHaveLength(11);
      expect(context.oscillators).toHaveLength(11);
      expect(context.filters).toHaveLength(11);
      expect(context.filters.every(({ frequency, Q }) =>
        frequency.value >= 1800 && frequency.value <= 3500 && Q.value === 2.1,
      )).toBe(true);
      const tapTimes = context.sources.map((source) => source.starts[0] - context.currentTime);
      expect(Math.min(...tapTimes)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...tapTimes)).toBeGreaterThanOrEqual(0.84);
      expect(Math.max(...tapTimes)).toBeLessThanOrEqual(0.87);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

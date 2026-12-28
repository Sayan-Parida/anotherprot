const files = {
  day: new URL('../assets/nara-day.mp3', import.meta.url).href,
  night: new URL('../assets/nara-night.mp3', import.meta.url).href,
  music: new URL('../assets/nara-music.mp3', import.meta.url).href
};

export class SceneAudio {
  ambience = false;
  music = false;
  night = false;
  #context;
  #effects;
  #tracks = {};
  #revisions = { ambience: 0, music: 0 };

  async #start() {
    if (!this.#context) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) throw new Error('Web Audio is unavailable');
      this.#context = new Audio();
      this.#effects = this.#context.createGain();
      this.#effects.gain.value = 0;
      this.#effects.connect(this.#context.destination);
    }
    if (this.#context.state === 'suspended') await this.#context.resume();
  }

  async toggle(channel) {
    const revision = ++this.#revisions[channel];
    this[channel] = !this[channel];
    try {
      await this.#start();
      if (revision === this.#revisions[channel]) await this.#sync(channel);
    } catch (error) {
      if (revision === this.#revisions[channel]) {
        this[channel] = false;
        if (this.#effects) this.#sync(channel).catch(() => {});
        throw error;
      }
    }
    return this[channel];
  }

  setNight(night) {
    this.night = night;
    if (this.#effects) this.#sync('ambience').catch(() => {});
  }

  #fade(param, value, duration = .25) {
    const now = this.#context.currentTime;
    if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now);
    else {
      param.cancelScheduledValues(now);
      param.setValueAtTime(param.value, now);
    }
    param.setTargetAtTime(value, now, duration);
  }

  async #mix(name, volume) {
    let track = this.#tracks[name];
    if (!track && volume) {
      const media = new Audio(files[name]);
      media.loop = true;
      const gain = this.#context.createGain();
      gain.gain.value = 0;
      this.#context.createMediaElementSource(media).connect(gain).connect(this.#context.destination);
      track = { media, gain, timeout: 0 };
      this.#tracks[name] = track;
    }
    if (!track) return;
    clearTimeout(track.timeout);
    this.#fade(track.gain.gain, volume, .40);
    if (volume) await track.media.play();
    else track.timeout = setTimeout(() => track.media.pause(), 2000);
  }

  #sync(channel) {
    if (channel === 'music') return this.#mix('music', this.music ? .22 : 0);
    this.#fade(this.#effects.gain, this.ambience ? .46 : 0);
    return Promise.all([
      this.#mix('day', this.ambience && !this.night ? .26 : 0),
      this.#mix('night', this.ambience && this.night ? .27 : 0)
    ]);
  }

  strike(chime) {
    if (!this.ambience || !this.#context) return;
    const initial = this.#context.currentTime;
    const partials = chime
      ? [[842, .16, 1.8], [1270, .11, 1.45], [2107, .055, .9], [3182, .034, .42]]
      : [[138, .24, 4.8], [195, .16, 3.1], [277, .09, 2.6], [417, .053, 1.9], [648, .028, .8]];
    const pan = this.#context.createStereoPanner?.() ?? this.#context.createGain();
    if ('pan' in pan) pan.pan.value = chime ? .46 : .28;
    pan.connect(this.#effects);
    partials.forEach(([frequency, level, tail], i) => {
      const tone = this.#context.createOscillator();
      const envelope = this.#context.createGain();
      tone.frequency.value = frequency;
      const start = initial + i * .013;
      envelope.gain.setValueAtTime(.0001, start);
      envelope.gain.exponentialRampToValueAtTime(level, start + (chime ? .028 : .086));
      envelope.gain.exponentialRampToValueAtTime(.0001, start + tail);
      tone.connect(envelope).connect(pan);
      tone.start(start);
      tone.stop(start + tail + .01);
      if (i === 0) tone.onended = () => pan.disconnect();
    });
  }
}

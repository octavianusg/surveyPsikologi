(() => {
  function attachMusic() {
    const button = document.querySelector('#music');
    const label = document.querySelector('#music-label');
    const slider = document.querySelector('#volume');
    const panel = document.querySelector('#volume-wrap');
    if (!button || !label || !slider || !panel) return;
    let context, master, timer, beat = 0, next = 0;
    let enabled = false;
    const chords = [[50,57,62,66,69], [47,54,59,62,66], [43,55,59,62,69], [45,52,57,62,64]];
    const tune = [2,4,3,1,3,2,4,1];
    slider.min = 0;
    slider.max = 100;
    slider.value = 35;
    slider.setAttribute('aria-label','Volume musik');
    const level = () => Number(slider.value) / 100 * 0.5;

    function playNote(midi, at, duration, amplitude) {
      const note = context.createOscillator();
      const envelope = context.createGain();
      note.frequency.value = 440 * Math.pow(2,(midi-69)/12);
      note.type = 'sine';
      envelope.gain.setValueAtTime(0.0001,at);
      envelope.gain.exponentialRampToValueAtTime(amplitude,at+0.16);
      envelope.gain.exponentialRampToValueAtTime(0.0001,at+duration);
      note.connect(envelope).connect(master);
      note.start(at);
      note.stop(at+duration+0.02);
      note.onended = () => { note.disconnect(); envelope.disconnect(); };
    }
    function schedule() {
      if (!enabled || document.hidden || context.state !== 'running') return;
      if (next < context.currentTime) next = context.currentTime+0.03;
      while (next < context.currentTime+0.25) {
        const chord = chords[Math.floor(beat/8)%chords.length];
        if (beat%8 === 0) playNote(chord[0], next, 5.7, 0.19);
        if (beat%8 !== 7) playNote(chord[tune[beat%8]], next, 2.6, 0.16);
        beat++;
        next += 0.83;
      }
    }
    function update() {
      button.setAttribute('aria-pressed', String(enabled));
      label.textContent = enabled ? 'Musik nyala' : 'Musik mati';
      panel.hidden = !enabled;
    }
    let generation = 0;
    let wantsMusic = false;
    function reflectPlayback() {
      enabled = !!context && context.state === 'running' && wantsMusic;
      update();
      clearInterval(timer);
      if (enabled && !document.hidden) {
        schedule();
        timer = setInterval(schedule,120);
      }
    }
    async function chooseMusic(play, remember = true, probe = false) {
      const attempt = ++generation;
      wantsMusic = play;
      if (remember) {
        try { sessionStorage.setItem('ruang-music',play ? 'on' : 'off'); } catch {}
      }
      try {
        if (!play) {
          if (master) master.gain.setValueAtTime(0, context.currentTime);
          reflectPlayback();
          await context?.suspend();
          return;
        }
        if (!context) {
          const Engine = window.AudioContext || window.webkitAudioContext;
          context = new Engine();
          master = context.createGain();
          master.gain.value = level();
          master.connect(context.destination);
          context.addEventListener('statechange', reflectPlayback);
        }
        // A blocked resume may stay pending indefinitely. Probe the running
        // state first so a later click on a silent entry cannot unlock audio.
        if (probe && context.state !== 'running' && navigator.getAutoplayPolicy?.(context) === 'disallowed') {
          wantsMusic = false;
          reflectPlayback();
          return;
        }
        master.gain.setValueAtTime(level(),context.currentTime);
        await context.resume();
        if (attempt === generation) reflectPlayback();
      } catch {
        if (attempt !== generation) return;
        wantsMusic = false;
        reflectPlayback();
      }
    }
    window.enterWithMusic = play => { void chooseMusic(Boolean(play)); };
    button.addEventListener('click', () => chooseMusic(!enabled));
    slider.addEventListener('input', () => {
      if (master) master.gain.setTargetAtTime(level(),context.currentTime,0.05);
    });
    document.addEventListener('visibilitychange', () => {
      if (!context || !wantsMusic) return;
      if (document.hidden) context.suspend().catch(() => {});
      else context.resume().catch(() => {});
    });
    update();
    let muted = false;
    try { muted = sessionStorage.getItem('ruang-music') === 'off'; } catch {}
    if (!muted && !document.hidden) void chooseMusic(true, false, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',attachMusic);
  else attachMusic();
})();

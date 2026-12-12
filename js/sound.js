(() => {
  'use strict';

  const button = document.querySelector('#sound');
  const icon = button.querySelector('img');
  const status = document.querySelector('.player [role="status"]');
  const film = document.querySelector('#gadget video');
  const random = (min, max) => min + Math.random() * (max - min);
  const fade = 0.6;
  let synth;
  let starting = false;
  let playing = false;
  let pauseTimer;

  function makeSynth(Tone) {
    // Один тембр и восемь частот на сеанс. Пауза не меняет последовательность.
    const fm = new Tone.FMOscillator({
      frequency: 220,
      modulationIndex: random(2, 40),
      harmonicity: random(0.3, 6)
    });
    const filter = new Tone.Filter(random(300, 10000), 'lowpass');
    filter.Q.value = random(0.5, 8);
    const envelope = new Tone.AmplitudeEnvelope({
      attack: random(0.01, 0.6),
      decay: random(0.05, 1),
      sustain: random(0.2, 0.9),
      release: random(0.2, 3)
    });
    const delay = new Tone.FeedbackDelay(Math.random() < 0.5 ? '8n' : '4n', random(0.1, 0.45));
    delay.wet.value = random(0, 0.3);
    const reverb = new Tone.Reverb({ decay: random(1.5, 6), wet: random(0, 0.35) });
    const compressor = new Tone.Compressor({
      threshold: -24, ratio: 4, attack: 0.01, release: 0.3, knee: 6
    });
    const gain = new Tone.Gain(0).toDestination();
    fm.chain(filter, envelope, delay, reverb, compressor, new Tone.Gain(1.5), gain);

    const transport = Tone.Transport;
    transport.bpm.value = Math.floor(random(60, 151));
    transport.swing = random(0, 0.25);
    const gate = random(0.05, 0.9);
    const steps = Array.from({ length: 8 }, () => random(40, 2000));
    let step = 0;
    new Tone.Loop(time => {
      fm.frequency.linearRampTo(steps[step], 0.03, time);
      envelope.triggerAttackRelease(gate, time);
      step = (step + 1) % steps.length;
    }, '8n').start(0);
    fm.start();

    // Раз в минуту меняются одна частота и один параметр синтеза.
    const changes = [
      () => fm.modulationIndex.rampTo(random(2, 40), 20),
      () => fm.harmonicity.rampTo(random(0.3, 6), 20),
      () => filter.frequency.rampTo(random(300, 10000), 30),
      () => filter.Q.rampTo(random(0.5, 8), 30),
      () => delay.feedback.rampTo(random(0.1, 0.45), 30),
      () => delay.wet.rampTo(random(0, 0.3), 30),
      () => { reverb.decay = random(1.5, 6); }
    ];
    let next = 0;
    setInterval(() => {
      steps[Math.floor(Math.random() * steps.length)] = random(40, 2000);
      changes[next]();
      next = (next + 1) % changes.length;
    }, 60000);
    return { gain: gain.gain, transport };
  }

  function setPlaying(on) {
    clearTimeout(pauseTimer);
    const { gain, transport } = synth;
    if (on && transport.state !== 'started') transport.start();
    gain.rampTo(on ? 1 : 0, fade);
    if (!on) {
      pauseTimer = setTimeout(() => {
        if (!playing) transport.pause();
      }, 650);
    }
    playing = on;
    button.setAttribute('aria-pressed', on);
    button.setAttribute('aria-label', on ? 'Приостановить текущую весть' : 'Включить текущую весть');
    icon.src = on ? 'assets/icons/pause.svg' : 'assets/icons/play.svg';
  }

  button.addEventListener('click', async () => {
    if (starting) return;
    starting = true;
    status.textContent = '';
    try {
      if (!playing) {
        await window.Tone.start();
        synth ??= makeSynth(window.Tone);
      }
      setPlaying(!playing);
    } catch (error) {
      status.textContent = 'Не удалось включить звук. Повтори попытку.';
      console.error(error);
    } finally {
      starting = false;
    }
  });
  film.addEventListener('play', () => { if (playing) setPlaying(false); });
  window.addEventListener('pagehide', () => { if (playing) setPlaying(false); });
})();

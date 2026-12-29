(() => {
  const experience = document.getElementById('hero');
  const root = document.documentElement;
  const video = document.getElementById('introFilm');
  const soundGate = document.getElementById('introSoundGate');
  const enterWithSound = document.getElementById('introEnterSound');
  const enterSilently = document.getElementById('introEnterSilent');
  const soundToggle = document.getElementById('introSoundToggle');
  const soundToggleLabel = soundToggle.querySelector('b');
  const replayButtons = document.querySelectorAll('[data-replay-experience]');
  const embeddedContinue = document.getElementById('embeddedContinue');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const embeddedBrowser = /Telegram|WhatsApp|FBAN|FBAV|FB_IAB|Instagram|Line\/|; wv\)|WebView/i.test(navigator.userAgent || '') ||
    new URLSearchParams(window.location.search).get('embedded') === '1';

  document.body.classList.toggle('embedded-browser', embeddedBrowser);
  video.setAttribute('webkit-playsinline', '');

  document.querySelector('.integrated-story > span')?.remove();

  let soundEnabled = false;
  let entranceSoundSelected = false;
  const entranceSoundLabel = document.getElementById('entranceSoundLabel');
  function syncEntranceChoice() {
    enterSilently.setAttribute('aria-pressed', String(entranceSoundSelected));
    enterSilently.setAttribute('aria-label', entranceSoundSelected ? 'Sound on. Turn sound off' : 'Sound off. Turn sound on');
    entranceSoundLabel.textContent = entranceSoundSelected ? 'Sound on' : 'Sound off';
  }
  let fadeRequest = 0;
  let target = 0;
  let progress = 0;
  let mouseX = 0;
  let mouseY = 0;
  let renderedMouseX = 0;
  let renderedMouseY = 0;
  let frame = 0;
  let launchTimer = 0;
  let embeddedStep = 0;
  let positionControlsVolume = false;

  const fullVolume = 0.72;

  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const range = (value, start, end) => clamp((value - start) / (end - start));

  function jumpToElement(element) {
    const previousScrollBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    element.scrollIntoView({ block: 'start' });
    root.style.scrollBehavior = previousScrollBehavior;
  }

  function jumpToExperienceStart() {
    jumpToElement(experience);
  }

  function fadeVolume(targetVolume, duration = 900, muteWhenDone = false) {
    const request = ++fadeRequest;
    const startVolume = video.volume;
    const startedAt = Date.now();

    function fade() {
      if (request !== fadeRequest) return;
      const elapsed = Math.min(1, (Date.now() - startedAt) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      video.volume = startVolume + (targetVolume - startVolume) * eased;
      if (elapsed < 1) requestAnimationFrame(fade);
      else if (muteWhenDone) video.muted = true;
    }

    requestAnimationFrame(fade);
  }

  function syncSoundToggle() {
    soundToggle.setAttribute('aria-pressed', String(soundEnabled));
    soundToggle.setAttribute('aria-label', soundEnabled ? 'Turn sound off' : 'Turn sound on');
    soundToggleLabel.textContent = soundEnabled ? 'Sound on' : 'Sound off';
  }

  function dismissGate(launch = true) {
    if (launch) jumpToExperienceStart();
    document.body.classList.remove('experience-launching');
    document.body.classList.remove('intro-locked');
    document.body.classList.add('experience-entered');
    soundGate.classList.add('dismissed');
    soundGate.setAttribute('aria-hidden', 'true');
    if (!launch) return;
    if (embeddedBrowser) startEmbeddedSequence();
    requestAnimationFrame(() => {
      document.body.classList.add('experience-launching');
      clearTimeout(launchTimer);
      launchTimer = window.setTimeout(() => {
        document.body.classList.remove('experience-launching');
      }, 1800);
    });
  }

  function startEmbeddedSequence() {
    embeddedStep = 0;
    target = 0;
    progress = 0;
    document.body.classList.remove('embedded-complete');
    embeddedContinue.textContent = 'Next moment';
    if (!frame) frame = requestAnimationFrame(render);
  }

  function advanceEmbeddedSequence() {
    if (!embeddedBrowser) return;
    if (embeddedStep === 0) {
      embeddedStep = 1;
      target = 0.42;
      embeddedContinue.textContent = 'Final moment';
    } else if (embeddedStep === 1) {
      embeddedStep = 2;
      target = 0.86;
      embeddedContinue.textContent = 'Explore the site';
    } else {
      document.getElementById('about')?.scrollIntoView({ block: 'start' });
      return;
    }
    if (!frame) frame = requestAnimationFrame(render);
  }

  // Attach the video only when the visitor enters. The poster is always available.
  function ensureVideoSource() {
    const source = video.querySelector('source[data-src]');
    if (source && !source.getAttribute('src')) {
      source.setAttribute('src', source.dataset.src);
      video.load();
    }
  }

  function recoverMutedPlayback() {
    soundEnabled = false;
    positionControlsVolume = false;
    video.muted = true;
    video.volume = fullVolume;
    return video.play().catch(() => {
      document.body.classList.add('video-fallback');
    });
  }

  function startWithSound() {
    ensureVideoSource();
    dismissGate();
    soundEnabled = true;
    positionControlsVolume = false;
    video.muted = false;
    video.volume = 0;
    video.play()
      .then(() => fadeVolume(fullVolume, 1400))
      .catch(() => {
        recoverMutedPlayback();
      })
      .finally(syncSoundToggle);
  }

  function startSilently(launch = true) {
    dismissGate(launch !== false);
    soundEnabled = false;
    positionControlsVolume = false;
    video.muted = true;
    if (launch !== false) {
      ensureVideoSource();
      video.play().catch(() => {
        document.body.classList.add('video-fallback');
      });
    }
    syncSoundToggle();
  }

  function replayExperience() {
    entranceSoundSelected = false;
    syncEntranceChoice();
    ++fadeRequest;
    soundEnabled = false;
    positionControlsVolume = false;
    video.muted = true;
    video.volume = fullVolume;
    video.pause();
    if (video.readyState > 0) video.currentTime = 0;
    jumpToExperienceStart();
    target = 0;
    progress = 0;
    embeddedStep = 0;
    document.body.classList.remove('experience-entered');
    document.body.classList.remove('experience-launching');
    document.body.classList.add('intro-locked', 'depth-active');
    soundGate.classList.remove('dismissed');
    soundGate.setAttribute('aria-hidden', 'false');
    syncSoundToggle();
    render();
    requestAnimationFrame(() => enterWithSound.focus());
  }

  syncEntranceChoice();
  enterWithSound.addEventListener('click', () => {
    if (entranceSoundSelected) startWithSound();
    else startSilently();
  });
  enterSilently.addEventListener('click', () => {
    entranceSoundSelected = !entranceSoundSelected;
    syncEntranceChoice();
  });
  embeddedContinue.addEventListener('click', advanceEmbeddedSequence);
  replayButtons.forEach(button => button.addEventListener('click', replayExperience));
  soundToggle.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    if (soundEnabled) {
      positionControlsVolume = false;
      video.muted = false;
      video.volume = 0;
      ensureVideoSource();
      video.play()
        .then(() => fadeVolume(fullVolume, 900))
        .catch(() => {
          soundEnabled = false;
          video.muted = true;
          syncSoundToggle();
        });
    } else {
      positionControlsVolume = false;
      fadeVolume(0, 500, true);
    }
    syncSoundToggle();
  });

  function syncExperienceVolume() {
    if (!soundEnabled) return;

    const rect = experience.getBoundingClientRect();
    const viewportExit = embeddedBrowser
      ? clamp(-rect.top / Math.max(window.innerHeight * 0.72, 1))
      : 0;
    const sceneExit = range(progress, 0.76, 0.98);
    const fadeAmount = Math.max(viewportExit, sceneExit);

    if (fadeAmount > 0.002) {
      if (!positionControlsVolume) {
        ++fadeRequest;
        positionControlsVolume = true;
      }
      video.muted = false;
      video.volume = fullVolume * (1 - fadeAmount);
      if (fadeAmount >= 0.999 && !video.paused) video.pause();
      return;
    }

    if (positionControlsVolume) {
      positionControlsVolume = false;
      video.muted = false;
      video.play()
        .then(() => fadeVolume(fullVolume, 320))
        .catch(() => document.body.classList.add('video-fallback'));
    }
  }

  function readScroll() {
    if (embeddedBrowser) {
      const introEnd = experience.offsetTop + experience.offsetHeight - 82;
      document.body.classList.toggle('depth-active', window.scrollY < introEnd);
      if (!frame) frame = requestAnimationFrame(render);
      return;
    }
    const max = experience.offsetHeight - window.innerHeight;
    target = reduceMotion.matches ? 0 : clamp((window.scrollY - experience.offsetTop) / max);
    const introEnd = experience.offsetTop + experience.offsetHeight - 82;
    document.body.classList.toggle('depth-active', window.scrollY < introEnd);
    if (!frame) frame = requestAnimationFrame(render);
  }

  function render() {
    progress += (target - progress) * (embeddedBrowser ? 0.065 : 0.085);
    renderedMouseX += (mouseX - renderedMouseX) * 0.08;
    renderedMouseY += (mouseY - renderedMouseY) * 0.08;

    const intro = 1 - range(progress, 0.08, 0.2);
    const story = range(progress, 0.18, 0.38) * (1 - range(progress, 0.54, 0.64));
    const final = range(progress, 0.62, 0.8);

    root.style.setProperty('--dp', progress.toFixed(4));
    root.style.setProperty('--d-intro', intro.toFixed(4));
    root.style.setProperty('--d-story', story.toFixed(4));
    root.style.setProperty('--d-final', final.toFixed(4));
    root.style.setProperty('--d-mx', renderedMouseX.toFixed(3));
    root.style.setProperty('--d-my', renderedMouseY.toFixed(3));

    syncExperienceVolume();

    if (
      Math.abs(target - progress) > 0.0005 ||
      Math.abs(mouseX - renderedMouseX) > 0.01 ||
      Math.abs(mouseY - renderedMouseY) > 0.01
    ) {
      frame = requestAnimationFrame(render);
    } else {
      frame = 0;
    }
  }

  window.addEventListener('scroll', readScroll, { passive: true });
  window.addEventListener('resize', readScroll, { passive: true });
  window.addEventListener('pointermove', event => {
    if (reduceMotion.matches || embeddedBrowser) return;
    mouseX = ((event.clientX / window.innerWidth) - 0.5) * 2;
    mouseY = ((event.clientY / window.innerHeight) - 0.5) * 2;
    if (!frame) frame = requestAnimationFrame(render);
  }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) video.pause();
    else if (document.body.classList.contains('experience-entered') && video.querySelector('source[src]')) {
      video.play().catch(() => document.body.classList.add('video-fallback'));
    }
  });

  video.addEventListener('playing', () => document.body.classList.remove('video-fallback'));
  video.addEventListener('error', () => document.body.classList.add('video-fallback'));

  window.__shrkEntranceReady = true;
  if (window.location.hash && window.location.hash !== '#hero') {
    const deepLinkTarget = document.getElementById(window.location.hash.slice(1));
    startSilently(false);
    if (deepLinkTarget) {
      const landOnDeepLink = () => jumpToElement(deepLinkTarget);
      requestAnimationFrame(landOnDeepLink);
      if (document.readyState !== 'complete') {
        window.addEventListener('load', landOnDeepLink, { once: true });
      }
    }
  } else {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    if (document.body.classList.contains('experience-entered')) startSilently(false);
    jumpToExperienceStart();
  }
  readScroll();
})();

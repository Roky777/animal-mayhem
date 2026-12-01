// Runs independently of the game modules, so a failed module can still offer a retry.
(() => {
  const screen = document.querySelector('.game-launch');
  if (!screen) return;
  const meter = screen.querySelector('progress');
  const retry = screen.querySelector('.launch-retry');
  const track = screen.querySelector('.launch-track');
  const label = screen.querySelector('.launch-label');
  let timer;

  function fail(state = 'error') {
    if (!screen.isConnected || screen.dataset.launchState === 'ready') return;
    clearTimeout(timer);
    screen.dataset.launchState = state;
    screen.querySelector('.launch-loading').hidden = false;
    label.textContent = state === 'slow' ? 'Still getting the game ready…' : 'Couldn’t load the game';
    track.hidden = true;
    const play = screen.querySelector('.launch-play');
    if (play) play.hidden = true;
    retry.hidden = false;
  }

  function watch() {
    clearTimeout(timer);
    if (screen.isConnected && !screen.dataset.launchState && !document.hidden) {
      timer = setTimeout(() => fail('slow'), 30000);
    }
  }

  retry.onclick = () => location.reload();
  screen.addEventListener('launcherror', () => fail());
  window.addEventListener('error', event => {
    if (event.target instanceof HTMLScriptElement && event.target.type === 'module') fail();
  }, true);
  const progress = new MutationObserver(() => {
    if (screen.dataset.launchState === 'slow') {
      delete screen.dataset.launchState;
      label.textContent = 'Loading…';
      track.hidden = false;
      retry.hidden = true;
    }
    watch();
  });
  progress.observe(meter, {attributeFilter: ['value']});
  const observer = new MutationObserver(watch);
  observer.observe(screen, {attributeFilter: ['data-launch-state']});
  document.addEventListener('visibilitychange', watch);
  watch();
})();

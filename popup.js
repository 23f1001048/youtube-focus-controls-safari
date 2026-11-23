const defaults = {
  enabled: true,
  hideEmptySearchSuggestions: false, hideHomeFeed: false, hideVideoSidebar: false, hideRecommended: false,
  hideLiveChat: false, hidePlaylist: false, hideShorts: false,
  hideEndScreenVideos: false, hideEndScreenCards: false, hideComments: false,
  hideMixes: false, hideMerch: false, hideVideoInfo: false,
  hideButtonsBar: false, hideChannel: false, hideDescription: false,
  hideHeader: false, hideNotifications: false, hideInaptSearch: false,
  hideExploreTrending: false, hideMoreFromYouTube: false,
  hideSubscriptions: false, redirectHomeToSubscriptions: false, hideProfilePhotos: false, disableAutoplay: false, disableAnnotations: false
};

const api = globalThis.browser ?? globalThis.chrome;
const controls = [...document.querySelectorAll('[data-key]')];
const master = document.getElementById('enabled');
const status = document.getElementById('status');
const summary = document.getElementById('summary');

const subscriptions = document.querySelector('[data-key="hideSubscriptions"]');
const redirect = document.querySelector('[data-key="redirectHomeToSubscriptions"]');
const redirectHint = document.getElementById('redirect-hint');
const powerState = document.getElementById('power-state');

function render() {
  const paused = !master.checked;
  powerState.textContent = paused ? 'Off' : 'On';
  document.body.classList.toggle('paused', paused);
  redirectHint.hidden = !subscriptions.checked;
  for (const control of controls) {
    control.disabled = paused || (control === redirect && subscriptions.checked);
  }

  const active = controls.filter(control => control.checked && !control.disabled).length;
  summary.textContent = paused ? 'Paused' : active ? `${active} control${active === 1 ? '' : 's'} active` : 'All controls are off';
}

function lockControls() {
  master.disabled = true;
  for (const control of controls) control.disabled = true;
}

async function initialize() {
  lockControls();
  const values = await api.storage.local.get(defaults);
  master.checked = values.enabled !== false;
  for (const control of controls) control.checked = Boolean(values[control.dataset.key]);
  master.disabled = false;
  render();
}

async function save(event) {
  const control = event.currentTarget;
  const key = control.dataset.key || 'enabled';
  const value = control.checked;
  lockControls();
  try {
    await api.storage.local.set({ [key]: value });
    status.textContent = 'Saved just now';
  } catch {
    control.checked = !value;
    status.textContent = 'Could not save this change. Try again.';
  } finally {
    master.disabled = false;
    render();
  }
}

for (const control of [master, ...controls]) control.addEventListener('change', save);

initialize().catch(() => { status.textContent = 'Could not load settings'; });

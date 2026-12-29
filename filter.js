let blocked = new Set();
let pending = false;

function reposter(tweet) {
  const label = tweet.querySelector('[data-testid="socialContext"]');
  if (!label || !/reposted|retweeted|转帖|转推|转发|轉推|轉發|轉貼|リポスト|リツイート/i.test(label.textContent)) {
    return '';
  }
  const link = label.closest('a[href]') || label.querySelector('a[href]');
  return link?.pathname?.match(/^\/(\w{1,15})\/?$/)?.[1].toLowerCase() || '';
}

const style = document.createElement('style');
style.textContent = 'article[data-rpf-hidden]{display:none!important}';
document.head.append(style);

function refresh() {
  pending = false;
  const home = location.pathname === '/home' || location.pathname === '/';
  for (const tweet of document.querySelectorAll('article[data-testid="tweet"],article[data-rpf-hidden]')) {
    tweet.toggleAttribute('data-rpf-hidden', home && blocked.size > 0 && blocked.has(reposter(tweet)));
  }
}

function schedule() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(refresh);
  }
}

async function load() {
  const { enabled, names } = await chrome.storage.local.get({ enabled: true, names: [] });
  blocked = new Set(enabled ? names : []);
  schedule();
}

chrome.storage.local.onChanged.addListener(load);
new MutationObserver(schedule).observe(document.body, {
  subtree: true,
  childList: true,
  characterData: true,
  attributes: true,
  attributeFilter: ['href']
});
window.addEventListener('popstate', schedule);
load();

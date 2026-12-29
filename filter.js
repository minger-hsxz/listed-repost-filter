let blocked = new Set();
let pending = false;
let enabled = true;
const repost = /(?:[转轉][帖贴貼推发發]|\b(?:reposted|retweeted)|リポスト(?:しました)?)$/i;
function reposter(tweet) {
  const context = tweet.querySelector('[data-testid="socialContext"]');
  const boundary = tweet.querySelector('[data-testid="User-Name"],[data-testid="tweetText"],time');
  const header = new Set();
  for (const el of tweet.querySelectorAll('a[href],[data-testid="socialContext"],[data-testid="User-Name"],[data-testid="tweetText"],time')) {
    if (el === boundary) break;
    header.add(el);
  }
  const inHeader = el => !el.closest('[data-testid="tweetText"],[data-testid="User-Name"],[data-testid="quoteTweet"]')
    && header.has(el);
  const marked = el => el && [el.textContent, el.getAttribute('aria-label')].some(s =>
    s && repost.test(s.replace(/[\u200b-\u200f\u2066-\u2069]/g, '').trim()));
  function account(a) {
    if (!a || !inHeader(a)) return '';
    const url = new URL(a.getAttribute('href'), location.origin);
    if (!/^(?:www\.)?(?:x|twitter)\.com$/.test(url.hostname)) return '';
    return url.pathname.match(/^\/(?:@)?(\w{1,15})\/?$/)?.[1].toLowerCase() || '';
  }
  if (context && inHeader(context) && marked(context)) {
    const name = account(context.closest('a[href]') || context.querySelector('a[href]'));
    if (name) return name;
    for (let row = context.parentElement, i = 0; row && row !== tweet && i < 4; row = row.parentElement, i++) {
      if (boundary && row.contains(boundary)) break;
      const links = row.querySelectorAll('a[href]');
      if (links.length === 1 && account(links[0])) return account(links[0]);
    }
  }
  for (const a of header) {
    if (!a.matches('a[href]')) continue;
    if (inHeader(a) && marked(a) && account(a)) return account(a);
  }
  return context && inHeader(context) && marked(context) ? '?' : '';
}
const style = document.createElement('style');
style.textContent = '[data-rpf-hidden]{display:none!important}';
document.head.append(style);

function refresh() {
  pending = false;
  const home = /^\/(?:home\/?)?$/.test(location.pathname);
  const stats = {home, enabled, count:blocked.size, total:0, hidden:0, unknown:0, accounts:[]};
  for (const tweet of document.querySelectorAll('article,[data-testid="tweet"]:not(article),[data-rpf-hidden]')) {
    if (tweet.parentElement.closest('article,[data-testid="tweet"]')) continue;
    stats.total++;
    const name = home ? reposter(tweet) : '';
    if (name === '?') stats.unknown++;
    else if (name && !stats.accounts.includes(name)) stats.accounts.push(name);
    const hide = !!name && enabled && blocked.has(name);
    tweet.toggleAttribute('data-rpf-hidden', hide);
    if (hide) stats.hidden++;
  }
  return stats;
}
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg === 'status') reply(refresh());
});
function schedule() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(refresh);
  }
}

async function load() {
  const { enabled: active, names } = await chrome.storage.local.get({ enabled: true, names: [] });
  enabled = active; blocked = new Set(names.map(n => n.trim().replace(/^@/, "").toLowerCase()));
  schedule();
}

chrome.storage.local.onChanged.addListener(load);
new MutationObserver(schedule).observe(document.body, {
  subtree: true,
  childList: true,
  characterData: true,
  attributes: true,
  attributeFilter: ['href','aria-label','data-testid']
});
window.addEventListener('popstate', schedule);
load();



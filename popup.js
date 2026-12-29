const box = document.querySelector('textarea');
const toggle = document.querySelector('input');
const save = document.querySelector('button');
const statusLine = document.querySelector('#msg');

chrome.storage.local.get({ enabled: true, names: [] }).then((data) => {
  box.value = data.names.map((n) => '@' + n).join('\n');
  toggle.checked = data.enabled;
  save.disabled = false;
});

save.onclick = async () => {
  const names = [...new Set(
    box.value.split(/[\s,，]+/).filter(Boolean).map((n) => n.replace(/^@/, '').toLowerCase())
  )];
  if (names.some((n) => !/^\w{1,15}$/.test(n))) {
    statusLine.textContent = '请使用 @用户名，不能填昵称或网址。';
    return;
  }
  await chrome.storage.local.set({ enabled: toggle.checked, names });
  statusLine.textContent = '已保存，共 ' + names.length + ' 个账号。';
};

const info = document.createElement('p');
document.body.append(info);
async function diagnose() {
  try {
    const [tab] = await chrome.tabs.query({active:true,currentWindow:true});
    const s = await chrome.tabs.sendMessage(tab.id, 'status');
    info.textContent = !s.home ? '仅在 X 首页过滤' :
      (s.enabled ? '已启用' : '已暂停') + ' · 名单 ' + s.count + ' 人 · 当前页面 ' + s.total +
      ' 条 · 隐藏 ' + s.hidden + ' 条 · 未识别转发者 ' + s.unknown + ' 条。' +
      (s.accounts.length ? ' 检测到转发者 @' + s.accounts.join('、@') : '');
  } catch {
    info.textContent = '未连接到 X 页面。请在扩展管理页重新加载插件，然后刷新 X 首页。';
  }
}
diagnose();
save.addEventListener('click', () => setTimeout(diagnose, 350));

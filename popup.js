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

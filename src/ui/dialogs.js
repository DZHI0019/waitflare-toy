/** 所有外部素材字段都按纯文本放入页面。构建期会逐条验证链接协议。 */
function external(url, caption) {
  const a = document.createElement('a');
  a.href = url;
  a.textContent = caption;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}
function sources(photos, voice) {
  const list = document.createDocumentFragment();
  const audio = document.createElement('p');
  audio.append(
    external(voice.source, voice.title),
    ' (',
    external(voice.licenseUrl, voice.license),
    ', 2015), ' + voice.author + '.',
    document.createElement('br'),
    voice.copyright + ' · ',
    external(voice.originalLicenseUrl, voice.originalLicense),
    document.createElement('br'),
    voice.edits,
  );
  const note = document.createElement('p');
  note.textContent = '照片按题面尺寸缩放、裁切和压缩。点击标题查看原作。';
  list.append(audio, note);
  for (const p of photos) {
    const item = document.createElement('article'),
      image = new Image(),
      info = document.createElement('div');
    image.alt = '';
    image.loading = 'lazy';
    image.src = p.url;
    info.append(
      external(p.source, p.title),
      document.createElement('br'),
      p.author + ' · ',
      external(p.licenseUrl, p.license),
    );
    item.append(image, info);
    list.append(item);
  }
  return list;
}
export function wireDialogs($, photos, voice) {
  const dialog = $('dialog');
  function show(title, body, action) {
    $('caption').textContent = title;
    $('message').replaceChildren(body);
    const actions = $('actions');
    actions.replaceChildren();
    if (action) {
      const alternate = document.createElement('button');
      alternate.className = 'textlink';
      alternate.textContent = '改用语音验证';
      alternate.onclick = () => {
        dialog.close();
        action();
      };
      actions.append(alternate);
    }
    const ok = document.createElement('button');
    ok.className = 'primary';
    ok.textContent = '知道了';
    ok.onclick = () => dialog.close();
    actions.append(ok);
    if (!dialog.open) dialog.showModal();
    $('message').scrollTop = 0;
  }
  $('dismiss').onclick = () => dialog.close();
  dialog.onclick = (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dialog.close();
  };
  $('sources').onclick = () => show('素材来源', sources(photos, voice));
  $('about').onclick = () =>
    show('关于 Waitflare', '验证结果仅用于当前页面的交互体验，不访问其他网站的账号或登录状态。');
  $('privacy').onclick = () =>
    show('隐私说明', '音频、答案和计时都在本地处理。Ray ID 随机生成，与身份无关。');
  $('terms').onclick = () =>
    show(
      '验证帮助',
      '勾选方框后，按提示完成验证。遇到困难时使用下方的信息按钮，可以切换至语音验证。',
    );
  return show;
}

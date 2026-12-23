export function reviewEditorPage() {
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Submission review | Headshot Scout</title>
<style>
  *{box-sizing:border-box}body{margin:0;background:#f5f6f1;color:#25372e;font:16px/1.5 system-ui,sans-serif}
  main{max-width:1100px;margin:40px auto;padding:0 20px}header{margin-bottom:24px}h1,h2,h3{line-height:1.2}
  a{color:#315d49}button,input,select,textarea{font:inherit}input,select,textarea{width:100%;padding:9px;border:1px solid #bfc9be;border-radius:5px;background:white;color:inherit}textarea{resize:vertical}
  label{display:grid;gap:4px;font-weight:600}button{border:1px solid #315d49;border-radius:5px;padding:8px 14px;background:white;color:#315d49;cursor:pointer}
  button.primary{background:#315d49;color:white}button.danger{color:#82352e;border-color:#82352e}button:disabled{opacity:.55;cursor:wait}
  :focus-visible{outline:2px solid #315d49;outline-offset:3px}.panel{min-width:0;padding:20px;background:white;border:1px solid #d9e0d6;border-radius:8px}
  #unlock{max-width:480px}.actions,.row{display:flex;flex-wrap:wrap;gap:10px;align-items:end}.row>*{flex:1 1 160px}.actions{margin-top:16px}
  #workspace{display:grid;grid-template-columns:minmax(210px,1fr) minmax(0,3fr);gap:16px;align-items:start}
  #queue{list-style:none;margin:0;padding:0;display:grid;gap:8px}#queue button{width:100%;text-align:left;overflow-wrap:anywhere}#queue button[aria-current=true]{background:#e8efe7}
  #fields{display:grid;gap:12px}#sources,#preview{overflow-wrap:anywhere}.preview-tags{display:flex;gap:6px;flex-wrap:wrap;padding:0;list-style:none}
  .preview-tags li{background:#e8efe7;border-radius:999px;padding:3px 10px}.photos{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0}
  .photos img{width:92px;height:76px;object-fit:cover;border-radius:5px}#preview img{width:100%;max-height:220px;object-fit:cover;border-radius:5px}
  #message{min-height:1.5em}dialog{width:min(480px,calc(100% - 32px));border:1px solid #d9e0d6;border-radius:8px;padding:24px;color:inherit}
  dialog::backdrop{background:#172e25aa}[hidden]{display:none!important}@media(max-width:700px){#workspace{grid-template-columns:1fr}}
</style></head><body><main>
<header><a href="/">Headshot Scout</a><h1>Submission review</h1></header>
<form id="unlock" class="panel"><label>Review key<input name="key" type="password" required autocomplete="current-password"></label>
<div class="actions"><button class="primary">Unlock review queue</button></div></form>
<p id="message" role="status" aria-live="polite"></p>
<div id="workspace" hidden>
  <aside class="panel"><h2>Pending submissions</h2><ul id="queue"></ul>
    <div class="actions"><button type="button" id="reload">Refresh</button><button type="button" id="lock">Lock</button></div>
  </aside>
  <section id="editor" class="panel" hidden>
    <h2 id="provider" tabindex="-1"></h2><div id="sources"></div><div id="photos" class="photos"></div>
    <form id="fields">
      <label>Photographer or studio<input name="name" required maxlength="120"></label>
      <div class="row"><label>Neighborhood<input name="area" required maxlength="120"></label>
      <label>Starting price in USD<input name="price" type="number" min="0" max="1000000" step="0.01"></label></div>
      <label>Profile description<textarea name="specialty" rows="5" required maxlength="1000"></textarea></label>
      <label>Package types<input name="package_type" maxlength="200" placeholder="Separate labels with commas"></label>
      <div class="row"><label>Session setting<select name="session_setting"><option value="">Unspecified</option>
      <option>Studio</option><option>On-location</option><option>Studio + on-location</option></select></label>
      <label>Retouched photos included<select name="includes_retouched"><option value="">Unspecified</option>
      <option value="1">Yes</option><option value="0">No</option></select></label></div>
      <div class="actions"><button type="button" id="show-preview">Preview listing</button><button class="primary">Approve &amp; publish</button>
        <button type="button" id="changes">Request changes</button><button type="button" class="danger" id="reject">Reject</button></div>
    </form>
    <section id="preview" aria-label="Listing preview" hidden></section>
  </section>
</div>
<dialog id="decision"><form id="decision-form"><h2 id="decision-title"></h2><p id="decision-detail"></p>
  <label id="reason-label"><span id="reason-title"></span><textarea id="reason" rows="4" maxlength="1000"></textarea></label>
  <p id="dialog-message" role="status"></p>
  <div class="actions"><button class="primary" id="confirm">Confirm</button><button type="button" id="cancel">Cancel</button></div>
</form></dialog>
<script>
const byId = id => document.getElementById(id);
const unlock = byId('unlock'), fields = byId('fields'), decision = byId('decision');
const preview = byId('preview'), message = byId('message'), queue = byId('queue');
let key = '', current, pendingAction, selectedPhoto = '', generation = 0, imageUrls = [];
const requestedId = new URLSearchParams(location.search).get('submission');
const endpoint = '/api/admin/review';
function node(tag, text) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  return el;
}
async function api(url, body) {
  const headers = { Authorization: 'Bearer ' + key };
  if (body) headers['Content-Type'] = 'application/json';
  const response = await fetch(url, { headers, cache: 'no-store', method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'The request failed.');
  return result;
}
function clearImages() {
  imageUrls.forEach(url => URL.revokeObjectURL(url));
  imageUrls = [];
  selectedPhoto = '';
  byId('photos').replaceChildren();
}
function resetSelection() {
  generation++;
  current = undefined;
  clearImages();
  fields.reset();
  byId('editor').hidden = true;
  preview.hidden = true;
}
async function showImages(row, revision) {
  const photos = row.photos.length ? row.photos : row.logo_filename ? [{ filename: row.logo_filename }] : [];
  const images = await Promise.all(photos.map(async photo => {
    const query = new URLSearchParams({ submission: row.submission_id });
    if (photo.id) query.set('photo', photo.id);
    try {
      const response = await fetch('/api/admin/review-image?' + query, { headers: { Authorization: 'Bearer ' + key } });
      return response.ok ? { blob: await response.blob(), name: photo.filename } : null;
    } catch { return null; }
  }));
  if (revision !== generation) return;
  for (const photo of images.filter(Boolean)) {
    const src = URL.createObjectURL(photo.blob);
    imageUrls.push(src);
    const img = node('img');
    img.src = src; img.alt = photo.name;
    byId('photos').append(img);
  }
  selectedPhoto = imageUrls[0] || '';
  if (!preview.hidden && selectedPhoto && !preview.querySelector('img')) addPreviewImage();
}
async function select(id, focus = true) {
  resetSelection();
  const revision = generation;
  const row = await api(endpoint + '?submission=' + encodeURIComponent(id));
  if (revision !== generation) return;
  current = row;
  for (const field of fields.elements) if (field.name) field.value = row[field.name] ?? '';
  byId('provider').textContent = row.name;
  const sources = byId('sources');
  sources.replaceChildren(node('p', 'Contact: ' + row.email));
  for (const [name, value] of [['Official website', row.website], ['Instagram', row.instagram_url]]) {
    if (!value) continue;
    try {
      const url = new URL(value);
      if (!['http:', 'https:'].includes(url.protocol)) continue;
      const link = node('a', name + ' · ' + url.hostname);
      link.href = url.href; link.target = '_blank'; link.rel = 'noopener noreferrer';
      const line = node('p'); line.append(link); sources.append(line);
    } catch {}
  }
  for (const button of queue.querySelectorAll('button')) button.setAttribute('aria-current', String(button.dataset.id === id));
  byId('editor').hidden = false;
  if (focus) byId('provider').focus();
  void showImages(row, revision);
}
async function load(preferred) {
  const activeKey = key;
  const rows = await api(endpoint);
  if (!key || activeKey !== key) return;
  queue.replaceChildren();
  for (const row of rows) {
    const item = node('li'), button = node('button', row.name + ' · ' + row.area);
    if (row.changes_requested_at) button.append(node('small', ' · Changes requested'));
    button.type = 'button'; button.dataset.id = row.submission_id;
    button.onclick = () => run(() => select(row.submission_id));
    item.append(button); queue.append(item);
  }
  if (!rows.length) { resetSelection(); queue.append(node('li', 'No pending submissions.')); return; }
  const next = rows.find(row => row.submission_id === preferred) || rows[0];
  if (next.submission_id !== current?.submission_id) await select(next.submission_id, false);
}
async function run(work) {
  message.textContent = '';
  try { await work(); } catch (error) { message.textContent = error.message; }
}
unlock.onsubmit = event => {
  event.preventDefault();
  key = unlock.elements.key.value;
  unlock.querySelector('button').disabled = true;
  void run(async () => {
    try {
      await load(requestedId);
      unlock.reset(); unlock.hidden = true; byId('workspace').hidden = false;
    } catch (error) { key = ''; throw error; }
  }).finally(() => { unlock.querySelector('button').disabled = false; });
};
byId('reload').onclick = () => run(() => load(current?.submission_id));
byId('lock').onclick = () => {
  key = ''; queue.replaceChildren(); resetSelection(); byId('sources').replaceChildren(); byId('provider').textContent = '';
  preview.replaceChildren(); byId('reason').value = ''; message.textContent = '';
  byId('workspace').hidden = true; unlock.hidden = false; unlock.elements.key.focus();
};
function addPreviewImage() {
  const img = node('img');
  img.src = selectedPhoto; img.alt = '';
  preview.insertBefore(img, preview.children[1] || null);
}
byId('show-preview').onclick = () => run(async () => {
  if (!fields.reportValidity()) return;
  const revision = generation;
  const edits = Object.fromEntries(new FormData(fields));
  const listing = await api(endpoint, { submissionId: current.submission_id, action: 'PREVIEW', edits });
  if (revision !== generation || Object.entries(edits).some(([name, value]) => fields.elements[name].value !== value)) return;
  const tags = node('ul'); tags.className = 'preview-tags';
  for (const label of listing.specialties.slice(0, 3)) tags.append(node('li', label));
  preview.replaceChildren(node('h3', 'Directory card'), node('strong', listing.name),
    node('p', listing.neighborhood + ' · ' + (listing.startingPrice == null ? 'Contact for pricing' : 'Starting at $' + listing.startingPrice)),
    tags, node('h3', 'Profile description'), node('p', listing.description));
  if (selectedPhoto) addPreviewImage();
  preview.hidden = false;
});
fields.oninput = () => { preview.hidden = true; };
function openDecision(action) {
  pendingAction = action;
  const options = {
    APPROVED: ['Approve & publish', 'Publish these edited details. If a listing already uses this website, the usual duplicate review rules apply.', ''],
    REJECTED: ['Reject submission', 'The listing stays unpublished. Your reason is recorded in the editor audit.', 'Internal rejection reason'],
    REQUEST_CHANGES: ['Request changes', 'Send feedback to the submission contact. The listing stays pending.', 'Message to the photographer'],
  }[action];
  byId('decision-title').textContent = options[0];
  byId('decision-detail').textContent = options[1];
  byId('reason-title').textContent = options[2];
  byId('reason-label').hidden = !options[2];
  byId('reason').required = Boolean(options[2]);
  byId('reason').value = '';
  byId('dialog-message').textContent = '';
  byId('confirm').textContent = options[0];
  decision.showModal();
}
fields.onsubmit = event => { event.preventDefault(); openDecision('APPROVED'); };
byId('changes').onclick = () => openDecision('REQUEST_CHANGES');
byId('reject').onclick = () => openDecision('REJECTED');
byId('cancel').onclick = () => decision.close();
decision.addEventListener('cancel', event => { if (byId('confirm').disabled) event.preventDefault(); });
byId('decision-form').onsubmit = async event => {
  event.preventDefault();
  const confirm = byId('confirm'), cancel = byId('cancel'), dialogMessage = byId('dialog-message');
  confirm.disabled = cancel.disabled = true;
  dialogMessage.textContent = '';
  try {
    const result = await api(endpoint, {
      submissionId: current.submission_id, action: pendingAction,
      reason: byId('reason').value, edits: Object.fromEntries(new FormData(fields)),
    });
    const followUp = pendingAction === 'REQUEST_CHANGES';
    decision.close();
    if (!followUp) resetSelection();
    message.textContent = result.message;
    try { await load(followUp ? current.submission_id : undefined); }
    catch (error) { message.textContent += ' Refresh failed: ' + error.message; }
  } catch (error) { dialogMessage.textContent = error.message; }
  finally { confirm.disabled = cancel.disabled = false; }
};
</script></body></html>`;
  return new Response(html, { headers: {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    'X-Robots-Tag': 'noindex, nofollow',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  } });
}

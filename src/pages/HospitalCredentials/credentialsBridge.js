const credentialsSections = new Map();
const credentialsSnapshots = new Map();
const credentialsStatus = () => document.getElementById('credentialsApiStatus');
const credentialsSetStatus = message => {
  const status = credentialsStatus();
  if (status) status.textContent = message || '';
};
const credentialsMap = (row, fields) => Object.fromEntries(
  Object.entries(fields).map(([key, field]) => [field, row[key] ?? ''])
);
const credentialsRead = (row, fields) => Object.fromEntries(
  Object.entries(fields).map(([key, field]) => [key, String(row[field] ?? '')])
);
const credentialsIds = values => Math.max(0, ...values.map(value => Number(value) || 0)) + 1;
const credentialsFields = keys => Object.fromEntries(keys.map(key => [key, key]));
let credentialsBusy = false;

function credentialsLock(lock) {
  // Lock the form, leaving its scroll viewport available during loading/saving.
  document.querySelectorAll(`
    .content-area > :not([data-hc-page="profile"]),
    .panel-grid > .panel:not(:first-child),
    .panel-grid > .panel:first-child > :not(.panel-body),
    .panel-grid > .panel:first-child > .panel-body > *,
    #hcRenewalModal, #constitutionOverlay
  `).forEach(node => {
    node.inert = lock;
  });
  document.querySelector('.content-area').inert = false;
}

async function credentialsSave(section, tables, options = {}) {
  if (credentialsBusy || !credentialsSnapshots.has(section)) return false;
  credentialsBusy = true;
  credentialsLock(true);
  credentialsSetStatus('');
  try {
    const result = await window.credentialsRequest(section, 'PUT', {
      revision: credentialsSnapshots.get(section).revision,
      tables: await tables(),
      ...options,
    });
    credentialsSnapshots.set(section, result);
    credentialsSetStatus('');
    return true;
  } catch (error) {
    credentialsSetStatus('');
    alert(error.message);
    return false;
  } finally {
    credentialsBusy = false;
    credentialsLock(false);
  }
}

function credentialsFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function credentialsAttachment(url) {
  if (url?.startsWith('blob:')) return credentialsFile(await (await fetch(url)).blob());
  return url?.startsWith('data:') ? url : '';
}

function credentialsPdf(data) {
  const match = /^data:application\/pdf;base64,([A-Za-z0-9+/=]+)$/.exec(data || '');
  if (!match) return '';
  try {
    return URL.createObjectURL(new Blob([Uint8Array.from(atob(match[1]), char => char.charCodeAt(0))], {type:'application/pdf'}));
  } catch {
    return '';
  }
}

const credentialsDraftBrowser = (() => {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const hex = Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');
  const id = [hex.slice(0,8), hex.slice(8,12), hex.slice(12,16), hex.slice(16,20), hex.slice(20)].join('-');
  const key = 'business-credentials-browser-id';
  try {
    const stored = localStorage.getItem(key);
    if (stored) return stored;
    localStorage.setItem(key, id);
  } catch {}
  return id;
})();
let credentialsDrafts = {};
const credentialsDraftWrites = new Map();
async function credentialsPackDraft(value) {
  if (Array.isArray(value)) return Promise.all(value.map(credentialsPackDraft));
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(await Promise.all(Object.entries(value).map(async ([key, item]) => [
    key, key === 'documentUrl' || key === 'Current_Reg_Doc_URL'
      ? await credentialsAttachment(item) : await credentialsPackDraft(item),
  ])));
}
function credentialsDraft(kind, payload) {
  const draft = structuredClone(payload);
  credentialsDrafts[kind] = draft;
  const previous = credentialsDraftWrites.get(kind) || Promise.resolve();
  credentialsDraftWrites.set(kind, previous.then(async () => {
    if (credentialsDrafts[kind] !== draft) return;
    const packed = await credentialsPackDraft(draft);
    if (credentialsDrafts[kind] !== draft) return;
    await window.credentialsRequest('drafts/' + credentialsDraftBrowser + '/' + kind, 'PUT', {draft:packed});
    credentialsSetStatus('');
  }).catch(error => {
    credentialsSetStatus(credentialsSnapshots.size ? '' : 'Draft sync failed. ' + error.message);
  }));
}

window.loadBusinessCredentials = async () => {
  credentialsLock(true);
  credentialsSetStatus('');
  try {
    try {
      credentialsDrafts = await window.credentialsRequest('drafts/' + credentialsDraftBrowser);
    } catch (error) {
      void error;
      credentialsDrafts = {};
    }
    // Each read initializes the same book under a write lock. Keep reads
    // sequential, but keep fallback data when an individual section fails.
    const loaded = [];
    for (const [section, load] of credentialsSections) {
      try {
        loaded.push({section, load, result: await window.credentialsRequest(section)});
      } catch (error) {
        void error;
      }
    }
    loaded.forEach(({section, load, result}) => {
      credentialsSnapshots.set(section, result);
      load(result.tables);
    });
    credentialsSetStatus('');
    credentialsLock(false);
  } catch (error) {
    void error;
    credentialsSetStatus('');
    credentialsLock(false);
  }
};

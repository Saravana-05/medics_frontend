// Adapted from the supplied workbook controller. All DOM queries are scoped to the React host.
import { SEED, OPTIONS, HISTORY_DESIGNATION_SEED, HISTORY_QUALIFICATION_SEED, QUAL_WORKBOOK_COMBOS } from "../../../data/personnelData";
export function mountPersonnelReference(root, storage) {
  let persist = persistBase,
    renderFields = renderFieldsBase,
    render = renderBase;
  const cleanups = [];
  const events = new AbortController();
  const listen = (type, listener, capture = false) => root.addEventListener(type, listener, {
    capture,
    signal: events.signal
  });
  let renderExtraAssignments;
  const KEY = 'emedics-personnel-profile-crud-v1';
  let records;
  try {
    const s = JSON.parse(storage.getItem(KEY));
    records = Array.isArray(s) ? s : structuredClone(SEED);
  } catch {
    records = structuredClone(SEED);
  } /* v25: Profile_Status replaces Current_Visibility. Preserve any v24 user-edited status and migrate older saved records. */
  let needsStatusMigration = false;
  for (const rec of records) {
    if (!['Active & Visible', 'Inactive & Hidden'].includes(rec.Profile_Status)) {
      rec.Profile_Status = rec.Current_Visibility === 'Active' ? 'Active & Visible' : 'Inactive & Hidden';
      needsStatusMigration = true;
    }
    if (Object.prototype.hasOwnProperty.call(rec, 'Current_Visibility')) {
      delete rec.Current_Visibility;
      needsStatusMigration = true;
    }
  }
  for (const rec of records) {
    if (!rec.Name_Prefix || rec.Name_Prefix === '') {
      rec.Name_Prefix = rec._ui_name_prefix || (rec.Qualified_Discipline === 'Medical Discipline' ? 'Dr.' : '<None>');
      needsStatusMigration = true;
    }
    if (rec._ui_name_prefix !== undefined) {
      delete rec._ui_name_prefix;
      needsStatusMigration = true;
    }
    if (Object.hasOwn(rec, 'Photo_Dt')) {
      delete rec.Photo_Dt;
      needsStatusMigration = true;
    }
    if (Object.hasOwn(rec, 'Photo_Dt_Precise')) {
      delete rec.Photo_Dt_Precise;
      needsStatusMigration = true;
    }
    if (Object.hasOwn(rec, 'Photo_Precise')) {
      delete rec.Photo_Precise;
      needsStatusMigration = true;
    }
    if (Object.hasOwn(rec, 'Lattitude')) {
      if (!rec.Latitude) rec.Latitude = rec.Lattitude;
      delete rec.Lattitude;
      needsStatusMigration = true;
    }
    if (Object.hasOwn(rec, 'Qualification_Hostory_ID')) {
      if (!rec.Qualification_History_ID) rec.Qualification_History_ID = rec.Qualification_Hostory_ID;
      delete rec.Qualification_Hostory_ID;
      needsStatusMigration = true;
    }
    if (!rec.Qualified_Discipline) {
      rec.Qualified_Discipline = (SEED.find(p => p.Staff_ID === rec.Staff_ID) || {}).Qualified_Discipline || '<None>';
    }
  }
  if (needsStatusMigration) {
    try {
      storage.setItem(KEY, JSON.stringify(records));
    } catch {/* Keep migrated values in memory if local persistence is unavailable. */
      /* Optional compatibility write or read. */}
  }
  let selected = records[0]?.Staff_ID || '',
    mode = 'view',
    draft = null,
    backup = null;
  const $ = id => root.getElementById(id);
  const safe = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;'
  })[c]);
  const schema = {
    primary: [['Staff_ID', 'Staff ID'], ['Initial', 'Initial'], ['Staff_Name', 'Name'], ['Gender', 'Gender'], ['DOB', 'Date of Birth'], ['Age', 'Age'], ['Marital_Status', 'Marital Status'], ['Blood_Group', 'Bl. Grp']],
    professional: [['Designation', 'Designation'], ['Qualification', 'Qualification'], ['Work_Status', 'Work Status'], ['Profile_Status', 'Profile Status'], ['Qualified_Discipline', 'Qual. Discipline']],
    assignment: [['Clinical_Division', 'Clinical Division'], ['Clinical_Field', 'Clinical Field'], ['Assigned_Departments', 'Assigned To'], ['Assigned_Shift', 'Assigned Shift']],
    contact: [['Addr1', 'Address-1'], ['Addr2', 'Address-2'], ['City', 'City'], ['Pin', 'PIN'], ['State', 'State'], ['Country', 'Country'], ['Phone1', 'Phone-1'], ['Phone2', 'Phone-2'], ['E-Mail', 'E-Mail'], ['Latitude', 'Lat-Long'], ['Longitude', 'Longitude']],
    care: [['Care_Of_Relationship', 'Relationship'], ['Care_Of_Name', 'C/o. Name'], ['Care_Of_Phone-1', 'C/o. Phone-1'], ['Care_Of_Phone-2', 'C/o. Phone-2']]
  };
  const current = () => records.find(r => r.Staff_ID === selected);
  function persistBase() {
    try {
      storage.setItem(KEY, JSON.stringify(records));
      return true;
    } catch {
      msg('Browser storage is full. Changes were not persisted.');
      return false;
    }
  }
  function msg(s) {
    $('msg').textContent = s;
  }
  function age(d) {
    if (!d) return '';
    const x = new Date(d + 'T00:00:00');
    if (Number.isNaN(x.getTime())) return '';
    const now = new Date();
    let y = now.getFullYear() - x.getFullYear();
    if (now.getMonth() < x.getMonth() || now.getMonth() === x.getMonth() && now.getDate() < x.getDate()) y--;
    return Math.max(0, y);
  }
  const ASSIGNMENT_KEYS = schema.assignment.map(([k]) => k);
  function splitAssignment(value) {
    return String(value ?? '').split(';').map(x => x.trim()).filter(x => x && x !== '<None>');
  }
  function setAssignmentSlot(k, index, next) {
    if (!draft || !ASSIGNMENT_KEYS.includes(k)) return false;
    const pieces = splitAssignment(draft[k]);
    while (pieces.length < 3) pieces.push('');
    const val = String(next ?? '').trim();
    if (val && val !== '<None>' && pieces.some((v, i) => i !== index && v === val)) {
      msg('This assignment is already selected in another option.');
      return false;
    }
    if (index === 0 && (!val || val === '<None>') && (pieces[1] || pieces[2])) {
      msg('Clear Option-2 and Option-3 before clearing Option-1.');
      return false;
    }
    pieces[index] = val === '<None>' ? '' : val;
    const clean = pieces.filter(Boolean);
    draft[k] = clean.join(';') || '<None>';
    return true;
  }
  function value(k) {
    if (k === 'Age') return age((draft || current() || {}).DOB);
    const v = (draft || current() || {})[k] ?? '';
    return ASSIGNMENT_KEYS.includes(k) ? splitAssignment(v)[0] || '<None>' : v;
  }
  function makeField(k, label) {
    let v = value(k),
      editing = mode !== 'view' && k !== 'Age' && !['Designation', 'Qualification'].includes(k) && (k !== 'Staff_ID' || mode === 'new');
    let type = k === 'DOB' ? 'date' : k === 'E-Mail' ? 'email' : 'text';
    let control;
    if (OPTIONS[k]) {
      const values = [...OPTIONS[k]];
      if (v && !values.includes(String(v))) values.push(String(v));
      control = `<select data-k="${safe(k)}" ${editing ? '' : 'disabled'}>${values.map(o => `<option value="${safe(o)}" ${String(v) === o ? 'selected' : ''}>${safe(o)}</option>`).join('')}</select>`;
    } else control = `<input data-k="${safe(k)}" type="${type}" value="${safe(v)}" ${editing ? '' : 'disabled'} ${k === 'Staff_ID' ? 'maxlength="20"' : ''}>`;
    if (k === 'Designation' || k === 'Qualification') {
      // The dated History tabs are the sole editors for these two profile values.
      control = `<input data-k="${safe(k)}" type="text" value="${safe(v)}" disabled aria-label="${safe(label)} (from latest history)">`;
    }
    if (k === 'Staff_Name') {
      const person = draft || current() || {};
      const prefix = person.Name_Prefix !== undefined ? person.Name_Prefix : person.Qualified_Discipline === 'Medical Discipline' ? 'Dr.' : '<None>';
      const titleValues = OPTIONS.Name_Prefix;
      control = `<span class="profile-name-editor"><select id="profileNamePrefix" aria-label="Name prefix" ${mode === 'view' ? 'disabled' : ''}>${titleValues.map(t => `<option value="${safe(t)}" ${t === prefix ? 'selected' : ''}>${safe(t)}</option>`).join('')}</select>${control}</span>`;
    }
    return `<div class="field" data-profile-field="${safe(k)}"><label>${safe(label)}</label>${control}</div>`;
  }
  function profileDateText(iso) {
    const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? m[3] + '/' + m[2] + '/' + m[1] : '<None>';
  }
  function updateProfileIdentity() {
    const rec = draft || current() || {},
      prefix = rec.Name_Prefix !== undefined ? rec.Name_Prefix : rec.Qualified_Discipline === 'Medical Discipline' ? 'Dr.' : '<None>';
    const full = [prefix, rec.Initial, rec.Staff_Name].filter(v => v && v !== '<None>').join(' ');
    $('profileDisplayName').textContent = full || 'New Personnel';
    $('profileDisplayDesignation').textContent = rec.Designation && rec.Designation !== '<None>' ? rec.Designation : 'No designation recorded';
    const v = String(rec.Qualified_Discipline || '<None>');
    $('profileDisciplineText').textContent = v;
    $('profileDisciplineText').hidden = false;
    const demographics = [age(rec.DOB) !== '' ? age(rec.DOB) + ' yrs' : 'Age: <None>', rec.Gender || '<None>', profileDateText(rec.DOB), rec.Marital_Status || '<None>', rec.Blood_Group || '<None>'];
    $('profileBioSummary').innerHTML = demographics.map(x => `<span title="${safe(x)}">${safe(x)}</span>`).join('');
  }
  function renderFieldsBase() {
    for (const [id, fields] of Object.entries(schema)) {
      let html = '';
      for (let i = 0; i < fields.length; i++) {
        const [k, l] = fields[i];
        if (id === 'professional' && k === 'Qualified_Discipline') continue;
        if (id === 'professional' && k === 'Work_Status') {
          html += '<div class="profile-history-actions"><button type="button" id="profileHistoryButton" class="profile-history-trigger" ' + '' + ' title="Open Designation History and Qualification History">+ History</button></div>';
        }
        if (id === 'primary' && k === 'Staff_ID' && fields[i + 1]?.[0] === 'Initial') {
          html += '<div class="compact-pair staff-initial-row">' + makeField(k, l) + makeField('Initial', 'Initial') + '</div>';
          i++;
          continue;
        }
        if (id === 'primary' && k === 'DOB' && fields[i + 1]?.[0] === 'Age') {
          html += '<div class="compact-pair dob-age-row">' + makeField(k, l) + makeField('Age', 'Age') + '</div>';
          i++;
          continue;
        }
        if (id === 'primary' && k === 'Marital_Status' && fields[i + 1]?.[0] === 'Blood_Group') {
          html += '<div class="compact-pair marital-blood-row">' + makeField(k, l) + makeField('Blood_Group', 'Bl. Grp') + '</div>';
          i++;
          continue;
        }
        if (id === 'contact' && k === 'City' && fields[i + 1]?.[0] === 'Pin') {
          html += '<div class="compact-pair compact-address compact-address-city">' + makeField(k, l) + makeField('Pin', 'Pin') + '</div>';
          i++;
          continue;
        }
        if (id === 'contact' && k === 'State' && fields[i + 1]?.[0] === 'Country') {
          html += '<div class="compact-pair compact-address compact-address-state">' + makeField(k, l) + makeField('Country', 'Country') + '</div>';
          i++;
          continue;
        }
        if (id === 'contact' && k === 'Latitude' && fields[i + 1]?.[0] === 'Longitude') {
          html += '<div class="compact-pair compact-geo">' + makeField(k, 'Lat-Long') + makeField('Longitude', 'Longitude') + '<span class="geo-map-action" data-map-provider="google"><button type="button" id="geoMapOpen" class="geo-map-open" aria-label="Open location in Google Maps" title="Open location in Google Maps"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 5 9 3l6 2 5.5-2v16L15 21l-6-2-5.5 2z"/><path d="M9 3v16M15 5v16"/><path d="M12 8a2 2 0 0 1 2 2c0 1.3-2 3.6-2 3.6S10 11.3 10 10a2 2 0 0 1 2-2z"/></svg></button><select id="geoMapProvider" class="geo-map-provider" aria-label="Choose Google Maps or Apple Maps" title="Map provider: Google Maps"><option value="google">Google Maps</option><option value="apple">Apple Maps</option></select></span></div>';
          i++;
          continue;
        }
        html += makeField(k, l);
      }
      $(id).innerHTML = html;
    }
    root.querySelectorAll('[data-k]').forEach(el => el.addEventListener('input', () => {
      if (!draft) return;
      const k = el.dataset.k;
      if (ASSIGNMENT_KEYS.includes(k)) {
        const before = splitAssignment(draft[k])[0] || '<None>';
        if (!setAssignmentSlot(k, 0, el.value)) {
          el.value = before;
          return;
        }
        if (renderExtraAssignments) renderExtraAssignments();
      } else draft[k] = el.value;
      if (el.dataset.k === 'DOB') {
        const a = root.querySelector('[data-k="Age"]');
        if (a) a.value = age(el.value);
      }
      updateProfileIdentity();
    }));
    const prefixControl = $('profileNamePrefix');
    if (prefixControl) prefixControl.addEventListener('change', e => {
      if (!draft) return;
      draft.Name_Prefix = e.target.value;
      updateProfileIdentity();
    });
    let pic = (draft || current() || {}).Photo || '';
    $('portrait').innerHTML = pic && pic.startsWith('data:image/') ? `<img alt="Personnel photo" src="${safe(pic)}">` : '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3"><circle cx="50" cy="31" r="18"/><path d="M15 91c0-25 16-37 35-37s35 12 35 37"/></svg>';
    $('upload').disabled = $('shootPhoto').disabled = $('clearPhoto').disabled = mode === 'view';
    updateProfileIdentity();
  }
  function renderList() {
    const q = $('search').value.trim().toLowerCase();
    let rows = records.filter(r => [r.Staff_Name, r.Initial, r.Staff_ID, r.Designation].some(v => String(v || '').toLowerCase().includes(q)));
    if (selected && !rows.some(r => r.Staff_ID === selected) && mode !== 'new') rows.unshift(current());
    $('staff').innerHTML = rows.map(r => `<option value="${safe(r.Staff_ID)}" ${r.Staff_ID === selected ? 'selected' : ''}>${safe((r.Staff_Name || '') + ' ' + (r.Initial || '') + ' · ' + r.Staff_ID)}</option>`).join('');
    $('count').textContent = `${records.length} personnel records`;
    $('staff').disabled = mode !== 'view';
  }
  function renderBase() {
    renderList();
    renderFields();
    $('new').disabled = $('modify').disabled = $('delete').disabled = mode !== 'view';
    $('select').disabled = mode !== 'view';
    $('save').disabled = $('cancel').disabled = mode === 'view';
    $('staff').disabled = mode !== 'view';
  }
  function start(kind) {
    if (mode !== 'view') return;
    mode = kind;
    backup = selected;
    if (kind === 'new') {
      draft = Object.fromEntries(Object.values(schema).flat().map(([k]) => [k, '']));
      draft.Name_Prefix = '<None>';
      draft.Staff_ID = 'STF' + String(Math.max(0, ...records.map(r => Number(String(r.Staff_ID).replace(/\D/g, '')) || 0)) + 1).padStart(4, '0');
      draft.Work_Status = '<None>';
      draft.Profile_Status = '<None>';
      draft.Gender = '<None>';
      draft.Marital_Status = '<None>';
      draft.Blood_Group = '<None>';
      draft.Qualified_Discipline = '<None>';
      draft.Clinical_Division = '<None>';
      draft.Clinical_Field = '<None>';
      draft.Assigned_Departments = '<None>';
      draft.Assigned_Shift = '<None>';
      msg('New personnel: enter details, then Save.');
    } else {
      draft = JSON.parse(JSON.stringify(current()));
      msg('Modify mode: edit fields, then Save or Cancel.');
    }
    render();
  }
  $('new').onclick = () => start('new');
  $('modify').onclick = () => start('edit');
  $('select').onclick = () => {
    $('staff').focus();
    msg('Choose a personnel name from the list above.');
  };
  $('staff').onchange = e => {
    selected = e.target.value;
    renderFields();
    msg('Selected ' + (current()?.Staff_Name || ''));
  };
  $('search').oninput = renderList;
  $('cancel').onclick = () => {
    mode = 'view';
    draft = null;
    selected = backup || selected;
    render();
    msg('Changes cancelled.');
  };
  $('save').onclick = () => {
    if (!draft) return;
    root.querySelectorAll('.invalid').forEach(e => e.classList.remove('invalid'));
    for (const k of ['Staff_ID', 'Staff_Name']) {
      if (!String(draft[k] || '').trim()) {
        const el = root.querySelector(`[data-k="${k}"]`);
        el?.classList.add('invalid');
        el?.focus();
        msg('Staff ID and Name are required.');
        return;
      }
    }
    if (records.some(r => r.Staff_ID === draft.Staff_ID && (mode === 'new' || r.Staff_ID !== selected))) {
      msg('Staff ID already exists.');
      return;
    }
    if (draft.DOB && new Date(draft.DOB) > new Date()) {
      msg('Date of birth cannot be in the future.');
      return;
    }
    if (!['<None>', 'Active & Visible', 'Inactive & Hidden'].includes(draft.Profile_Status)) {
      msg('Select a valid Profile Status.');
      root.querySelector('[data-k="Profile_Status"]')?.focus();
      return;
    }
    if (mode === 'new') {
      records.push(draft);
    } else {
      Object.assign(current(), draft);
    }
    selected = draft.Staff_ID;
    mode = 'view';
    draft = null;
    persist();
    render();
    msg('Personnel Profile saved successfully.');
  };
  $('delete').onclick = () => {
    const r = current();
    if (!r) return;
    if (!confirm('Delete ' + r.Staff_Name + ' (' + r.Staff_ID + ') from Personnel Profile?')) return;
    records = records.filter(x => x.Staff_ID !== selected);
    selected = records[0]?.Staff_ID || '';
    persist();
    render();
    msg('Personnel record deleted.');
  };
  $('upload').onclick = () => $('photoFile').click();
  $('photoFile').onchange = e => {
    const f = e.target.files?.[0];
    if (!f || !draft) return;
    if (!f.type.startsWith('image/')) {
      msg('Select an image file.');
      return;
    }
    if (f.size > 1.5 * 1024 * 1024) {
      msg('Please select an image smaller than 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    const photoDraft = draft;
    reader.onload = () => {
      if (draft !== photoDraft || !root.host.isConnected) return;
      draft.Photo = reader.result;
      renderFields();
      msg('Photo uploaded. Select Save to keep the photograph.');
    };
    reader.readAsDataURL(f);
    e.target.value = '';
  };
  $('clearPhoto').onclick = () => {
    if (!draft) return;
    draft.Photo = '';
    renderFields();
    msg('Photo cleared from draft; select Save to retain this change.');
  };
  let cameraStream = null;
  function closeCamera() {
    const overlay = $('cameraOverlay');
    overlay.hidden = true;
    const v = $('cameraVideo');
    v.pause();
    v.srcObject = null;
    if (cameraStream) {
      cameraStream.getTracks().forEach(t => t.stop());
      cameraStream = null;
    }
  }
  $('cameraClose').onclick = closeCamera;
  $('cameraCancel').onclick = closeCamera;
  $('cameraOverlay').addEventListener('click', e => {
    if (e.target === $('cameraOverlay')) closeCamera();
  });
  listen('keydown', e => {
    if (e.key === 'Escape' && !$('cameraOverlay').hidden) closeCamera();
  });
  $('shootPhoto').onclick = async () => {
    if (!draft) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert('Camera is not available. Please connect or enable a camera and use a secure browser context (HTTPS or localhost).');
      return;
    }
    $('cameraOverlay').hidden = false;
    $('cameraCapture').disabled = true;
    $('cameraMessage').textContent = 'Connecting to camera...';
    try {
      cameraStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user'
        },
        audio: false
      });
      if (!root.host.isConnected || $('cameraOverlay').hidden) {
        cameraStream.getTracks().forEach(t => t.stop());
        cameraStream = null;
        return;
      }
      const video = $('cameraVideo');
      video.srcObject = cameraStream;
      await video.play();
      $('cameraCapture').disabled = false;
      $('cameraMessage').textContent = 'Position the person in the camera, then select Capture Photo.';
    } catch (e) {
      closeCamera();
      const reason = e && e.name === 'NotAllowedError' ? 'Camera permission was denied. Allow camera access in your browser settings.' : e && e.name === 'NotFoundError' ? 'No camera was found. Connect a webcam and try again.' : 'Unable to access the camera. Check camera connection, browser permissions and that another app is not using it.';
      alert(reason);
    }
  };
  $('cameraCapture').onclick = () => {
    if (!draft || !cameraStream) return;
    const video = $('cameraVideo');
    if (!video.videoWidth) {
      alert('Camera image is not ready. Please try again.');
      return;
    }
    const canvas = document.createElement('canvas');
    const maxWidth = 420;
    canvas.width = Math.min(video.videoWidth, maxWidth);
    canvas.height = Math.round(canvas.width * video.videoHeight / video.videoWidth);
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    draft.Photo = canvas.toDataURL('image/jpeg', 0.78);
    closeCamera();
    renderFields();
    msg('Photo captured. Select Save to keep the photograph.');
  };
  render();
  msg('Select an existing personnel record, or click New.');
  (function () {
    const fieldNames = Object.keys(SEED[0] || {});
    const defaultFields = ['Qualified_Discipline', 'Staff_Name', 'Initial', 'Designation'];
    const captions = {
      Profile_Status: 'Profile Status',
      Staff_Name: 'Name',
      Qualified_Discipline: 'Qualified Discipline',
      Staff_ID: 'Staff ID',
      Designation_History_ID: 'Designation History ID',
      Qualification_Hostory_ID: 'Qualification History ID'
    };
    const stampDefs = [['All Discipline', null, 'all'], ['Medical Discipline', 'Medical Discipline', 'medical'], ['Nursing Discipline', 'Nursing Discipline', 'nursing'], ['Allied Healthcare', 'Allied & Healthcare Discipline', 'paramedical'], ['Dental Discipline', 'Dental Discipline', 'medical'], ['Pharmacy Discipline', 'Pharmacy Discipline', 'support'], ['Admin Discipline', 'Administration Discipline', 'admin'], ['Support Discipline', 'Support Discipline', 'support']];
    // Local, dependency-free outline icons for each discipline (inherit stamp colour).
    const stampIconPaths = {
      all: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
      medical: '<path d="M5.5 4.5v5a5 5 0 0 0 10 0v-5"/><path d="M5.5 4.5a2 2 0 1 0-2-2M15.5 4.5a2 2 0 1 1 2-2"/><path d="M10.5 14.5v2.2a4.3 4.3 0 0 0 8.6 0v-2.1"/><circle cx="19.1" cy="12.2" r="2.3"/><circle cx="19.1" cy="12.2" r="0.7" fill="currentColor" stroke="none"/>',
      nursing: '<path d="M3.5 8.7 5.3 3.5h13.4l1.8 5.2-1 3H4.5z"/><path d="M9 7.2h6M12 4.3v5.8"/><path d="M6.8 12v3.2a5.2 5.2 0 0 0 10.4 0V12"/><path d="M5.1 21c.5-2.3 2.3-3.7 4.6-4.1M18.9 21c-.5-2.3-2.3-3.7-4.6-4.1"/>',
      paramedical: '<path d="M2 12h4l3-6 4 12 3-6h6"/><path d="M5 4h14" opacity=".25"/>',
      admin: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2"/>',
      support: '<path d="M20 7a5 5 0 0 1-6.7 4.7L7 18a2 2 0 1 1-3-3l6.3-6.3A5 5 0 0 1 17 2l-3 3 2 2 4-0Z"/>',
      other: '<circle cx="9" cy="7" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M17 4a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5v1"/>'
    };
    let activeDiscipline = null,
      searchTerm = '';
    const visible = new Set(defaultFields);
    const byId = id => root.getElementById(id);
    const htmlSafe = v => String(v ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[c]);
    function filteredRows() {
      return records.filter(r => (activeDiscipline === null || r.Qualified_Discipline === activeDiscipline) && (!searchTerm || fieldNames.some(f => String(r[f] ?? '').toLocaleLowerCase().includes(searchTerm))));
    }
    function stampRender() {
      const board = byId('disciplineStamps');
      board.innerHTML = stampDefs.map(([label, key, icon]) => {
        const n = records.filter(r => key === null || r.Qualified_Discipline === key).length;
        const words = label.split(' ');
        const labelLines = words.length === 1 ? [label] : [words.slice(0, -1).join(' '), words.at(-1)];
        const twoLineLabel = labelLines.map(part => `<span>${htmlSafe(part)}</span>`).join('');
        return `<button type="button" title="${htmlSafe(label)} — ${n} records" aria-label="${htmlSafe(label)}: ${n} records" class="discipline-stamp ${activeDiscipline === key ? 'active' : ''}" data-discipline="${htmlSafe(key ?? '__ALL__')}" aria-pressed="${activeDiscipline === key}"><svg class="stamp-icon" viewBox="0 0 24 24" aria-hidden="true">${stampIconPaths[icon]}</svg><span class="stamp-name">${twoLineLabel}</span><span class="stamp-count">${n}</span></button>`;
      }).join('');
      board.querySelectorAll('button').forEach(b => b.onclick = () => {
        activeDiscipline = b.dataset.discipline === '__ALL__' ? null : b.dataset.discipline;
        gridRender();
      });
    }
    function gridRender() {
      stampRender();
      const columns = fieldNames.filter(f => visible.has(f));
      const rows = filteredRows();
      byId('gridResultCount').textContent = `${rows.length} / ${records.length}`;
      byId('gridThead').innerHTML = '<tr><th>S.No.</th>' + columns.map(f => `<th title="${htmlSafe(f)}">${htmlSafe(captions[f] || f.replaceAll('_', ' '))}</th>`).join('') + '</tr>';
      byId('gridTbody').innerHTML = rows.length ? rows.map((r, i) => `<tr data-staff-id="${htmlSafe(r.Staff_ID)}" class="${r.Staff_ID === selected ? 'selected' : ''} ${r.Profile_Status === 'Inactive & Hidden' ? 'inactive-staff' : ''}"><td>${i + 1}</td>${columns.map(f => `<td title="${htmlSafe(r[f])}">${htmlSafe(r[f] || '<None>')}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${columns.length + 1}" style="text-align:center;padding:20px">No matching personnel records</td></tr>`;
      byId('gridTbody').querySelectorAll('tr[data-staff-id]').forEach(tr => tr.onclick = () => {
        if (mode !== 'view') {
          msg('Save or Cancel the current Personnel Profile changes before selecting another record.');
          return;
        }
        selected = tr.dataset.staffId;
        byId('search').value = '';
        render();
        msg('Selected ' + (current()?.Staff_Name || ''));
      });
    }
    function renderFilterItems() {
      byId('gridFilterItems').innerHTML = fieldNames.map(f => `<label title="${htmlSafe(f)}"><input type="checkbox" data-field="${htmlSafe(f)}" ${visible.has(f) ? 'checked' : ''}>${htmlSafe(captions[f] || f.replaceAll('_', ' '))}</label>`).join('');
      byId('gridFilterItems').querySelectorAll('input').forEach(c => c.onchange = () => {
        if (c.checked) visible.add(c.dataset.field);else visible.delete(c.dataset.field);
        gridRender();
      });
    }
    function showPopup(which) {
      for (const id of ['Filter', 'Search']) {
        const open = id === which && byId('grid' + id + 'Popup').hidden;
        byId('grid' + id + 'Popup').hidden = !open;
        byId('grid' + id + 'Btn').setAttribute('aria-expanded', String(open));
      }
      if (which === 'Filter') renderFilterItems();
      if (which === 'Search' && !byId('gridSearchPopup').hidden) byId('gridSearchInput').focus();
    }
    byId('gridFilterBtn').onclick = () => showPopup('Filter');
    byId('gridSearchBtn').onclick = () => showPopup('Search');
    byId('gridFilterClose').onclick = () => showPopup('Filter');
    byId('gridSearchClose').onclick = () => showPopup('Search');
    byId('gridShowAll').onclick = () => {
      fieldNames.forEach(f => visible.add(f));
      renderFilterItems();
      gridRender();
    };
    byId('gridShowDefault').onclick = () => {
      visible.clear();
      defaultFields.forEach(f => visible.add(f));
      renderFilterItems();
      gridRender();
    };
    byId('gridHideAll').onclick = () => {
      visible.clear();
      renderFilterItems();
      gridRender();
    };
    byId('gridSearchInput').oninput = e => {
      searchTerm = e.target.value.trim().toLocaleLowerCase();
      gridRender();
    };
    byId('gridSearchClear').onclick = () => {
      byId('gridSearchInput').value = '';
      searchTerm = '';
      gridRender();
    };
    const originalRender = render;
    render = function () {
      originalRender();
      gridRender();
    };
    const originalPersist = persist;
    persist = function () {
      const ok = originalPersist();
      gridRender();
      return ok;
    };
    byId('staff').addEventListener('change', () => gridRender());
    gridRender();
  })();
  root.getElementById('personnelSearchButton')?.addEventListener('click', function () {
    const search = root.getElementById('search');
    if (search) {
      search.dispatchEvent(new Event('input', {
        bubbles: true
      }));
    }
  });
  (() => {
    let persistHistory = persistHistoryBase,
      personRows = personRowsBase,
      renderHistoryPanel = renderHistoryPanelBase,
      startNewHistory = startNewHistoryBase,
      saveQualificationHistory = saveQualificationHistoryBase,
      saveHistory = saveHistoryBase;
    const HISTORY_KEY = 'emedics-personnel-history-v1';
    const $h = id => root.getElementById(id);
    const eh = s => String(s ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[c]);
    const isIsoDate = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
    const displayDate = s => isIsoDate(s) ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : String(s || '');
    let desigHistory, qualHistory;
    try {
      const saved = JSON.parse(storage.getItem(HISTORY_KEY) || 'null');
      desigHistory = Array.isArray(saved?.Designation_History) ? saved.Designation_History : HISTORY_DESIGNATION_SEED;
      qualHistory = Array.isArray(saved?.Qualification_History) ? saved.Qualification_History : HISTORY_QUALIFICATION_SEED;
    } catch {
      desigHistory = HISTORY_DESIGNATION_SEED;
      qualHistory = HISTORY_QUALIFICATION_SEED;
    }
    // Keep historical sample records independent of their seed arrays during edits.
    desigHistory = structuredCloneSafe(desigHistory);
    qualHistory = structuredCloneSafe(qualHistory);
    function structuredCloneSafe(v) {
      return JSON.parse(JSON.stringify(v));
    }

    // Qualification_History workbook (2026-11-24): exact source dropdown strings and input widths.

    const QUAL_EDITOR_MAP = {
      "Qualification": "qhQualification",
      "Qualified_Date": "qhQualifiedDate",
      "Qualified_Discipline": "qhDiscipline",
      "Field_Of_Study": "qhField",
      "Course_Level": "qhLevelNew",
      "Course_Name": "qhCourseName",
      "Course_LongName": "qhCourseLongName",
      "Course_Duration": "qhDuration",
      "Regulatory_Authority": "qhAuthority",
      "Institution": "qhInstitution",
      "Qualified_Doc": "qhQualifiedDoc",
      "Note": "qhNote"
    };
    const QUAL_EDITOR_KEYS = Object.keys(QUAL_EDITOR_MAP);
    function qualificationComboValues(field) {
      return QUAL_WORKBOOK_COMBOS[field] || [];
    }

    // v29: migrate earlier localStorage tables and keep the approved 100-person record set.
    const V29_BUNDLE_KEY = 'emedics-personnel-transaction-v29';
    const V29_PROFILE_KEY = 'emedics-personnel-profile-crud-v1';
    let v29Stored = null;
    try {
      v29Stored = JSON.parse(storage.getItem(V29_BUNDLE_KEY) || 'null');
    } catch {
      /* Optional compatibility write or read. */
    }
    if (v29Stored && Array.isArray(v29Stored.Staff_Profile) && Array.isArray(v29Stored.Designation_History) && Array.isArray(v29Stored.Qualification_History)) {
      records = structuredCloneSafe(v29Stored.Staff_Profile);
      desigHistory = structuredCloneSafe(v29Stored.Designation_History);
      qualHistory = structuredCloneSafe(v29Stored.Qualification_History);
    }
    // Existing saved profiles may use v27/v28 column names; migrate in memory.
    for (const p of records) {
      if ('Lattitude' in p) {
        p.Latitude = p.Latitude ?? p.Lattitude;
        delete p.Lattitude;
      }
      if ('Qualification_Hostory_ID' in p) {
        p.Qualification_History_ID = p.Qualification_History_ID || p.Qualification_Hostory_ID;
        delete p.Qualification_Hostory_ID;
      }
      if (!p.Profile_Status) p.Profile_Status = '<None>';
      for (const k of ['Assigned_Departments', 'Assigned_Shift']) {
        const v = String(p[k] || '<None>');
        p[k] = v.split(';').map(s => s.trim().replace('Dupport-3', 'Support-3')).join(';') || '<None>';
      }
    }
    for (const r of desigHistory) {
      if (!('Serial_No' in r)) r.Serial_No = 0;
      if (!('Appointment_Type' in r)) r.Appointment_Type = r.Appoint_Type || '<None>';
      if (!('Appointment_Date' in r)) r.Appointment_Date = r.Appoint_Date || '';
      if (!('Appointment_Doc' in r)) r.Appointment_Doc = r.Desig_Doc || '';
      if (r.Appointment_Type === 'Perm. Assignment') r.Appointment_Type = 'Permanent Assignment';
      delete r.Appoint_Type;
      delete r.Appoint_Date;
      delete r.Desig_Doc;
    }
    // Import missing initial histories from the approved seed without fabricating unknown dates.
    for (const [rows, seedRows, idKey] of [[desigHistory, HISTORY_DESIGNATION_SEED, 'Desig_History_ID'], [qualHistory, HISTORY_QUALIFICATION_SEED, 'Qual_History_ID']]) {
      const present = new Set(rows.map(r => r.Staff_ID));
      const ids = new Set(rows.map(r => r[idKey]));
      for (const p of records) {
        if (present.has(p.Staff_ID)) continue;
        let initial = seedRows.find(r => r.Staff_ID === p.Staff_ID);
        if (!initial) {
          initial = idKey === 'Desig_History_ID' ? {
            Staff_ID: p.Staff_ID,
            Designation: p.Designation || '<None>',
            Appointment_Type: '<None>',
            Appointment_Date: '',
            Appointment_Doc: ''
          } : {
            Staff_ID: p.Staff_ID,
            Qualification: p.Qualification || '<None>',
            Qualified_Date: '',
            Qualified_Discipline: p.Qualified_Discipline || '<None>',
            Field_Of_Study: '<None>',
            Course_Level: '<None>',
            Course_Name: '<None>',
            Course_LongName: '<None>',
            Course_Duration: '<Unknown>',
            Regulatory_Authority: '<Unknown>',
            Institution: '<None>',
            Note: 'Initial record — details awaiting confirmation.'
          };
        }
        initial = structuredCloneSafe(initial);
        if (ids.has(initial[idKey]) || !initial[idKey]) {
          const prefix = idKey === 'Desig_History_ID' ? 'DH' : 'QH';
          let no = Math.max(0, ...rows.map(x => Number(String(x[idKey] || '').replace(/\D/g, '')) || 0)) + 1;
          while (ids.has(prefix + String(no).padStart(4, '0'))) no++;
          initial[idKey] = prefix + String(no).padStart(4, '0');
        }
        ids.add(initial[idKey]);
        rows.push(initial);
        present.add(p.Staff_ID);
      }
    }
    function v29MapDiscipline(v, p) {
      let s = String(v || '<None>').trim();
      if (s === 'Supplort Discipline' || s === 'Support Services') s = 'Support Discipline';
      if (s === 'Paramedical Discipline') s = /pharm/i.test([p?.Designation, p?.Qualification, p?.Clinical_Field].join(' ')) ? 'Pharmacy Discipline' : 'Allied & Healthcare Discipline';
      if (s === 'Administrative Discipline') s = 'Administration Discipline';
      return QUAL_WORKBOOK_COMBOS.Qualified_Discipline.includes(s) ? s : '<None>';
    }
    for (const q of qualHistory) {
      if (!q.Qualified_Date) q.Qualified_Date = q._legacy?.Qual_Date || q.Qual_Date || '';
      const p = records.find(x => x.Staff_ID === q.Staff_ID);
      q.Qualified_Discipline = v29MapDiscipline(q.Qualified_Discipline === '<None>' ? p?.Qualified_Discipline || '<None>' : q.Qualified_Discipline, p);
      for (const k of ['Field_Of_Study', 'Course_Level', 'Course_Name', 'Course_LongName', 'Course_Duration', 'Regulatory_Authority']) {
        const val = String(q[k] ?? '').trim();
        const fallback = ['Course_Duration', 'Regulatory_Authority'].includes(k) ? '<Unknown>' : '<None>';
        if (!QUAL_WORKBOOK_COMBOS[k].includes(val)) {
          if (val && val !== fallback) {
            q._legacy = q._legacy || {};
            q._legacy[k] = val;
          }
          q[k] = fallback;
        }
      }
      if (!q.Institution) q.Institution = '<None>';
      if (!('Qualified_Doc' in q)) q.Qualified_Doc = '';
      if (!q.Note) q.Note = '';
    }
    function normaliseQualificationHistory() {
      // Accept both older localStorage history records and the new 13-field records.
      // One-based Serial_No is per person, with the most recently earned legacy qualification
      // determined from the original historic date when available. New additions start at 1.
      const grouped = new Map();
      qualHistory.forEach((rec, i) => {
        const key = String(rec.Staff_ID || '');
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key).push({
          rec,
          i
        });
      });
      for (const list of grouped.values()) {
        list.sort((a, b) => {
          const aDate = String(a.rec.Qualified_Date || a.rec._legacy?.Qual_Date || a.rec.Qual_Date || '');
          const bDate = String(b.rec.Qualified_Date || b.rec._legacy?.Qual_Date || b.rec.Qual_Date || '');
          if (isIsoDate(aDate) && isIsoDate(bDate) && aDate !== bDate) return bDate.localeCompare(aDate);
          // Keep older unspecific records in their original order if an exact date isn't known.
          const aN = Number(a.rec.Serial_No),
            bN = Number(b.rec.Serial_No);
          if (isIsoDate(aDate) !== isIsoDate(bDate)) return isIsoDate(aDate) ? -1 : 1;
          if (Number.isInteger(aN) && Number.isInteger(bN) && aN !== bN) return aN - bN;
          return String(b.rec.Qual_History_ID || '').localeCompare(String(a.rec.Qual_History_ID || ''));
        });
        list.forEach(({
          rec
        }, idx) => {
          rec.Serial_No = idx + 1;
          if (!rec._legacy && (rec.Qual_Level || rec.Qual_Date || rec.Qual_Doc)) {
            rec._legacy = {
              Qual_Level: rec.Qual_Level || '',
              Qual_Date: rec.Qual_Date || '',
              Qual_Doc: rec.Qual_Doc || ''
            };
          }
          if (!('Qualified_Date' in rec) || !rec.Qualified_Date) {
            // v26 preserved the originally recorded qualification date in _legacy.Qual_Date.
            rec.Qualified_Date = rec._legacy?.Qual_Date || rec.Qual_Date || '';
          }
          if (rec.Qualified_Date && !isIsoDate(rec.Qualified_Date)) rec.Qualified_Date = '';
          rec.Qualification = String(rec.Qualification || '');
          const originalDisc = records.find(p => p.Staff_ID === rec.Staff_ID)?.Qualified_Discipline || '';
          if (!('Qualified_Discipline' in rec)) rec.Qualified_Discipline = qualificationComboValues('Qualified_Discipline').includes(originalDisc) ? originalDisc : '<None>';
          if (!('Field_Of_Study' in rec)) rec.Field_Of_Study = '<None>';
          if (!('Course_Level' in rec)) rec.Course_Level = qualificationComboValues('Course_Level').includes(rec.Qual_Level) ? rec.Qual_Level : '<None>';
          if (!('Course_Name' in rec)) rec.Course_Name = qualificationComboValues('Course_Name').includes(rec.Qualification) ? rec.Qualification : '';
          if (!('Course_LongName' in rec)) {
            const ix = qualificationComboValues('Course_Name').indexOf(rec.Course_Name);
            rec.Course_LongName = ix < 0 ? '' : qualificationComboValues('Course_LongName')[ix] || '';
          }
          if (!('Course_Duration' in rec)) rec.Course_Duration = '<Unknown>';
          if (!('Regulatory_Authority' in rec)) rec.Regulatory_Authority = '<Unknown>';
          if (!('Institution' in rec)) rec.Institution = '';
          if (!('Note' in rec)) rec.Note = '';
          // These values are now archived under _legacy, not presented as revised table fields.
          delete rec.Qual_Level;
          delete rec.Qual_Date;
          delete rec.Qual_Doc;
        });
      }
    }
    normaliseQualificationHistory();
    function populateQualificationCombos() {
      for (const [field, id] of Object.entries(QUAL_EDITOR_MAP)) {
        if (!QUAL_WORKBOOK_COMBOS[field]) continue;
        const select = $h(id);
        select.innerHTML = '<option value="">&lt;None&gt;</option>' + QUAL_WORKBOOK_COMBOS[field].filter(x => x !== '<None>').map(x => `<option value="${eh(x)}">${eh(x)}</option>`).join('');
      }
    }
    function setQualificationSelect(id, value) {
      const el = $h(id);
      if (!el) return;
      const v = String(value ?? '');
      el.querySelectorAll('option[data-historic-extra]').forEach(o => o.remove());
      if (v && !Array.from(el.options).some(o => o.value === v)) {
        const opt = document.createElement('option');
        opt.value = v;
        opt.textContent = v;
        opt.dataset.historicExtra = 'true';
        el.appendChild(opt);
      }
      el.value = v;
    }
    populateQualificationCombos();
    function persistHistoryBase() {
      try {
        storage.setItem(HISTORY_KEY, JSON.stringify({
          Designation_History: desigHistory,
          Qualification_History: qualHistory
        }));
        return true;
      } catch {
        msg('The history could not be saved in browser storage.');
        return false;
      }
    }
    const CONFIG = {
      Designation: {
        list: () => desigHistory,
        staffKey: 'Designation',
        linkKey: 'Designation_History_ID',
        idKey: 'Desig_History_ID',
        prefix: 'DH',
        name: 'Designation',
        date: 'Appointment_Date',
        type: 'Appointment_Type',
        doc: 'Appointment_Doc',
        ids: ['dhDesignation', 'dhDate', 'dhType', 'dhDoc', 'dhPick', 'dhFile'],
        tbody: 'designationHistoryRows',
        count: 'designationCount',
        save: 'designationSave',
        cancel: 'designationCancel'
      },
      Qualification: {
        list: () => qualHistory,
        staffKey: 'Qualification',
        linkKey: 'Qualification_History_ID',
        idKey: 'Qual_History_ID',
        prefix: 'QH',
        name: 'Qualification',
        date: 'Qualified_Date',
        type: 'Course_Level',
        doc: 'Note',
        ids: ['qhQualification', 'qhDate', 'qhLevel', 'qhDoc', 'qhPick', 'qhFile'],
        tbody: 'qualificationHistoryRows',
        count: 'qualificationCount',
        save: 'qualificationSave',
        cancel: 'qualificationCancel'
      }
    };
    let historyEditing = null,
      selectedHistory = {
        Designation: null,
        Qualification: null
      };
    let optionsEditing = false,
      optionsDraft = null;
    // Track the active middle-panel tab independently of profile and history data.
    const HISTORY_TAB_KEYS = ['designation', 'qualification', 'assignment'];
    function activateHistoryTab(tab, force = false) {
      if (!HISTORY_TAB_KEYS.includes(tab)) return false;
      if (!force && historyEditing) {
        const editingTab = historyEditing === 'Designation' ? 'designation' : 'qualification';
        if (tab !== editingTab) {
          msg('Save or Cancel the current history entry before switching tabs.');
          return false;
        }
      }
      if (!force && optionsEditing && tab !== 'assignment') {
        msg('Save or Cancel Work Assignment options before switching tabs.');
        return false;
      }
      root.querySelectorAll('#history-panel [data-history-tab]').forEach(b => {
        const on = b.dataset.historyTab === tab;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', String(on));
        b.tabIndex = on ? 0 : -1;
      });
      root.querySelectorAll('#history-panel [data-history-pane]').forEach(p => {
        const on = p.dataset.historyPane === tab;
        p.classList.toggle('active', on);
        p.setAttribute('aria-hidden', String(!on));
      });
      return true;
    }
    const historyTabButtons = [...root.querySelectorAll('#history-panel [data-history-tab]')];
    historyTabButtons.forEach((b, index) => {
      b.addEventListener('click', () => activateHistoryTab(b.dataset.historyTab));
      b.addEventListener('keydown', e => {
        let i;
        if (e.key === 'ArrowRight') i = (index + 1) % 3;else if (e.key === 'ArrowLeft') i = (index + 2) % 3;else if (e.key === 'Home') i = 0;else if (e.key === 'End') i = 2;else return;
        e.preventDefault();
        if (activateHistoryTab(HISTORY_TAB_KEYS[i])) historyTabButtons[i].focus();
      });
    });
    activateHistoryTab('designation', true);
    function personRowsBase(type) {
      return CONFIG[type].list().filter(x => x.Staff_ID === selected).sort((a, b) => type === 'Qualification' ? Number(a.Serial_No || 99999) - Number(b.Serial_No || 99999) : String(b[CONFIG[type].date] || '').localeCompare(String(a[CONFIG[type].date] || '')) || String(b[CONFIG[type].idKey]).localeCompare(String(a[CONFIG[type].idKey])));
    }
    function chooseHistory(type) {
      const rows = personRows(type);
      if (!rows.length) return null;
      const id = selectedHistory[type];
      return rows.find(r => r[CONFIG[type].idKey] === id) || rows[0];
    }
    function setDocControl(type, doc) {
      const cfg = CONFIG[type],
        el = $h(cfg.ids[3]);
      el.value = doc || '';
      el.title = doc || '';
    }
    function displayHistoryForm(type, record) {
      if (type === 'Qualification') {
        for (const [field, id] of Object.entries(QUAL_EDITOR_MAP)) {
          const el = $h(id),
            val = record?.[field] ?? '';
          if (el.tagName === 'SELECT') setQualificationSelect(id, val);else el.value = String(val);
        }
        return;
      }
      const cfg = CONFIG[type];
      $h(cfg.ids[0]).value = record?.[cfg.name] || '';
      $h(cfg.ids[1]).value = isIsoDate(record?.[cfg.date]) ? record[cfg.date] : '';
      $h(cfg.ids[2]).value = record?.[cfg.type] || '';
      setDocControl(type, record?.[cfg.doc] || '');
    }
    function historyActionState(type) {
      const cfg = CONFIG[type],
        editing = historyEditing === type;
      if (type === 'Qualification') {
        QUAL_EDITOR_KEYS.forEach(k => $h(QUAL_EDITOR_MAP[k]).disabled = !editing);
        $h('qhQualifiedPick').disabled = !editing;
      } else {
        for (let i = 0; i < 3; i++) $h(cfg.ids[i]).disabled = !editing;
        $h(cfg.ids[4]).disabled = !editing;
        $h(cfg.ids[3]).disabled = true;
      }
      $h(cfg.save).hidden = !editing;
      $h(cfg.cancel).hidden = !editing;
    }
    function renderHistoryPanelBase() {
      for (const type of ['Designation', 'Qualification']) {
        const cfg = CONFIG[type],
          rows = personRows(type),
          chosen = chooseHistory(type);
        $h(cfg.count).textContent = rows.length ? `${rows.length} record${rows.length === 1 ? '' : 's'}` : 'No history';
        $h(cfg.tbody).innerHTML = type === 'Qualification' ? rows.length ? rows.map(row => `<tr tabindex="0" data-history="Qualification" data-hid="${eh(row.Qual_History_ID)}" class="${chosen && row.Qual_History_ID === chosen.Qual_History_ID ? 'selected' : ''}">${['Serial_No', ...QUAL_EDITOR_KEYS].map(k => `<td title="${eh(k === 'Qualified_Date' ? displayDate(row[k]) : row[k] ?? '')}">${eh(k === 'Qualified_Date' ? displayDate(row[k]) : row[k] ?? '')}</td>`).join('')}</tr>`).join('') : '<tr><td colspan="13" class="history-empty">No Qualification History for this personnel</td></tr>' : rows.length ? rows.map((row, i) => `<tr tabindex="0" data-history="${type}" data-hid="${eh(row[cfg.idKey])}" class="${chosen && row[cfg.idKey] === chosen[cfg.idKey] ? 'selected' : ''}"><td title="Serial number">${i + 1}</td><td title="${eh(row[cfg.name])}">${eh(row[cfg.name])}</td><td title="${eh(row[cfg.type])}">${eh(row[cfg.type])}</td><td>${eh(displayDate(row[cfg.date]))}</td><td title="${eh(row[cfg.doc] || '')}">${eh(row[cfg.doc] || '')}</td></tr>`).join('') : '<tr><td colspan="5" class="history-empty">No dated history for this personnel</td></tr>';
        if (historyEditing !== type) displayHistoryForm(type, chosen);
        historyActionState(type);
      }
      $h('new').disabled = mode !== 'view' || !!historyEditing;
      $h('modify').disabled = mode !== 'view' || !!historyEditing;
      $h('delete').disabled = mode !== 'view' || !!historyEditing;
      $h('select').disabled = mode !== 'view' || !!historyEditing;
      $h('staff').disabled = mode !== 'view' || !!historyEditing;
      for (const id of ['designationNew', 'qualificationNew']) $h(id).disabled = mode !== 'view' || !!historyEditing || optionsEditing || !current();
      updateOptionsEditingUI();
    }
    function updateSuggestions() {
      const designSet = new Set([...(OPTIONS.Designation || []), ...desigHistory.map(r => r.Designation), ...records.map(r => r.Designation)].filter(Boolean));
      const qualSet = new Set([...qualHistory.map(r => r.Qualification), ...records.map(r => r.Qualification)].filter(Boolean));
      $h('designationSuggestions').innerHTML = [...designSet].map(x => `<option value="${eh(x)}"></option>`).join('');
      $h('qualificationSuggestions').innerHTML = [...qualSet].map(x => `<option value="${eh(x)}"></option>`).join('');
    }
    function startNewHistoryBase(type) {
      if (!CONFIG[type]) return;
      if (mode !== 'view') {
        msg('Save or Cancel the Personnel Profile changes before adding history.');
        return;
      }
      if (historyEditing) {
        msg('Save or Cancel the current history entry before adding another.');
        return;
      }
      if (!current()) {
        msg('Save a new personnel record before adding history.');
        return;
      }
      activateHistoryTab(type === 'Designation' ? 'designation' : 'qualification');
      historyEditing = type;
      selectedHistory[type] = null;
      displayHistoryForm(type, null);
      // Prepopulate with current profile value, but require a dated history entry before saving.
      $h(CONFIG[type].ids[0]).value = String(current()?.[CONFIG[type].name] || '');
      if (type === 'Qualification') {
        const discipline = String(current()?.Qualified_Discipline || '');
        setQualificationSelect('qhDiscipline', QUAL_WORKBOOK_COMBOS.Qualified_Discipline.includes(discipline) ? discipline : '');
      }
      renderHistoryPanel();
      $h(CONFIG[type].ids[0]).focus();
      msg(type === 'Qualification' ? 'New Qualification History: enter the workbook fields, then select Save in Panel 2.' : 'New Designation History: enter the designation and appointment date, then select Save in Panel 2.');
    }
    function cancelHistory() {
      if (!historyEditing) return;
      v34ForgetPick(historyEditing);
      historyEditing = null;
      renderHistoryPanel();
      msg('History entry cancelled.');
    }
    function nextHistoryId(cfg) {
      return cfg.prefix + String(Math.max(0, ...cfg.list().map(r => Number(String(r[cfg.idKey] || '').replace(/\D/g, '')) || 0)) + 1).padStart(4, '0');
    }
    function saveQualificationHistoryBase() {
      if (historyEditing !== 'Qualification') return;
      const entered = {};
      QUAL_EDITOR_KEYS.forEach(k => entered[k] = String($h(QUAL_EDITOR_MAP[k]).value || '').trim());
      if (!entered.Qualification) {
        msg('Qualification is mandatory.');
        $h('qhQualification').focus();
        return;
      }
      if (!isIsoDate(entered.Qualified_Date) || Number.isNaN(new Date(entered.Qualified_Date + 'T00:00:00').getTime())) {
        msg('Enter a valid Qualified Date before saving the qualification.');
        $h('qhQualifiedDate').focus();
        return;
      }
      const maxWidths = {
        Qualification: 50,
        Qualified_Discipline: 50,
        Field_Of_Study: 50,
        Course_Level: 50,
        Course_Name: 60,
        Course_LongName: 75,
        Course_Duration: 15,
        Regulatory_Authority: 60,
        Institution: 75,
        Qualified_Doc: 80,
        Note: 250
      };
      for (const [k, max] of Object.entries(maxWidths)) if (entered[k].length > max) {
        msg(k.replaceAll('_', ' ') + ' exceeds its ' + max + ' character database width.');
        $h(QUAL_EDITOR_MAP[k]).focus();
        return;
      }
      if (personRows('Qualification').some(r => r.Qualification.toLocaleLowerCase() === entered.Qualification.toLocaleLowerCase() && QUAL_EDITOR_KEYS.every(k => String(r[k] ?? '') === entered[k]))) {
        msg('This identical qualification history record already exists for the selected person.');
        return;
      }
      const oldNumbers = qualHistory.filter(r => r.Staff_ID === selected).map(r => [r, r.Serial_No]);
      const row = {
        Serial_No: 0,
        Qual_History_ID: nextHistoryId(CONFIG.Qualification),
        Staff_ID: selected,
        ...entered
      };
      qualHistory.push(row);
      // Rank dated qualifications newest-first and assign Serial_No 1..N for the selected staff.
      const datedRows = qualHistory.filter(r => r.Staff_ID === selected).sort((a, b) => {
        const dates = String(b.Qualified_Date || '').localeCompare(String(a.Qualified_Date || ''));
        return dates || Number(a.Serial_No || 0) - Number(b.Serial_No || 0);
      });
      datedRows.forEach((r, i) => r.Serial_No = i + 1);
      if (!persistHistory()) {
        qualHistory.pop();
        oldNumbers.forEach(([r, n]) => r.Serial_No = n);
        return;
      }
      selectedHistory.Qualification = row.Qual_History_ID;
      historyEditing = null;
      const person = current(),
        latest = datedRows[0];
      if (person && latest) {
        person.Qualification = latest.Qualification;
        person.Qualification_Hostory_ID = latest.Qual_History_ID;
        persist();
      }
      updateSuggestions();
      render();
      msg('Qualification History saved. Entries are sorted by Qualified Date (newest first).');
    }
    function saveHistoryBase(type) {
      if (historyEditing !== type) return;
      if (type === 'Qualification') {
        saveQualificationHistory();
        return;
      }
      const cfg = CONFIG[type],
        name = $h(cfg.ids[0]).value.trim(),
        date = $h(cfg.ids[1]).value,
        kind = $h(cfg.ids[2]).value,
        doc = $h(cfg.ids[3]).value.trim();
      if (!name) {
        msg(type + ' is mandatory.');
        $h(cfg.ids[0]).focus();
        return;
      }
      if (!isIsoDate(date) || Number.isNaN(new Date(date + 'T00:00:00').getTime())) {
        msg('Enter a valid date for ' + type + ' History.');
        $h(cfg.ids[1]).focus();
        return;
      }
      if (!kind) {
        msg(type === 'Designation' ? 'Select an appointment type.' : 'Select a qualification level.');
        $h(cfg.ids[2]).focus();
        return;
      }
      if (personRows(type).some(r => r[cfg.date] === date && String(r[cfg.name]).trim().toLowerCase() === name.toLowerCase())) {
        msg('This dated ' + type.toLowerCase() + ' entry already exists for the selected person.');
        return;
      }
      const row = {
        [cfg.idKey]: nextHistoryId(cfg),
        Staff_ID: selected,
        [cfg.name]: name,
        [cfg.type]: kind,
        [cfg.date]: date,
        [cfg.doc]: doc || null
      };
      cfg.list().push(row);
      if (!persistHistory()) {
        cfg.list().pop();
        return;
      }
      selectedHistory[type] = row[cfg.idKey];
      historyEditing = null;
      const person = current();
      const currentRow = personRows(type)[0];
      if (person && currentRow) {
        person[cfg.name] = currentRow[cfg.name];
        person[cfg.linkKey] = currentRow[cfg.idKey];
        persist();
      }
      updateSuggestions();
      render();
      msg(type + ' History saved and linked to ' + (person?.Staff_Name || 'selected personnel') + '.');
    }
    function assignmentChoices(k, value) {
      const opts = [...new Set(['<None>', ...(OPTIONS[k] || []), ...(splitAssignment(value) || [])])];
      return opts.filter(x => x && x !== '').map(o => `<option value="${eh(o)}">${eh(o)}</option>`).join('');
    }
    function renderAssignmentOptions() {
      // The dedicated + Options transaction owns a private draft. Existing Profile Modify
      // keeps its previously approved integrated editing path unchanged.
      const pr = optionsEditing ? optionsDraft || {} : draft || current() || {};
      $h('extraAssignmentFields').innerHTML = schema.assignment.map(([k, lab]) => {
        const parts = splitAssignment(pr[k]);
        return `<div class="extra-assignment-row"><label title="${eh(lab)}">${eh(lab)}</label>${[1, 2].map(i => {
          const selectedValue = parts[i] || '<None>';
          return `<select data-work-key="${eh(k)}" data-work-index="${i}" aria-label="${eh(lab)} Option-${i + 1}" ${!optionsEditing && mode === 'view' ? 'disabled' : ''}>${assignmentChoices(k, pr[k]).replace('value="' + eh(selectedValue) + '"', 'value="' + eh(selectedValue) + '" selected')}</select>`;
        }).join('')}</div>`;
      }).join('');
    }
    renderExtraAssignments = renderAssignmentOptions;
    function updateOptionsEditingUI() {
      const trigger = $h('assignmentOptionsNew');
      if (!trigger) return;
      trigger.hidden = optionsEditing;
      trigger.disabled = mode !== 'view' || !!historyEditing || !current();
      $h('assignmentOptionsActions').hidden = !optionsEditing;
      root.querySelector('#history-panel .history-assignment').classList.toggle('options-editing', optionsEditing);
      if (optionsEditing) {
        // Stop changes of personnel or conflicting CRUD/history operations while the
        // dedicated Option-2/3 draft is open. Unlock on Save / Cancel.
        for (const id of ['new', 'modify', 'delete', 'select', 'staff', 'search', 'personnelSearchButton']) {
          const e = $h(id);
          if (e) e.disabled = true;
        }
        root.querySelectorAll('#professional .professional-add-history').forEach(e => e.disabled = true);
      }
      $h('grid-panel').inert = optionsEditing;
    }
    function startOptionsEditing() {
      if (optionsEditing) return;
      if (mode !== 'view') {
        msg('Save or Cancel Personnel Profile changes before editing the additional assignment options.');
        return;
      }
      if (historyEditing) {
        msg('Save or Cancel the history entry before editing work options.');
        return;
      }
      const person = current();
      if (!person) {
        msg('Select an existing personnel record first.');
        return;
      }
      optionsDraft = Object.fromEntries(ASSIGNMENT_KEYS.map(k => [k, person[k] ?? '<None>']));
      optionsEditing = true;
      activateHistoryTab('assignment');
      renderAssignmentOptions();
      updateOptionsEditingUI();
      $h('extraAssignmentFields').querySelector('select:not(:disabled)')?.focus();
      msg('Edit Option-2 and Option-3 in Work Assignment, then select Save or Cancel in Panel 2.');
    }
    function updateDedicatedAssignment(k, index, next) {
      if (!optionsEditing || !optionsDraft || !ASSIGNMENT_KEYS.includes(k) || index < 1 || index > 2) return false;
      const parts = splitAssignment(optionsDraft[k]);
      const slots = [parts[0] || '', parts[1] || '', parts[2] || ''];
      const val = String(next ?? '').trim().replace(/^<None>$/, '');
      if (val && !slots[0]) {
        msg('Select Option-1 in Personnel Profile before adding further work options.');
        return false;
      }
      if (val && slots.some((v, i) => i !== index && v === val)) {
        msg('Duplicate work assignments are not permitted within the same field.');
        return false;
      }
      // A semicolon-separated field does not encode empty gaps. Ensure an unambiguous order.
      if (index === 2 && val && !slots[1]) {
        msg('Select Option-2 before Option-3.');
        return false;
      }
      if (index === 1 && !val && slots[2]) {
        msg('Clear Option-3 before clearing Option-2.');
        return false;
      }
      slots[index] = val;
      optionsDraft[k] = slots.filter(Boolean).join(';') || '<None>';
      return true;
    }
    function cancelOptionsEditing() {
      if (!optionsEditing) return;
      optionsEditing = false;
      optionsDraft = null;
      render();
      msg('Changes to Option-2 and Option-3 were cancelled.');
    }
    function saveOptionsEditing() {
      if (!optionsEditing || !optionsDraft) return;
      const person = current();
      if (!person) {
        msg('The selected personnel record is unavailable.');
        return;
      }
      const previous = Object.fromEntries(ASSIGNMENT_KEYS.map(k => [k, person[k]]));
      // Update only these four Staff_Profile fields, preserving Option-1 and every
      // other personnel field, including the linked history IDs.
      for (const k of ASSIGNMENT_KEYS) person[k] = optionsDraft[k];
      if (!persist()) {
        Object.assign(person, previous);
        msg('Unable to save Work Assignment options. No changes have been committed.');
        return;
      }
      optionsEditing = false;
      optionsDraft = null;
      render();
      msg('Work Assignment Option-2 and Option-3 saved for ' + (person.Staff_Name || 'selected personnel') + '.');
    }
    $h('assignmentOptionsNew').addEventListener('click', startOptionsEditing);
    $h('assignmentOptionsSave').addEventListener('click', saveOptionsEditing);
    $h('assignmentOptionsCancel').addEventListener('click', cancelOptionsEditing);
    // Four secondary options fields; Panel 1 continues to show Option-1.
    $h('extraAssignmentFields').addEventListener('change', e => {
      const el = e.target.closest('select[data-work-key]');
      if (!el) return;
      const key = el.dataset.workKey,
        index = Number(el.dataset.workIndex);
      if (optionsEditing) {
        if (!updateDedicatedAssignment(key, index, el.value)) {
          renderAssignmentOptions();
          return;
        }
        renderAssignmentOptions();
        msg('Work Assignment options changed in draft. Select Save or Cancel in Panel 2.');
        return;
      }
      // Existing integrated Profile Modify workflow is preserved.
      if (!draft) return;
      if (!setAssignmentSlot(key, index, el.value)) {
        renderAssignmentOptions();
        return;
      }
      renderAssignmentOptions();
      msg('Work Assignment options updated. Select Save in Personnel Profile to retain changes.');
    }); // The profile's two +New buttons are created by makeField on every render.
    root.getElementById('professional').addEventListener('click', e => {
      if (e.target.closest('#profileHistoryButton')) {
        if (mode !== 'view' || historyEditing || optionsEditing) {
          msg('Save or Cancel the current changes before opening History.');
          return;
        }
        activateHistoryTab('designation');
        msg('Designation History and Qualification History are available in Panel 2. Choose a tab and select + New to enter dated information.');
      }
    });
    $h('designationNew').addEventListener('click', () => startNewHistory('Designation'));
    $h('qualificationNew').addEventListener('click', () => startNewHistory('Qualification'));
    // v35: reserve an independent 01..99 filename for each PDF within a staff member's
    // Designation or Qualification history. The suffix identifies the uploaded document,
    // NOT a history grid serial number (which can change as dates are edited).
    function v35HistoryPdfName(type, staffId) {
      const cfg = CONFIG[type],
        prefix = type === 'Designation' ? 'Appt' : 'Qual';
      const ownerId = historyEditing === type && v29EditAction === 'modify' ? v29EditId : null;
      const entries = cfg.list().filter(row => row.Staff_ID === staffId);
      const docKey = type === 'Qualification' ? 'Qualified_Doc' : cfg.doc;
      const pattern = new RegExp('^' + prefix + '_' + staffId.replace(/[^A-Za-z0-9_-]/g, '') + '_(\\d{2})\\.pdf$', 'i');
      const getNumber = row => {
        const m = String(row[docKey] || '').match(pattern);
        const n = m ? Number(m[1]) : 0;
        return n >= 1 && n <= 99 ? n : null;
      };
      const used = new Set(entries.filter(row => row[cfg.idKey] !== ownerId).map(getNumber).filter(n => n !== null));
      if (ownerId) {
        const mine = entries.find(row => row[cfg.idKey] === ownerId);
        const existing = mine ? getNumber(mine) : null;
        if (existing !== null && !used.has(existing)) return prefix + '_' + staffId + '_' + String(existing).padStart(2, '0') + '.pdf';
      }
      for (let i = 1; i <= 99; i++) {
        if (!used.has(i)) return prefix + '_' + staffId + '_' + String(i).padStart(2, '0') + '.pdf';
      }
      const warning = 'All 99 ' + type.toLowerCase() + ' PDF filenames are already in use for ' + staffId + '. No additional PDF can be assigned.';
      alert(warning);
      msg(warning);
      return null;
    }
    for (const type of ['Designation', 'Qualification']) {
      const cfg = CONFIG[type];
      $h(cfg.save).addEventListener('click', () => saveHistory(type));
      $h(cfg.cancel).addEventListener('click', cancelHistory);
      if (type === 'Designation') {
        $h(cfg.ids[4]).addEventListener('click', () => $h(cfg.ids[5]).click());
        $h(cfg.ids[5]).addEventListener('change', e => {
          const f = e.target.files && e.target.files[0];
          if (!f) return;
          if (f.type && f.type !== 'application/pdf' && !/\.pdf$/i.test(f.name)) {
            msg('Please select a PDF document.');
            e.target.value = '';
            return;
          }
          if (!/\.pdf$/i.test(f.name)) {
            msg('The selected document must be a PDF.');
            e.target.value = '';
            return;
          }
          if (!v34AcceptPdfSize(f, e.target)) return;
          const sid = (mode === 'new' && draft ? draft.Staff_ID : selected) || current()?.Staff_ID;
          if (!sid) {
            msg('Select a staff member before attaching a PDF.');
            e.target.value = '';
            return;
          }
          const storedName = v35HistoryPdfName('Designation', sid);
          if (!storedName) {
            e.target.value = '';
            return;
          }
          setDocControl(type, storedName);
          v34RememberPick('Designation', f, sid);
          e.target.value = '';
          msg('Appointment PDF assigned filename ' + storedName + '. Preview is available; Save History to retain the PDF in this browser where supported.');
        });
      }
      $h(cfg.tbody).addEventListener('click', e => {
        const row = e.target.closest('tr[data-hid]');
        if (!row || historyEditing) return;
        selectedHistory[type] = row.dataset.hid;
        renderHistoryPanel();
      });
      $h(cfg.tbody).addEventListener('keydown', e => {
        if (e.key === 'Enter' && e.target.matches('tr[data-hid]')) e.target.click();
      });
    }
    // Qualified Doc uses the same PDF-only filename convention as Appointment Doc.
    $h('qhQualifiedPick').addEventListener('click', () => {
      if (historyEditing !== 'Qualification') return;
      $h('qhQualifiedFile').click();
    });
    $h('qhQualifiedFile').addEventListener('change', e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (!/\.pdf$/i.test(file.name) || file.type && file.type !== 'application/pdf') {
        msg('Please select a PDF document.');
        e.target.value = '';
        return;
      }
      if (!v34AcceptPdfSize(file, e.target)) return;
      const sid = (mode === 'new' && draft ? draft.Staff_ID : selected) || current()?.Staff_ID;
      if (!sid) {
        msg('Select a staff member before attaching a PDF.');
        e.target.value = '';
        return;
      }
      const name = v35HistoryPdfName('Qualification', sid);
      if (!name) {
        e.target.value = '';
        return;
      }
      $h('qhQualifiedDoc').value = name;
      $h('qhQualifiedDoc').title = name;
      v34RememberPick('Qualification', file, sid);
      e.target.value = '';
      msg('Qualification PDF assigned filename ' + name + '. Preview is available; Save History to retain the PDF in this browser where supported.');
    });
    // Course Name and Course Long Name are independent dropdowns; no automatic pairing.
    // While drafting a history item, prevent switching personnel or starting a conflicting edit.
    $h('staff').addEventListener('change', () => {
      if (historyEditing) {
        historyEditing = null;
        msg('Unsaved history entry cancelled after changing personnel.');
      }
      selectedHistory = {
        Designation: null,
        Qualification: null
      };
      renderHistoryPanel();
      renderAssignmentOptions();
    });
    // Reuse the existing profile/grid render sequence rather than altering its CRUD handlers.
    const oldRender = render;
    render = function () {
      oldRender();
      renderHistoryPanel();
      renderAssignmentOptions();
      updateOptionsEditingUI();
    };
    const oldRenderFields = renderFields;
    renderFields = function () {
      oldRenderFields();
      renderAssignmentOptions();
    };
    // A dated entry is authoritative for Designation / Qualification when one exists.
    // Personnel without historical records retain their existing seed profile value.
    let linkedHistoryUpdated = false;
    for (const p of records) {
      const latestDesig = desigHistory.filter(r => r.Staff_ID === p.Staff_ID).sort((a, b) => String(b.Appoint_Date || '').localeCompare(String(a.Appoint_Date || '')))[0];
      const latestQual = qualHistory.filter(r => r.Staff_ID === p.Staff_ID).sort((a, b) => String(b.Qualified_Date || '').localeCompare(String(a.Qualified_Date || '')))[0];
      if (latestDesig && (p.Designation !== latestDesig.Designation || p.Designation_History_ID !== latestDesig.Desig_History_ID)) {
        p.Designation = latestDesig.Designation;
        p.Designation_History_ID = latestDesig.Desig_History_ID;
        linkedHistoryUpdated = true;
      }
      if (latestQual && (p.Qualification !== latestQual.Qualification || p.Qualification_History_ID !== latestQual.Qual_History_ID)) {
        p.Qualification = latestQual.Qualification;
        p.Qualification_History_ID = latestQual.Qual_History_ID;
        linkedHistoryUpdated = true;
      }
    }
    if (linkedHistoryUpdated) persist();
    // Assignments and histories also follow row selection performed from Panel-3's existing grid.

    // --------------------------- v29 parent/child CRUD -----------------------------
    // This controller preserves earlier layout/rendering while providing one transactional
    // snapshot for Staff_Profile + Designation_History + Qualification_History.
    let v29ParentStaging = null,
      v29EditAction = 'new',
      v29EditId = null;
    const v29StaffId = () => mode === 'new' && draft ? draft.Staff_ID : selected;
    function v29Rows(type) {
      const cfg = CONFIG[type],
        id = v29StaffId();
      const rows = cfg.list().filter(x => x.Staff_ID === id);
      return rows.sort((a, b) => String(b[type === 'Designation' ? 'Appointment_Date' : 'Qualified_Date'] || '').localeCompare(String(a[type === 'Designation' ? 'Appointment_Date' : 'Qualified_Date'] || '')) || String(b[cfg.idKey] || '').localeCompare(String(a[cfg.idKey] || '')));
    }
    personRows = v29Rows;
    function v33RenumberDesignations(data = desigHistory) {
      const groups = new Set(data.map(r => r.Staff_ID));
      for (const id of groups) {
        data.filter(r => r.Staff_ID === id).sort((a, b) => String(b.Appointment_Date || '').localeCompare(String(a.Appointment_Date || '')) || String(b.Desig_History_ID || '').localeCompare(String(a.Desig_History_ID || ''))).forEach((r, i) => r.Serial_No = i + 1);
      }
    }
    function v29RenumberQualifications() {
      const groups = new Set(qualHistory.map(r => r.Staff_ID));
      for (const id of groups) {
        qualHistory.filter(r => r.Staff_ID === id).sort((a, b) => String(b.Qualified_Date || '').localeCompare(String(a.Qualified_Date || '')) || String(b.Qual_History_ID).localeCompare(String(a.Qual_History_ID))).forEach((r, i) => r.Serial_No = i + 1);
      }
    }
    function v29Derived(id, owner) {
      const p = owner || records.find(r => r.Staff_ID === id);
      if (!p) return;
      const d = v29RowsForId('Designation', id)[0],
        q = v29RowsForId('Qualification', id)[0];
      p.Designation = d?.Designation || '<None>';
      p.Designation_History_ID = d?.Desig_History_ID || '';
      p.Qualification = q?.Qualification || '<None>';
      p.Qualification_History_ID = q?.Qual_History_ID || '';
      p.Qualified_Discipline = q?.Qualified_Discipline || '<None>';
    }
    function v29RowsForId(type, id) {
      const cfg = CONFIG[type];
      return cfg.list().filter(r => r.Staff_ID === id).sort((a, b) => String(b[type === 'Designation' ? 'Appointment_Date' : 'Qualified_Date'] || '').localeCompare(String(a[type === 'Designation' ? 'Appointment_Date' : 'Qualified_Date'] || '')) || String(b[cfg.idKey]).localeCompare(String(a[cfg.idKey])));
    }
    function v29Recalculate() {
      v33RenumberDesignations();
      v29RenumberQualifications();
      for (const p of records) v29Derived(p.Staff_ID, p);
      if (draft) {
        v29Derived(draft.Staff_ID, draft);
      }
    }
    function v29SerializableProfiles(profiles) {
      return profiles.map(p => {
        const r = {
          ...p
        };
        delete r.Qualified_Discipline;
        delete r.Current_Visibility;
        delete r.Qualification_Hostory_ID;
        delete r.Lattitude;
        return r;
      });
    }
    function v29CommitAll(profiles = records, designation = desigHistory, qualification = qualHistory) {
      try {
        v33RenumberDesignations(designation);
        const packet = {
          version: 29,
          savedAt: new Date().toISOString(),
          Staff_Profile: v29SerializableProfiles(profiles),
          Designation_History: designation,
          Qualification_History: qualification
        };
        storage.setItem(V29_BUNDLE_KEY, JSON.stringify(packet)); // SINGLE atomic snapshot
        // Legacy keys are best-effort mirrors; the v29 transaction remains authoritative.
        try {
          storage.setItem(V29_PROFILE_KEY, JSON.stringify(profiles));
          storage.setItem(HISTORY_KEY, JSON.stringify({
            Designation_History: designation,
            Qualification_History: qualification
          }));
        } catch {
          /* Optional compatibility write or read. */
        }
        return true;
      } catch {
        msg('Cannot save all three tables. Browser storage may be full. No changes committed.');
        return false;
      }
    }
    // Expose a safe operational-list predicate. Inactive records remain in the administrative dataset.

    persist = function () {
      return v29CommitAll();
    };
    persistHistory = function () {
      return v29CommitAll();
    };
    // v29 initializes all qualified disciplines from actual dated qualification records.
    v29Recalculate();
    function v29UpdateView() {
      v29Recalculate();
      render();
    }
    const v29OldRenderHistory = renderHistoryPanel;
    renderHistoryPanel = function () {
      v29OldRenderHistory();
      const sid = v29StaffId();
      for (const type of ['Designation', 'Qualification']) {
        const prefix = type.toLowerCase();
        const isEditing = historyEditing === type;
        const count = v29Rows(type).length;
        $h(prefix + 'New').disabled = !!historyEditing || optionsEditing || !sid;
        $h(prefix + 'Modify').disabled = !!historyEditing || optionsEditing || !count;
        $h(prefix + 'Delete').disabled = !!historyEditing || optionsEditing || count <= 1;
        $h(CONFIG[type].save).hidden = !isEditing;
        $h(CONFIG[type].cancel).hidden = !isEditing;
      }
      if (historyEditing) {
        $h('save').disabled = true;
        $h('modify').disabled = true;
        $h('new').disabled = true;
      }
      // Never disable the parent Cancel action: it discards the entire pending transaction.
      if (mode !== 'view') $h('cancel').disabled = false;
    };
    // New history record is editable in both a pending Profile transaction and View mode.
    startNewHistory = function (type) {
      if (historyEditing || optionsEditing) {
        msg('Finish the current entry first.');
        return;
      }
      v34ForgetPick(type);
      if (mode === 'new' && !draft) {
        msg('Select New Personnel first.');
        return;
      }
      if (!v29StaffId()) {
        msg('Select a personnel record.');
        return;
      }
      activateHistoryTab(type === 'Designation' ? 'designation' : 'qualification');
      historyEditing = type;
      v29EditAction = 'new';
      v29EditId = null;
      selectedHistory[type] = null;
      displayHistoryForm(type, null);
      if (type === 'Designation') {
        $h('dhDesignation').value = String((draft || current())?.Designation || '').replace(/^<None>$/, '');
        $h('dhType').value = '<None>';
      } else {
        $h('qhQualification').value = String((draft || current())?.Qualification || '').replace(/^<None>$/, '');
        const discipline = String((draft || current())?.Qualified_Discipline || '<None>');
        setQualificationSelect('qhDiscipline', QUAL_WORKBOOK_COMBOS.Qualified_Discipline.includes(discipline) ? discipline : '<None>');
        for (const key of ['Field_Of_Study', 'Course_Level', 'Course_Name', 'Course_LongName']) setQualificationSelect(QUAL_EDITOR_MAP[key], '<None>');
        for (const key of ['Course_Duration', 'Regulatory_Authority']) setQualificationSelect(QUAL_EDITOR_MAP[key], '<None>');
        $h('qhInstitution').value = '<None>';
      }
      renderHistoryPanel();
      $h(CONFIG[type].ids[0]).focus();
      msg('Enter history information. <None> can be saved temporarily; unverified dates may remain blank.');
    };
    function v29BeginModify(type) {
      if (historyEditing || optionsEditing) return;
      v34ForgetPick(type);
      const row = chooseHistory(type);
      if (!row) return;
      activateHistoryTab(type === 'Designation' ? 'designation' : 'qualification');
      historyEditing = type;
      v29EditAction = 'modify';
      v29EditId = row[CONFIG[type].idKey];
      displayHistoryForm(type, row);
      renderHistoryPanel();
      $h(CONFIG[type].ids[0]).focus();
      msg('Modify the selected history record; Save the History tab to ' + (mode === 'view' ? 'commit' : 'stage') + ' changes.');
    }
    function v29SaveHistory(type) {
      if (historyEditing !== type) return;
      const cfg = CONFIG[type];
      const id = v29StaffId(),
        values = {};
      if (type === 'Designation') {
        values.Designation = $h('dhDesignation').value.trim() || '<None>';
        values.Appointment_Date = $h('dhDate').value || '';
        values.Appointment_Type = $h('dhType').value || '<None>';
        values.Appointment_Doc = $h('dhDoc').value.trim();
      } else {
        for (const key of QUAL_EDITOR_KEYS) values[key] = String($h(QUAL_EDITOR_MAP[key]).value ?? '').trim();
        values.Qualification = values.Qualification || '<None>';
        for (const key of ['Qualified_Discipline', 'Field_Of_Study', 'Course_Level', 'Course_Name', 'Course_LongName']) values[key] = values[key] || '<None>';
        for (const key of ['Course_Duration', 'Regulatory_Authority']) values[key] = values[key] || '<None>';
        values.Institution = values.Institution || '<None>';
      }
      const date = values[type === 'Designation' ? 'Appointment_Date' : 'Qualified_Date'];
      if (date && !isIsoDate(date)) {
        msg('Enter a valid date or leave it blank until verified.');
        return;
      }
      if (type === 'Qualification') {
        const widths = {
          Qualification: 50,
          Qualified_Discipline: 50,
          Field_Of_Study: 50,
          Course_Level: 50,
          Course_Name: 60,
          Course_LongName: 75,
          Course_Duration: 15,
          Regulatory_Authority: 60,
          Institution: 75,
          Note: 250
        };
        for (const [k, n] of Object.entries(widths)) if (String(values[k]).length > n) {
          msg(k.replaceAll('_', ' ') + ' must be at most ' + n + ' characters.');
          $h(QUAL_EDITOR_MAP[k]).focus();
          return;
        }
      }
      const oldD = structuredCloneSafe(desigHistory),
        oldQ = structuredCloneSafe(qualHistory),
        oldProfile = mode === 'view' ? structuredCloneSafe(records) : null;
      const list = cfg.list();
      if (v29EditAction === 'modify') {
        const at = list.findIndex(r => r[cfg.idKey] === v29EditId && r.Staff_ID === id);
        if (at < 0) {
          msg('The selected history record could not be found.');
          return;
        }
        Object.assign(list[at], values);
        selectedHistory[type] = v29EditId;
      } else {
        const entry = {
          [cfg.idKey]: nextHistoryId(cfg),
          Staff_ID: id,
          ...values
        };
        if (type === 'Qualification') entry.Serial_No = 0;
        list.push(entry);
        selectedHistory[type] = entry[cfg.idKey];
      }
      historyEditing = null;
      v29EditId = null;
      v33RenumberDesignations();
      v29RenumberQualifications();
      const owner = mode === 'view' ? current() : draft;
      v29Derived(id, owner);
      if (mode === 'view' && !v29CommitAll()) {
        desigHistory = oldD;
        qualHistory = oldQ;
        records = oldProfile;
        v29Derived(id, current());
        historyEditing = null;
        render();
        return;
      }
      updateSuggestions();
      render();
      v34HistorySaved(type);
      msg(mode === 'view' ? type + ' History saved and Personnel Profile refreshed.' : type + ' History staged. Save Personnel Profile to commit all three tables, or Cancel to discard.');
    }
    saveHistory = v29SaveHistory;
    saveQualificationHistory = () => v29SaveHistory('Qualification');
    function v29DeleteHistory(type) {
      if (historyEditing || optionsEditing) return;
      const rows = v29Rows(type);
      if (rows.length <= 1) {
        msg('At least one ' + type.toLowerCase() + ' history record must remain for each personnel.');
        return;
      }
      const selectedRow = chooseHistory(type);
      if (!selectedRow) return;
      const label = selectedRow[type === 'Designation' ? 'Designation' : 'Qualification'];
      if (!confirm('Delete the selected ' + type + ' History record (' + label + ')? This cannot be undone after saving.')) return;
      const cfg = CONFIG[type],
        oldD = structuredCloneSafe(desigHistory),
        oldQ = structuredCloneSafe(qualHistory),
        oldProfiles = mode === 'view' ? structuredCloneSafe(records) : null;
      const ix = cfg.list().findIndex(r => r[cfg.idKey] === selectedRow[cfg.idKey]);
      if (ix < 0) return;
      cfg.list().splice(ix, 1);
      selectedHistory[type] = null;
      v33RenumberDesignations();
      v29RenumberQualifications();
      v29Derived(v29StaffId(), mode === 'view' ? current() : draft);
      if (mode === 'view' && !v29CommitAll()) {
        desigHistory = oldD;
        qualHistory = oldQ;
        records = oldProfiles;
        render();
        return;
      }
      v34HistoryDeleted(type, selectedRow);
      updateSuggestions();
      render();
      msg(mode === 'view' ? 'History deleted, and current Profile values recalculated.' : 'History deletion staged; Save Personnel Profile to commit.');
    }
    // Existing history click callbacks are still used for selecting a grid record.
    $h('designationModify').addEventListener('click', () => v29BeginModify('Designation'));
    $h('qualificationModify').addEventListener('click', () => v29BeginModify('Qualification'));
    $h('designationDelete').addEventListener('click', () => v29DeleteHistory('Designation'));
    $h('qualificationDelete').addEventListener('click', () => v29DeleteHistory('Qualification'));
    // Parent/child transaction: start isolates copies of both history tables.
    const v29OrigNew = $h('new').onclick,
      v29OrigModify = $h('modify').onclick;
    function v29StartParent(kind, original) {
      if (historyEditing || optionsEditing) {
        msg('Complete or Cancel the current History / Options edit first.');
        return;
      }
      if (mode !== 'view') return;
      const prevD = desigHistory,
        prevQ = qualHistory;
      original();
      if (mode !== 'new' && mode !== 'edit') return;
      v29ParentStaging = {
        previousDesignation: prevD,
        previousQualification: prevQ
      };
      v34DiscardStaged();
      desigHistory = structuredCloneSafe(prevD);
      qualHistory = structuredCloneSafe(prevQ);
      if (kind === 'new') {
        draft.Designation = '<None>';
        draft.Qualification = '<None>';
        draft.Qualified_Discipline = '<None>';
        draft.Designation_History_ID = '';
        draft.Qualification_History_ID = '';
      }
      v29UpdateView();
    }
    $h('new').onclick = () => v29StartParent('new', v29OrigNew);
    $h('modify').onclick = () => v29StartParent('modify', v29OrigModify);
    $h('cancel').onclick = () => {
      if (mode === 'view') return;
      if (v29ParentStaging) {
        desigHistory = v29ParentStaging.previousDesignation;
        qualHistory = v29ParentStaging.previousQualification;
      }
      v29ParentStaging = null;
      historyEditing = null;
      v29EditId = null;
      v34DiscardStaged();
      mode = 'view';
      draft = null;
      selected = backup || selected;
      render();
      msg('Personnel Profile and all pending History changes cancelled.');
    };
    $h('save').onclick = () => {
      if (!draft || !v29ParentStaging) return;
      if (historyEditing) {
        msg('Save or Cancel the open History editor first.');
        return;
      }
      if (optionsEditing) {
        msg('Save or Cancel Work Assignment options first.');
        return;
      }
      if (!String(draft.Staff_ID || '').trim() || !String(draft.Staff_Name || '').trim()) {
        msg('Staff ID and Name are required.');
        return;
      }
      if (mode === 'new' && records.some(r => r.Staff_ID === draft.Staff_ID)) {
        msg('Staff ID already exists.');
        return;
      }
      if (draft.DOB && new Date(draft.DOB) > new Date()) {
        msg('Date of birth cannot be in the future.');
        return;
      }
      if (!['<None>', 'Active & Visible', 'Inactive & Hidden'].includes(draft.Profile_Status)) {
        msg('Select a valid Profile Status or <None>.');
        return;
      }
      if (!v29RowsForId('Designation', draft.Staff_ID).length || !v29RowsForId('Qualification', draft.Staff_ID).length) {
        msg('Add at least one Designation History and one Qualification History record using + History before saving Personnel Profile.');
        return;
      }
      v29Derived(draft.Staff_ID, draft);
      const next = structuredCloneSafe(records);
      const changed = structuredCloneSafe(draft);
      const idx = next.findIndex(p => p.Staff_ID === draft.Staff_ID);
      if (idx < 0) next.push(changed);else next[idx] = changed;
      if (!v29CommitAll(next, desigHistory, qualHistory)) return;
      records = next;
      selected = draft.Staff_ID;
      mode = 'view';
      draft = null;
      v29ParentStaging = null;
      v34CommitStaged();
      updateSuggestions();
      render();
      msg('Personnel Profile and both History tables saved together.');
    };
    // The Delete action is an archival operation when histories exist, preserving
    // medical-legal continuity and excluding the staff member from operational lists.
    $h('delete').onclick = () => {
      if (mode !== 'view' || historyEditing || optionsEditing) return;
      const p = current();
      if (!p) return;
      if (!confirm('Retain ' + p.Staff_Name + ' and all existing medical/legal history, but mark this profile Inactive & Hidden?')) return;
      const original = p.Profile_Status;
      p.Profile_Status = 'Inactive & Hidden';
      if (!v29CommitAll()) {
        p.Profile_Status = original;
        return;
      }
      render();
      msg('Profile marked Inactive & Hidden. Historical transactions remain accessible.');
    };
    // A history entry belongs to the profile transaction during New/Modify;
    // in View mode it commits as its own transaction.

    // The handler registered earlier was add-only and rejected parent edit mode.
    // Capture its event at target/capture phase to avoid conflicting user guidance.
    $h('professional').addEventListener('click', event => {
      if (!event.target.closest('#profileHistoryButton')) return;
      event.stopImmediatePropagation();
      if (optionsEditing) {
        msg('Save or Cancel Work Assignment options before opening History.');
        return;
      }
      if (historyEditing) {
        msg('Save or Cancel the active history entry.');
        return;
      }
      activateHistoryTab('designation');
      renderHistoryPanel();
      msg(mode === 'new' ? 'Create an initial record in each History tab; Save Personnel Profile to commit.' : mode === 'edit' ? 'Edit history as needed; save each tab draft and then Save Personnel Profile.' : 'Use New, Modify or Delete in either History tab. Changes save immediately in View mode.');
    }, true);

    // v34 History document preview: PDF bytes are saved locally using IndexedDB when supported.
    // Old v33 records contain only the PDF filename, not its bytes. Preview explains that limitation.
    const V34_PDF_MAX_BYTES = 75 * 1024;
    const V34_PDF_SIZE_MESSAGE = 'Select a PDF smaller than 75 KB.';
    const v34PendingPdf = {
      Designation: null,
      Qualification: null
    };
    const v34PdfCache = new Map();
    const v34PdfStaged = new Map();
    const v34PdfStagePrevious = new Map();
    const v34PdfStagedDeletes = new Set();
    const v34PdfKey = (type, staffId, historyId) => [type, staffId, historyId].join('|');
    let v34PdfDbPromise = null;
    function v34OpenPdfDb() {
      if (v34PdfDbPromise) return v34PdfDbPromise;
      v34PdfDbPromise = new Promise(resolve => {
        if (!window.indexedDB) {
          resolve(null);
          return;
        }
        try {
          const request = indexedDB.open(storage.documentDatabase, 1);
          request.onupgradeneeded = () => {
            if (!request.result.objectStoreNames.contains('documents')) request.result.createObjectStore('documents');
          };
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => resolve(null);
          request.onblocked = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
      return v34PdfDbPromise;
    }
    async function v34StoredBlob(key) {
      if (v34PdfStagedDeletes.has(key)) return null;
      if (v34PdfStaged.has(key)) return v34PdfStaged.get(key);
      if (v34PdfCache.has(key)) return v34PdfCache.get(key);
      const db = await v34OpenPdfDb();
      if (!db) return null;
      return new Promise(resolve => {
        try {
          const req = db.transaction('documents', 'readonly').objectStore('documents').get(key);
          req.onsuccess = () => {
            const file = req.result;
            if (file instanceof Blob) v34PdfCache.set(key, file);
            resolve(file instanceof Blob ? file : null);
          };
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
    }
    async function v34WritePdf(key, blob) {
      v34PdfCache.set(key, blob);
      const db = await v34OpenPdfDb();
      if (!db) return false;
      return new Promise(resolve => {
        try {
          const tx = db.transaction('documents', 'readwrite');
          tx.objectStore('documents').put(blob, key);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
          tx.onabort = () => resolve(false);
        } catch {
          resolve(false);
        }
      });
    }
    async function v34DeletePdf(key) {
      v34PdfCache.delete(key);
      const db = await v34OpenPdfDb();
      if (!db) return false;
      return new Promise(resolve => {
        try {
          const tx = db.transaction('documents', 'readwrite');
          tx.objectStore('documents').delete(key);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
          tx.onabort = () => resolve(false);
        } catch {
          resolve(false);
        }
      });
    }
    function v34AcceptPdfSize(file, fileInput) {
      if (file.size >= V34_PDF_MAX_BYTES) {
        alert(V34_PDF_SIZE_MESSAGE);
        msg(V34_PDF_SIZE_MESSAGE);
        fileInput.value = '';
        return false;
      }
      return true;
    }
    function v34RememberPick(type, file, sid) {
      const hid = historyEditing === type && v29EditAction === 'modify' ? v29EditId : null;
      v34PendingPdf[type] = {
        file,
        staffId: sid,
        historyId: hid
      };
    }
    function v34ForgetPick(type) {
      if (type) v34PendingPdf[type] = null;else {
        v34PendingPdf.Designation = null;
        v34PendingPdf.Qualification = null;
      }
    }
    function v34HistorySaved(type) {
      const picked = v34PendingPdf[type];
      if (!picked) return;
      const cfg = CONFIG[type],
        hid = selectedHistory[type];
      const row = cfg.list().find(r => r[cfg.idKey] === hid && r.Staff_ID === picked.staffId);
      v34ForgetPick(type);
      if (!row) return;
      const key = v34PdfKey(type, row.Staff_ID, row[cfg.idKey]);
      if (mode !== 'view' && !v34PdfStagePrevious.has(key)) v34PdfStagePrevious.set(key, v34PdfCache.get(key) || null);
      v34PdfCache.set(key, picked.file);
      v34PdfStagedDeletes.delete(key);
      if (mode === 'view') v34WritePdf(key, picked.file).then(ok => {
        if (!ok) msg('History saved. This browser does not allow permanent local PDF storage; the preview will remain available until this page closes.');
      });else v34PdfStaged.set(key, picked.file);
    }
    function v34HistoryDeleted(type, row) {
      const cfg = CONFIG[type],
        key = v34PdfKey(type, row.Staff_ID, row[cfg.idKey]);
      v34PdfStaged.delete(key);
      if (mode === 'view') v34DeletePdf(key);else v34PdfStagedDeletes.add(key);
    }
    function v34DiscardStaged() {
      for (const [key, previous] of v34PdfStagePrevious) {
        if (previous) v34PdfCache.set(key, previous);else v34PdfCache.delete(key);
      }
      v34PdfStaged.clear();
      v34PdfStagePrevious.clear();
      v34PdfStagedDeletes.clear();
      v34ForgetPick();
    }
    function v34CommitStaged() {
      for (const key of v34PdfStagedDeletes) v34DeletePdf(key);
      for (const [key, blob] of v34PdfStaged) v34WritePdf(key, blob).then(ok => {
        if (!ok) msg('Personnel Profile saved. This browser could not store PDF contents permanently; preview remains available until this page closes.');
      });
      v34PdfStaged.clear();
      v34PdfStagePrevious.clear();
      v34PdfStagedDeletes.clear();
      v34ForgetPick();
    }
    let v34PreviewBlobUrl = null,
      v34PreviewRequest = 0,
      v34ActiveBlob = null;
    const v34NewTabUrls = [];
    cleanups.push(() => {
      v34ClosePreview();
      v34NewTabUrls.forEach(url => URL.revokeObjectURL(url));
      v34PdfDbPromise?.then(db => db?.close());
    });
    function v34ClosePreview() {
      const overlay = $h('historyPdfOverlay'),
        iframe = $h('historyPdfFrame');
      overlay.hidden = true;
      iframe.hidden = true;
      iframe.removeAttribute('src');
      v34ActiveBlob = null;
      $h('historyPdfOpenTab').disabled = true;
      v34PreviewRequest++;
      if (v34PreviewBlobUrl) {
        URL.revokeObjectURL(v34PreviewBlobUrl);
        v34PreviewBlobUrl = null;
      }
    }
    async function v34ShowPreview(type) {
      const overlay = $h('historyPdfOverlay'),
        frame = $h('historyPdfFrame'),
        notice = $h('historyPdfMessage');
      const cfg = CONFIG[type],
        id = v29StaffId();
      const name = $h(type === 'Designation' ? 'dhDoc' : 'qhQualifiedDoc').value.trim();
      v34ClosePreview();
      overlay.hidden = false;
      $h('historyPdfHeading').textContent = type + ' History — PDF Preview';
      $h('historyPdfFileName').textContent = name || 'No PDF selected';
      notice.hidden = false;
      frame.hidden = true;
      notice.textContent = 'Loading PDF preview…';
      $h('historyPdfClose').focus();
      const request = ++v34PreviewRequest;
      const editing = historyEditing === type;
      const isNew = editing && v29EditAction === 'new';
      const recordId = isNew ? null : editing && v29EditAction === 'modify' ? v29EditId : chooseHistory(type)?.[cfg.idKey] || null;
      const picked = v34PendingPdf[type];
      let blob = picked && picked.staffId === id && (isNew || picked.historyId === recordId) ? picked.file : null;
      if (!blob && recordId) blob = await v34StoredBlob(v34PdfKey(type, id, recordId));
      if (request !== v34PreviewRequest || overlay.hidden) return;
      if (!name) {
        notice.textContent = 'No PDF document has been loaded for this history entry.';
        return;
      }
      if (!blob) {
        notice.textContent = 'The filename “' + name + '” is recorded, but the PDF contents are not available in this browser. Previous versions saved filenames only. Select Modify and upload the PDF again to enable preview.';
        return;
      }
      v34ActiveBlob = new Blob([blob], {
        type: 'application/pdf'
      });
      $h('historyPdfOpenTab').disabled = false;
      v34PreviewBlobUrl = URL.createObjectURL(v34ActiveBlob);
      frame.src = v34PreviewBlobUrl;
      frame.hidden = false;
      notice.hidden = true;
    }
    $h('dhPdfPreview').addEventListener('click', () => v34ShowPreview('Designation'));
    $h('qhPdfPreview').addEventListener('click', () => v34ShowPreview('Qualification'));
    $h('historyPdfOpenTab').addEventListener('click', () => {
      if (!v34ActiveBlob) return;
      const url = URL.createObjectURL(v34ActiveBlob);
      v34NewTabUrls.push(url);
      const opened = window.open(url, '_blank', 'noopener,noreferrer');
      if (!opened && opened !== null) return; // Some browsers return null for noopener; the tab can still open.
    });
    $h('historyPdfClose').addEventListener('click', v34ClosePreview);
    $h('historyPdfOverlay').addEventListener('click', e => {
      if (e.target === $h('historyPdfOverlay')) v34ClosePreview();
    });
    listen('keydown', e => {
      if (e.key === 'Escape' && !$h('historyPdfOverlay').hidden) {
        e.preventDefault();
        v34ClosePreview();
      }
    });

    // The User selects each qualification dropdown independently.
    // Recompute view and make the changes available to all panels.
    v29RenumberQualifications();
    v29Recalculate();
    updateSuggestions();
    render();
  })();
  (function () {
    const config = {
      grid: {
        panel: 'grid-panel',
        button: 'flipGrid',
        name: 'Grid Data'
      },
      history: {
        panel: 'history-panel',
        button: 'flipHistory',
        name: 'Profile History & Work Assignment Options'
      }
    };
    function setOpen(key, open) {
      const c = config[key],
        panel = root.getElementById(c.panel),
        button = root.getElementById(c.button);
      if (!panel || !button) return;
      if (!open && key === 'history') {
        const editing = [...panel.querySelectorAll('#designationSave,#qualificationSave,#assignmentOptionsSave')].some(b => !b.hidden && !b.closest('[hidden]'));
        if (editing) {
          const m = root.getElementById('msg');
          if (m) m.textContent = 'Save or Cancel the current History or Work Assignment edits before closing this panel.';
          return;
        }
      }
      panel.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
      button.querySelector('.book-tab-status').textContent = open ? '−' : '+';
      button.title = (open ? 'Close ' : 'Open ') + c.name;
      button.setAttribute('aria-label', button.title);
    }
    function open(key) {
      setOpen(key, true);
    }
    for (const [key, c] of Object.entries(config)) {
      root.getElementById(c.button).addEventListener('click', () => setOpen(key, root.getElementById(c.panel).hidden));
      setOpen(key, false);
    }
    // These operations must reveal their page even while both accessory panels are initially closed.
    listen('click', function (e) {
      if (e.target.closest('#profileHistoryButton, #designationNew, #qualificationNew, #historyTabDesignation, #historyTabQualification')) open('history');
      if (e.target.closest('#assignmentOptionsNew, #historyTabAssignment')) open('history');
    }, true);
  })();
  (function () {
    function refreshInactive() {
      const rec = typeof draft !== 'undefined' && draft || (typeof current === 'function' ? current() : null);
      const inactive = rec?.Profile_Status === 'Inactive & Hidden';
      for (const id of ['personnel-panel', 'history-panel']) root.getElementById(id)?.classList.toggle('is-inactive', inactive);
    }
    const previous = render;
    render = function () {
      previous();
      refreshInactive();
    };
    // The personnel selector's legacy handler updates only its fields, not render().
    // Refresh status after that handler; a grid-row click similarly selects before bubbling.
    root.getElementById('staff')?.addEventListener('change', refreshInactive);
    // Reflect a pending Profile Status change in the edit preview; cancel restores it.
    root.getElementById('professional')?.addEventListener('input', event => {
      if (event.target.matches('[data-k="Profile_Status"]')) refreshInactive();
    });
    listen('click', event => {
      if (event.target.closest('#gridTbody tr[data-staff-id]')) refreshInactive();
    });
    refreshInactive();
  })();

  /* No third-party map library, key, or tracking script is loaded into the offline prototype.
     Maps receive coordinates (or address as a fallback) only after the user opens one. */
  (function () {
    const uiLabel = {
      google: 'Google Maps',
      apple: 'Apple Maps'
    };
    function currentGeoRecord() {
      const values = {};
      const fields = ['Latitude', 'Longitude', 'Addr1', 'Addr2', 'City', 'Pin', 'State', 'Country'];
      for (const f of fields) {
        const input = root.querySelector('#personnel-panel #contact [data-k="' + f + '"]');
        if (input) values[f] = input.value;
      }
      return values;
    }
    const norm = v => String(v ?? '').trim();
    const usable = v => {
      const t = norm(v);
      return t && t !== '<None>' ? t : '';
    };
    function mapSearch() {
      const r = currentGeoRecord(),
        lat = usable(r.Latitude),
        lon = usable(r.Longitude);
      if (lat || lon) {
        const latNumber = Number(lat),
          lonNumber = Number(lon);
        if (!lat || !lon || !Number.isFinite(latNumber) || !Number.isFinite(lonNumber) || latNumber < -90 || latNumber > 90 || lonNumber < -180 || lonNumber > 180) {
          alert('Please enter valid Latitude and Longitude values together (latitude -90 to 90; longitude -180 to 180), or clear both boxes to search by address.');
          return null;
        }
        return {
          query: latNumber + ',' + lonNumber,
          coordinates: true
        };
      }
      const address = ['Addr1', 'Addr2', 'City', 'Pin', 'State', 'Country'].map(k => usable(r[k])).filter(Boolean).join(', ');
      if (!address) {
        alert('Enter Latitude and Longitude, or a postal address, before opening Maps.');
        return null;
      }
      return {
        query: address,
        coordinates: false
      };
    }
    listen('change', function (e) {
      if (e.target.id !== 'geoMapProvider') return;
      const name = uiLabel[e.target.value] || 'Google Maps';
      const wrapper = e.target.closest('.geo-map-action');
      if (wrapper) wrapper.dataset.mapProvider = e.target.value;
      e.target.title = 'Map provider: ' + name;
      const button = root.getElementById('geoMapOpen');
      if (button) {
        button.title = 'Open location in ' + name;
        button.setAttribute('aria-label', 'Open location in ' + name);
      }
    });
    listen('click', function (e) {
      if (!e.target.closest('#geoMapOpen')) return;
      const loc = mapSearch();
      if (!loc) return;
      const provider = root.getElementById('geoMapProvider')?.value || 'google';
      const q = encodeURIComponent(loc.query);
      const url = provider === 'apple' ? 'https://maps.apple.com/?q=' + q : 'https://www.google.com/maps/search/?api=1&query=' + q;
      window.open(url, '_blank', 'noopener,noreferrer');
    });
  })();
  return () => {
    events.abort();
    if (!$("cameraOverlay").hidden) closeCamera();
    cleanups.forEach(cleanup => cleanup());
  };
}

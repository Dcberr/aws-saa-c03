const progressRepository = 'https://api.github.com/repos/Dcberr/aws-saa-c03-progress';
const progressFile = progressRepository + '/contents/progress.json';

function emptyProgress() {
  return { active: null, history: [], flags: {}, study: {}, resumeLesson: null };
}

function sameProgress(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function preferProgress(base, local, remote) {
  return sameProgress(base, local) ? remote : local;
}

function mergeProgressMap(base = {}, local = {}, remote = {}, resolve = preferProgress) {
  const merged = {};
  for (const id of new Set([...Object.keys(remote), ...Object.keys(local), ...Object.keys(base)])) {
    const value = resolve(base[id], local[id], remote[id]);
    if (value !== undefined) merged[id] = value;
  }
  return merged;
}

function mergeStudy(base, local, remote) {
  if (!local || !remote) return preferProgress(base, local, remote);
  const sample = ({ picked, checked }) => ({ picked, checked });
  return {
    ...preferProgress(base && sample(base), sample(local), sample(remote)),
    completed: Boolean(local.completed || remote.completed),
    transfer: preferProgress(base?.transfer, local.transfer, remote.transfer)
  };
}

function mergeActive(base, local, remote, history) {
  const submitted = entry => entry && history.some(result => result.id === entry.id);
  local = submitted(local) ? null : local;
  remote = submitted(remote) ? null : remote;
  if (!local || !remote || local.id !== remote.id) {
    if (sameProgress(local, base)) return remote;
    if (sameProgress(remote, base)) return local;
    return !remote || (local && local.started >= remote.started) ? local : remote;
  }

  // Treat an answer and its checked status as one unit, so feedback always describes that choice.
  const forDraft = entry => Object.fromEntries(Object.entries(entry?.answers || {})
    .map(([id, answer]) => [id, { answer, checked: Boolean(entry.checked[id]) }]));
  const replies = mergeProgressMap(forDraft(base?.id === local.id ? base : null), forDraft(local), forDraft(remote));
  return {
    ...local,
    index: preferProgress(base?.id === local.id ? base.index : undefined, local.index, remote.index),
    answers: Object.fromEntries(Object.entries(replies).map(([id, reply]) => [id, reply.answer])),
    checked: Object.fromEntries(Object.entries(replies).filter(([, reply]) => reply.checked).map(([id]) => [id, true]))
  };
}

function mergeProgress(base, local, remote) {
  const history = [...new Map([...local.history, ...remote.history].map(entry => [entry.id, entry])).values()]
    .sort((left, right) => right.finished - left.finished || left.id.localeCompare(right.id));
  return {
    active: mergeActive(base.active, local.active, remote.active, history),
    history,
    flags: mergeProgressMap(base.flags, local.flags, remote.flags),
    study: mergeProgressMap(base.study, local.study, remote.study, mergeStudy),
    resumeLesson: preferProgress(base.resumeLesson, local.resumeLesson, remote.resumeLesson)
  };
}

function validProgress(progress) {
  const record = value => value && typeof value === 'object' && !Array.isArray(value);
  const known = (map, id) => Object.hasOwn(map, id);
  const date = value => Number.isSafeInteger(value) && value > 0 && value <= 8640000000000000;
  const choices = (values, count) => Array.isArray(values) && new Set(values).size === values.length &&
    values.every(index => Number.isInteger(index) && index >= 0 && index < count);
  const checkedMap = (value, ids) => record(value) && Object.entries(value)
    .every(([id, checked]) => ids.includes(id) && checked === true);
  const validAttempt = (value, finished) => record(value) &&
    typeof value.id === 'string' && /^[a-z0-9-]{1,64}$/i.test(value.id) &&
    (value.exam == null || EXAMS.some(exam => exam.number === value.exam)) &&
    (value.topic == null || known(topicById, value.topic)) &&
    ['practice', 'timed'].includes(value.mode) && date(value.started) &&
    (value.mode === 'timed' ? date(value.deadline) : value.deadline == null) &&
    Array.isArray(value.ids) && value.ids.length > 0 && new Set(value.ids).size === value.ids.length &&
    value.ids.every(id => known(questionById, id)) && Number.isInteger(value.index) &&
    value.index >= 0 && value.index < value.ids.length &&
    record(value.answers) && Object.entries(value.answers)
      .every(([id, answer]) => value.ids.includes(id) && choices(answer, questionById[id].options.length)) &&
    checkedMap(value.checked, value.ids) && (finished ? date(value.finished) : value.finished == null);
  if (!record(progress) || !Array.isArray(progress.history) ||
    !progress.history.every(value => validAttempt(value, true)) ||
    (progress.active !== null && !validAttempt(progress.active, false)) ||
    !checkedMap(progress.flags, Object.keys(questionById)) || !record(progress.study) ||
    (progress.resumeLesson !== null && !known(topicById, progress.resumeLesson))) return false;
  return Object.entries(progress.study).every(([id, study]) => {
    if (!known(topicById, id) || !record(study)) return false;
    const question = lessonQuestion(topicById[id]);
    return (study.picked === undefined || choices(study.picked, question.options.length)) &&
      ['checked', 'completed'].every(key => study[key] === undefined || typeof study[key] === 'boolean') &&
      (study.transfer === undefined || (record(study.transfer) &&
        choices([study.transfer.selected], transferExercises[id].options.length) &&
        (study.transfer.checked === undefined || typeof study.transfer.checked === 'boolean')));
  });
}

async function progressRequest(url, token, signal, options = {}) {
  return fetch(url, {
    ...options,
    signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + token,
      'X-GitHub-Api-Version': '2022-11-28',
      ...options.headers
    }
  });
}

function progressError(response, action) {
  if (response.status === 401) return new Error('Token đã hết hạn hoặc không hợp lệ. Hãy kết nối lại.');
  if (response.status === 429 || response.headers.get('X-RateLimit-Remaining') === '0') {
    return new Error('GitHub tạm giới hạn yêu cầu. Trang sẽ thử lại.');
  }
  if (response.status === 403 || response.status === 404) {
    return new Error('Kiểm tra token có quyền Contents: Read and write cho aws-saa-c03-progress.');
  }
  return new Error(`GitHub chưa thể ${action} tiến độ (HTTP ${response.status}).`);
}

async function ensurePrivateProgressRepository(token, signal) {
  const response = await progressRequest(progressRepository, token, signal);
  if (!response.ok) throw progressError(response, 'kiểm tra');
  const repository = await response.json();
  if (repository.private !== true) throw new Error('Kho lưu tiến độ phải ở chế độ riêng tư.');
}

async function readCloudProgress(token, signal) {
  const response = await progressRequest(progressFile, token, signal);
  if (response.status === 404) return { progress: emptyProgress(), sha: null };
  if (!response.ok) throw progressError(response, 'đọc');
  const file = await response.json();
  if (file.type !== 'file' || file.encoding !== 'base64' || typeof file.sha !== 'string') {
    throw new Error('Tệp tiến độ trên GitHub không đọc được.');
  }
  const bytes = Uint8Array.from(atob(file.content), char => char.charCodeAt(0));
  const { version, progress } = JSON.parse(new TextDecoder().decode(bytes));
  if (version !== 1 || !validProgress(progress)) throw new Error('Dữ liệu đồng bộ không đúng định dạng.');
  return { progress, sha: file.sha };
}

async function writeCloudProgress(progress, sha, token, signal) {
  if (!validProgress(progress)) throw new Error('Tiến độ trên thiết bị không đúng định dạng.');
  const bytes = new TextEncoder().encode(JSON.stringify({ version: 1, progress }));
  if (bytes.length > 1000000) throw new Error('Tệp tiến độ đã vượt quá giới hạn đồng bộ.');
  let text = '';
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    text += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }
  const response = await progressRequest(progressFile, token, signal, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'Sync study progress', content: btoa(text), ...(sha ? { sha } : {}) })
  });
  if (response.status === 409 || response.status === 422) return false;
  if (!response.ok) throw progressError(response, 'ghi');
  return true;
}

const syncTokenKey = 'aws-prep-sync-token';
let syncToken = '';
let syncRequest = null;
let syncTimer = 0;
let syncFailure = '';
let lastSync = null;

function paintSyncStatus() {
  const summary = document.querySelector('#sync-summary');
  const status = document.querySelector('#sync-status');
  const waiting = !sameProgress(state, syncBase);
  summary.textContent = syncRequest ? 'Đang đồng bộ' : syncFailure ? 'Cần kiểm tra' :
    syncToken ? (waiting ? 'Chờ đồng bộ' : 'Đã đồng bộ') : 'Trên thiết bị';
  const message = syncFailure || (syncRequest ? 'Đang lấy và lưu tiến độ…' :
    lastSync ? `Lần đồng bộ gần nhất ${dateTime.format(lastSync)}.` : 'Tiến độ hiện được lưu trên thiết bị này.');
  if (status.textContent !== message) status.textContent = message;
  document.querySelector('#sync-form').hidden = Boolean(syncToken);
  document.querySelector('#sync-controls').hidden = !syncToken;
  document.querySelector('#sync-now').disabled = Boolean(syncRequest);
}

function queueProgressSync() {
  if (!syncToken || syncTimer || sameProgress(state, syncBase)) return;
  syncTimer = setTimeout(syncProgress, 2400);
  paintSyncStatus();
}

async function syncProgress() {
  clearTimeout(syncTimer);
  syncTimer = 0;
  if (!syncToken || syncRequest) return;
  const token = syncToken;
  const request = new AbortController();
  syncRequest = request;
  syncFailure = '';
  paintSyncStatus();
  let synced = false;
  try {
    await ensurePrivateProgressRepository(token, request.signal);
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const remote = await readCloudProgress(token, request.signal);
      const snapshot = structuredClone(state);
      const merged = mergeProgress(syncBase, snapshot, remote.progress);
      if ((!remote.sha || !sameProgress(merged, remote.progress)) &&
        !await writeCloudProgress(merged, remote.sha, token, request.signal)) continue;
      if (request.signal.aborted) return;

      // Progress can still change while the network write is in flight.
      const latest = mergeProgress(snapshot, state, merged);
      const changed = !sameProgress(latest, state);
      if (dialog.open && !sameProgress(latest.active, state.active)) dialog.close('cancel');
      syncBase = structuredClone(merged);
      state = latest;
      persistProgress();
      if (changed) renderPage();
      lastSync = new Date();
      synced = true;
      return;
    }
    throw new Error('Tiến độ vừa thay đổi trên thiết bị khác. Trang sẽ thử đồng bộ lại.');
  } catch (error) {
    if (!request.signal.aborted) {
      syncFailure = error instanceof TypeError || error.name === 'TimeoutError'
        ? 'Chưa kết nối được GitHub. Tiến độ đã được giữ trên thiết bị này.'
        : error.message;
    }
  } finally {
    if (syncRequest === request) {
      syncRequest = null;
      paintSyncStatus();
      if (synced) queueProgressSync();
    }
  }
}

function useSyncToken(token) {
  syncRequest?.abort();
  syncRequest = null;
  syncToken = token;
  syncFailure = '';
  lastSync = null;
  try {
    if (token) sessionStorage.setItem(syncTokenKey, token);
    else sessionStorage.removeItem(syncTokenKey);
  } catch {
    // The current page can still sync when session storage is disabled.
  }
  return syncProgress().finally(paintSyncStatus);
}

function rememberLesson() {
  const lesson = currentLesson();
  if (lesson && lesson.id !== state.resumeLesson) {
    state.resumeLesson = lesson.id;
    save();
  }
}

function initializeProgressSync() {
  const dialog = document.querySelector('#sync-dialog');
  const input = document.querySelector('#sync-token');
  document.querySelector('#open-sync').addEventListener('click', () => {
    paintSyncStatus();
    dialog.showModal();
  });
  dialog.addEventListener('close', () => { input.value = ''; });
  document.querySelector('#sync-form').addEventListener('submit', event => {
    event.preventDefault();
    const token = input.value.trim();
    input.value = '';
    if (!/^github_pat_[a-zA-Z0-9_]+$/.test(token)) {
      syncFailure = 'Hãy nhập fine-grained token tạo trên GitHub.';
      paintSyncStatus();
      input.focus();
      return;
    }
    useSyncToken(token);
    document.querySelector('#sync-controls button:last-child').focus();
  });
  document.querySelector('#sync-now').addEventListener('click', syncProgress);
  document.querySelector('#sync-disconnect').addEventListener('click', () => {
    useSyncToken('');
    input.focus();
  });
  window.addEventListener('online', syncProgress);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' || syncTimer) syncProgress();
  });
  setInterval(() => {
    if (document.visibilityState === 'visible') syncProgress();
  }, 45000);
  try {
    syncToken = sessionStorage.getItem(syncTokenKey) || '';
  } catch {
    // Session storage is optional.
  }
  paintSyncStatus();
  syncProgress();
}

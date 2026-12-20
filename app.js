const main = document.querySelector('#main');
const dialog = document.querySelector('#confirmation');
const storageKey = 'aws-prep-saa-c03-v1';
const examMinutes = 130;
const questionById = Object.fromEntries(EXAMS.flatMap(exam => exam.questions).map(q => [q.id, q]));
const domainNames = {
  'Design Secure Architectures': 'Thiết kế kiến trúc bảo mật',
  'Design Resilient Architectures': 'Thiết kế kiến trúc có khả năng phục hồi',
  'Design High-Performing Architectures': 'Thiết kế kiến trúc hiệu năng cao',
  'Design Cost-Optimized Architectures': 'Thiết kế kiến trúc tối ưu chi phí'
};
const number = new Intl.NumberFormat('vi-VN');
const dateTime = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' });
let state = emptyProgress();
let syncBase = emptyProgress();
let reviewFilter = 'all';
let topicSearch = '';
let resultIndex = 0;
let pendingConfirmation;

try {
  const saved = localStorage.getItem(storageKey);
  if (saved) {
    const { cloudBase, ...progress } = JSON.parse(saved);
    syncBase = cloudBase || syncBase;
    state = { ...state, ...progress };
  }
} catch {
  document.querySelector('#storage-warning').hidden = false;
}

function persistProgress() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ ...state, cloudBase: syncBase }));
  } catch {
    document.querySelector('#storage-warning').hidden = false;
  }
}

function save() {
  persistProgress();
  queueProgressSync();
}

function currentRoute() {
  return location.hash.slice(1).split('/');
}

function go(route) {
  if (location.hash === '#' + route) renderPage();
  else location.hash = route;
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function button(label, action, style = 'secondary', attrs = '') {
  return `<button type="button" class="button ${style}" data-action="${action}" ${attrs}>${label}</button>`;
}

function heading(title, subtitle) {
  return `<header class="page-heading"><h1>${title}</h1><p>${subtitle}</p></header>`;
}

function attemptTitle(attempt) {
  const topic = topicById[attempt.topic];
  if (topic) return `Chủ đề · ${escapeHtml(topic.name)}`;
  return attempt.exam ? `Đề thi thử ${attempt.exam}` : 'Bài ôn tập';
}

function modeName(attempt) {
  return attempt.mode === 'timed' ? 'Thi thử' : 'Luyện tập';
}

function selection(attempt, id) {
  return attempt.answers[id] || [];
}

function isCorrect(attempt, id) {
  const answer = selection(attempt, id);
  const correct = questionById[id].correct;
  return answer.length === correct.length && correct.every(value => answer.includes(value));
}

function score(attempt) {
  return attempt.ids.filter(id => isCorrect(attempt, id)).length;
}

function answeredCount(attempt) {
  return attempt.ids.filter(id => selection(attempt, id).length).length;
}

function percent(attempt) {
  return Math.round(100 * score(attempt) / attempt.ids.length);
}

function newAttempt(ids, mode, { exam = null, topic = null } = {}) {
  const start = () => {
    const now = Date.now();
    state.active = {
      id: crypto.randomUUID(), exam, topic, mode, ids, index: 0, answers: {}, checked: {},
      started: now, deadline: mode === 'timed' ? now + examMinutes * 60000 : null
    };
    save();
    go('quiz');
  };
  if (!state.active) start();
  else {
    const title = topicById[state.active.topic]?.name || attemptTitle(state.active);
    confirmAction('Bắt đầu bài mới?', `Tiến độ của bài đang làm (${title}) sẽ bị thay thế.`, 'Bắt đầu bài mới', start);
  }
}

function confirmAction(title, description, label, callback) {
  document.querySelector('#dialog-title').textContent = title;
  document.querySelector('#dialog-body').textContent = description;
  document.querySelector('#dialog-confirm').textContent = label;
  pendingConfirmation = callback;
  dialog.showModal();
}

dialog.addEventListener('close', () => {
  const callback = pendingConfirmation;
  pendingConfirmation = undefined;
  if (dialog.returnValue === 'confirm') callback?.();
  dialog.returnValue = '';
});

function finishAttempt(expired = false) {
  if (!state.active) return;
  const result = { ...state.active, finished: Date.now(), expired };
  state.history.unshift(result);
  state.active = null;
  save();
  go('result/' + result.id);
}

function dashboard() {
  const total = Object.keys(questionById).length;
  const completed = new Set(state.history.map(entry => entry.exam).filter(Boolean)).size;
  const best = Math.max(0, ...state.history.filter(entry => entry.exam).map(percent));
  const cards = EXAMS.map(exam => {
    const attempt = state.history.find(entry => entry.exam === exam.number);
    return `<article class="card">
      <div class="card-top"><span class="card-token" aria-hidden="true">${String(exam.number).padStart(2, '0')}</span>
      <span class="card-meta">${attempt ? `Gần nhất ${percent(attempt)}%` : 'Chưa hoàn thành'}</span></div>
      <h3>Đề thi thử ${exam.number}</h3>
      <p class="card-meta">${exam.questions.length} câu · ${examMinutes} phút khi thi thử</p>
      <div class="card-actions">
        ${button('Luyện tập', 'start', 'secondary', `data-exam="${exam.number}" data-mode="practice" aria-label="Luyện tập đề ${exam.number}"`)}
        ${button('Thi thử', 'start', 'primary', `data-exam="${exam.number}" data-mode="timed" aria-label="Thi thử đề ${exam.number}"`)}
      </div></article>`;
  }).join('');
  const active = state.active;
  const recentLesson = topicById[state.resumeLesson];
  return `<section class="hero">
    <div class="hero-art" aria-hidden="true"></div>
    <div class="exam-code">AWS CERTIFIED · SAA-C03</div>
    <h1>Luyện thi AWS Solutions Architect</h1>
    <p>${active ? `${attemptTitle(active)} đang làm · ${answeredCount(active)}/${active.ids.length} câu đã chọn đáp án` : 'Xem lời giải từng câu khi luyện tập hoặc làm đề có giới hạn thời gian.'}</p>
    <div class="card-actions">
      ${active ? '<a href="#quiz" class="button accent">Tiếp tục bài đang làm →</a>' : '<a href="#exam-list" class="button accent" data-action="find-exams">Chọn đề luyện thi ↓</a>'}
      ${recentLesson ? `<a href="#lesson/${recentLesson.id}" class="button secondary">Học tiếp ${escapeHtml(recentLesson.name)} →</a>` : ''}
      <a href="#topics" class="button secondary">Học và luyện theo chủ đề →</a>
    </div>
  </section>
  <section class="stats" aria-label="Tiến độ luyện thi">
    <div class="stat"><strong>${number.format(total)}</strong><span>Câu hỏi có lời giải</span></div>
    <div class="stat"><strong>${completed}/${EXAMS.length}</strong><span>Đề đã hoàn thành</span></div>
    <div class="stat"><strong>${completed ? best + '%' : '—'}</strong><span>Điểm cao nhất</span></div>
  </section>
  <section id="exam-list" aria-labelledby="exam-heading">
    <div class="section-title"><h2 id="exam-heading" tabindex="-1">Bộ đề luyện thi</h2><span>${EXAMS.length} đề</span></div>
    <div class="card-grid">${cards}</div>
  </section>`;
}

function normalizeTopicSearch(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').trim();
}

function filteredTopics() {
  const keywords = normalizeTopicSearch(topicSearch).split(/\s+/);
  return topics.filter(topic => keywords.every(keyword => normalizeTopicSearch(topic.searchTerms).includes(keyword)));
}

function updateTopicList() {
  const matches = filteredTopics();
  document.querySelector('#topic-count').textContent = `${matches.length} chủ đề`;
  document.querySelector('#topic-list').innerHTML = matches.length ? matches.map(topic =>
    `<article class="card topic-card">
      <div><h2>${escapeHtml(topic.name)}</h2>
      <p class="card-meta">${topic.ids.length} câu hỏi${state.study[topic.id]?.completed ? ' · Đã làm câu mẫu' : ''}</p></div>
      <div class="card-actions">
        <a href="#lesson/${topic.id}" class="button primary" aria-label="Học ${escapeHtml(topic.name)}">Học</a>
        ${button('Luyện tập', 'start-topic', 'secondary', `data-topic="${topic.id}" aria-label="Luyện tập ${escapeHtml(topic.name)}"`)}
      </div>
    </article>`).join('') : '<p class="panel empty">Không tìm thấy chủ đề phù hợp.</p>';
}

function topicsPage() {
  return heading('Học và luyện theo chủ đề', 'Học qua tình huống, thử một câu có gợi ý, rồi luyện các câu liên quan từ sáu đề.') +
    `<div class="topic-toolbar">
      <label for="topic-search">Tìm chủ đề</label>
      <input id="topic-search" class="filter" type="search" placeholder="Ví dụ: IAM, SQS, S3" value="${escapeHtml(topicSearch)}">
      <span class="muted" id="topic-count" role="status"></span>
    </div>
    <div id="topic-list" class="card-grid"></div>`;
}

function lessonQuestion(topic) {
  const [id] = lessons[topic.id];
  return questionById[id] || workflowExample;
}

function transferQuiz(topic, progress = {}) {
  const exercise = transferExercises[topic.id];
  const { selected, checked } = progress;
  const correct = exercise.options[selected]?.correct;
  const options = exercise.options.map((option, index) => {
    const chosen = index === selected;
    const letter = String.fromCharCode(65 + index);
    const status = checked ? (option.correct ? 'correct' : 'incorrect') : '';
    return `<label class="choice ${status}">
      <input type="radio" id="transfer-option-${index}" name="transfer-option" value="${index}" ${chosen ? 'checked' : ''} ${checked ? 'disabled' : ''}>
      <span class="choice-letter" aria-hidden="true">${letter}</span>
      <span class="content">${escapeHtml(option.text)}${checked ? `
        <strong class="choice-result">${option.correct ? 'Đúng' : 'Sai'}${chosen ? ' · Bạn đã chọn' : ''}</strong>
        <span class="transfer-reason">${escapeHtml(option.explanation)}</span>` : ''}</span>
    </label>`;
  }).join('');
  return `<section class="panel question lesson-transfer" aria-labelledby="transfer-title">
    <h2 id="transfer-title">Thử đổi giả thiết</h2>
    <p>${escapeHtml(exercise.prompt)}</p>
    ${checked ? `<p class="transfer-result" id="transfer-result" tabindex="-1">${correct ? 'Trả lời đúng · 1/1' : 'Trả lời chưa đúng · 0/1'}</p>` : ''}
    <fieldset class="choice-set">
      <legend>Chọn 1 đáp án</legend>
      <div class="choices">${options}</div>
    </fieldset>
    <div class="actions">
      ${checked ? button('Thử lại câu này', 'transfer-retry') : button('Chấm đáp án', 'transfer-check', 'primary', selected == null ? 'disabled' : '')}
      ${button(`Luyện tiếp ${topic.ids.length} câu →`, 'start-topic', checked ? 'primary' : 'secondary', `data-topic="${topic.id}"`)}
    </div>
  </section>`;
}

function lessonPage(topic) {
  const [, scenario, clue, decision, comparison] = lessons[topic.id];
  const question = lessonQuestion(topic);
  const progress = state.study[topic.id] || {};
  const picked = progress.picked || [];
  const revealed = Boolean(progress.checked);
  const correct = picked.length === question.correct.length && question.correct.every(index => picked.includes(index));
  const [exam, item] = question.id.split('-');
  const source = question === workflowExample ? 'Bài tập tình huống bổ sung' : `Đề ${exam} · Câu ${item}`;
  return `<div class="lesson">
    <div class="toolbar"><a href="#topics">← Chủ đề</a></div>
    ${heading(escapeHtml(topic.name), escapeHtml(scenario))}
    <div class="lesson-notes">
      <section class="panel lesson-note"><h2>Cách chọn giải pháp</h2><p>${escapeHtml(decision)}</p></section>
      <section class="panel lesson-note"><h2>Khi đề đổi điều kiện</h2><p>${escapeHtml(comparison)}</p></section>
    </div>
    <section class="panel question lesson-example" aria-labelledby="example-title">
      <div class="question-meta"><h2 id="example-title">Thử áp dụng</h2><p class="card-meta">${source}</p></div>
      <div class="content" lang="${question.lang || 'en'}">${question.prompt}</div>
      <details class="lesson-hint"><summary>Gợi ý đọc đề</summary><p>${escapeHtml(clue)}</p></details>
      <fieldset class="choice-set">
        <legend>Chọn ${question.correct.length} đáp án</legend>
        <div class="choices">${choiceMarkup(question, picked, revealed)}</div>
      </fieldset>
      ${revealed ? `<details class="feedback" open>
        <summary>${correct ? 'Trả lời đúng' : 'Trả lời chưa đúng'} · Lời giải</summary>
        <div class="content" lang="${question.lang || 'en'}">${question.explanation}</div>
      </details>` : ''}
      <div class="actions">
        ${revealed ? button('Thử lại câu mẫu', 'lesson-retry')
          : button('Kiểm tra đáp án', 'lesson-check', 'primary', picked.length === question.correct.length ? '' : 'disabled')}
        ${revealed ? '' : button(`Luyện tiếp ${topic.ids.length} câu →`, 'start-topic', 'secondary', `data-topic="${topic.id}"`)}
      </div>
    </section>
    ${revealed ? transferQuiz(topic, progress.transfer) : ''}
  </div>`;
}

function latestMisses() {
  const visited = new Set();
  const misses = [];
  for (const result of state.history) {
    for (const id of result.ids) {
      if (visited.has(id)) continue;
      visited.add(id);
      if (!isCorrect(result, id)) misses.push(id);
    }
  }
  return misses;
}

function reviewPage() {
  const missed = latestMisses();
  const flagged = Object.keys(state.flags);
  const cards = [
    ['Câu sai hoặc bỏ trống', missed, 'Dựa trên lần nộp gần nhất của mỗi câu.', 'misses'],
    ['Câu đã đánh dấu', flagged, 'Các câu bạn đã đánh dấu để quay lại sau.', 'flags']
  ].map(([title, ids, description, kind]) => `<article class="card">
    <span class="card-token">${ids.length}</span><h2>${title}</h2><p class="muted">${description}</p>
    <div class="card-actions">${button('Bắt đầu ôn', 'retry', 'primary', `data-kind="${kind}" ${ids.length ? '' : 'disabled'}`)}</div></article>`);
  return heading('Ôn lại', 'Tập trung vào những câu bạn muốn luyện thêm.') + `<div class="card-grid">${cards.join('')}</div>`;
}

function historyPage() {
  const entries = state.history.map(result => `<article class="panel history-row">
    <div><h3>${attemptTitle(result)}</h3><p class="muted">${modeName(result)} · ${dateTime.format(result.finished)}${result.expired ? ' · Hết giờ' : ''}</p></div>
    <div class="card-actions"><strong>${score(result)}/${result.ids.length} · ${percent(result)}%</strong>
    <a href="#result/${result.id}" class="button secondary">Xem kết quả</a></div></article>`);
  return heading('Lịch sử làm bài', 'Xem điểm và lời giải của các bài đã nộp.') +
    (entries.length ? `<div class="history-list">${entries.join('')}</div>` : '<div class="panel empty"><p class="muted">Bạn chưa nộp bài nào.</p><a href="#home">Chọn đề luyện thi</a></div>');
}

function visibleIds(attempt, result) {
  if (!result || reviewFilter === 'all') return attempt.ids;
  if (reviewFilter === 'flags') return attempt.ids.filter(id => state.flags[id]);
  return attempt.ids.filter(id => !isCorrect(attempt, id));
}

function getCurrent(attempt, result) {
  const ids = visibleIds(attempt, result);
  return ids[result ? resultIndex : attempt.index];
}

function choiceMarkup(question, picked, revealed) {
  const multi = question.correct.length > 1;
  return question.options.map((option, index) => {
    const chosen = picked.includes(index);
    const right = question.correct.includes(index);
    const status = revealed && right ? 'correct' : revealed && chosen ? 'incorrect' : chosen ? 'selected' : '';
    const feedback = revealed && right ? (chosen ? 'Đã chọn · Đáp án đúng' : 'Đáp án đúng') : revealed && chosen ? 'Đã chọn · Sai' : '';
    return `<label class="choice ${status}" for="option-${index}">
      <input type="${multi ? 'checkbox' : 'radio'}" id="option-${index}" name="option" value="${index}" ${chosen ? 'checked' : ''} ${revealed ? 'disabled' : ''}>
      <span class="choice-letter" aria-hidden="true">${String.fromCharCode(65 + index)}</span>
      <div class="content" lang="${question.lang || 'en'}">${option}${feedback ? `<span class="choice-result" lang="vi">${feedback}</span>` : ''}</div>
    </label>`;
  }).join('');
}

function selectQuestion(attempt, result, index) {
  const ids = visibleIds(attempt, result);
  if (index < 0 || index >= ids.length) return;
  if (result) resultIndex = index;
  else {
    attempt.index = index;
    save();
  }
  renderPage();
  document.querySelector('#question-title')?.focus();
  document.querySelector('#question-title')?.scrollIntoView({ block: 'nearest' });
}

function navigator(attempt, result, questionId) {
  const answered = answeredCount(attempt);
  const ids = visibleIds(attempt, result);
  const jumps = ids.map((id, index) => {
    const original = attempt.ids.indexOf(id) + 1;
    const total = selection(attempt, id).length;
    const checked = result || attempt.checked[id];
    const status = checked ? (isCorrect(attempt, id) ? 'right' : 'wrong') : total ? 'answered' : '';
    const statusLabel = checked ? (isCorrect(attempt, id) ? 'đúng' : total ? 'sai' : 'bỏ trống') : total ? 'đã chọn đáp án' : 'chưa trả lời';
    const marked = state.flags[id];
    return `<button type="button" class="jump ${status} ${id === questionId ? 'current' : ''} ${marked ? 'marked' : ''}" data-action="jump" data-index="${index}" ${id === questionId ? 'aria-current="step"' : ''} aria-label="Câu ${original}, ${statusLabel}${marked ? ', đã đánh dấu' : ''}">${original}</button>`;
  }).join('');
  return `<aside class="panel navigator" aria-label="Danh sách câu hỏi">
    <h2>Danh sách câu hỏi</h2>
    <div class="progress-track" role="progressbar" aria-label="Số câu đã chọn đáp án" aria-valuenow="${answered}" aria-valuemax="${attempt.ids.length}"><span style="width:${100 * answered / attempt.ids.length}%"></span></div>
    <p class="keys" id="answer-count">${answered}/${attempt.ids.length} câu đã chọn đáp án</p>
    <div class="grid">${jumps}</div>
    <div class="legend"><b class="done">■ Đã chọn</b>${result || attempt.mode === 'practice' ? '<b class="right">■ Đúng</b><b class="wrong">■ Sai / trống</b>' : ''}<b class="marked">• Đánh dấu</b></div>
    <p class="keys">← → Chuyển câu${result ? '' : ' · 1–6 Chọn đáp án'}</p>
  </aside>`;
}

function questionPanel(attempt, result) {
  const ids = visibleIds(attempt, result);
  const index = result ? resultIndex : attempt.index;
  const id = ids[index];
  if (!id) return '<div class="panel empty">Không có câu hỏi phù hợp với bộ lọc này.</div>';
  const question = questionById[id];
  const revealed = Boolean(result || attempt.checked[id]);
  const right = isCorrect(attempt, id);
  const selected = selection(attempt, id).length;
  const status = selected === 0 ? 'Bỏ trống' : right ? 'Trả lời đúng' : 'Trả lời sai';
  const domain = escapeHtml(domainNames[question.domain] || question.domain);
  const flag = state.flags[id];
  const flagButton = button(flag ? '★ Đã đánh dấu' : '☆ Đánh dấu', 'flag', flag ? 'secondary flagged' : 'secondary', `aria-pressed="${Boolean(flag)}"`);
  const checkButton = !result && attempt.mode === 'practice' && !revealed
    ? button('Kiểm tra đáp án', 'check', 'primary', selected === question.correct.length ? '' : 'disabled') : '';
  return `<div class="quiz-layout">
    <section class="panel question" aria-labelledby="question-title">
      <div class="question-meta">
        <div><h2 tabindex="-1" id="question-title">Câu ${attempt.ids.indexOf(id) + 1} / ${attempt.ids.length}</h2>
        ${revealed && domain ? `<p class="mode">${domain}</p>` : ''}</div>
        ${flagButton}
      </div>
      <div class="content" lang="en">${question.prompt}</div>
      <fieldset class="choice-set">
        <legend>Chọn ${question.correct.length} đáp án</legend>
        <div class="choices">${choiceMarkup(question, selection(attempt, id), revealed)}</div>
      </fieldset>
      ${revealed ? `<details class="feedback" open><summary>${status} · Lời giải</summary><div class="content" lang="en">${question.explanation}</div></details>` : ''}
      <div class="actions">
        <div class="question-nav">
          ${button('← Câu trước', 'prev', 'secondary', index ? '' : 'disabled')}
          ${button('Câu sau →', 'next', 'secondary', index < ids.length - 1 ? '' : 'disabled')}
        </div>
        ${checkButton}
      </div>
    </section>
    ${navigator(attempt, result, id)}
  </div>`;
}

function resultSummary(attempt) {
  const domains = {};
  for (const id of attempt.ids) {
    const domain = questionById[id].domain;
    const counts = domains[domain] ??= { right: 0, total: 0 };
    counts.total += 1;
    counts.right += Number(isCorrect(attempt, id));
  }
  const breakdown = Object.entries(domains).map(([domain, counts]) =>
    `<div><span>${escapeHtml(domainNames[domain] || domain || 'Chưa phân loại')}</span><strong>${counts.right}/${counts.total}</strong></div>`).join('');
  const wrong = attempt.ids.length - score(attempt);
  return `<div class="results">
    <section class="panel summary">
      <div class="result-top"><div><div class="score">${percent(attempt)}%</div>
      <p class="muted">${score(attempt)}/${attempt.ids.length} câu đúng · ${attempt.ids.length - answeredCount(attempt)} câu bỏ trống</p></div>
      ${button('Làm lại câu sai / trống', 'retry', 'primary', `data-kind="result" ${wrong ? '' : 'disabled'}`)}</div>
    </section>
    <details class="panel summary"><summary>Điểm theo lĩnh vực</summary><div class="domain-list">${breakdown}</div></details>
  </div>`;
}

function renderQuiz(attempt, result = false) {
  const timer = !result && attempt.deadline ? '<span class="timer" id="timer" role="timer" aria-label="Thời gian còn lại"></span>' : '';
  const tools = result
    ? `<label>Xem <select id="result-filter" class="filter">
      <option value="all" ${reviewFilter === 'all' ? 'selected' : ''}>Tất cả câu hỏi</option>
      <option value="incorrect" ${reviewFilter === 'incorrect' ? 'selected' : ''}>Câu sai / bỏ trống</option>
      <option value="flags" ${reviewFilter === 'flags' ? 'selected' : ''}>Đã đánh dấu</option>
    </select></label>`
    : timer + button('Nộp bài', 'submit', 'primary');
  return `<div class="toolbar">
    <a href="#${result ? 'history' : attempt.topic ? 'topics' : 'home'}">← ${result ? 'Lịch sử' : attempt.topic ? 'Chủ đề' : 'Bộ đề'}</a><div>${tools}</div>
  </div>
  <header class="quiz-heading"><h1>${result ? 'Kết quả · ' : ''}${attemptTitle(attempt)}</h1>
    <p class="mode">${modeName(attempt)}${attempt.expired ? ' · Tự động nộp khi hết giờ' : ''}</p></header>
  ${result ? resultSummary(attempt) : ''}${questionPanel(attempt, result)}`;
}

function renderPage() {
  const [route, id] = currentRoute();
  const attempt = route === 'result' ? state.history.find(item => item.id === id) : state.active;
  const quiz = (route === 'quiz' || route === 'result') && attempt;
  const lesson = route === 'lesson' ? topicById[id] : null;
  if (route === 'lesson' && !lesson) {
    go('topics');
    return;
  }
  if (!quiz && (route === 'quiz' || route === 'result')) {
    go(route === 'result' ? 'history' : 'home');
    return;
  }
  for (const link of document.querySelectorAll('[data-nav]')) {
    const nav = route === 'result' ? 'history' : lesson || (route === 'quiz' && attempt.topic) ? 'topics' : route === 'quiz' || !route ? 'home' : route;
    if (link.dataset.nav === nav) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  main.innerHTML = lesson ? lessonPage(lesson) : quiz ? renderQuiz(attempt, route === 'result')
    : route === 'topics' ? topicsPage() : route === 'history' ? historyPage() : route === 'review' ? reviewPage() : dashboard();
  if (route === 'topics') updateTopicList();
  updateClock();
}

function updateClock() {
  const active = state.active;
  if (!active?.deadline) return;
  const remaining = Math.ceil((active.deadline - Date.now()) / 1000);
  if (remaining <= 0) {
    if (dialog.open) dialog.close('cancel');
    finishAttempt(true);
    return;
  }
  const timer = document.querySelector('#timer');
  if (!timer) return;
  const hours = Math.floor(remaining / 3600);
  const minutes = String(Math.floor(remaining / 60) % 60).padStart(2, '0');
  const seconds = String(remaining % 60).padStart(2, '0');
  timer.textContent = hours ? `${hours}:${minutes}:${seconds}` : `${minutes}:${seconds}`;
  timer.classList.toggle('urgent', remaining < 300);
}

function currentAttempt() {
  const [route, id] = currentRoute();
  if (route === 'result') return state.history.find(item => item.id === id);
  if (route === 'quiz') return state.active;
}

function currentLesson() {
  const [route, id] = currentRoute();
  return route === 'lesson' ? topicById[id] : null;
}

function retry(kind, attempt) {
  const ids = kind === 'result' ? attempt.ids.filter(id => !isCorrect(attempt, id))
    : kind === 'flags' ? Object.keys(state.flags) : latestMisses();
  if (ids.length) newAttempt(ids, 'practice', { topic: kind === 'result' ? attempt.topic : null });
}

main.addEventListener('click', event => {
  const control = event.target.closest('[data-action]');
  if (!control) return;
  event.preventDefault();
  const { action, exam, mode, kind, index } = control.dataset;
  if (action === 'find-exams') {
    document.querySelector('#exam-heading').focus();
    return;
  }
  if (action === 'start') {
    const selected = EXAMS.find(entry => entry.number === Number(exam));
    newAttempt(selected.questions.map(q => q.id), mode, { exam: selected.number });
    return;
  }
  if (action === 'start-topic') {
    const topic = topicById[control.dataset.topic];
    newAttempt(topic.ids, 'practice', { topic: topic.id });
    return;
  }
  const lesson = currentLesson();
  if (lesson && (action === 'transfer-check' || action === 'transfer-retry')) {
    const progress = state.study[lesson.id];
    if (!progress?.checked || !transferExercises[lesson.id].options[progress.transfer?.selected]) return;
    if (action === 'transfer-retry') delete progress.transfer;
    else progress.transfer.checked = true;
    save();
    renderPage();
    document.querySelector(action === 'transfer-retry' ? '#transfer-option-0' : '#transfer-result')?.focus();
    return;
  }
  if (lesson && (action === 'lesson-check' || action === 'lesson-retry')) {
    const progress = state.study[lesson.id] ??= {};
    if (action === 'lesson-retry') {
      progress.picked = [];
      progress.checked = false;
    } else if (progress.picked?.length === lessonQuestion(lesson).correct.length) {
      progress.checked = true;
      progress.completed = true;
    }
    save();
    renderPage();
    document.querySelector(action === 'lesson-retry' ? '#option-0' : '.feedback summary')?.focus();
    return;
  }
  const attempt = currentAttempt();
  if (action === 'retry') {
    retry(kind, attempt);
    return;
  }
  if (!attempt) return;
  const result = Boolean(attempt.finished);
  const questionId = getCurrent(attempt, result);
  const position = result ? resultIndex : attempt.index;
  if (action === 'jump') selectQuestion(attempt, result, Number(index));
  if (action === 'prev' || action === 'next') selectQuestion(attempt, result, position + (action === 'prev' ? -1 : 1));
  if (action === 'flag') {
    if (state.flags[questionId]) delete state.flags[questionId];
    else state.flags[questionId] = true;
    resultIndex = Math.min(resultIndex, Math.max(0, visibleIds(attempt, result).length - 1));
    save();
    renderPage();
    (document.querySelector('[data-action="flag"]') || document.querySelector('#result-filter'))?.focus();
  }
  if (action === 'check' && selection(attempt, questionId).length === questionById[questionId].correct.length) {
    attempt.checked[questionId] = true;
    save();
    renderPage();
    document.querySelector('.feedback summary')?.focus();
  }
  if (action === 'submit') {
    const missing = attempt.ids.length - answeredCount(attempt);
    confirmAction('Nộp bài?', missing ? `Bạn còn ${missing} câu chưa chọn đáp án.` : 'Bạn đã chọn đáp án cho tất cả các câu.', 'Nộp bài', () => finishAttempt());
  }
});

main.addEventListener('input', event => {
  if (event.target.id !== 'topic-search') return;
  topicSearch = event.target.value;
  updateTopicList();
});

main.addEventListener('change', event => {
  const attempt = currentAttempt();
  if (event.target.id === 'result-filter') {
    reviewFilter = event.target.value;
    resultIndex = 0;
    renderPage();
    document.querySelector('#result-filter').focus();
    return;
  }
  const lesson = currentLesson();
  if (lesson && event.target.name === 'transfer-option') {
    const progress = state.study[lesson.id];
    if (!progress?.checked || progress.transfer?.checked) return;
    progress.transfer = { selected: Number(event.target.value) };
    save();
    main.querySelector('[data-action="transfer-check"]').disabled = false;
    return;
  }
  if (lesson && event.target.name === 'option') {
    const progress = state.study[lesson.id] ??= {};
    if (progress.checked) return;
    progress.picked = [...main.querySelectorAll('input[name="option"]:checked')].map(input => Number(input.value));
    save();
    main.querySelectorAll('.choice').forEach(label => label.classList.toggle('selected', label.querySelector('input').checked));
    main.querySelector('[data-action="lesson-check"]').disabled = progress.picked.length !== lessonQuestion(lesson).correct.length;
    return;
  }
  if (!attempt || attempt.finished || event.target.name !== 'option') return;
  const id = getCurrent(attempt, false);
  const picked = [...main.querySelectorAll('input[name="option"]:checked')].map(input => Number(input.value));
  attempt.answers[id] = picked;
  save();
  main.querySelectorAll('.choice').forEach(label => label.classList.toggle('selected', label.querySelector('input').checked));
  const navigation = main.querySelector('.navigator');
  if (navigation) navigation.outerHTML = navigator(attempt, false, id);
  const check = main.querySelector('[data-action="check"]');
  if (check) check.disabled = picked.length !== questionById[id].correct.length;
});

window.addEventListener('hashchange', () => {
  reviewFilter = 'all';
  resultIndex = 0;
  rememberLesson();
  renderPage();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
});

document.addEventListener('keydown', event => {
  if (dialog.open || event.altKey || event.ctrlKey || event.metaKey ||
    event.target.closest('input,button,select,a,summary,[contenteditable]')) return;
  const attempt = currentAttempt();
  if (!attempt) return;
  const result = Boolean(attempt.finished);
  const position = result ? resultIndex : attempt.index;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    selectQuestion(attempt, result, position + (event.key === 'ArrowLeft' ? -1 : 1));
  }
  if (!result && /^[1-6]$/.test(event.key)) {
    const option = document.querySelector('#option-' + (Number(event.key) - 1));
    if (option && !option.disabled) {
      event.preventDefault();
      option.click();
    }
  }
});

setInterval(updateClock, 250);
document.addEventListener('visibilitychange', updateClock);
rememberLesson();
renderPage();
initializeProgressSync();

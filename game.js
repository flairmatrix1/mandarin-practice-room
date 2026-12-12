'use strict';

const MODES = [
  {id:'trios', name:'Найди трио', prompt:'Соедини иероглифы, пиньинь и перевод.'},
  {id:'tones', name:'Пиньинь и тоны', prompt:'Набери пиньинь, затем вспомни тон каждого слога.'},
  {id:'order', name:'Собери предложение', prompt:'Расставь слова о времени, месте и действии.'},
  {id:'order-2', name:'Собери предложение 2', prompt:'Причина, время, маршруты и вопросы.'},
  {id:'order-3', name:'Собери предложение 3', prompt:'Вопросы, 也、还、一起, место и длительность действия.'},
  {id:'reading', name:'Прочитай и ответь', prompt:'Выбери, о чём текст, и ответь на вопрос по нему.'},
  {id:'listening', name:'Узнай на слух', prompt:'Послушай китайскую речь и выбери иероглифы.'}
];
const app = document.getElementById('app');
const announcement = document.getElementById('announcement');
const STORAGE_KEY = 'mandarin-practice-v1';
const ORDER_ROUND_SIZE = 6;
const ORDER_REVIEW_LIMIT = 2;
const PRIORITY = ['早上','现在','几点','今天','昨天','明天','听不懂','听得懂吗？'];
const TRIO_REVIEW_DELAYS = [3, 6, 10, 15];
const TRIO_COLUMNS = [['hanzi','Иероглифы'], ['pinyin','Пиньинь'], ['russian','Перевод']];
const TRIO_PRIORITY = (
  '我 你 和 朋友 见面 要 还是 没有 天气 很 热 冷 写汉字 汉语 说中文 女生 男生 女人 男人 喜欢 上班 下班 ' +
  '下次 生活 回家 睡觉 岁 年 楼 坐出租车 多少 学习 两小时 平时 课 做作业 做饭 起床 喝茶 吃早饭 吃晚饭 吃午饭 ' +
  '去超市 学生在学校学习 早上 晚上 上午 中午 中国很好玩 好玩 叫 不 小 大 看书 听音乐 来我家 去 ' +
  '他 她 它 我们 你们 他们 她们 它们 您 我和朋友见面 我五岁'
).split(' ');
const TONE_LABELS = ['лёгкий тон', '1-й тон', '2-й тон', '3-й тон', '4-й тон'];
const TONE_SIGNS = ['·', '―', '↗', '↘↗', '↘'];
const TOPICS = {
  lesson:{label:'Слова уроков'},
  numbers:{label:'Числа, время, цены и месяцы',
    tip:'块 (kuài) – юань в разговоре. 五块五 – 5 юаней 50 фэней. Для названия месяца добавь 月 (yuè) к его номеру. 二月 – февраль.'}
};
const NUMBER_GROUPS = [
  {pool:NUMBERS, targets:2},
  {pool:TIMES, targets:2},
  {pool:PRICES, targets:2},
  {pool:MONTHS, targets:1},
  {pool:TIME_WORDS.concat(PRICE_WORDS,MONTH_WORDS), targets:1, toneTargets:2}
];

function readProgress() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

const progress = readProgress();
let state = {mode:'home'};
let activeUtterance;
let mandarinVoices = [];

function saveProgress() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); } catch {}
}

function shuffled(values) {
  const copy = values.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pick(values) {
  return values[Math.floor(Math.random() * values.length)];
}

function esc(value) {
  return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}

function hz(value, style = '') {
  return '<span class="hz ' + style + '" lang="zh-CN">' + esc(value) + '</span>';
}

function button(label, action, style = '', data = '', disabled = false) {
  return '<button type="button" class="button ' + style + '" data-action="' + action + '" ' +
    data + (disabled ? ' disabled' : '') + '>' + esc(label) + '</button>';
}

function announce(message) {
  announcement.textContent = message;
}

function refreshVoices() {
  const synth = window.speechSynthesis;
  if (!synth) return;
  const voices = synth.getVoices() || [];
  const chinese = voices.filter(voice => /^(zh[-_]CN|cmn)/i.test(voice.lang));
  const candidates = chinese.length ? chinese : voices.filter(voice => /^zh/i.test(voice.lang) && !/HK|yue/i.test(voice.lang));
  // Use the same voice preference order as the shop game.
  const preferred = /Tingting|Ting-Ting|Li-mu|Yu-shu|Meijia|Xiaoxiao|Yunxi|Huihui|Kangkang|Yaoyao/i;
  const characterVoices = /Grandma|Grandpa|Rocko|Shelley|Sandy|Reed|Eddy|Flo/i;
  const score = voice => (voice.localService ? 0 : 10) + (preferred.test(voice.name) ? 0 : 2) +
    (characterVoices.test(voice.name) ? 3 : 0);
  mandarinVoices = candidates.slice().sort((a,b) => score(a) - score(b));
}

function speakWithFallback(text, index = 0) {
  const synth = window.speechSynthesis;
  const speech = new SpeechSynthesisUtterance(text);
  speech.lang = 'zh-CN';
  speech.rate = .85;
  if (mandarinVoices[index]) speech.voice = mandarinVoices[index];
  const previousSpeech = activeUtterance;
  activeUtterance = speech;
  let timeout;
  const finish = () => {
    clearTimeout(timeout);
    if (activeUtterance === speech) activeUtterance = null;
  };
  const retry = () => {
    if (activeUtterance !== speech) return;
    finish();
    synth.cancel();
    if (index < 2) setTimeout(() => {
      if (!activeUtterance) speakWithFallback(text,index + 1);
    },80);
    else announce('Китайский голос недоступен. Проверь настройки озвучки устройства.');
  };
  speech.onstart = () => clearTimeout(timeout);
  speech.onend = finish;
  speech.onerror = event => {
    if (['interrupted','canceled'].includes(event.error)) finish();
    else retry();
  };
  const play = () => {
    if (activeUtterance !== speech) return;
    try {
      if (synth.paused) synth.resume();
      timeout = setTimeout(retry,1500);
      synth.speak(speech);
    } catch {
      retry();
    }
  };
  if (previousSpeech && (synth.speaking || synth.pending)) {
    synth.cancel();
    setTimeout(play,80);
  } else play();
}

function say(text) {
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
    announce('На этом устройстве браузер не умеет озвучивать слова.');
    return false;
  }
  refreshVoices();
  speakWithFallback(text);
  return true;
}

function show(content, focus = '') {
  app.innerHTML = content;
  if (focus) document.getElementById(focus)?.focus({preventScroll:true});
}

function screen(heading, detail, content, focus = '') {
  show('<section class="lesson stack loose"><div class="toolbar">' + button('К заданиям','home','quiet') +
    '<span>' + esc(detail) + '</span></div><h1 id="screen-title" tabindex="-1">' + esc(heading) +
    '</h1>' + content + '</section>', focus);
}

function home() {
  state = {mode:'home'};
  show('<div class="hero"><div><h1 id="screen-title" tabindex="-1">Тренажёр китайского</h1>' +
    '<p class="lead">Выбери задание и потренируйся в своём темпе.</p></div>' +
    '<div class="han-mark" lang="zh-CN" aria-hidden="true">汉字</div></div>' +
    '<nav class="menu" aria-label="Задания">' + MODES.map(mode =>
      '<button class="mode' + (mode.id === 'tones' ? ' featured' : '') + '" data-action="open" data-mode="' + mode.id + '">' +
      '<strong>' + esc(mode.name) + '</strong><small>' + esc(mode.prompt) + '</small></button>'
    ).join('') + '</nav>', 'screen-title');
}

function intro(mode) {
  state = {mode, stage:'intro', topic:'lesson'};
  renderIntro();
}

function renderIntro() {
  const mode = MODES.find(item => item.id === state.mode);
  const notes = {
    trios:'Выбери по одной карточке из каждой колонки. Когда соберёшь иероглифы, пиньинь и перевод одного слова, услышишь его произношение.',
    tones:'Сначала напиши пиньинь обычными буквами. Потом произнеси слово вслух и выбери тоны. На тоны одна попытка. Если не помнишь, нажми «Не помню». Слово вернётся на повторение.',
    order:'Собери фразу из карточек. Начни со дня, части суток и точного времени. Дальше идут «кто», «где» и «что делает».',
    'order-2':'Собери фразы с 也、因为、所以、了一些 и 从……到……, а также вопросы и фразы с «до», «после» и «или».',
    'order-3':'Собери вопросы и фразы с 一起、也、还 и 了. Потренируйся ставить время, место и длительность. После ошибки появится разбор.',
    reading:'Прочитай три предложения или реплики. Выбери, о чём текст, а потом ответь на вопрос. Можно нажать на два иероглифа, чтобы подсмотреть их пиньинь.',
    listening:'Нажми «Послушать» и выбери иероглифы. Запись можно прослушать ещё раз.'
  };
  const hasTopics = ['trios','tones','listening'].includes(state.mode);
  const filter = hasTopics ? '<div class="filters" aria-label="Тема">' + Object.entries(TOPICS).map(([id,topic]) =>
    button(state.mode === 'trios' && id === 'numbers' ? 'Числа 0–10' : topic.label,
      'topic','','data-topic="' + id + '" aria-pressed="' + (state.topic === id) + '"')
  ).join('') + '</div>' : '';
  const tip = hasTopics && state.mode !== 'trios' && TOPICS[state.topic].tip;
  const rounds = state.mode.startsWith('order')
    ? '<p class="note">В раунде до шести фраз. Исправь порядок после ошибки, а в следующих раундах попробуй собрать эту фразу по памяти.</p>' : '';
  screen(mode.name, '', '<div class="panel stack intro"><p>' + esc(notes[state.mode]) + '</p>' + filter +
    (tip ? '<p class="note">' + esc(tip) + '</p>' : '') + rounds +
    '<div class="actions">' + button('Начать', 'begin', 'primary') + '</div></div>', 'screen-title');
}

function completed(title, detail, more = 'Ещё раунд') {
  const result = detail ? '<p class="count">' + esc(detail) + '</p>' : '';
  screen(title, '', '<div class="panel stack result">' + result + '<div class="actions">' +
    button(more,'begin','primary') + button('К заданиям','home') + '</div></div>', 'screen-title');
}

function statsKey(mode, word) {
  return mode + ':' + word.id;
}

function rec(mode, word) {
  return progress[statsKey(mode, word)] || {};
}

function record(mode, word, correct, extra = {}) {
  const before = rec(mode, word);
  progress[statsKey(mode, word)] = {...before, ...extra, last:Date.now(),
    streak:correct ? Math.min((before.streak || 0) + 1, 2) : 0, review:!correct};
  saveProgress();
}

function recordTrio(word, round, correct) {
  // Keep the earlier matching exercise's review history.
  const before = rec('pairs', word);
  const streak = correct ? Math.min((before.streak || 0) + 1, TRIO_REVIEW_DELAYS.length) : 0;
  const failureRounds = correct ? 0 : (before.failureRounds ?? Number(!!before.review)) + 1;
  const delay = correct ? TRIO_REVIEW_DELAYS[streak - 1] : failureRounds >= 2 ? 1 : 2;
  progress[statsKey('pairs', word)] = {last:Date.now(), streak, failureRounds, round,
    dueRound:round + delay, review:!correct};
  saveProgress();
}

function byPractice(mode, pool) {
  return pool.slice().sort((a,b) => {
    const first = rec(mode,a), second = rec(mode,b);
    return Number(!!second.review) - Number(!!first.review) || (first.last || 0) - (second.last || 0);
  });
}

function trioWords(topic) {
  if (topic === 'numbers') return NUMBERS.slice(0,11);
  const pool = new Map(WORDS.concat(PHRASES).map(word => [word.hanzi,word]));
  pool.delete('几点');
  pool.delete('现在几点？');
  const priority = TRIO_PRIORITY.map(hanzi => {
    const word = pool.get(hanzi);
    pool.delete(hanzi);
    return word;
  });
  return priority.concat(Array.from(pool.values()));
}

function makeTrios(pool, round) {
  const items = [], labels = new Set();
  const fresh = [], due = [], mistakes = [], later = [];
  for (const word of pool) {
    const history = rec('pairs', word);
    if (!history.last) {
      fresh.push(word);
      continue;
    }
    // Older saves have a success streak and a review flag but no round numbers.
    const dueRound = history.dueRound ?? (history.review ? 1 : TRIO_REVIEW_DELAYS[0]);
    const entry = {word, history, dueRound};
    if (dueRound > round) later.push(entry);
    else if (history.review) mistakes.push(entry);
    else due.push(entry);
  }
  const oldestFirst = (a,b) => (a.history.round || 0) - (b.history.round || 0) || a.history.last - b.history.last;
  const dueFirst = (a,b) => a.dueRound - b.dueRound || oldestFirst(a,b);
  const hadRepeatedMistakes = entry => Number(entry.history.failureRounds >= 2);
  mistakes.sort((a,b) => hadRepeatedMistakes(b) - hadRepeatedMistakes(a) || dueFirst(a,b));
  due.sort(dueFirst);
  later.sort(oldestFirst);
  const candidates = [...mistakes.slice(0,2), ...due.slice(0,1)].map(entry => entry.word)
    .concat(fresh, [...mistakes.slice(2), ...due.slice(1), ...later].map(entry => entry.word));
  for (const word of candidates) {
    const keys = TRIO_COLUMNS.map(([kind]) => kind + ':' + word[kind].normalize('NFC').toLowerCase());
    if (keys.some(key => labels.has(key))) continue;
    keys.forEach(key => labels.add(key));
    items.push(word);
    if (items.length === 6) break;
  }
  return TRIO_COLUMNS.flatMap(([kind]) => shuffled(items).map(word => ({word,kind,text:word[kind]})));
}

function startTrios() {
  const round = (progress.pairsRound || 0) + 1;
  progress.pairsRound = round;
  saveProgress();
  state = {mode:'trios', topic:state.topic, stage:'board', round, cards:makeTrios(trioWords(state.topic),round), selected:[],
    done:new Set(), misses:new Set(), wrong:[], recent:null};
  renderTrios();
}

function renderTrios() {
  const done = state.done.size;
  const total = state.cards.length / TRIO_COLUMNS.length;
  const columns = Object.fromEntries(TRIO_COLUMNS.map(([kind]) => [kind,[]]));
  state.cards.forEach((card,index) => {
    const matched = state.done.has(card.word.id);
    columns[card.kind].push('<button type="button" class="card' + (matched ? ' matched' : '') +
      (state.wrong.includes(index) ? ' miss' : '') + '" data-action="trio" data-index="' + index +
      '" aria-pressed="' + state.selected.includes(index) + '"' + (matched ? ' disabled' : '') + '>' +
      (card.kind === 'hanzi' ? hz(card.text) : card.kind === 'pinyin' ?
        '<span class="py" lang="zh-Latn">' + esc(card.text) + '</span>' : esc(card.text)) + '</button>');
  });
  const board = TRIO_COLUMNS.map(([kind,label]) => '<div class="trio-column" role="group" aria-label="' + esc(label) + '">' +
    '<span class="trio-heading" aria-hidden="true">' + esc(label) + '</span>' + columns[kind].join('') + '</div>').join('');
  screen('Найди трио', done + ' из ' + total + ' трио', '<div class="board">' + board + '</div>' +
    (state.recent ? '<div class="actions">' + hz(state.recent.hanzi) +
      '<span>' + esc(state.recent.pinyin + ' · ' + state.recent.russian) + '</span>' +
      button('Послушать ещё раз','trio-audio') + '</div>' : '') +
    (done === total ? '<div class="actions">' + button('Ещё раунд','begin','primary') + '</div>' : ''));
}

function selectTrio(index) {
  const card = state.cards[index];
  if (!card || state.done.has(card.word.id)) return;
  state.wrong = [];
  const selected = state.selected.includes(index);
  state.selected = state.selected.filter(i => state.cards[i].kind !== card.kind);
  if (!selected) state.selected.push(index);
  if (state.selected.length === TRIO_COLUMNS.length) {
    const {word} = card;
    if (state.selected.every(i => state.cards[i].word.id === word.id)) {
      state.done.add(word.id);
      state.recent = word;
      recordTrio(word,state.round,!state.misses.has(word.id));
      say(word.hanzi);
      announce('Трио найдено. ' + word.russian);
    } else {
      state.wrong = state.selected;
      state.selected.forEach(i => state.misses.add(state.cards[i].word.id));
      announce('Эти карточки не совпали.');
    }
    state.selected = [];
  }
  renderTrios();
  const focus = app.querySelector('[data-action="trio"][data-index="' + index + '"]:not(:disabled)') ??
    app.querySelector('[data-action="trio"]:not(:disabled), [data-action="begin"]');
  focus?.focus({preventScroll:true});
}

function toneSequence(topic) {
  if (topic === 'numbers') {
    return NUMBER_GROUPS.flatMap(({pool,targets,toneTargets = targets}) =>
      byPractice('tones',pool).slice(0,toneTargets));
  }
  const sourceOrder = (a,b) => (PRIORITY.includes(b.id) - PRIORITY.includes(a.id));
  return byPractice('tones',WORDS.slice().sort(sourceOrder)).slice(0,5)
    .concat(byPractice('tones',PHRASES.slice().sort(sourceOrder)).slice(0,4));
}

function startTones() {
  const queue = toneSequence(state.topic).map(word => ({word, review:false}));
  state = {mode:'tones', topic:state.topic, queue,total:queue.length, firstCorrect:0, seen:0};
  nextTone();
}

function nextTone() {
  state.current = state.queue.shift();
  if (!state.current) {
    completed('Тоны · раунд завершён', state.firstCorrect + ' из ' + state.total + ' с первой попытки');
    return;
  }
  if (!state.current.review) state.seen++;
  state.stage = 'letters';
  state.tones = state.current.word.syllables.map(() => null);
  state.letterError = false;
  renderTone();
}

function renderTone() {
  const current = state.current, word = current.word;
  let body = '<div class="panel stack"><div class="phase">' +
    esc(state.stage === 'letters' ? 'Шаг 1 · пиньинь' : state.stage === 'tones' ? 'Шаг 2 · тоны' : 'Ответ') +
    '</div>' + hz(word.hanzi,'prompt');
  if (state.stage === 'letters') {
    body += '<form class="pinyin-form" id="letter-form"><label for="pinyin">Напиши пиньинь без тонов</label>' +
      '<input id="pinyin" name="pinyin" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" aria-describedby="input-hint" required>' +
      '<p class="hint" id="input-hint">Пробелы можно пропустить. Для ü можно ввести v или u:.</p>' +
      (state.letterError ? '<p class="feedback review" id="letter-error">Проверь буквы в пиньине и попробуй ещё раз.</p>' : '') +
      '<div class="actions"><button class="button primary" type="submit">Дальше к тонам</button>' +
      button('Не помню','tone-skip') + '</div></form>';
  } else if (state.stage === 'tones') {
    body += '<p>Произнеси слово или фразу. Выбери тон каждого слога. <strong>0</strong> означает лёгкий тон.</p>' +
      '<div class="tones">' + word.syllables.map((syllable,index) =>
        '<fieldset class="tone-row"><legend>' + esc(syllable.replace('v','ü')) + '</legend><div class="tone-options">' +
        [1,2,3,4,0].map(tone => '<button type="button" data-action="tone-pick" data-index="' + index +
          '" data-tone="' + tone + '" aria-label="' + esc(syllable + ', ' + TONE_LABELS[tone]) +
          '" aria-pressed="' + (state.tones[index] === tone) + '">' + tone + '<small aria-hidden="true">' + TONE_SIGNS[tone] +
          '</small></button>').join('') + '</div></fieldset>'
      ).join('') + '</div><div class="actions">' +
      button('Проверить','tone-check','primary','id="tone-check"',state.tones.includes(null)) +
      button('Не помню','tone-skip') + '</div>';
  } else {
    const success = !current.review && rec('tones',word).streak === 2 ? 'Тоны верные два раунда подряд.' : 'Тоны верные.';
    body += '<div class="feedback' + (state.correct ? '' : ' review') + '" role="status"><p><strong>' +
      (state.correct ? success : 'Послушай и повтори. Это задание вернётся на повторение.') +
      '</strong></p><p>' + esc(word.pinyin) + ' · ' + esc(word.russian) + '</p></div><div class="actions">' +
      button('Дальше','tone-next','primary','id="tone-next"') + button('Послушать ещё раз','tone-audio') + '</div>';
  }
  const detail = current.review ? 'Повторение' : state.seen + ' из ' + state.total;
  screen('Пиньинь и тоны', detail, body + '</div>', state.stage === 'feedback' ? 'tone-next' : '');
}

function checkLetters(input) {
  const target = state.current.word.syllables.join('');
  if (plainPinyin(input.value) === target) {
    state.stage = 'tones';
    renderTone();
    app.querySelector('.tone-options button')?.focus({preventScroll:true});
    return;
  }
  const value = input.value;
  state.letterError = true;
  renderTone();
  const replacement = document.getElementById('pinyin');
  replacement.value = value;
  replacement.setAttribute('aria-invalid','true');
  replacement.setAttribute('aria-describedby','input-hint letter-error');
  replacement.focus({preventScroll:true});
  announce('Проверь буквы в пиньине.');
}

function checkTones(skipped) {
  if (state.stage !== 'tones' && !(skipped && state.stage === 'letters')) return;
  if (!skipped && state.tones.includes(null)) return;
  const {word,review} = state.current;
  state.correct = !skipped && state.tones.every((tone,index) =>
    tone === word.tones[index] || (word.alternatives[index] || []).includes(tone)
  );
  if (state.correct && !review) state.firstCorrect++;
  if (!review || !state.correct) record('tones',word,state.correct);
  if (!state.correct && !review && state.queue.length >= 2) {
    state.queue.splice(Math.min(3,state.queue.length),0,{word,review:true});
  }
  state.stage = 'feedback';
  renderTone();
  say(word.hanzi);
}

function timePhrase(period = pick(PERIODS)) {
  const hour = pick(period.hours);
  const minute = period.zh === '中午' ? 0 : pick([0, 0, 30]);
  return {period, clock:clockTime(hour,minute)};
}

function makeOrder(firstExample) {
  const day = firstExample === 1 ? DAYS[1] : firstExample === 2 ? DAYS[2] : pick(DAYS);
  const time = firstExample === 1 ? {period:PERIODS[0],clock:clockTime(9,0)}
    : firstExample === 2 ? {period:PERIODS[1],clock:clockTime(11,30)} : timePhrase();
  const person = firstExample === 1 ? PEOPLE[0] : firstExample === 2 ? PEOPLE[4] : pick(PEOPLE);
  const activity = firstExample === 1 ? ACTIVITIES[5] : firstExample === 2 ? ACTIVITIES[0] :
    pick(time.period.zh === '晚上' ? ACTIVITIES.slice(0,4) : ACTIVITIES);
  const front = [day.zh,time.period.zh,time.clock.hanzi];
  const back = [person.zh,activity.place,activity.zh].filter(Boolean);
  const answer = front.join('') + '，' + back.join('') + '。';
  const valid = [
    front.concat('，',back), [person.zh].concat(front,'，',back.slice(1)),
    [day.zh, person.zh, time.period.zh, time.clock.hanzi, '，'].concat(back.slice(1))
  ].map(sequence => sequence.filter(token => token !== '，').join(''));
  const future = activity.zh === '去学校' ? ['пойду в школу','пойдёт в школу','пойдут в школу'][person.verb] :
    ['буду','будет','будут'][person.verb] + ' ' + activity.ru;
  const action = day.zh === '明天' ? future : (day.zh === '昨天' ? activity.past : activity.present)[person.verb];
  const description = person.ru + ' ' + action +
    (activity.place ? ' ' + activity.placeRu : '');
  const indication = time.period.zh === '中午' ? 'в полдень' : 'в ' + time.clock.russian + ' ' + time.period.ru;
  return {tokens:front.concat('，',back), answer, valid, russian:day.first + ' ' + indication + ' ' + description + '.'};
}

function startOrderRound() {
  const mode = state.mode;
  const history = (progress.orderRounds ??= {})[mode] ??= {round:0, attempts:{}};
  const round = ++history.round;
  const attempts = history.attempts;
  const deck = ORDER_PRACTICE[mode];
  const catalog = new Map(deck?.map(task => [task.answer, task]));
  const review = Object.entries(attempts)
    .filter(([, attempt]) => attempt.needsReview)
    .sort(([, a], [, b]) => a.round - b.round)
    .map(([answer, attempt]) => deck ? catalog.get(answer) : attempt.task)
    .filter(Boolean)
    .slice(0, ORDER_REVIEW_LIMIT);
  const selected = new Map(review.map(task => [task.answer, task]));

  if (deck) {
    const remaining = shuffled(deck).filter(task => !selected.has(task.answer));
    remaining.sort((a, b) => (attempts[a.answer]?.round ?? 0) - (attempts[b.answer]?.round ?? 0));
    for (const task of remaining.slice(0, ORDER_ROUND_SIZE - selected.size)) {
      selected.set(task.answer, task);
    }
  } else {
    for (const [answer, attempt] of Object.entries(attempts)) {
      if (!attempt.needsReview && attempt.round < round - 2) delete attempts[answer];
    }
    if (round === 1) {
      for (const task of [makeOrder(1), makeOrder(2)]) selected.set(task.answer, task);
    }
    while (selected.size < ORDER_ROUND_SIZE) {
      const task = makeOrder();
      if (!attempts[task.answer]) selected.set(task.answer, task);
    }
  }

  const tasks = [...selected.values()];
  state = {mode, history, number:0, solved:0, tasks:mode === 'order' && round === 1 ? tasks : shuffled(tasks)};
  saveProgress();
  nextOrder();
}

function recordOrderAttempt(needsReview) {
  const {history, mode, task} = state;
  const attempt = {round:history.round, needsReview};
  if (mode === 'order' && needsReview) attempt.task = task;
  history.attempts[task.answer] = attempt;
  saveProgress();
}

function nextOrder() {
  state.task = state.tasks[state.number++];
  if (!state.task) {
    completed('Порядок слов · раунд завершён', state.solved + ' из ' + state.tasks.length + ' собрано');
    return;
  }
  state.orderAnswer = state.task.answer;
  state.orderNeedsHelp = false;
  state.tiles = shuffled(state.task.tokens);
  const initial = state.tiles.join('');
  const inOrder = state.task.answers?.some(answer => orderKey(answer) === initial)
    ?? initial === state.task.tokens.join('');
  if (inOrder) state.tiles.push(state.tiles.shift());
  state.chosen = [];
  state.result = '';
  renderOrder();
}

function renderOrder() {
  const done = ['correct','shown'].includes(state.result);
  const tile = (text,index,action,used = false) =>
    '<button class="tile hz' + (used ? ' used' : '') + '" type="button" lang="zh-CN" data-action="' + action +
    '" data-index="' + index + '"' + (done || used ? ' disabled' : '') + '>' + esc(text) + '</button>';
  const source = state.tiles.map((text,i) => tile(text,i,'order-add',state.chosen.includes(i))).join('');
  const chosen = state.chosen.map((i,position) => tile(state.tiles[i],position,'order-remove')).join('');
  const feedback = state.mode === 'order' ? {
    check:'Проверь порядок. Обычно в начале этой фразы день → часть суток → точное время.',
    correct:'Предложение собрано. Вот вариант со временем в начале.',
    shown:'Вот вариант со временем в начале.'
  } : {
    check:'Порядок пока неверный. Посмотри разбор и попробуй снова.',
    correct:'Предложение собрано.',
    shown:'Вот как можно собрать предложение.'
  };
  const steps = state.task.steps;
  const explanation = steps && (state.orderNeedsHelp || state.result === 'shown')
    ? '<section class="order-explanation" aria-labelledby="order-explanation-title">' +
      '<h2 id="order-explanation-title" tabindex="-1">Как устроено предложение</h2><ol>' +
      steps.map(step => '<li>' + esc(step) + '</li>').join('') + '</ol></section>'
    : '';
  const otherOrders = state.result === 'shown' ? state.task.answers?.slice(1) || [] : [];
  const alternatives = otherOrders.length ? '<p>Можно также собрать так</p>' +
    otherOrders.map(answer => '<p>' + hz(answer,'order-answer') + '</p>').join('') : '';
  const body = '<div class="panel stack"><p>' + esc(state.task.russian) + '</p>' +
    '<div class="tiles answer" aria-label="Твоё предложение">' + (chosen || '<span class="hint">Нажимай карточки по порядку.</span>') +
    '</div>' + (steps && state.chosen.length === state.tiles.length
      ? '' : '<div class="tiles" aria-label="Слова для выбора">' + source + '</div>') +
    (state.result ? '<div class="feedback' + (state.result === 'check' ? ' review' : '') + '" role="status"><p>' +
      esc(feedback[state.result]) + '</p>' + (done ? '<p>' + hz(state.orderAnswer,'order-answer') + '</p>' + alternatives : '') + '</div>' : '') +
    '<div class="actions">' + (done ? (state.result === 'shown'
      ? button('Собрать ещё раз','order-clear','primary') : button('Дальше','order-next','primary')) + button('Послушать','order-audio')
    : button('Проверить','order-check','primary','',state.chosen.length !== state.tiles.length) +
      button('Очистить','order-clear','','',state.chosen.length === 0) + button('Показать вариант','order-answer')) + '</div>' + explanation + '</div>';
  screen(MODES.find(mode => mode.id === state.mode).name, state.number + ' из ' + state.tasks.length, body);
}

function checkOrder(reveal) {
  const chosen = state.chosen.map(index => state.tiles[index]);
  let answer;
  if (state.mode === 'order') {
    const comma = chosen.indexOf('，');
    const before = chosen[comma - 1];
    const after = chosen[comma + 1];
    const timeAtComma = before?.includes('点') && after && after !== '，';
    if (timeAtComma && state.task.valid.includes(chosen.filter(token => token !== '，').join(''))) {
      answer = state.task.answer;
    }
  } else {
    const assembled = chosen.join('');
    answer = state.task.answers.find(option => orderKey(option) === assembled);
  }
  const firstError = !answer && !reveal && !state.orderNeedsHelp && Boolean(state.task.steps);
  if (!answer) state.orderNeedsHelp = true;
  state.orderAnswer = answer || state.task.answer;
  state.result = answer ? 'correct' : reveal ? 'shown' : 'check';
  if (answer) state.solved++;
  recordOrderAttempt(state.orderNeedsHelp);
  renderOrder();
  if (firstError) document.getElementById('order-explanation-title')?.focus();
  if (answer || reveal) say(state.orderAnswer);
}

function makeOptions(correct, alternatives) {
  return shuffled([correct].concat(shuffled([...new Set(alternatives)].filter(value => value !== correct)).slice(0,3)));
}

const READING_SUMMARIES = {
  day:['Когда рассказчик встаёт, идёт в школу и чем занимается вечером.',
    'Когда рассказчик возвращается из школы и ложится спать.','Как рассказчик проводит весь день дома.'],
  home:['Чем мама, папа и старшая сестра занимаются дома.',
    'Чем рассказчик и его друзья занимаются после школы.','Во сколько мама и папа уходят из дома.'],
  class:['Сколько учеников и иностранцев в классе.',
    'Сколько книг есть у школьников.','Когда в школе начинается занятие.'],
  late:['Один человек спрашивает время и понимает, что пришёл поздно.',
    'Один человек спрашивает, когда он сможет прийти.','Двое обсуждают, во сколько будут ужинать.'],
  book:['Двое уточняют, чья это книга.','Двое выбирают книгу в магазине.','Двое ищут учебник в школе.'],
  floors:['Где в здании супермаркет и спортзал.','Что рассказчик обычно покупает.','Чем рассказчик занимается в спортзале.'],
  hobby:['Какие увлечения у рассказчика и его девушки.','Как рассказчик и его девушка ездят в школу.','Что рассказчик и его девушка готовят дома.'],
  work:['Что один из членов семьи делает после работы.','Во сколько семья завтракает.','Где учится рассказчик.'],
  language:['Кто на каких языках говорит и что понимает на слух.','В какой стране живут собеседники.','Сколько учеников в классе.'],
  park:['Двое договариваются пойти в парк.','Двое выбирают фильм.','Двое договариваются вместе читать книги.'],
  shop:['Один человек спрашивает цену и хочет купить товар.','Двое договариваются, где встретиться.','Один человек рассказывает о своей работе.']
};
const MAX_CHARACTER_HINTS = 2;
const HANZI_CHARACTER = /^\p{Script=Han}$/u;

const READING_WORDS = new Map(WORDS.concat(PHRASES).map(word => [word.hanzi,word]));
READING_WORDS.set('在家', {hanzi:'在家', pinyin:'zài jiā', russian:'дома'});
READING_WORDS.set('，', {hanzi:'，', pinyin:',', russian:''});
READING_WORDS.set('好不好', {hanzi:'好不好', pinyin:'hǎo bu hǎo', russian:'хорошо?, согласен?'});

function readingLine(parts, translation, punctuation = '。') {
  const chunks = parts.map(part => typeof part === 'string' ? READING_WORDS.get(part) : part);
  return {
    hanzi:chunks.map(chunk => chunk.hanzi).join('') + punctuation,
    pinyin:chunks.map(chunk => chunk.pinyin).join(' ').replace(/ ,/g, ',') + ({'。':'.','？':'?','！':'!'})[punctuation],
    syllables:chunks.flatMap(chunk => chunk.pinyin.split(' ')),
    translation,
    glossary:chunks.filter(chunk => chunk.russian)
  };
}

function readingQuantity(number) {
  const [hanzi,pinyin] = number === 2 ? ['两','liǎng'] : numeral(number);
  return {hanzi,pinyin,russian:String(number)};
}

function readingStory(lines, question, correct, alternatives, dialogue = false) {
  return {lines, question, correct, choices:makeOptions(correct,alternatives), dialogue};
}

const EXTRA_READING_SCENES = {
  book() {
    const [owner,firstPerson,thirdPerson] = pick([
      ['妈妈','моей мамы','его мамы'],['爸爸','моего папы','его папы'],['姐姐','моей старшей сестры','его старшей сестры']
    ]);
    return readingStory([
      readingLine(['这','是','你','的','书','吗'],'Это твоя книга?','？'),
      readingLine(['这','是','我',owner,'的','书'],'Это книга '+firstPerson+'.'),
      readingLine(['好的','，','谢谢'],'Хорошо, спасибо!','！')
    ], readingLine(['这','是','他','的','书','还是','他',owner,'的','书'],'Это его книга или книга '+thirdPerson+'?','？'),
      'Книга '+thirdPerson+'.',['Его собственная книга.'],true);
  },
  floors() {
    const [supermarket,gym] = shuffled(['楼上','楼下']);
    const meaning = floor => READING_WORDS.get(floor).russian;
    return readingStory([
      readingLine(['超市','在',supermarket],'Супермаркет '+meaning(supermarket)+'.'),
      readingLine(['健身房','在',gym],'Спортзал '+meaning(gym)+'.'),
      readingLine(['我','想','去','超市'],'Я хочу пойти в супермаркет.')
    ], readingLine(['超市','在','楼上','还是','楼下'],'Супермаркет наверху или внизу?','？'),
      meaning(supermarket),[meaning(gym)]);
  },
  hobby() {
    const activities = shuffled(['看电影','听音乐','看书','喝茶','打游戏']);
    const [mine,hers,shared] = activities;
    const meaning = activity => READING_WORDS.get(activity).russian;
    return readingStory([
      readingLine(['我','喜欢',mine],'Я люблю '+meaning(mine)+'.'),
      readingLine(['我','的','女朋友','喜欢',hers],'Моя девушка любит '+meaning(hers)+'.'),
      readingLine(['我们','都','喜欢',shared],'Мы оба любим '+meaning(shared)+'.')
    ], readingLine(['他们','都','喜欢','做','什么'],'Что они оба любят делать?','？'),
      meaning(shared),activities.map(meaning));
  },
  work() {
    const activity = pick(ACTIVITIES.slice(0,4));
    return readingStory([
      readingLine(['我','妈妈','今天','上班'],'Моя мама сегодня работает.'),
      readingLine(['她','下班','后','回家'],'После работы она возвращается домой.'),
      readingLine(['她','在家',activity.zh],'Дома она '+activity.present[1]+'.')
    ], readingLine(['她','在家','做','什么'],'Что она делает дома?','？'),
      activity.ru,ACTIVITIES.slice(0,4).map(item => item.ru));
  },
  language() {
    return readingStory([
      readingLine(['你','说','中文','吗'],'Ты говоришь по-китайски?','？'),
      readingLine(['我','说','中文','，','也','说','英语'],'Я говорю по-китайски и по-английски.'),
      readingLine(['我','的','朋友','听不懂','英语'],'Мой друг не понимает английский на слух.')
    ], readingLine(['他','的','朋友','听不懂','什么'],'Какой язык его друг не понимает на слух?','？'),
      'Английский.',['Китайский.','Китайский и английский.'],true);
  },
  park() {
    const [activity,meaning] = pick([['拍照','фотографировать'],['拍视频','снимать видео']]);
    return readingStory([
      readingLine(['我们','下次','一起','去','公园','，','好不好'],'Давай в следующий раз вместе пойдём в парк, хорошо?','？'),
      readingLine(['好','，','我们','一起',activity],'Хорошо, будем вместе '+meaning+'.'),
      readingLine(['下次','见'],'До следующей встречи!','！')
    ], readingLine(['他们','下次','去','公园','做','什么'],'Что они будут делать в парке?','？'),
      meaning,['играть в видеоигры','пить чай',activity === '拍照' ? 'снимать видео' : 'фотографировать'],true);
  },
  shop() {
    const examples = PRICES.slice(0,6);
    const price = pick(examples);
    const question = readingLine(['这个','多少钱'],'Сколько это стоит?','？');
    return readingStory([
      question,
      readingLine([price],'Цена – '+price.russian+'.'),
      readingLine(['好','，','我','想','买','这个'],'Хорошо, я хочу это купить.')
    ],question,price.russian,examples.map(example => example.russian),true);
  }
};

function makeReading(form) {
  const summaries = READING_SUMMARIES[form];
  const gist = {correct:summaries[0],choices:shuffled(summaries)};
  if (EXTRA_READING_SCENES[form]) return {gist,...EXTRA_READING_SCENES[form]()};
  if (form === 'day') {
    const morning = clockTime(pick([7,8,9]),pick([0,30]));
    const school = clockTime(pick([10,11]),pick([0,30]));
    const evening = clockTime(pick([7,8,9]),pick([0,30]));
    const activity = pick(ACTIVITIES.slice(0,4));
    const questions = [
      [readingLine(['早上','几点','起床'],'Во сколько он встаёт утром?','？'),
        morning.russian, ['7:00','7:30','8:00','8:30','9:00','9:30']],
      [readingLine(['上午','几点','去学校'],'Во сколько он идёт в школу?','？'),
        school.russian, ['10:00','10:30','11:00','11:30']],
      [readingLine(['晚上','在家','做','什么'],'Что он делает дома вечером?','？'),
        activity.ru, ACTIVITIES.slice(0,4).map(a => a.ru)]
    ];
    const [question,correct,choices] = pick(questions);
    return {gist,lines:[
      readingLine(['我','早上',morning,'起床'],'Я встаю в '+morning.russian+' утра.'),
      readingLine(['我','上午',school,'去学校'],'В '+school.russian+' я иду в школу.'),
      readingLine(['我','晚上',evening,'在家',activity.zh],'В '+evening.russian+' вечера я дома '+activity.present[0]+'.')
    ], question,correct,choices:makeOptions(correct,choices)};
  }
  if (form === 'home') {
    const activities = shuffled(ACTIVITIES.slice(0,4)).slice(0,3);
    const day = pick(DAYS);
    const people = PEOPLE.slice(1,4);
    const family = people.map(person => ['我',person.zh.slice(1)]);
    const periods = [PERIODS[0],PERIODS[3],PERIODS[4]];
    const questionIndex = pick([0,1,2]);
    const when = day.zh === '昨天' ? 'past' : 'present';
    const correct = activities[questionIndex].ru;
    return {gist,lines:activities.map((activity,i) =>
      readingLine([day.zh,periods[i].zh,'，',...family[i],'在家',activity.zh],
        day.first+' '+periods[i].ru+' '+people[i].ru+' дома '+activity[when][1]+'.')),
      question:readingLine([periods[questionIndex].zh,...family[questionIndex],'在家','做','什么'],
        'Что '+people[questionIndex].ru+' делает дома '+periods[questionIndex].ru+'?','？'), correct,
      choices:makeOptions(correct,ACTIVITIES.slice(0,4).map(a => a.ru))};
  }
  if (form === 'class') {
    const students = pick([12,15,16,18,20]);
    const foreign = pick([2,3,4,5,6]);
    const french = Math.random() < .5;
    const country = french ? '法国人' : '韩国人';
    const people = french ? ['француз','француза','французов'] : ['кореец','корейца','корейцев'];
    const classifier = {...READING_WORDS.get('个'),pinyin:'ge'};
    const foreignRussian = foreign + ' ' + people[foreign < 5 ? 1 : 2];
    const asksForStudents = Math.random() < .5;
    const correct = String(asksForStudents ? students : foreign);
    const group = asksForStudents ? 'учеников' : french ? 'французов' : 'корейцев';
    return {gist,lines:[
      readingLine(['你们','班','有','多少',classifier,'学生'],'Сколько учеников в вашем классе?','？'),
      readingLine(['我们','班','有',readingQuantity(students),classifier,'学生','，','有',readingQuantity(foreign),classifier,country],
        'В нашем классе '+students+' учеников, из них '+foreignRussian+'.'),
      readingLine(['好','，','谢谢'],'Хорошо, спасибо!','！')
    ], dialogue:true,
      question:readingLine(['你们','班','有','几',classifier,asksForStudents ? '学生' : country],
        'Сколько '+group+' в вашем классе?','？'), correct,
      choices:makeOptions(correct,(asksForStudents ? [12,15,16,18,20] : [2,3,4,5,6]).map(String))};
  }
  const time = clockTime(pick([8,9,10,11]),pick([0,30]));
  const askTime = readingLine(['现在','几点'],'Который сейчас час?','？');
  const tellTime = readingLine(['现在',time],'Сейчас '+time.russian+'.');
  return {gist,...readingStory([askTime,tellTime,readingLine(['我','来','晚','了'],'Я пришёл поздно.')],
    askTime,time.russian,['8:00','8:30','9:00','9:30','10:00','10:30','11:00','11:30'],true)};
}

function startReading() {
  const savedQueue = Array.isArray(progress.readingQueue) ? progress.readingQueue : [];
  let queue = savedQueue.filter(form => Object.hasOwn(READING_SUMMARIES,form));
  if (!queue.length) {
    queue = shuffled(Object.keys(READING_SUMMARIES));
    const lastScene = progress.lastReadingScene ?? (progress.lastReading?.startsWith('现在几点？') ? 'late' : null);
    if (queue[0] === lastScene) queue.push(queue.shift());
  }
  const scene = queue.shift();
  state = {mode:'reading', stage:'gist', story:makeReading(scene), characterHints:new Set(), hintLevel:0};
  progress.readingQueue = queue;
  progress.lastReadingScene = scene;
  saveProgress();
  renderReading();
}

function renderReadingCharacters(line, lineIndex) {
  if (lineIndex === undefined || state.hintLevel > 0) return esc(line.hanzi);
  return Array.from(line.hanzi, (character,index) => {
    if (!HANZI_CHARACTER.test(character) || !line.syllables[index]) return esc(character);
    const id = 'reading-char-' + lineIndex + '-' + index;
    if (state.characterHints.has(id)) {
      return '<ruby class="reading-revealed" id="' + id + '" tabindex="-1">' + esc(character) +
        '<rt lang="zh-Latn">' + esc(line.syllables[index]) + '</rt></ruby>';
    }
    if (state.characterHints.size >= MAX_CHARACTER_HINTS) return esc(character);
    return '<button type="button" class="reading-character" data-action="reading-character" data-line="' + lineIndex +
      '" data-index="' + index + '" aria-label="' + esc(character + ' – показать пиньинь') + '">' + esc(character) + '</button>';
  }).join('');
}

function renderReadingLine(line, speaker = '', lineIndex) {
  const hanzi = '<p class="reading-hanzi hz" lang="zh-CN">' + esc(speaker) + renderReadingCharacters(line,lineIndex) + '</p>';
  const pinyin = state.hintLevel >= 1 ? '<p class="reading-pinyin" lang="zh-Latn">' + esc(line.pinyin) + '</p>' : '';
  const translation = state.hintLevel >= 2 ? '<p class="reading-translation">' + esc(line.translation) + '</p>' +
    '<p class="reading-glossary">' + line.glossary.map(chunk => hz(chunk.hanzi) + ' – ' + esc(chunk.russian)).join(' · ') + '</p>' : '';
  return '<div>' + hanzi + pinyin + translation + '</div>';
}

function showReadingCharacter(lineIndex, index) {
  const line = state.story.lines[lineIndex];
  const character = line && Array.from(line.hanzi)[index];
  const id = 'reading-char-' + lineIndex + '-' + index;
  if (state.characterHints.size >= MAX_CHARACTER_HINTS || state.characterHints.has(id) ||
      !HANZI_CHARACTER.test(character ?? '') || !line.syllables[index]) return;
  state.characterHints.add(id);
  renderReading(id);
  announce(character + ' – ' + line.syllables[index] + '. Подсмотрено ' + state.characterHints.size + ' из ' + MAX_CHARACTER_HINTS + '.');
}

function showReadingHint(level) {
  if (state.characterHints.size < MAX_CHARACTER_HINTS || level !== state.hintLevel + 1) return;
  state.hintLevel = level;
  renderReading('reading-text');
  document.getElementById('reading-text')?.scrollIntoView({block:'start'});
  announce(level === 1 ? 'Пиньинь открыт.' : 'Перевод и разбор открыты.');
}

function renderReading(focus = state.stage === 'question' ? 'story-question' : '') {
  const story = state.story;
  const text = '<div class="reading" id="reading-text" tabindex="-1">' + story.lines.map((line,i) =>
    renderReadingLine(line,story.dialogue ? (i === 1 ? '乙：' : '甲：') : '',i)).join('') + '</div>';
  let hintControl = '<span class="note">Нажми на иероглиф, чтобы увидеть его пиньинь.</span>';
  if (state.characterHints.size === MAX_CHARACTER_HINTS) {
    const controls = [
      button('Показать пиньинь всего текста','reading-pinyin','','aria-controls="reading-text"'),
      button('Показать перевод и разбор','reading-translation','','aria-controls="reading-text"'),
      ''
    ];
    hintControl = controls[state.hintLevel];
  }
  const hints = '<div class="actions">' + hintControl + '<span class="note">Подсмотрено ' +
    state.characterHints.size + ' из ' + MAX_CHARACTER_HINTS + '</span></div>';
  let content = '<div class="panel stack">' + text + hints + '</div>';
  if (state.stage === 'gist') {
    const summaries = story.gist.choices.map((choice,index) =>
      '<button type="button" class="choice" data-action="reading-gist" data-index="' + index + '">' + esc(choice) + '</button>'
    ).join('');
    content += '<div class="panel stack"><h2>О чём текст?</h2><div class="choices gist-choices">' + summaries + '</div></div>';
  } else {
    const understood = state.gistChoice === story.gist.correct;
    content += '<div class="feedback' + (understood ? '' : ' review') + '" role="status">' +
      esc(understood ? 'Смысл понят верно.' : 'Главная мысль – ' + story.gist.correct) + '</div>';
    const options = story.choices.map((choice,index) => '<button class="choice' +
      (state.stage === 'answer' && choice === story.correct ? ' correct' : '') +
      (state.stage === 'answer' && choice === state.selected && choice !== story.correct ? ' miss' : '') +
      '" type="button" data-action="reading-choice" data-index="'+index+'"' +
      (state.stage === 'answer' ? ' disabled' : '') + '>' + esc(choice) + '</button>').join('');
    content += '<div class="panel stack"><h2 id="story-question" tabindex="-1">Вопрос по тексту</h2>' +
      renderReadingLine(story.question) + '<div class="choices">' + options + '</div></div>';
  }
  if (state.stage === 'answer') {
    const right = state.selected === story.correct;
    const points = Number(state.gistChoice === story.gist.correct) + Number(right);
    content += '<div class="feedback' + (right ? '' : ' review') + '" role="status"><strong>' +
      (right ? 'Ответ верный.' : 'Верный ответ – ' + esc(story.correct) + '.') + '</strong></div>' +
      '<div class="actions"><span class="count">Верно ' + points + ' из 2</span>' +
      button('Новый текст','begin','primary') + '</div>';
  }
  const step = state.stage === 'gist' ? 'Шаг 1 из 2' : state.stage === 'question' ? 'Шаг 2 из 2' : '';
  screen('Прочитай и ответь',step,content,focus);
}

function listenTasks(topic) {
  const soundKey = word => word.syllables.map((syllable,index) => syllable + word.tones[index]).join(' ');
  const groups = topic === 'numbers' ? NUMBER_GROUPS : [{pool:WORDS, targets:4}, {pool:PHRASES, targets:4}];
  return shuffled(groups.flatMap(({pool,targets}) => {
    const weighted = byPractice('listening',pool.slice().sort((a,b) => PRIORITY.includes(b.id) - PRIORITY.includes(a.id)));
    return weighted.slice(0,targets).map(word => {
      const related = pool.filter(item => soundKey(item) !== soundKey(word)).sort((a,b) =>
        Math.abs(a.hanzi.length-word.hanzi.length) - Math.abs(b.hanzi.length-word.hanzi.length)
      );
      const used = new Set();
      const wrong = shuffled(related.slice(0,12)).filter(item => {
        const key = soundKey(item);
        if (used.has(key)) return false;
        used.add(key);
        return true;
      }).slice(0,3);
      return {word, options:shuffled([word,...wrong])};
    });
  }));
}

function startListening() {
  state = {mode:'listening',topic:state.topic,tasks:listenTasks(state.topic),number:0,correct:0};
  nextListening();
}

function nextListening() {
  state.question = state.tasks[state.number++];
  if (!state.question) {
    completed('Аудирование · раунд завершён', state.correct + ' из ' + state.tasks.length + ' верно');
    return;
  }
  state.heard = false;
  state.selected = null;
  renderListening();
}

function renderListening() {
  const question = state.question;
  const checked = state.selected !== null;
  const options = question.options.map((word,index) => '<button class="choice hz' +
    (checked && word.id === question.word.id ? ' correct' : '') +
    (checked && index === state.selected && word.id !== question.word.id ? ' miss' : '') +
    '" type="button" lang="zh-CN" data-action="listen-choice" data-index="' + index + '"' +
    (!state.heard || checked ? ' disabled' : '') + '>' + esc(word.hanzi) + '</button>').join('');
  const body = '<div class="panel stack"><p>Послушай и выбери, что прозвучало.</p>' +
    button(state.heard ? '♪ Послушать ещё раз' : '♪ Послушать','listen-audio','primary listen','id="listen-button"') +
    (state.audioError ? '<p class="feedback review">Озвучка недоступна в этом браузере. На устройстве нужен китайский голос.</p>' : '') +
    '<div class="choices">' + options + '</div>' +
    (checked ? '<div class="feedback' + (state.wasCorrect ? '' : ' review') + '" role="status"><p>' +
      esc(question.word.pinyin) + ' · ' + esc(question.word.russian) + '</p></div>' +
      '<div class="actions">' + button('Дальше','listen-next','primary','id="listen-next"') + '</div>' : '') +
    '</div>';
  screen('Узнай на слух',state.number+' из '+state.tasks.length,body,checked ? 'listen-next' : '');
}

function answerListening(index) {
  if (!state.heard || state.selected !== null) return;
  state.selected = index;
  const {word,options} = state.question;
  state.wasCorrect = word.id === options[index].id;
  if (state.wasCorrect) state.correct++;
  record('listening',word,state.wasCorrect);
  renderListening();
}

const BEGIN = {
  trios:startTrios, tones:startTones, order:startOrderRound, 'order-2':startOrderRound, 'order-3':startOrderRound,
  reading:startReading, listening:startListening,
};

const ACTIONS = {
  home,
  'test-audio':() => say('你好'),
  open:element => intro(element.dataset.mode),
  topic:element => { state.topic = element.dataset.topic; renderIntro(); },
  begin:() => BEGIN[state.mode]?.(),
  trio:element => selectTrio(Number(element.dataset.index)),
  'trio-audio':() => say(state.recent.hanzi),
  'tone-pick':element => {
    const {index,tone} = element.dataset;
    state.tones[Number(index)] = Number(tone);
    renderTone();
    app.querySelector('[data-action="tone-pick"][data-index="'+index+'"][data-tone="'+tone+'"]')?.focus({preventScroll:true});
  },
  'tone-check':() => checkTones(false),
  'tone-skip':() => checkTones(true),
  'tone-next':nextTone,
  'tone-audio':() => say(state.current.word.hanzi),
  'order-add':element => { state.chosen.push(Number(element.dataset.index)); state.result = ''; renderOrder(); },
  'order-remove':element => { state.chosen.splice(Number(element.dataset.index),1); state.result = ''; renderOrder(); },
  'order-clear':() => { state.chosen = []; state.result = ''; renderOrder(); },
  'order-check':() => checkOrder(false),
  'order-answer':() => checkOrder(true),
  'order-next':nextOrder,
  'order-audio':() => say(state.orderAnswer),
  'reading-character':element => showReadingCharacter(Number(element.dataset.line),Number(element.dataset.index)),
  'reading-pinyin':() => showReadingHint(1),
  'reading-translation':() => showReadingHint(2),
  'reading-gist':element => {
    state.gistChoice = state.story.gist.choices[Number(element.dataset.index)];
    state.stage = 'question';
    renderReading();
    document.getElementById('story-question')?.scrollIntoView({block:'nearest'});
  },
  'reading-choice':element => {
    state.selected = state.story.choices[Number(element.dataset.index)];
    state.stage = 'answer';
    renderReading();
  },
  'listen-audio':() => {
    state.heard = say(state.question.word.hanzi);
    state.audioError = !state.heard;
    renderListening();
    document.getElementById('listen-button')?.focus({preventScroll:true});
  },
  'listen-choice':element => answerListening(Number(element.dataset.index)),
  'listen-next':nextListening
};

document.addEventListener('click', event => {
  const control = event.target.closest('button[data-action]');
  if (control && !control.disabled) ACTIONS[control.dataset.action]?.(control);
});

document.addEventListener('submit', event => {
  if (event.target.id === 'letter-form') {
    event.preventDefault();
    checkLetters(document.getElementById('pinyin'));
  }
});

home();

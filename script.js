const PASSAGES = {
  timed: [
    "The sun had barely risen when Meera reached the library. She spread her notes across the long wooden table, the kind worn smooth by a hundred thousand elbows, and began her daily ritual of reading before the world grew too loud. She believed that the first hour of studying set the tone for the entire day, and she was usually right.",
    "Engineering is not just about building things. It is about asking the right questions before a single line is drawn or a component is chosen. The best engineers spend more time thinking than doing, more time questioning than answering, and more time listening to the problem than speaking about the solution.",
    "A campus is a living thing. Between classes it breathes — students move like cells through corridors, cafeterias hum with argument and laughter, and somewhere a professor paces an empty lecture hall rehearsing a point she has made a hundred times but never quite perfectly. Every day is both routine and entirely new.",
    "The programming assignment sat open on the screen. Ravi had been staring at it for forty minutes, not because he did not understand the problem but because he understood it too well. The elegant solution was right there, half-formed in his mind, and the hard part was translating thought into code without losing any of its clarity.",
    "Deadlines are not the enemy of creativity. They are its sharpest tool. Without a deadline, a project becomes an idea that merely grows larger without growing better. With one, every hour has weight, every decision has consequence, and the mind discovers reserves of focus it never knew it had.",
    "She read the same paragraph four times, each time catching something new. That is the nature of a well-written sentence — it does not give itself up all at once. It rewards a second reading, then a third, like a corridor that keeps revealing new doors the longer you walk it.",
    "The best way to learn a subject deeply is to teach it to someone who knows nothing about it. The gaps in your understanding become obvious immediately. The places where you hand-wave or skip steps expose themselves. It is humbling, instructive, and one of the most efficient study techniques ever discovered.",
    "Data does not speak for itself. Someone must choose what to measure, how to display it, and which story to tell. The same numbers can support entirely opposite conclusions depending on the frame around them. This is why statistical literacy matters as much as mathematical fluency — perhaps more.",
  ],
  quotes: [
    { text: "An investment in knowledge pays the best interest.", author: "Benjamin Franklin" },
    { text: "The more that you read, the more things you will know. The more that you learn, the more places you'll go.", author: "Dr. Seuss" },
    { text: "Education is the passport to the future, for tomorrow belongs to those who prepare for it today.", author: "Malcolm X" },
    { text: "Live as if you were to die tomorrow. Learn as if you were to live forever.", author: "Mahatma Gandhi" },
    { text: "The beautiful thing about learning is that no one can take it away from you.", author: "B.B. King" },
    { text: "Education is not the filling of a pail, but the lighting of a fire.", author: "W.B. Yeats" },
    { text: "Intellectual growth should commence at birth and cease only at death.", author: "Albert Einstein" },
    { text: "The mind is not a vessel to be filled but a fire to be kindled.", author: "Plutarch" },
  ]
};

const FEEDBACK = (wpm) => {
  if (wpm >= 100) return "Blazing fast! You're in elite territory — most professional typists top out around here.";
  if (wpm >= 80) return "Excellent! You're well above average and almost certainly the fastest in the room.";
  if (wpm >= 60) return "Great work. You've crossed the comfort zone — this is where efficiency really kicks in.";
  if (wpm >= 40) return "Solid effort. You're at average typing speed. A little daily practice will push you past 60 quickly.";
  if (wpm >= 25) return "Good start! Focus on accuracy first — speed follows naturally when you stop second-guessing yourself.";
  return "Keep going! Every session builds muscle memory. The improvement between your first and tenth attempt is dramatic.";
};

// State
let state = {
  text: '',
  input: '',
  started: false,
  finished: false,
  startTime: null,
  duration: 30,
  timeLeft: 30,
  timerInterval: null,
  errors: 0,
  totalKeystrokes: 0,
  isQuote: false,
  currentQuote: null,
  bestWpm: parseInt(localStorage.getItem('ct_best_wpm') || '0'),
  sessions: parseInt(localStorage.getItem('ct_sessions') || '0'),
};

// DOM
const textDisplay = document.getElementById('text-display');
const hiddenInput = document.getElementById('hidden-input');
const timerDisplay = document.getElementById('timer-display');
const liveWpm = document.getElementById('live-wpm');
const progressFill = document.getElementById('progress-fill');
const progressPct = document.getElementById('progress-pct');
const typingStage = document.getElementById('typing-stage');
const startBtn = document.getElementById('start-btn');

function setMode(btn) {
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  state.duration = parseInt(btn.dataset.duration);
  state.isQuote = (state.duration === 0);
  resetTest();
}

function loadPassage() {
  if (state.isQuote) {
    const q = PASSAGES.quotes[Math.floor(Math.random() * PASSAGES.quotes.length)];
    state.currentQuote = q;
    state.text = q.text;
    state.duration = 999;
    timerDisplay.textContent = '∞';
    timerDisplay.style.fontSize = '2rem';
  } else {
    state.text = PASSAGES.timed[Math.floor(Math.random() * PASSAGES.timed.length)];
    timerDisplay.style.fontSize = '2.8rem';
  }
  renderText();
}

function renderText() {
  textDisplay.innerHTML = '';
  for (let i = 0; i < state.text.length; i++) {
    const span = document.createElement('span');
    span.className = 'char' + (state.text[i] === ' ' ? ' space' : '');
    span.dataset.index = i;
    span.textContent = state.text[i];
    if (i === 0) span.classList.add('cursor');
    textDisplay.appendChild(span);
  }
}

function updateDisplay(inputVal) {
  const chars = textDisplay.querySelectorAll('.char');
  let errorCount = 0;

  chars.forEach((span, i) => {
    span.classList.remove('correct', 'wrong', 'cursor');
    if (i < inputVal.length) {
      if (inputVal[i] === state.text[i]) {
        span.classList.add('correct');
      } else {
        span.classList.add('wrong');
        errorCount++;
      }
    } else if (i === inputVal.length) {
      span.classList.add('cursor');
    }
  });

  state.errors = errorCount;

  // Progress
  const pct = Math.round((inputVal.length / state.text.length) * 100);
  progressFill.style.width = pct + '%';
  progressPct.textContent = pct + '%';

  // Scroll cursor into view gently
  const cursorEl = textDisplay.querySelector('.cursor');
  if (cursorEl) {
    cursorEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  // Check completion
  if (inputVal.length >= state.text.length) {
    if (state.isQuote) endTest();
  }
}

function calcWpm() {
  if (!state.startTime) return 0;
  const elapsed = (Date.now() - state.startTime) / 1000 / 60;
  const words = state.input.trim().split(/\s+/).filter(w => w).length;
  return elapsed > 0 ? Math.round(words / elapsed) : 0;
}

function calcAccuracy() {
  const typed = hiddenInput.value;
  if (!typed.length) return 100;
  let correct = 0;
  for (let i = 0; i < typed.length; i++) {
    if (typed[i] === state.text[i]) correct++;
  }
  return Math.round((correct / typed.length) * 100);
}

function startTest() {
  if (state.started) return;
  state.started = true;
  state.startTime = Date.now();
  startBtn.textContent = 'Running…';
  startBtn.disabled = true;

  if (!state.isQuote) {
    state.timeLeft = state.duration;
    timerDisplay.textContent = state.timeLeft;
    state.timerInterval = setInterval(() => {
      state.timeLeft--;
      timerDisplay.textContent = state.timeLeft;
      if (state.timeLeft <= 10) timerDisplay.classList.add('urgent');
      if (state.timeLeft <= 0) endTest();
      // update live wpm every tick
      const w = calcWpm();
      liveWpm.textContent = w || '—';
    }, 1000);
  }

  focusInput();
}

function onInput(e) {
  if (state.finished) return;
  const val = hiddenInput.value;
  state.input = val;
  state.totalKeystrokes++;

  if (!state.started) startTest();

  updateDisplay(val);

  const w = calcWpm();
  if (state.started && state.startTime) {
    liveWpm.textContent = w || '—';
  }
}

function endTest() {
  if (state.finished) return;
  state.finished = true;
  clearInterval(state.timerInterval);
  hiddenInput.removeEventListener('input', onInput);
  typingStage.classList.remove('active');

  const wpm = calcWpm();
  const acc = calcAccuracy();
  const typed = hiddenInput.value;

  // Update session stats
  state.sessions++;
  localStorage.setItem('ct_sessions', state.sessions);
  document.getElementById('session-count').textContent = state.sessions;

  if (wpm > state.bestWpm) {
    state.bestWpm = wpm;
    localStorage.setItem('ct_best_wpm', wpm);
    document.getElementById('best-wpm-display').textContent = wpm;
  }

  showResults(wpm, acc, typed.length, state.errors);
}

function showResults(wpm, acc, chars, errors) {
  document.getElementById('results-wpm-title').textContent = wpm + ' wpm';
  document.getElementById('res-wpm').textContent = wpm;
  document.getElementById('res-acc').innerHTML = acc + '<span>%</span>';
  document.getElementById('res-chars').textContent = chars;
  document.getElementById('res-errors').textContent = errors;
  document.getElementById('results-message').textContent = FEEDBACK(wpm);
  document.getElementById('results-overlay').classList.add('show');
}

function closeResults() {
  document.getElementById('results-overlay').classList.remove('show');
  resetTest();
}

function resetTest() {
  clearInterval(state.timerInterval);
  hiddenInput.removeEventListener('input', onInput);
  hiddenInput.value = '';

  state.started = false;
  state.finished = false;
  state.startTime = null;
  state.input = '';
  state.errors = 0;
  state.totalKeystrokes = 0;
  state.timeLeft = state.duration;

  timerDisplay.classList.remove('urgent');
  timerDisplay.textContent = state.isQuote ? '∞' : state.duration;
  timerDisplay.style.fontSize = state.isQuote ? '2rem' : '2.8rem';
  liveWpm.textContent = '—';
  progressFill.style.width = '0%';
  progressPct.textContent = '0%';
  startBtn.textContent = 'Start test';
  startBtn.disabled = false;
  typingStage.classList.remove('active');
  typingStage.classList.add('blur-state');

  document.getElementById('results-overlay').classList.remove('show');

  loadPassage();
}

function focusInput() {
  hiddenInput.addEventListener('input', onInput);
  hiddenInput.focus();
  typingStage.classList.remove('blur-state');
  typingStage.classList.add('active');
  if (!state.started) startTest();
}

function escHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// Keyboard shortcuts
document.addEventListener('keydown', e => {
  if (e.key === 'Tab') {
    e.preventDefault();
    resetTest();
  }
  if (e.key === 'Escape') {
    clearInterval(state.timerInterval);
    resetTest();
  }
  // Focus when typing starts on stage
  if (!state.started && !typingStage.classList.contains('active')) {
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      focusInput();
    }
  }
});

// Init
function init() {
  document.getElementById('best-wpm-display').textContent = state.bestWpm || '—';
  document.getElementById('session-count').textContent = state.sessions;
  loadPassage();
  typingStage.addEventListener('click', focusInput);
}

init();
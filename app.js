// ============================================
// WORKOUT TRACKER - PWA
// localStorage tabanlı, offline-first, iOS ready
// ============================================

// ---------- STATE & STORAGE ----------
const STORAGE_KEYS = {
  WORKOUTS: 'wt_workouts',
  PROGRAMS: 'wt_programs',
  HISTORY: 'wt_history',
  SETTINGS: 'wt_settings',
  BODYWEIGHT_LOGS: 'wt_bodyweight_logs',
};

const defaultSettings = {
  bodyWeight: null,
  bodyHeight: null,
  bodyAge: null,
  bodyGender: 'male',
  defaultRest: 90,
  hapticFeedback: true,
  soundAlerts: false,
};

let state = {
  workouts: [],
  programs: [],
  history: [],
  settings: { ...defaultSettings },
  bodyWeightLogs: [],
  activeWorkout: null,
  workoutStartTime: null,
  timerInterval: null,
};

function loadState() {
  try {
    state.workouts = JSON.parse(localStorage.getItem(STORAGE_KEYS.WORKOUTS) || '[]');
    state.programs = JSON.parse(localStorage.getItem(STORAGE_KEYS.PROGRAMS) || '[]');
    state.history = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || '[]');
    state.settings = { ...defaultSettings, ...JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || '{}') };
    state.bodyWeightLogs = JSON.parse(localStorage.getItem(STORAGE_KEYS.BODYWEIGHT_LOGS) || '[]');
  } catch (e) {
    console.error('Load error:', e);
  }
  applySettings();
}

function saveState() {
  localStorage.setItem(STORAGE_KEYS.WORKOUTS, JSON.stringify(state.workouts));
  localStorage.setItem(STORAGE_KEYS.PROGRAMS, JSON.stringify(state.programs));
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(state.history));
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(state.settings));
  localStorage.setItem(STORAGE_KEYS.BODYWEIGHT_LOGS, JSON.stringify(state.bodyWeightLogs));
}

function applySettings() {
  document.getElementById('bodyWeight').value = state.settings.bodyWeight || '';
  document.getElementById('bodyHeight').value = state.settings.bodyHeight || '';
  document.getElementById('bodyAge').value = state.settings.bodyAge || '';
  document.getElementById('bodyGender').value = state.settings.bodyGender;
  document.getElementById('defaultRest').value = state.settings.defaultRest;
  document.getElementById('hapticFeedback').checked = state.settings.hapticFeedback;
  document.getElementById('soundAlerts').checked = state.settings.soundAlerts;
}

// ---------- UTILITIES ----------
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

function formatDate(date = new Date(), options = {}) {
  const defaultOpts = { day: '2-digit', month: '2-digit', year: 'numeric', ...options };
  return date.toLocaleDateString('tr-TR', defaultOpts);
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function formatDateTime(date) {
  return `${formatDate(date)} ${date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`;
}

function haptic(type = 'light') {
  if (!state.settings.hapticFeedback) return;
  if (navigator.vibrate) {
    const patterns = { light: 10, medium: 20, heavy: 30, success: [10, 50, 10], error: [50, 50, 50] };
    navigator.vibrate(patterns[type] || 10);
  }
}

function playSound(freq = 800, duration = 100) {
  if (!state.settings.soundAlerts) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = freq;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration / 1000);
    osc.start();
    osc.stop(ctx.currentTime + duration / 1000);
  } catch (e) { /* ignore */ }
}

function toast(message, type = 'success') {
  const container = $('#toastContainer');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

// ---------- 1RM CALCULATIONS ----------
// Epley formula: 1RM = weight * (1 + reps/30)
function calculate1RM(weight, reps) {
  if (!weight || !reps || reps <= 0) return 0;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

// Brzycki formula (alternative): 1RM = weight * 36 / (37 - reps)
function calculate1RMBrzycki(weight, reps) {
  if (!weight || !reps || reps >= 37) return 0;
  return Math.round(weight * 36 / (37 - reps) * 10) / 10;
}

// Estimate reps at target weight
function estimateReps(weight, targetWeight) {
  if (!weight || !targetWeight || targetWeight >= weight) return 1;
  const rm1 = calculate1RM(weight, 10); // rough estimate
  return Math.max(1, Math.round(30 * (rm1 / targetWeight - 1)));
}

// Volume calculation
function calculateVolume(sets) {
  return sets.reduce((sum, s) => sum + (s.weight * s.reps), 0);
}

// ---------- EXERCISE DATABASE ----------
const EXERCISE_DB = [
  // Compound - Push
  { name: 'Bench Press', category: 'compound', muscleGroup: 'chest', equipment: 'barbell', type: 'weight' },
  { name: 'Incline Bench Press', category: 'compound', muscleGroup: 'chest', equipment: 'barbell', type: 'weight' },
  { name: 'Decline Bench Press', category: 'compound', muscleGroup: 'chest', equipment: 'barbell', type: 'weight' },
  { name: 'Dumbbell Bench Press', category: 'compound', muscleGroup: 'chest', equipment: 'dumbbell', type: 'weight' },
  { name: 'Incline DB Press', category: 'compound', muscleGroup: 'chest', equipment: 'dumbbell', type: 'weight' },
  { name: 'Push Press', category: 'compound', muscleGroup: 'shoulders', equipment: 'barbell', type: 'weight' },
  { name: 'Overhead Press', category: 'compound', muscleGroup: 'shoulders', equipment: 'barbell', type: 'weight' },
  { name: 'Dumbbell Shoulder Press', category: 'compound', muscleGroup: 'shoulders', equipment: 'dumbbell', type: 'weight' },
  { name: 'Arnold Press', category: 'compound', muscleGroup: 'shoulders', equipment: 'dumbbell', type: 'weight' },
  { name: 'Dip', category: 'compound', muscleGroup: 'chest', equipment: 'bodyweight', type: 'bodyweight' },
  { name: 'Weighted Dip', category: 'compound', muscleGroup: 'chest', equipment: 'bodyweight', type: 'weight' },
  { name: 'Pike Push-up', category: 'compound', muscleGroup: 'shoulders', equipment: 'bodyweight', type: 'bodyweight' },

  // Compound - Pull
  { name: 'Pull-up', category: 'compound', muscleGroup: 'back', equipment: 'bodyweight', type: 'bodyweight' },
  { name: 'Weighted Pull-up', category: 'compound', muscleGroup: 'back', equipment: 'bodyweight', type: 'weight' },
  { name: 'Chin-up', category: 'compound', muscleGroup: 'back', equipment: 'bodyweight', type: 'bodyweight' },
  { name: 'Barbell Row', category: 'compound', muscleGroup: 'back', equipment: 'barbell', type: 'weight' },
  { name: 'Dumbbell Row', category: 'compound', muscleGroup: 'back', equipment: 'dumbbell', type: 'weight' },
  { name: 'T-Bar Row', category: 'compound', muscleGroup: 'back', equipment: 'machine', type: 'weight' },
  { name: 'Deadlift', category: 'compound', muscleGroup: 'back', equipment: 'barbell', type: 'weight' },
  { name: 'Romanian Deadlift', category: 'compound', muscleGroup: 'hamstrings', equipment: 'barbell', type: 'weight' },

  // Compound - Legs
  { name: 'Squat', category: 'compound', muscleGroup: 'quads', equipment: 'barbell', type: 'weight' },
  { name: 'Front Squat', category: 'compound', muscleGroup: 'quads', equipment: 'barbell', type: 'weight' },
  { name: 'Bulgarian Split Squat', category: 'compound', muscleGroup: 'quads', equipment: 'dumbbell', type: 'weight' },
  { name: 'Lunge', category: 'compound', muscleGroup: 'quads', equipment: 'dumbbell', type: 'weight' },
  { name: 'Hip Thrust', category: 'compound', muscleGroup: 'glutes', equipment: 'barbell', type: 'weight' },

  // Machine - Push
  { name: 'Chest Press Machine', category: 'machine', muscleGroup: 'chest', equipment: 'machine', type: 'weight' },
  { name: 'Incline Chest Press Machine', category: 'machine', muscleGroup: 'chest', equipment: 'machine', type: 'weight' },
  { name: 'Pec Deck / Fly Machine', category: 'machine', muscleGroup: 'chest', equipment: 'machine', type: 'weight' },
  { name: 'Shoulder Press Machine', category: 'machine', muscleGroup: 'shoulders', equipment: 'machine', type: 'weight' },
  { name: 'Lateral Raise Machine', category: 'machine', muscleGroup: 'shoulders', equipment: 'machine', type: 'weight' },
  { name: 'Tricep Pushdown Machine', category: 'machine', muscleGroup: 'triceps', equipment: 'machine', type: 'weight' },
  { name: 'Tricep Dip Machine', category: 'machine', muscleGroup: 'triceps', equipment: 'machine', type: 'weight' },

  // Machine - Pull
  { name: 'Lat Pulldown', category: 'machine', muscleGroup: 'back', equipment: 'machine', type: 'weight' },
  { name: 'Seated Cable Row', category: 'machine', muscleGroup: 'back', equipment: 'machine', type: 'weight' },
  { name: 'Chest Supported Row Machine', category: 'machine', muscleGroup: 'back', equipment: 'machine', type: 'weight' },
  { name: 'Face Pull', category: 'machine', muscleGroup: 'rear-delt', equipment: 'machine', type: 'weight' },
  { name: 'Bicep Curl Machine', category: 'machine', muscleGroup: 'biceps', equipment: 'machine', type: 'weight' },
  { name: 'Preacher Curl Machine', category: 'machine', muscleGroup: 'biceps', equipment: 'machine', type: 'weight' },

  // Machine - Legs
  { name: 'Leg Press', category: 'machine', muscleGroup: 'quads', equipment: 'machine', type: 'weight' },
  { name: 'Leg Extension', category: 'machine', muscleGroup: 'quads', equipment: 'machine', type: 'weight' },
  { name: 'Leg Curl (Lying)', category: 'machine', muscleGroup: 'hamstrings', equipment: 'machine', type: 'weight' },
  { name: 'Leg Curl (Seated)', category: 'machine', muscleGroup: 'hamstrings', equipment: 'machine', type: 'weight' },
  { name: 'Calf Raise Machine', category: 'machine', muscleGroup: 'calves', equipment: 'machine', type: 'weight' },
  { name: 'Hack Squat', category: 'machine', muscleGroup: 'quads', equipment: 'machine', type: 'weight' },
  { name: 'Hip Abduction Machine', category: 'machine', muscleGroup: 'glutes', equipment: 'machine', type: 'weight' },
  { name: 'Hip Adduction Machine', category: 'machine', muscleGroup: 'glutes', equipment: 'machine', type: 'weight' },

  // Isolation - Free Weight
  { name: 'Dumbbell Fly', category: 'isolation', muscleGroup: 'chest', equipment: 'dumbbell', type: 'weight' },
  { name: 'Cable Fly', category: 'isolation', muscleGroup: 'chest', equipment: 'machine', type: 'weight' },
  { name: 'Lateral Raise', category: 'isolation', muscleGroup: 'shoulders', equipment: 'dumbbell', type: 'weight' },
  { name: 'Front Raise', category: 'isolation', muscleGroup: 'shoulders', equipment: 'dumbbell', type: 'weight' },
  { name: 'Rear Delt Fly', category: 'isolation', muscleGroup: 'rear-delt', equipment: 'dumbbell', type: 'weight' },
  { name: 'Tricep Extension', category: 'isolation', muscleGroup: 'triceps', equipment: 'dumbbell', type: 'weight' },
  { name: 'Skullcrusher', category: 'isolation', muscleGroup: 'triceps', equipment: 'barbell', type: 'weight' },
  { name: 'Bicep Curl', category: 'isolation', muscleGroup: 'biceps', equipment: 'dumbbell', type: 'weight' },
  { name: 'Hammer Curl', category: 'isolation', muscleGroup: 'biceps', equipment: 'dumbbell', type: 'weight' },
  { name: 'Concentration Curl', category: 'isolation', muscleGroup: 'biceps', equipment: 'dumbbell', type: 'weight' },

  // Core
  { name: 'Plank', category: 'core', muscleGroup: 'core', equipment: 'bodyweight', type: 'time' },
  { name: 'Hanging Leg Raise', category: 'core', muscleGroup: 'core', equipment: 'bodyweight', type: 'reps' },
  { name: 'Ab Wheel Rollout', category: 'core', muscleGroup: 'core', equipment: 'other', type: 'reps' },
  { name: 'Russian Twist', category: 'core', muscleGroup: 'core', equipment: 'bodyweight', type: 'reps' },

  // Cardio
  { name: 'Running', category: 'cardio', muscleGroup: 'cardio', equipment: 'bodyweight', type: 'time' },
  { name: 'Cycling', category: 'cardio', muscleGroup: 'cardio', equipment: 'machine', type: 'time' },
  { name: 'Rowing', category: 'cardio', muscleGroup: 'cardio', equipment: 'machine', type: 'time' },
];

function getExerciseInfo(name) {
  return EXERCISE_DB.find(e => e.name.toLowerCase() === name.toLowerCase()) || { name, category: 'custom', muscleGroup: 'other', equipment: 'other', type: 'weight' };
}

function getExerciseSuggestions(query) {
  const q = query.toLowerCase();
  return EXERCISE_DB
    .filter(e => e.name.toLowerCase().includes(q))
    .slice(0, 8)
    .map(e => e.name);
}

// ---------- RENDER FUNCTIONS ----------
function renderTodayWorkout() {
  const container = $('#todayWorkout');
  const today = formatDate();
  const todayWorkout = state.workouts.find(w => w.date === today);

  if (!todayWorkout) {
    container.innerHTML = `
      <div class="workout-empty">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
          <polyline points="17 8 12 3 7 8"></polyline>
          <line x1="12" y1="3" x2="12" y2="15"></line>
        </svg>
        <p>Bugün için planlanmış antrenman yok</p>
        <button class="btn btn-primary" style="margin-top: 12px;" id="createTodayBtn">Program Seç ve Başlat</button>
      </div>
    `;
    $('#createTodayBtn')?.addEventListener('click', () => openProgramModal());
    return;
  }

  const program = state.programs.find(p => p.id === todayWorkout.programId);
  container.innerHTML = `
    <div class="workout-info">
      <h3>${program?.name || 'Özel Antrenman'}</h3>
      <div class="workout-meta">
        <span>${todayWorkout.exercises?.length || 0} Egzersiz</span>
        <span>${todayWorkout.exercises?.reduce((sum, ex) => sum + (ex.sets?.length || 0), 0) || 0} Set</span>
      </div>
    </div>
    <div class="workout-exercises">
      ${todayWorkout.exercises.map((ex, i) => `
        <div class="workout-exercise-item">
          <span class="workout-exercise-name">${ex.name}</span>
          <span class="workout-exercise-sets">${ex.sets?.length || 0} set</span>
        </div>
      `).join('')}
    </div>
  `;
}

function renderPrograms() {
  const container = $('#programsList');
  container.innerHTML = state.programs.map(p => `
    <div class="program-card" data-id="${p.id}">
      <div class="program-name">${p.name}</div>
      <div class="program-exercise-count">${p.exercises?.length || 0} egzersiz · ${p.exercises?.reduce((s, e) => s + (e.targetSets || 3), 0)} set</div>
    </div>
  `).join('') + `
    <div class="program-card new-program" id="newProgramCard">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="12" y1="5" x2="12" y2="19"></line>
        <line x1="5" y1="12" x2="19" y2="12"></line>
      </svg>
      <span>Yeni Program</span>
    </div>
  `;

  $$('.program-card[data-id]').forEach(card => {
    card.addEventListener('click', () => startWorkoutFromProgram(card.dataset.id));
  });
  $('#newProgramCard')?.addEventListener('click', () => openProgramModal());
}

function renderHistory() {
  const container = $('#historyList');
  if (state.history.length === 0) {
    container.innerHTML = '<p style="color: var(--fg-secondary); text-align: center; padding: 24px;">Henüz antrenman geçmişi yok</p>';
    return;
  }
  container.innerHTML = state.history
    .slice()
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 20)
    .map(h => {
      const totalVolume = h.exercises?.reduce((sum, ex) => sum + calculateVolume(ex.sets || []), 0) || 0;
      const totalSets = h.exercises?.reduce((sum, ex) => sum + (ex.sets?.length || 0), 0) || 0;
      return `
        <div class="history-item">
          <div>
            <div class="history-date">${formatDate(new Date(h.date))}</div>
            <div class="history-details">
              <span>${h.programName || 'Özel'}</span>
              <span>${h.exercises?.length || 0} egzersiz · ${totalSets} set · ${Math.round(totalVolume)} kg vol.</span>
              <span>${h.duration ? formatTime(h.duration) : ''}</span>
            </div>
          </div>
        </div>
      `;
    }).join('');
}

// ---------- ACTIVE WORKOUT ----------
function startWorkoutFromProgram(programId) {
  const program = state.programs.find(p => p.id === programId);
  if (!program) return;

  state.activeWorkout = {
    id: Date.now().toString(),
    programId: program.id,
    programName: program.name,
    date: formatDate(),
    startTime: new Date().toISOString(),
    exercises: program.exercises.map(ex => ({
      ...ex,
      sets: ex.targetSets ? Array(ex.targetSets).fill(null).map((_, i) => ({
        setNumber: i + 1,
        targetWeight: ex.targetWeight || 0,
        targetReps: ex.targetReps || 0,
        weight: 0,
        reps: 0,
        completed: false,
        rpe: 0,
      })) : [],
    })),
  };
  state.workoutStartTime = Date.now();
  showWorkoutView();
  startTimer();
}

function showWorkoutView() {
  $('#mainView').classList.add('hidden');
  $('#workoutView').classList.remove('hidden');
  renderActiveWorkout();
}

function exitWorkoutView() {
  if (state.timerInterval) clearInterval(state.timerInterval);
  state.activeWorkout = null;
  state.workoutStartTime = null;
  $('#workoutView').classList.add('hidden');
  $('#mainView').classList.remove('hidden');
  renderTodayWorkout();
}

function startTimer() {
  if (state.timerInterval) clearInterval(state.timerInterval);
  state.timerInterval = setInterval(() => {
    const elapsed = Math.floor((Date.now() - state.workoutStartTime) / 1000);
    $('#workoutTimer').textContent = formatTime(elapsed);
  }, 1000);
}

function renderActiveWorkout() {
  if (!state.activeWorkout) return;
  $('#activeWorkoutName').textContent = state.activeWorkout.programName;

  const container = $('#exerciseList');
  container.innerHTML = state.activeWorkout.exercises.map((ex, exIdx) => `
    <div class="exercise-card" data-ex-idx="${exIdx}">
      <div class="exercise-header">
        <span class="exercise-name">${ex.name} <span style="font-size:11px;color:var(--fg-tertiary);font-weight:400;">(${getExerciseInfo(ex.name).category})</span></span>
        <div class="exercise-actions">
          <button class="icon-btn add-set-btn" data-ex-idx="${exIdx}" aria-label="Set ekle">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          </button>
          <button class="icon-btn delete-ex-btn" data-ex-idx="${exIdx}" aria-label="Egzersiz sil">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
          </button>
        </div>
      </div>
      <div class="exercise-sets">
        ${ex.sets.map((set, setIdx) => `
          <div class="set-row ${set.completed ? 'completed' : ''}" data-set-idx="${setIdx}">
            <span class="set-number">${set.setNumber}</span>
            <input type="number" class="set-input set-weight" placeholder="kg" step="0.5" min="0" value="${set.weight || ''}" data-field="weight" ${set.completed ? 'readonly' : ''}>
            <span class="set-unit">kg</span>
            <input type="number" class="set-input set-reps" placeholder="tekrar" min="0" value="${set.reps || ''}" data-field="reps" ${set.completed ? 'readonly' : ''}>
            <span class="set-unit">rep</span>
            <button class="set-complete-btn ${set.completed ? 'completed' : ''}" data-set-idx="${setIdx}" ${set.completed ? 'disabled' : ''}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
            </button>
          </div>
        `).join('')}
        <div class="add-set-row">
          <button class="add-set-btn" data-ex-idx="${exIdx}">+ Set Ekle</button>
        </div>
      </div>
    </div>
  `).join('');

  // Bind events
  $$('.set-input').forEach(input => {
    input.addEventListener('change', e => {
      const exIdx = parseInt(e.target.closest('.exercise-card').dataset.exIdx);
      const setIdx = parseInt(e.target.closest('.set-row').dataset.setIdx);
      const field = e.target.dataset.field;
      state.activeWorkout.exercises[exIdx].sets[setIdx][field] = parseFloat(e.target.value) || 0;
      updateSetRow(exIdx, setIdx);
    });
  });

  $$('.set-complete-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      const exIdx = parseInt(e.target.closest('.exercise-card').dataset.exIdx);
      const setIdx = parseInt(e.target.closest('.set-row').dataset.setIdx);
      completeSet(exIdx, setIdx);
    });
  });

  $$('.add-set-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      const exIdx = parseInt(e.target.dataset.exIdx);
      addSetToExercise(exIdx);
    });
  });

  $$('.delete-ex-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      const exIdx = parseInt(e.target.closest('.exercise-card').dataset.exIdx);
      deleteExercise(exIdx);
    });
  });
}

function updateSetRow(exIdx, setIdx) {
  const set = state.activeWorkout.exercises[exIdx].sets[setIdx];
  const row = $(`.exercise-card[data-ex-idx="${exIdx}"] .set-row[data-set-idx="${setIdx}"]`);
  if (!row) return;

  const weightInput = row.querySelector('.set-weight');
  const repsInput = row.querySelector('.set-reps');
  const completeBtn = row.querySelector('.set-complete-btn');

  // Auto-calculate 1RM if both filled
  if (set.weight && set.reps) {
    const rm1 = calculate1RM(set.weight, set.reps);
    weightInput.title = `1RM: ${rm1} kg`;
    repsInput.title = `1RM: ${rm1} kg`;
  }

  if (set.completed) {
    row.classList.add('completed');
    completeBtn.classList.add('completed');
    completeBtn.disabled = true;
    weightInput.readOnly = true;
    repsInput.readOnly = true;
  }
}

function completeSet(exIdx, setIdx) {
  const set = state.activeWorkout.exercises[exIdx].sets[setIdx];
  if (!set.weight || !set.reps) {
    toast('Kilo ve tekrar girin', 'error');
    haptic('error');
    return;
  }
  set.completed = true;
  set.timestamp = new Date().toISOString();
  haptic('success');
  playSound(800, 100);
  renderActiveWorkout();
}

function addSetToExercise(exIdx) {
  const ex = state.activeWorkout.exercises[exIdx];
  const newSetNumber = ex.sets.length + 1;
  ex.sets.push({
    setNumber: newSetNumber,
    targetWeight: 0,
    targetReps: 0,
    weight: 0,
    reps: 0,
    completed: false,
    rpe: 0,
  });
  renderActiveWorkout();
}

function deleteExercise(exIdx) {
  if (state.activeWorkout.exercises.length <= 1) {
    toast('En az 1 egzersiz olmalı', 'error');
    return;
  }
  state.activeWorkout.exercises.splice(exIdx, 1);
  // Renumber
  state.activeWorkout.exercises.forEach((ex, i) => {
    ex.sets.forEach((set, si) => set.setNumber = si + 1);
  });
  renderActiveWorkout();
}

function finishWorkout() {
  if (!state.activeWorkout) return;

  const completedSets = state.activeWorkout.exercises.reduce((sum, ex) =>
    sum + ex.sets.filter(s => s.completed).length, 0);

  if (completedSets === 0) {
    toast('En az 1 set tamamlayın', 'error');
    haptic('error');
    return;
  }

  const duration = Math.floor((Date.now() - state.workoutStartTime) / 1000);
  state.activeWorkout.endTime = new Date().toISOString();
  state.activeWorkout.duration = duration;
  state.activeWorkout.completedSets = completedSets;
  state.activeWorkout.totalVolume = state.activeWorkout.exercises.reduce((sum, ex) =>
    sum + calculateVolume(ex.sets.filter(s => s.completed)), 0);

  // Save to history
  state.history.unshift({ ...state.activeWorkout });
  // Remove from today's planned if exists
  const today = formatDate();
  state.workouts = state.workouts.filter(w => w.date !== today || w.programId !== state.activeWorkout.programId);
  // Add as completed workout for today
  state.workouts.unshift({ ...state.activeWorkout, completed: true });

  saveState();
  haptic('success');
  playSound(600, 200);
  toast('Antrenman kaydedildi! 💪', 'success');

  exitWorkoutView();
  renderHistory();
  renderTodayWorkout();
}

// ---------- PROGRAM MODAL ----------
function openProgramModal(program = null) {
  const modal = $('#programModal');
  $('#programModalTitle').textContent = program ? 'Program Düzenle' : 'Yeni Program';
  $('#programName').value = program?.name || '';
  renderProgramExercises(program?.exercises || []);
  modal.dataset.editingId = program?.id || '';
  modal.showModal();
}

function renderProgramExercises(exercises) {
  const container = $('#programExercises');
  container.innerHTML = exercises.map((ex, idx) => `
    <div class="program-exercise-row" data-idx="${idx}">
      <input type="text" class="prog-ex-name" value="${ex.name}" placeholder="Egzersiz adı" list="exerciseList">
      <datalist id="exerciseList">
        ${EXERCISE_DB.map(e => `<option value="${e.name}">`).join('')}
      </datalist>
      <select class="prog-ex-sets">
        ${[3,4,5,6,8,10].map(n => `<option value="${n}" ${ex.targetSets === n ? 'selected' : ''}>${n} set</option>`).join('')}
      </select>
      <button class="remove-exercise-btn" data-idx="${idx}" aria-label="Sil">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
      </button>
    </div>
  `).join('');

  $$('.remove-exercise-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      const idx = parseInt(e.target.closest('.remove-exercise-btn').dataset.idx);
      removeProgramExercise(idx);
    });
  });
}

function removeProgramExercise(idx) {
  const rows = $$('#programExercises .program-exercise-row');
  const exercises = [...rows].map((row, i) => ({
    name: row.querySelector('.prog-ex-name').value,
    targetSets: parseInt(row.querySelector('.prog-ex-sets').value),
  }));
  exercises.splice(idx, 1);
  renderProgramExercises(exercises);
}

$('#addExerciseToProgramBtn')?.addEventListener('click', () => {
  const rows = $$('#programExercises .program-exercise-row');
  const exercises = [...rows].map(row => ({
    name: row.querySelector('.prog-ex-name').value,
    targetSets: parseInt(row.querySelector('.prog-ex-sets').value),
  }));
  exercises.push({ name: '', targetSets: 3 });
  renderProgramExercises(exercises);
});

$('#saveProgramBtn')?.addEventListener('click', () => {
  const name = $('#programName').value.trim();
  if (!name) { toast('Program adı girin', 'error'); return; }

  const rows = $$('#programExercises .program-exercise-row');
  const exercises = [...rows].map(row => ({
    name: row.querySelector('.prog-ex-name').value.trim(),
    targetSets: parseInt(row.querySelector('.prog-ex-sets').value),
  })).filter(ex => ex.name);

  if (exercises.length === 0) { toast('En az 1 egzersiz ekleyin', 'error'); return; }

  const editingId = $('#programModal').dataset.editingId;
  if (editingId) {
    const idx = state.programs.findIndex(p => p.id === editingId);
    if (idx >= 0) state.programs[idx] = { ...state.programs[idx], name, exercises };
  } else {
    state.programs.push({ id: Date.now().toString(), name, exercises, createdAt: new Date().toISOString() });
  }

  saveState();
  $('#programModal').close();
  renderPrograms();
  toast('Program kaydedildi', 'success');
});

// ---------- SETTINGS ----------
$('#settingsBtn')?.addEventListener('click', () => $('#settingsModal').showModal());

$('#settingsModal')?.addEventListener('submit', e => {
  e.preventDefault();
  state.settings.bodyWeight = parseFloat($('#bodyWeight').value) || null;
  state.settings.bodyHeight = parseFloat($('#bodyHeight').value) || null;
  state.settings.bodyAge = parseInt($('#bodyAge').value) || null;
  state.settings.bodyGender = $('#bodyGender').value;
  state.settings.defaultRest = parseInt($('#defaultRest').value) || 90;
  state.settings.hapticFeedback = $('#hapticFeedback').checked;
  state.settings.soundAlerts = $('#soundAlerts').checked;
  saveState();
  applySettings();
  $('#settingsModal').close();
  toast('Ayarlar kaydedildi', 'success');
});

// Body weight logging
$('#bodyWeight')?.addEventListener('change', e => {
  const val = parseFloat(e.target.value);
  if (val && val > 0) {
    state.bodyWeightLogs.push({ date: formatDate(), weight: val, timestamp: new Date().toISOString() });
    saveState();
  }
});

$('#exportDataBtn')?.addEventListener('click', () => {
  const data = {
    workouts: state.workouts,
    programs: state.programs,
    history: state.history,
    settings: state.settings,
    bodyWeightLogs: state.bodyWeightLogs,
    exportedAt: new Date().toISOString(),
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `workout-backup-${formatDate(new Date(), { year: 'numeric', month: '2-digit', day: '2-digit' })}.json`;
  a.click();
  URL.revokeObjectURL(url);
  toast('Yedek indirildi', 'success');
});

$('#clearDataBtn')?.addEventListener('click', () => {
  if (confirm('TÜM VERİLER SİLİNECEK. Emin misiniz?')) {
    Object.values(STORAGE_KEYS).forEach(k => localStorage.removeItem(k));
    loadState();
    renderAll();
    toast('Tüm veriler silindi', 'success');
  }
});

// ---------- INIT ----------
function renderAll() {
  renderTodayWorkout();
  renderPrograms();
  renderHistory();
}

function init() {
  loadState();
  renderAll();

  // Event listeners
  $('#startWorkoutBtn')?.addEventListener('click', () => openProgramModal());
  $('#addProgramBtn')?.addEventListener('click', () => openProgramModal());
  $('#exitWorkoutBtn')?.addEventListener('click', exitWorkoutView);
  $('#finishWorkoutBtn')?.addEventListener('click', finishWorkout);

  // PWA install prompt
  let deferredPrompt;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
  });

  // Service Worker registration
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

document.addEventListener('DOMContentLoaded', init);

// ---------- EXERCISE MODAL (for quick logging) ----------
// Can be expanded later for standalone exercise entry
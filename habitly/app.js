/**
 * Habitly - Week 4: Dark Mode, Animations, Mobile Polish & Accessibility
 * CodGen Frontend Development Internship
 *
 * Extends Weeks 1-3 with:
 * - Dark / Light theme management (localStorage "theme" + prefers-color-scheme)
 * - Staggered habit card entrance animations
 * - Complete button pop animation & streak bump feedback on state change
 * - Accessible ARIA attributes and keyboard interactions
 */

// ==========================================================
// 1. Constants & State Management
// ==========================================================

const STORAGE_KEY = 'habitly_habits_v1';
const FILTER_STORAGE_KEY = 'habitly_filter_v1';
const THEME_STORAGE_KEY = 'theme';

// Default habits for first-time visitors (preserving Week 1-3 defaults)
const DEFAULT_HABITS = [
  { id: 1, name: "Drink Water", emoji: "💧", completedDates: [] },
  { id: 2, name: "Read 20 Pages", emoji: "📖", completedDates: [] },
  { id: 3, name: "Morning Run", emoji: "🏃", completedDates: [] },
  { id: 4, name: "Meditate", emoji: "🧘", completedDates: [] },
  { id: 5, name: "Code Practice", emoji: "💻", completedDates: [] },
  { id: 6, name: "Sleep by 11", emoji: "😴", completedDates: [] }
];

// Offline / Fallback quotes for when API is unavailable
const FALLBACK_QUOTES = [
  { quote: "We are what we repeatedly do. Excellence, then, is not an act, but a habit.", author: "Will Durant" },
  { quote: "Small habits don't add up, they compound.", author: "James Clear" },
  { quote: "Motivation is what gets you started. Habit is what keeps you going.", author: "Jim Ryun" },
  { quote: "Success is the sum of small efforts, repeated day in and day out.", author: "Robert Collier" },
  { quote: "You do not rise to the level of your goals. You fall to the level of your systems.", author: "James Clear" },
  { quote: "The secret of your future is hidden in your daily routine.", author: "Mike Murdock" },
  { quote: "It does not matter how slowly you go as long as you do not stop.", author: "Confucius" }
];

// Application state
let habits = [];
let currentFilter = 'all';
let habitPendingDeleteId = null;
let selectedEmoji = '💧';

// UI animation tracking state
let shouldAnimateCards = true;
let newlyAddedHabitId = null;
let poppedHabitId = null;
const previousStreaks = new Map();

// ==========================================================
// 2. Pure Date, Streak, Analytics & Filter Functions
// ==========================================================

/**
 * Returns the local YYYY-MM-DD date string for `daysAgo` days before today.
 * @param {number} daysAgo - Number of days before today (0 = today)
 * @returns {string} Date formatted as YYYY-MM-DD
 */
function getDateString(daysAgo = 0) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toLocaleDateString('en-CA');
}

/**
 * Calculates consecutive days completed ending today or yesterday.
 * If today is not completed, counting starts from yesterday so streaks do
 * not drop to 0 each morning. Handles empty/undefined input, duplicates,
 * and unsorted dates. A missed day resets the streak to 0.
 * @param {string[]} completedDates - Array of YYYY-MM-DD strings
 * @returns {number} Active consecutive day streak
 */
function calculateStreak(completedDates) {
  if (!Array.isArray(completedDates) || completedDates.length === 0) {
    return 0;
  }

  const dateSet = new Set(completedDates.filter(d => typeof d === 'string'));
  const today = getDateString(0);
  const yesterday = getDateString(1);

  let daysAgo;
  if (dateSet.has(today)) {
    daysAgo = 0;
  } else if (dateSet.has(yesterday)) {
    daysAgo = 1;
  } else {
    return 0;
  }

  let streak = 0;
  while (dateSet.has(getDateString(daysAgo))) {
    streak++;
    daysAgo++;
  }

  return streak;
}

/**
 * Returns an array of the last 7 local date strings from oldest to today.
 * @returns {string[]} Array of 7 YYYY-MM-DD strings
 */
function getLast7Days() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    days.push(getDateString(i));
  }
  return days;
}

/**
 * Returns a short weekday label ("Mon", "Tue", etc.) for a YYYY-MM-DD string.
 * Parses year, month, and day explicitly to avoid UTC timezone off-by-one shifts.
 * @param {string} dateString - Date formatted as YYYY-MM-DD
 * @returns {string} Short weekday name
 */
function getDayLabel(dateString) {
  const [year, month, day] = String(dateString).split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', { weekday: 'short' });
}

/**
 * Returns the rounded completion percentage of all habits for a given date.
 * Returns 0 when there are no habits (never divides by zero).
 * @param {Array} habitList - Array of habit objects
 * @param {string} dateString - Target date in YYYY-MM-DD
 * @returns {number} Rounded percentage (0-100)
 */
function getDailyCompletionPercent(habitList, dateString) {
  if (!Array.isArray(habitList) || habitList.length === 0) {
    return 0;
  }

  const completedCount = habitList.filter(
    h => Array.isArray(h.completedDates) && h.completedDates.includes(dateString)
  ).length;

  return Math.round((completedCount / habitList.length) * 100);
}

/**
 * Returns the highest active streak across all habits, or 0 if none exist.
 * @param {Array} habitList - Array of habit objects
 * @returns {number} Best streak in days
 */
function getBestStreak(habitList) {
  if (!Array.isArray(habitList) || habitList.length === 0) {
    return 0;
  }

  return habitList.reduce((max, habit) => {
    const streak = calculateStreak(habit.completedDates);
    return streak > max ? streak : max;
  }, 0);
}

/**
 * Calculates overall completion percentage over the last 7 days:
 * (completed habit-days / (habits * 7)). Returns 0 if no habits exist.
 * @param {Array} habitList - Array of habit objects
 * @returns {number} Rounded weekly completion percentage (0-100)
 */
function getWeeklyRate(habitList) {
  if (!Array.isArray(habitList) || habitList.length === 0) {
    return 0;
  }

  const last7Set = new Set(getLast7Days());
  let completedHabitDays = 0;

  habitList.forEach(habit => {
    if (!Array.isArray(habit.completedDates)) return;
    const uniqueDates = new Set(habit.completedDates);
    uniqueDates.forEach(date => {
      if (last7Set.has(date)) {
        completedHabitDays++;
      }
    });
  });

  const totalPossible = habitList.length * 7;
  return Math.round((completedHabitDays / totalPossible) * 100);
}

/**
 * Filters habits by completion status for today ("all" | "done" | "pending").
 * @param {Array} habitList - Array of habit objects
 * @param {string} filter - Filter key ("all", "done", or "pending")
 * @returns {Array} Filtered array of habits
 */
function filterHabits(habitList, filter) {
  if (!Array.isArray(habitList)) return [];
  const today = getDateString(0);

  if (filter === 'done') {
    return habitList.filter(
      h => Array.isArray(h.completedDates) && h.completedDates.includes(today)
    );
  }

  if (filter === 'pending') {
    return habitList.filter(
      h => !Array.isArray(h.completedDates) || !h.completedDates.includes(today)
    );
  }

  return habitList;
}

/**
 * Prevents XSS when rendering user-submitted strings into HTML.
 * @param {string} str - Untrusted string
 * @returns {string} Escaped HTML-safe string
 */
function escapeHTML(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ==========================================================
// 3. Theme Management (Dark Mode)
// ==========================================================

/**
 * Resolves the preferred theme from localStorage or system preference.
 * @returns {'dark'|'light'}
 */
function getPreferredTheme() {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
  } catch (error) {
    console.warn("Could not read theme from localStorage:", error);
  }

  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

/**
 * Applies the active theme to <html> and updates the header toggle button.
 * @param {'dark'|'light'} theme
 */
function applyTheme(theme) {
  const normalized = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = normalized;

  const toggleBtn = document.getElementById('btn-theme-toggle');
  if (toggleBtn) {
    const isDark = normalized === 'dark';
    toggleBtn.setAttribute('aria-pressed', String(isDark));
    toggleBtn.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  }
}

/**
 * Toggles between light and dark theme and persists preference.
 */
function toggleTheme() {
  const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch (error) {
    console.warn("Could not save theme to localStorage:", error);
  }
}

// ==========================================================
// 4. Local Storage & One-Time Data Migration
// ==========================================================

/**
 * Migrates legacy habit objects (e.g. boolean completed / doneToday flags)
 * into the canonical { id, name, emoji, completedDates: [] } model.
 * @param {Array} rawHabits - Parsed array from localStorage
 * @returns {{ migratedHabits: Array, didMigrate: boolean }}
 */
function migrateHabitsData(rawHabits) {
  const today = getDateString(0);
  let didMigrate = false;

  const migratedHabits = rawHabits
    .filter(item => item && typeof item === 'object' && typeof item.name === 'string')
    .map((item, idx) => {
      const hasValidDates = Array.isArray(item.completedDates);
      const uniqueDates = hasValidDates
        ? Array.from(new Set(item.completedDates.filter(d => typeof d === 'string')))
        : [];

      const legacyDoneFlag = Boolean(item.doneToday || item.completed || item.isCompleted);
      if (!hasValidDates || 'doneToday' in item || 'completed' in item || 'isCompleted' in item) {
        didMigrate = true;
      }

      if (legacyDoneFlag && !uniqueDates.includes(today)) {
        uniqueDates.push(today);
        didMigrate = true;
      }

      return {
        id: item.id ?? Date.now() + idx,
        name: item.name.trim(),
        emoji: typeof item.emoji === 'string' && item.emoji ? item.emoji : '🎯',
        completedDates: uniqueDates
      };
    });

  return { migratedHabits, didMigrate };
}

/**
 * Safely loads habits from localStorage with one-time migration support.
 */
function loadHabits() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored !== null) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        const { migratedHabits, didMigrate } = migrateHabitsData(parsed);
        if (didMigrate) {
          saveHabitsToStorage(migratedHabits);
        }
        return migratedHabits;
      }
    }
    const defaults = DEFAULT_HABITS.map(h => ({ ...h, completedDates: [...h.completedDates] }));
    saveHabitsToStorage(defaults);
    return defaults;
  } catch (error) {
    console.error("Error loading habits from localStorage:", error);
    return DEFAULT_HABITS.map(h => ({ ...h, completedDates: [...h.completedDates] }));
  }
}

/**
 * Safely saves habits array to localStorage.
 */
function saveHabits() {
  saveHabitsToStorage(habits);
}

function saveHabitsToStorage(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error("Error saving habits to localStorage:", error);
    showToast("Storage quota exceeded or unavailable", "error");
  }
}

/**
 * Safely loads the saved filter from localStorage.
 */
function loadFilter() {
  try {
    const saved = localStorage.getItem(FILTER_STORAGE_KEY);
    if (saved === 'all' || saved === 'done' || saved === 'pending') {
      return saved;
    }
  } catch (error) {
    console.warn("Could not read filter from localStorage:", error);
  }
  return 'all';
}

/**
 * Safely saves the active filter to localStorage.
 */
function saveFilter(filter) {
  try {
    localStorage.setItem(FILTER_STORAGE_KEY, filter);
  } catch (error) {
    console.warn("Could not save filter to localStorage:", error);
  }
}

// ==========================================================
// 5. Rendering & Core Habit Operations
// ==========================================================

/**
 * Creates the DOM element for an individual habit card.
 * @param {Object} habit - { id, name, emoji, completedDates: [] }
 * @param {number} index - Card index in current rendered grid
 * @returns {HTMLElement} card article element
 */
function createHabitCard(habit, index = 0) {
  const today = getDateString(0);
  const isCompletedToday = Array.isArray(habit.completedDates) && habit.completedDates.includes(today);
  const streak = calculateStreak(habit.completedDates);
  const prevStreak = previousStreaks.has(habit.id) ? previousStreaks.get(habit.id) : null;
  const didStreakChange = prevStreak !== null && prevStreak !== streak;

  const card = document.createElement('article');
  const animateCard = shouldAnimateCards || newlyAddedHabitId === habit.id;
  card.className = `card habit-card ${isCompletedToday ? 'completed' : ''} ${animateCard ? 'habit-card-enter' : ''}`.trim();
  card.setAttribute('data-id', habit.id);
  if (animateCard) {
    card.style.setProperty('--card-index', String(Math.min(index, 8)));
  }

  const shouldPopBtn = poppedHabitId === habit.id && isCompletedToday;

  card.innerHTML = `
    <div class="habit-card-header">
      <span class="habit-emoji" aria-hidden="true">${escapeHTML(habit.emoji)}</span>
      <button
        type="button"
        class="btn-delete"
        aria-label="Delete ${escapeHTML(habit.name)}"
        title="Delete habit"
        data-action="delete"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="3 6 5 6 21 6"></polyline>
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          <line x1="10" y1="11" x2="10" y2="17"></line>
          <line x1="14" y1="11" x2="14" y2="17"></line>
        </svg>
      </button>
    </div>

    <div class="habit-card-body">
      <h3 class="habit-name">${escapeHTML(habit.name)}</h3>
      <div class="habit-badges">
        <span class="streak ${streak > 0 ? 'streak-active' : ''} ${didStreakChange ? 'streak-bump' : ''}" title="${streak} day streak">
          🔥 ${streak} day streak
        </span>
        ${isCompletedToday
          ? `<span class="badge-status badge-done" aria-label="Status: Completed today">✓ Completed today</span>`
          : `<span class="badge-status badge-pending" aria-label="Status: Incomplete today">Pending</span>`
        }
      </div>
    </div>

    <button
      type="button"
      class="btn ${isCompletedToday ? 'btn-completed' : 'btn-complete'} ${shouldPopBtn ? 'btn-pop' : ''}"
      data-action="complete"
      aria-pressed="${isCompletedToday}"
    >
      ${isCompletedToday ? '✓ Completed' : 'Complete'}
    </button>
  `;

  const completeBtn = card.querySelector('[data-action="complete"]');
  completeBtn.addEventListener('click', () => completeHabit(habit.id));
  if (shouldPopBtn) {
    completeBtn.addEventListener('animationend', () => {
      completeBtn.classList.remove('btn-pop');
    }, { once: true });
  }

  const streakBadge = card.querySelector('.streak');
  if (streakBadge && didStreakChange) {
    streakBadge.addEventListener('animationend', () => {
      streakBadge.classList.remove('streak-bump');
    }, { once: true });
  }

  const deleteBtn = card.querySelector('[data-action="delete"]');
  deleteBtn.addEventListener('click', () => openDeleteModal(habit.id, habit.name));

  return card;
}

/**
 * Renders filtered habits or the appropriate empty state.
 */
function renderHabits() {
  const container = document.getElementById('habit-grid');
  const emptyState = document.getElementById('empty-state');
  const filterEmptyState = document.getElementById('filter-empty-state');
  const filterEmptyTitle = document.getElementById('filter-empty-title');
  const filterEmptyDesc = document.getElementById('filter-empty-desc');

  if (!container) return;

  container.innerHTML = '';

  if (!habits || habits.length === 0) {
    if (emptyState) emptyState.classList.remove('hidden');
    if (filterEmptyState) filterEmptyState.classList.add('hidden');
    container.classList.add('hidden');
    previousStreaks.clear();
    return;
  }

  if (emptyState) emptyState.classList.add('hidden');

  const visibleHabits = filterHabits(habits, currentFilter);
  if (visibleHabits.length === 0) {
    if (filterEmptyState) {
      if (filterEmptyTitle && filterEmptyDesc) {
        if (currentFilter === 'done') {
          filterEmptyTitle.textContent = 'No habits completed yet today.';
          filterEmptyDesc.textContent = 'Mark a habit complete to start building today’s streak!';
        } else if (currentFilter === 'pending') {
          filterEmptyTitle.textContent = 'All habits completed for today!';
          filterEmptyDesc.textContent = 'Amazing consistency — you have zero pending habits left today.';
        } else {
          filterEmptyTitle.textContent = 'No habits match this filter.';
          filterEmptyDesc.textContent = 'Switch back to view all your habits.';
        }
      }
      filterEmptyState.classList.remove('hidden');
    }
    container.classList.add('hidden');
  } else {
    if (filterEmptyState) filterEmptyState.classList.add('hidden');
    container.classList.remove('hidden');

    const fragment = document.createDocumentFragment();
    visibleHabits.forEach((habit, index) => {
      fragment.appendChild(createHabitCard(habit, index));
    });

    container.appendChild(fragment);
  }

  // Sync streak history for bump detection on the next render
  previousStreaks.clear();
  habits.forEach(habit => {
    previousStreaks.set(habit.id, calculateStreak(habit.completedDates));
  });
}

/**
 * Updates the active state and aria-pressed attribute on filter buttons.
 */
function updateFilterButtons() {
  const buttons = document.querySelectorAll('.filter-btn');
  buttons.forEach(btn => {
    const isMatch = btn.getAttribute('data-filter') === currentFilter;
    btn.classList.toggle('active', isMatch);
    btn.setAttribute('aria-pressed', String(isMatch));
  });
}

/**
 * Updates the summary stats cards and daily progress bar.
 */
function updateSummary() {
  const today = getDateString(0);
  const total = habits.length;

  const completedTodayCount = habits.filter(
    h => Array.isArray(h.completedDates) && h.completedDates.includes(today)
  ).length;

  const dailyPercent = getDailyCompletionPercent(habits, today);
  const bestStreak = getBestStreak(habits);
  const weeklyRate = getWeeklyRate(habits);

  const doneTodayEl = document.getElementById('stat-done-today');
  if (doneTodayEl) {
    doneTodayEl.textContent = `${completedTodayCount}/${total}`;
  }

  const bestStreakEl = document.getElementById('stat-best-streak');
  if (bestStreakEl) {
    bestStreakEl.textContent = `${bestStreak} ${bestStreak === 1 ? 'day' : 'days'}`;
  }

  const weeklyRateEl = document.getElementById('stat-weekly-rate');
  if (weeklyRateEl) {
    weeklyRateEl.textContent = `${weeklyRate}%`;
  }

  const progressBarFill = document.getElementById('progress-bar-fill');
  const progressBarBg = progressBarFill ? progressBarFill.parentElement : null;
  const progressText = document.getElementById('progress-text');

  if (progressBarFill) {
    progressBarFill.style.width = `${dailyPercent}%`;
  }
  if (progressBarBg) {
    progressBarBg.setAttribute('aria-valuenow', String(dailyPercent));
  }
  if (progressText) {
    progressText.textContent = `${completedTodayCount} of ${total} habits completed today (${dailyPercent}%)`;
  }
}

/**
 * Renders the 7-day completion bar chart using plain CSS flex bars.
 */
function renderWeeklyChart() {
  const chartEl = document.getElementById('weekly-chart');
  if (!chartEl) return;

  const last7Days = getLast7Days();
  const today = getDateString(0);

  chartEl.innerHTML = '';
  const fragment = document.createDocumentFragment();
  const summaryParts = [];

  last7Days.forEach(dateStr => {
    const percent = getDailyCompletionPercent(habits, dateStr);
    const label = getDayLabel(dateStr);
    const isToday = dateStr === today;

    summaryParts.push(`${label}${isToday ? ' (Today)' : ''}: ${percent}%`);

    const col = document.createElement('div');
    col.className = `chart-col ${isToday ? 'is-today' : ''}`;
    col.setAttribute('title', `${label} (${dateStr}): ${percent}% completed`);

    const percentEl = document.createElement('span');
    percentEl.className = 'chart-percent';
    percentEl.textContent = `${percent}%`;

    const track = document.createElement('div');
    track.className = 'chart-bar-track';

    const bar = document.createElement('div');
    bar.className = `chart-bar-fill ${percent === 0 ? 'is-zero' : ''}`;
    bar.style.height = percent === 0 ? '4px' : `${percent}%`;

    const dayEl = document.createElement('span');
    dayEl.className = 'chart-day';
    dayEl.textContent = isToday ? 'Today' : label;

    track.appendChild(bar);
    col.appendChild(percentEl);
    col.appendChild(track);
    col.appendChild(dayEl);
    fragment.appendChild(col);
  });

  chartEl.setAttribute(
    'aria-label',
    `Last 7 days completion chart: ${summaryParts.join(', ')}`
  );
  chartEl.appendChild(fragment);
}

/**
 * Central render function: redraws filter controls, habit cards,
 * summary stats, and the weekly bar chart from current state.
 */
function render() {
  updateFilterButtons();
  renderHabits();
  updateSummary();
  renderWeeklyChart();

  // Reset one-shot animation triggers after render
  shouldAnimateCards = false;
  newlyAddedHabitId = null;
  poppedHabitId = null;
}

/**
 * Toggles completion status for a habit on today's local date.
 * @param {number|string} id - Habit ID
 */
function completeHabit(id) {
  const habit = habits.find(h => h.id === id);
  if (!habit) return;

  const today = getDateString(0);
  if (!Array.isArray(habit.completedDates)) {
    habit.completedDates = [];
  }

  const index = habit.completedDates.indexOf(today);
  if (index > -1) {
    habit.completedDates.splice(index, 1);
    poppedHabitId = null;
    showToast(`"${habit.name}" marked incomplete`, 'info');
  } else {
    habit.completedDates.push(today);
    poppedHabitId = id;
    showToast(`"${habit.name}" completed for today! 🎉`, 'success');
  }

  saveHabits();
  render();
}

/**
 * Adds a new habit from the input form.
 */
function addHabit() {
  const input = document.getElementById('habit-name-input');
  if (!input) return;

  const name = input.value.trim();

  if (!name) {
    showInlineError("Please enter a habit name.");
    input.focus();
    return;
  }

  const isDuplicate = habits.some(
    h => h.name.toLowerCase() === name.toLowerCase()
  );

  if (isDuplicate) {
    showInlineError(`A habit named "${name}" already exists!`);
    input.focus();
    return;
  }

  clearInlineError();

  const newHabit = {
    id: Date.now(),
    name: name,
    emoji: selectedEmoji || '🎯',
    completedDates: []
  };

  habits.unshift(newHabit);
  newlyAddedHabitId = newHabit.id;
  saveHabits();
  render();

  input.value = '';
  input.focus();
  showToast(`Habit "${name}" created successfully!`, 'success');
}

/**
 * Deletes a habit by ID after confirmation.
 * @param {number|string} id - Habit ID
 */
function deleteHabit(id) {
  const index = habits.findIndex(h => h.id === id);
  if (index === -1) return;

  const deletedName = habits[index].name;
  habits.splice(index, 1);

  saveHabits();
  render();

  showToast(`Habit "${deletedName}" deleted`, 'info');
}

/**
 * Updates the active filter and re-renders the UI.
 * @param {string} filter - "all" | "done" | "pending"
 */
function setFilter(filter) {
  if (filter !== 'all' && filter !== 'done' && filter !== 'pending') return;
  currentFilter = filter;
  shouldAnimateCards = true;
  saveFilter(filter);
  render();
}

// ==========================================================
// 6. Delete Confirmation Modal
// ==========================================================

function openDeleteModal(id, name) {
  habitPendingDeleteId = id;
  const modal = document.getElementById('delete-modal');
  const modalNameEl = document.getElementById('delete-habit-name');

  if (modalNameEl) {
    modalNameEl.textContent = name;
  }

  if (modal) {
    modal.classList.remove('hidden');
    const cancelBtn = document.getElementById('btn-cancel-delete');
    if (cancelBtn) cancelBtn.focus();
  }
}

function closeDeleteModal() {
  habitPendingDeleteId = null;
  const modal = document.getElementById('delete-modal');
  if (modal) {
    modal.classList.add('hidden');
  }
}

function confirmDelete() {
  if (habitPendingDeleteId !== null) {
    deleteHabit(habitPendingDeleteId);
    closeDeleteModal();
  }
}

// ==========================================================
// 7. Inline Errors & Toast Notifications
// ==========================================================

function showInlineError(message) {
  const errorEl = document.getElementById('habit-error-msg');
  const input = document.getElementById('habit-name-input');

  if (errorEl) {
    errorEl.textContent = message;
    errorEl.classList.remove('hidden');
  }
  if (input) {
    input.classList.add('input-error');
  }
}

function clearInlineError() {
  const errorEl = document.getElementById('habit-error-msg');
  const input = document.getElementById('habit-name-input');

  if (errorEl) {
    errorEl.textContent = '';
    errorEl.classList.add('hidden');
  }
  if (input) {
    input.classList.remove('input-error');
  }
}

let toastTimeout = null;
function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  if (!toast) return;

  clearTimeout(toastTimeout);
  toast.textContent = message;
  toast.className = `toast toast-${type} toast-visible`;

  toastTimeout = setTimeout(() => {
    toast.className = 'toast hidden';
  }, 3200);
}

// ==========================================================
// 8. Daily Motivational Quote (API with Fallback)
// ==========================================================

async function fetchDailyQuote() {
  const quoteTextEl = document.getElementById('quote-text');
  const quoteAuthorEl = document.getElementById('quote-author');
  const refreshBtn = document.getElementById('btn-refresh-quote');

  if (!quoteTextEl || !quoteAuthorEl) return;

  quoteTextEl.textContent = "Loading daily inspiration...";
  quoteAuthorEl.textContent = "";
  if (refreshBtn) {
    refreshBtn.classList.add('spinning');
    refreshBtn.disabled = true;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const response = await fetch('https://dummyjson.com/quotes/random', {
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    quoteTextEl.textContent = `"${data.quote}"`;
    quoteAuthorEl.textContent = `— ${data.author}`;
  } catch (error) {
    console.warn("Could not fetch remote quote, using fallback:", error);
    const randomIndex = Math.floor(Math.random() * FALLBACK_QUOTES.length);
    const fallback = FALLBACK_QUOTES[randomIndex];
    quoteTextEl.textContent = `"${fallback.quote}"`;
    quoteAuthorEl.textContent = `— ${fallback.author}`;
  } finally {
    if (refreshBtn) {
      refreshBtn.classList.remove('spinning');
      refreshBtn.disabled = false;
    }
  }
}

// ==========================================================
// 9. Date Header Display
// ==========================================================

function updateHeaderDate() {
  const dateEl = document.getElementById('current-date');
  if (!dateEl) return;

  const now = new Date();
  const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
  dateEl.textContent = now.toLocaleDateString('en-US', options);
}

// ==========================================================
// 10. Event Listeners & Initialization
// ==========================================================

function setupEventListeners() {
  const themeToggleBtn = document.getElementById('btn-theme-toggle');
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', toggleTheme);
  }

  const addForm = document.getElementById('add-habit-form');
  if (addForm) {
    addForm.addEventListener('submit', (e) => {
      e.preventDefault();
      addHabit();
    });
  }

  const input = document.getElementById('habit-name-input');
  if (input) {
    input.addEventListener('input', () => {
      clearInlineError();
    });
  }

  const emojiBtns = document.querySelectorAll('.emoji-option');
  emojiBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      emojiBtns.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      selectedEmoji = btn.getAttribute('data-emoji') || '💧';
    });
  });

  const filterBtns = document.querySelectorAll('.filter-btn');
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const nextFilter = btn.getAttribute('data-filter');
      if (nextFilter) setFilter(nextFilter);
    });
  });

  const resetFilterBtn = document.getElementById('btn-reset-filter');
  if (resetFilterBtn) {
    resetFilterBtn.addEventListener('click', () => setFilter('all'));
  }

  const refreshQuoteBtn = document.getElementById('btn-refresh-quote');
  if (refreshQuoteBtn) {
    refreshQuoteBtn.addEventListener('click', fetchDailyQuote);
  }

  const confirmDeleteBtn = document.getElementById('btn-confirm-delete');
  const cancelDeleteBtn = document.getElementById('btn-cancel-delete');
  const modalBackdrop = document.getElementById('delete-modal');

  if (confirmDeleteBtn) {
    confirmDeleteBtn.addEventListener('click', confirmDelete);
  }
  if (cancelDeleteBtn) {
    cancelDeleteBtn.addEventListener('click', closeDeleteModal);
  }
  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) {
        closeDeleteModal();
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const modal = document.getElementById('delete-modal');
      if (modal && !modal.classList.contains('hidden')) {
        closeDeleteModal();
      }
    }
  });

  const emptyStateAddBtn = document.getElementById('btn-empty-add');
  if (emptyStateAddBtn && input) {
    emptyStateAddBtn.addEventListener('click', () => {
      input.focus();
    });
  }
}

// ==========================================================
// 11. DEV TESTS (Silent on pass via console.assert)
// ==========================================================

function runStreakDevTests() {
  console.assert(calculateStreak([]) === 0, 'Test failed: empty array should return 0');
  console.assert(calculateStreak(undefined) === 0, 'Test failed: undefined should return 0');
  console.assert(calculateStreak([getDateString(0)]) === 1, 'Test failed: only today should return 1');
  console.assert(calculateStreak([getDateString(1)]) === 1, 'Test failed: only yesterday should return 1');
  console.assert(
    calculateStreak([getDateString(0), getDateString(1), getDateString(2), getDateString(3), getDateString(4)]) === 5,
    'Test failed: today + 4 previous days should return 5'
  );
  console.assert(
    calculateStreak([getDateString(2), getDateString(3), getDateString(4)]) === 0,
    'Test failed: missed yesterday and not done today should return 0'
  );
  console.assert(
    calculateStreak([getDateString(0), getDateString(2), getDateString(3)]) === 1,
    'Test failed: gap on yesterday should stop streak at 1'
  );
  console.assert(
    calculateStreak([getDateString(2), getDateString(0), getDateString(2), getDateString(1), getDateString(0)]) === 3,
    'Test failed: unsorted and duplicate dates should return 3'
  );
}

// App bootstrap
document.addEventListener('DOMContentLoaded', () => {
  runStreakDevTests();
  applyTheme(getPreferredTheme());
  updateHeaderDate();
  habits = loadHabits();
  currentFilter = loadFilter();
  render();
  setupEventListeners();
  fetchDailyQuote();
});

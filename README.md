# Habitly 🔥 | Daily Habit Tracker

**CodGen Frontend Development Internship – Week 4 Project**

Habitly is a clean, modern, and responsive habit-tracking web application built with vanilla HTML5, CSS3, and JavaScript (ES6+). It helps users build consistency, maintain streaks, visualize 7-day completion trends, filter daily progress, and switch effortlessly between light and dark themes with zero external frameworks or build steps.

---

## 🌟 Live Demo & Deployment
- **GitHub Pages URL**: `https://prajwal82appu.github.io/habitly-/`
- **Zero build step**: Runs directly in any modern web browser or via static hosting.

---

## ✨ Features Implemented

### Week 4 Enhancements
- **Dark Mode with Flash Prevention**:
  - Accessible header icon toggle (`aria-label="Toggle dark mode"` and live `aria-pressed` state).
  - All colors centralized into `:root` and `[data-theme='dark']` CSS variables (`--bg: #0B1220`, `--card: #14213A`, soft-white `--text: #E6EAF2`, teal accent `--teal: #14B8A6`).
  - Inline `<head>` script resolves `localStorage.getItem('theme')` or `prefers-color-scheme: dark` before CSS paints to prevent theme flashing.
- **Smooth Theme Transitions**: `0.3s ease` transitions across `background-color`, `color`, `border-color`, and `box-shadow` on body, cards, stats, buttons, and chart elements.
- **CSS-Only Micro-Animations**:
  - Staggered fade-in (`opacity` + `translateY`) for habit cards.
  - Scale "pop" animation on the Complete button when marking a habit complete.
  - 7-day chart bars grow upward from zero height on render.
  - Streak badge "bump" animation whenever a habit's streak changes.
  - Wrapped in `@media (prefers-reduced-motion: no-preference)` with full `@media (prefers-reduced-motion: reduce)` disable rules.
- **Mobile Polish & Accessibility**:
  - Overflow-free responsive layout verified down to `360px` width.
  - All buttons and tappable controls meet `44px` minimum touch target sizing (`min-height: 44px`, and `44px × 44px` for icon buttons).
  - WCAG AA (`>= 4.5:1`) color contrast across both light and dark themes, plus high-visibility `3px` teal `:focus-visible` outlines.

### Week 3 Enhancements
- **Live Streak Counters**: Every habit card displays an active consecutive streak badge (e.g., `🔥 5 day streak`) that updates live on completion or undo.
- **7-Day Weekly Bar Chart**: Plain-CSS responsive flex bar chart showing daily completion percentages over the last 7 days (`Mon`, `Tue`, ...), with percentages above each bar, a thin visible baseline at `0%`, and a highlighted `Today` column.
- **Live Analytics Summary**: **Done today** (`X/Y`), **Best streak** (`X days`), and **This week** (`X%`).
- **Persistent Habit Filters**: Filter cards by **All**, **Done today**, or **Pending** with `aria-pressed` states, saved to `localStorage`, and automatically re-applied after add, complete, and delete actions.
- **One-Time Data Migration**: Automatically converts legacy boolean completion flags into `completedDates: ["YYYY-MM-DD"]` on load.
- **Central `render()` Pipeline**: Redraws filter controls, habit cards, summary metrics, and the weekly chart from application state after every change.

### How Streaks Are Calculated
Streaks count consecutive local calendar days (`YYYY-MM-DD`) a habit has been completed:
1. If the habit is completed **today**, counting starts from today and walks backward day by day while consecutive dates exist in `completedDates`.
2. If the habit is **not yet completed today**, counting starts from **yesterday** so your active streak does not drop to `0` each morning before you check in.
3. Missing both today and yesterday (or any gap in consecutive dates) ends/resets the active streak to `0`.
4. Duplicate and unsorted dates in `completedDates` are safely deduplicated via a `Set`.

### Week 2 Core Features
- **Habit Management**: Add habits with custom names, Enter-key submission, 10 emoji pills, and inline validation for empty or duplicate names.
- **Complete & Undo**: Toggle daily completion with immediate visual feedback.
- **Delete with Confirmation**: Accessible confirmation modal and keyboard (`Escape`) support.
- **Resilient Local Storage**: `JSON.stringify` / `JSON.parse` wrapped in `try / catch` blocks.
- **Daily Motivational Quote**: Async `fetch()` from `https://dummyjson.com/quotes/random` with loading indicator, refresh button, and local fallback quotes.

---

## 📁 Project File Structure

```text
habitly/
├── index.html         # Semantic HTML5 markup, inline theme script, chart, filters, modal
├── style.css          # Light & dark CSS variables, animations, 360px mobile polish
├── app.js             # Theme logic, pure date/streak/analytics functions & central render()
└── README.md          # Project documentation and deployment guide
```

---

## 🚀 How to Run Locally

### Option 1: Direct Browser Launch
Open `index.html` in Chrome, Edge, or Firefox.

### Option 2: Using Python's Built-in Server
```bash
python -m http.server 8000
```
Then visit **`http://localhost:8000`**.

---

## 📤 GitHub Upload & Redeploy Commands

```bash
git add .
git commit -m "feat(week-4): add dark mode, animations, 360px mobile polish, and WCAG AA accessibility"
git push origin main
```

---

## 🌐 GitHub Pages Deployment Steps

1. Open your repository on **GitHub.com** → **Settings** → **Pages**.
2. Under **Build and deployment**, select **Deploy from a branch**.
3. Choose branch `main` and folder `/ (root)`, then click **Save**.
4. Wait 1–2 minutes and open your live URL in an incognito window to verify.

---

Built for the **CodGen Frontend Internship** | [codgen.in](https://codgen.in)

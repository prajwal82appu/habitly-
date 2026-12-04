# Habitly 🔥 | Daily Habit Tracker

**CodGen Frontend Development Internship – Week 3 Project**

Habitly is a clean, modern, and responsive habit-tracking web application built with vanilla HTML5, CSS3, and JavaScript (ES6+). It helps users build consistency, maintain streaks, visualize 7-day completion trends, and filter daily progress with zero external frameworks or build steps.

---

## 🌟 Live Demo & Deployment
- **GitHub Pages URL**: `https://prajwal82appu.github.io/habitly-/`
- **Zero build step**: Runs directly in any modern web browser or via static hosting.

---

## ✨ Features Implemented

### Week 3 Enhancements
- **Live Streak Counters**: Every habit card displays an active consecutive streak badge (e.g., `🔥 5 day streak`) that updates live on completion or undo.
- **7-Day Weekly Bar Chart**: Plain-CSS responsive flex bar chart showing daily completion percentages over the last 7 days (`Mon`, `Tue`, ...), with percentages above each bar, a thin visible baseline at `0%`, smooth height transitions, and a highlighted `Today` column.
- **Live Analytics Summary**:
  - **Done today**: Completed vs. total habits (`X/Y`).
  - **Best streak**: Highest active consecutive-day streak across all habits.
  - **This week**: Overall 7-day completion rate (`completed habit-days / (habits × 7)`).
- **Persistent Habit Filters**: Filter cards by **All**, **Done today**, or **Pending** with `aria-pressed` states, saved to `localStorage`, and automatically re-applied after add, complete, and delete actions. Includes friendly filtered empty states.
- **One-Time Data Migration**: Automatically converts any legacy boolean completion flags (`doneToday`, `completed`, `isCompleted`) into the canonical `completedDates: ["YYYY-MM-DD"]` format on load.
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
├── index.html         # Semantic HTML5 markup, chart container, filters, modal
├── style.css          # CSS3 design tokens, 7-day flex chart, responsive grid
├── app.js             # Pure date/streak/analytics functions, state & central render()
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
git commit -m "feat(week-3): add streaks, 7-day weekly bar chart, and habit filters"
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

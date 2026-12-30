# Daymark: To-Do List Web Application

> Plan your day. Organise your tasks. Track your progress.

Daymark is a responsive personal task planner built with HTML5, CSS3 and vanilla JavaScript. It runs entirely in the browser, needs no installation, and remembers your tasks using LocalStorage.

![Daymark on desktop in light mode](screenshots/01-desktop-light.png)

## Internship task

This is my **Week 2 Web Development Internship** assignment. The task was to build a to-do list where a user can:

- type a task and add it with a button or the Enter key
- see all tasks in a list
- mark tasks as completed, and back to incomplete
- delete individual tasks
- keep every task and its status after refreshing the page
- not add empty or whitespace-only tasks

## Features

**Tasks**
- Add, edit, complete, reopen and delete tasks
- High, Medium and Low priority
- Six categories and an optional due date
- Overdue indicator
- Undo for deleted tasks (available for 8 seconds)
- Clear completed tasks, with a confirmation step and Undo

**Finding tasks**
- All, Today, Pending and Completed views with live counts
- Category filter
- Search as you type
- Sort by newest, oldest, due date or priority

**Dashboard**
- Total, completed and pending counts
- Completion percentage and progress bar, with a sun that rises as you finish tasks
- A small celebration when everything is done

**Experience**
- Light and dark mode, saved between visits
- Sidebar on desktop, bottom tab bar on phones and small tablets
- Keyboard support, visible focus, labelled controls and reduced-motion support

| Shortcut | Action |
|----------|--------|
| `/` | Jump to the new task box |
| `Enter` | Add the task, or save an edit |
| `Esc` | Close the open window |

## Technologies used

| Technology | Purpose |
|------------|---------|
| HTML5 | Page structure, forms and dialogs |
| CSS3 | Grid, Flexbox, custom properties, responsive design |
| JavaScript (ES6+) | Application logic |
| LocalStorage | Saving tasks and theme |
| SVG | Logo, icons and illustration |

No frameworks, libraries or build tools are used.

## Folder structure

```text
todo/
├── index.html      Page structure and icons
├── style.css       Design, themes and responsive layouts
├── script.js       Application logic
├── README.md       Project documentation
└── screenshots/    Application screenshots
```

## Screenshots

| Dark mode | Empty state |
|---|---|
| ![Dark mode](screenshots/02-desktop-dark.png) | ![Empty state](screenshots/03-empty-state.png) |

| Edit a task | Undo a deletion |
|---|---|
| ![Edit window](screenshots/04-edit-task.png) | ![Undo message](screenshots/05-undo-delete.png) |

| All tasks completed | Mobile |
|---|---|
| ![All tasks completed](screenshots/06-all-completed.png) | <img src="screenshots/07-mobile.png" alt="Mobile, light mode" width="240"> <img src="screenshots/08-mobile-tasks.png" alt="Mobile task list, dark mode" width="240"> |

## Installation and running locally

1. Download the project, or clone it:

   ```bash
   git clone https://github.com/ampellisreecharangoud/Daymark-ToDo-App.git
   ```

2. Open the project folder.
3. Double-click `index.html`.

That is all. The Live Server extension in VS Code also works, but is not required.

## How LocalStorage works

LocalStorage is a small key-value store built into the browser. It only stores text, so the task array is converted with `JSON.stringify()` when saving and `JSON.parse()` when loading.

| Key | Contents |
|-----|----------|
| `daymark.tasks.v2` | The list of tasks |
| `daymark.theme` | `light` or `dark` |

A saved task looks like this:

```json
{
  "id": "mb1x2k9a-4f7q2sd",
  "title": "Submit Week 2 project",
  "completed": false,
  "priority": "High",
  "category": "Work",
  "dueDate": "2026-12-31",
  "createdAt": 1798642800000
}
```

- **Upgrading:** tasks saved by the first version (`daymark.tasks.v1`) are copied over automatically. Tasks that had no priority become Medium, and their category becomes Other. The old data is not deleted.
- **Damaged data:** if the saved text cannot be read, a copy is kept under `daymark.tasks.v2.backup` and the app starts a new list.
- **Limits:** tasks belong to one browser on one device, and to the address the app was opened from. Clearing site data removes them.

## Learning outcomes

- Updating the page from a single array of data
- Event handling, event delegation and form validation
- Saving, loading and checking data with LocalStorage
- Filtering, searching and sorting arrays
- Showing user text safely with `textContent`
- Responsive layouts with CSS Grid, Flexbox and media queries
- Theming with CSS custom properties
- Accessibility basics: labels, focus and reduced motion

## Future improvements

- Reminders and notifications
- Recurring tasks
- Custom categories
- Export and import of tasks
- Drag-and-drop ordering

## Author

**Ampelly Sri Charan Goud**

- GitHub: [ampellisreecharangoud](https://github.com/ampellisreecharangoud)
- LinkedIn: [Sri Charan Ampelly](https://www.linkedin.com/in/ampelly-sri-charan-71817b370/)
- Repository: [Daymark-ToDo-App](https://github.com/ampellisreecharangoud/Daymark-ToDo-App)

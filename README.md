# ITU LMS — CS150 Lab 14

A student-developed Learning Management System built for **CS150 (Applications of ICT & AI)**, Fall 2026 at Information Technology University (ITU), Lahore.

> **Disclaimer:** This is a student-developed academic project created with sample data, not an official ITU system.

## Live Demo
- **Website:** https://abdullahshehzad22.github.io/ITU-LMS/
- **Repository:** https://github.com/AbdullahShehzad22/ITU-LMS

## Features
- User registration, login, and logout via Firebase Authentication (Email/Password)
- Dashboard showing course counts, pending tasks, and completed assignments
- Course management (view, search, add, and creator-only delete)
- Dedicated Course Details view with linked assignments
- Assignment management with due dates and per-user completion tracking
- Responsive layout for desktop and mobile browsers

## Tech Stack
- **Frontend:** HTML, CSS, JavaScript (ES Modules)
- **Backend / Database:** Firebase Authentication & Cloud Firestore
- **Version Control & Hosting:** Git, GitHub, GitHub Pages

## Security Notes
- Passwords are managed exclusively by Firebase Authentication and are never stored in Firestore.
- Firestore Security Rules require sign-in for reads/writes, restrict course/assignment deletion to the creator (`createdBy`), and isolate each user's profile and completion records under `users/{uid}`.
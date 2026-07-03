# Contributing to LLM Ops & RAG Monitoring Dashboard

First off, thank you for considering contributing to our project! It's people like you that make open-source software such a great community to learn, inspire, and create.

## How Can I Contribute?

### 1. Reporting Bugs
If you find a bug, please check the existing issues to see if it has already been reported. If not, open a new issue and include:
- A clear, descriptive title.
- Steps to reproduce the behavior.
- Expected vs actual behavior.
- Screenshots if applicable.

### 2. Suggesting Enhancements
Have an idea for a new chart, metric, or feature? We'd love to hear it! Open an issue outlining your proposal. For significant architecture changes, please discuss it in an issue before writing any code.

### 3. Submitting Pull Requests
1. **Fork the repo** and create your branch from `main`.
2. **Set up the development environment** following the Quick Start guide in the `README.md`.
3. **Make your changes**. If you've added code that should be tested, add tests.
4. **Run the linters** (`npm run lint` in the frontend).
5. **Issue that pull request!**

## Development Guidelines

### Frontend (Next.js)
- We use **Next.js 14 App Router**.
- Styling is done via vanilla CSS and inline styles combined with our design system tokens. Avoid adding heavy new CSS frameworks.
- Charts are primarily built using **Recharts**. Ensure any new charts fit the existing dark-theme aesthetics.
- Ensure type safety. All API responses should be strictly typed in `types/index.ts`.

### Backend (FastAPI)
- Use asynchronous programming (`async def`) for all route handlers.
- Database queries use **SQLAlchemy 2.0 (async)**.
- Adhere to the existing repository pattern: Routers (`app/routers`) call Services (`app/services`), which query the DB (`app/models`).

## Code of Conduct
By participating in this project, you agree to abide by our Code of Conduct. Please be respectful and constructive in your interactions with other contributors.

Thank you for contributing! 🚀

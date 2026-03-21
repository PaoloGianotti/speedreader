# CLAUDE.md

This file provides guidance for AI assistants (including Claude Code) working in this repository.

## Project Overview

This is the **Claude** repository owned by PaoloGianotti. It is currently in its initial setup phase.

## Repository Structure

```
Claude/
├── CLAUDE.md          # AI assistant guidance (this file)
└── .git/              # Git metadata
```

> Update this section as the project grows with new directories and files.

## Development Workflow

### Branch Conventions

- **Main branch**: `main` (or `master` — confirm before pushing)
- **Feature branches**: Use descriptive names prefixed by category, e.g. `feature/`, `fix/`, `docs/`
- Claude Code branches follow the pattern: `claude/<description>-<session-id>`

### Commit Messages

- Use clear, concise commit messages
- Start with a verb in imperative mood (e.g. "Add", "Fix", "Update", "Remove")
- Keep the subject line under 72 characters

### Git Operations

- Always push with: `git push -u origin <branch-name>`
- Fetch specific branches: `git fetch origin <branch-name>`
- On network failures, retry up to 4 times with exponential backoff (2s, 4s, 8s, 16s)

## Build & Run

> **TODO**: Document build commands, scripts, and run instructions as the project takes shape.

## Testing

> **TODO**: Document testing framework, commands, and conventions once tests are added.

## Linting & Formatting

> **TODO**: Document linting and formatting tools and commands once configured.

## Key Conventions

- Keep code simple and focused — avoid over-engineering
- Prefer editing existing files over creating new ones
- Do not commit secrets, credentials, or `.env` files
- Write tests for new functionality when a test framework is in place

## Useful Commands

> **TODO**: Add commonly used commands as the project develops.

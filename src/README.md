# Src

## Purpose

Contains the production implementation of Boot Inspector: command handling, domain rules, storage, reports, and local serving as applicable.

## Contents

- `adapters.mjs` — Collects supported platform observations for Boot Inspector and provides explicit safe fallbacks where collection is unavailable.
- `cli.mjs` — Implements Boot Inspector's command-line interface and coordinates validation, persistence, report generation, and local serving.
- `dashboard.mjs` — Builds Boot Inspector's dashboard view model, summary presentation, and interactive HTML report.
- `normalize.mjs` — Normalizes platform-specific observations into Boot Inspector's stable records and derives summaries or recommendations.
- `render.mjs` — Generates and serves Boot Inspector's demonstration report through a deployment-friendly HTTP host.
- `store.mjs` — Loads, validates, and persists Boot Inspector records in local JSON or SQLite storage.

## Responsibilities

Production behavior belongs here. Generated reports, user data, and repository documentation should remain outside this folder.

## Important Notes

- This folder is part of **Boot Inspector** and should be kept consistent with the commands and architecture documented in the root README.
- Paths and file roles listed above reflect the current repository implementation.


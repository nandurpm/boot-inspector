# Scripts

## Purpose

Contains maintained helper entry points used to start or prepare Boot Inspector consistently across local environments.

## Contents

- `run-local.mjs` — Normalizes local launcher arguments and starts the appropriate Boot Inspector command or development server.

## Responsibilities

Keep scripts deterministic and thin; business rules should remain in the production modules they invoke.

## Important Notes

- This folder is part of **Boot Inspector** and should be kept consistent with the commands and architecture documented in the root README.
- Paths and file roles listed above reflect the current repository implementation.


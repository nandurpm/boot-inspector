# Boot Inspector

**Boot Inspector** is a portable, local-only diagnostic CLI for collecting and comparing boot/startup observations where an operating system exposes them. It records snapshots in a user-selected SQLite database, reports slow-boot patterns, lists available startup contributors, and produces investigation guidance.

> **Diagnostic only:** Boot Inspector never disables services, startup items, drivers, or applications. Recommendations are prompts for investigation, not automated optimization instructions.

| Capability | Behavior |
|---|---|
| Platform adapters | Linux reads `systemd-analyze` when available; Windows and macOS limitations are reported clearly rather than guessed. |
| History and comparison | Local SQLite snapshots support boot history, averages, medians, and a conservative 90-second review threshold. |
| Contributors | Records startup contributors only where the operating system exposes safe data. |
| Export | Writes JSON, CSV, or a self-contained interactive HTML dashboard only to a user-selected local path. |

## Local Linux and Windows use

Install **Node.js 22+** and pnpm. This is a portable local CLI, not a hosted website or native installer, so it has no Manus domain.

| Task | Linux / macOS shell | Windows PowerShell or Command Prompt |
|---|---|---|
| Demo collection | `./run-local.sh collect --demo --db data/demo.sqlite` | `run-local.cmd collect --demo --db data\demo.sqlite` |
| Collect supported local data | `./run-local.sh collect --db data/boot.sqlite` | `run-local.cmd collect --db data\boot.sqlite` |
| Review diagnosis | `./run-local.sh report --db data/boot.sqlite` | `run-local.cmd report --db data\boot.sqlite` |
| Export history | `./run-local.sh export --format csv --out reports/boots.csv --db data/boot.sqlite` | `run-local.cmd export --format csv --out reports\boots.csv --db data\boot.sqlite` |
| Export interactive dashboard | `./run-local.sh export --format html --out reports/boot-dashboard.html --db data/boot.sqlite` | `run-local.cmd export --format html --out reports\boot-dashboard.html --db data\boot.sqlite` |

Use `--demo` to explore simulated records without collecting local system data. This tool does not schedule or install a background process; run `collect` when you choose to record a snapshot.

The HTML dashboard embeds the chosen local history and offers source and review-threshold filters in the browser. It also provides keyword search and review/info severity filters across embedded boot observations, investigation prompts, and contributors. It shows summary cards, investigation prompts, and observed contributors but does not recollect system data or perform any optimizer action.

## Validation

```bash
pnpm install
pnpm test
pnpm check
pnpm demo
```

The tests cover boot parsing, duration validation, review thresholds, local SQLite persistence, malformed input, and unsupported-platform behavior.

## License

MIT. See [LICENSE](LICENSE).

## Live Render Demo

A responsive, synthetic/demo report is available at [https://boot-inspector.onrender.com](https://boot-inspector.onrender.com). The hosted view is read-only and preserves the repository's documented local-first boundaries.

<!-- render-live-url:https://boot-inspector.onrender.com -->

<!-- clear-use-guide -->
## Clear use guide

### Install

Use Node.js 22 or newer, clone this repository, and install its dependencies:

```bash
git clone https://github.com/nandurpm/boot-inspector.git
cd boot-inspector
pnpm install
```

### Open it locally

Start the local web/report server:

```bash
pnpm start
```

Then open the URL printed by the terminal. The production report hosts use http://localhost:4080 unless a different PORT value is set. To choose another port, use PORT=5050 pnpm start on Linux/macOS or set PORT=5050 && pnpm start in Windows Command Prompt.


### Use the hosted version

**Live URL:** [https://boot-inspector.onrender.com](https://boot-inspector.onrender.com)

The hosted version is a browser-friendly report or application view. It runs on Render’s free tier, so the first request after inactivity can take longer while the instance starts.

### Windows and Linux

The same Node.js commands work in Windows PowerShell, Windows Command Prompt, and a Linux terminal. Use the platform-specific port command above only when you need a non-default local port.

### Important scope

This project follows its existing local-first and read-only boundaries. Demo/report content is generated or supplied through the documented local workflow; a hosted page does not provide hidden access to your device, private files, hardware, accounts, or network.

## Project structure

| Path | Responsibility |
|---|---|
| [`fixtures/`](fixtures/README.md) | Contains deterministic synthetic input used by Boot Inspector's demonstrations and tests. |
| [`scripts/`](scripts/README.md) | Contains maintained helper entry points used to start or prepare Boot Inspector consistently across local environments. |
| [`src/`](src/README.md) | Contains the production implementation of Boot Inspector: command handling, domain rules, storage, reports, and local serving as applicable. |
| [`tests/`](tests/README.md) | Contains automated regression tests for Boot Inspector's public behavior and important safety constraints. |

Important root files include `package.json` for supported commands, `run-local.sh` and `run-local.cmd` where present for platform launchers, and this README as the primary developer entry point.

## Documentation map

- [`fixtures/README.md`](fixtures/README.md) — Contains deterministic synthetic input used by Boot Inspector's demonstrations and tests.
- [`scripts/README.md`](scripts/README.md) — Contains maintained helper entry points used to start or prepare Boot Inspector consistently across local environments.
- [`src/README.md`](src/README.md) — Contains the production implementation of Boot Inspector: command handling, domain rules, storage, reports, and local serving as applicable.
- [`tests/README.md`](tests/README.md) — Contains automated regression tests for Boot Inspector's public behavior and important safety constraints.


/*
 * ============================================================
 * FILE: store.mjs
 * PURPOSE: Loads, validates, and persists Boot Inspector records in local JSON or SQLite storage.
 * ============================================================
 */

import { DatabaseSync } from "node:sqlite";
export class BootStore { constructor(path) { this.db = new DatabaseSync(path); this.db.exec("CREATE TABLE IF NOT EXISTS boots (id INTEGER PRIMARY KEY AUTOINCREMENT,observed_at TEXT NOT NULL,booted_at TEXT,duration_seconds REAL NOT NULL,source TEXT NOT NULL); CREATE TABLE IF NOT EXISTS contributors (id INTEGER PRIMARY KEY AUTOINCREMENT,boot_id INTEGER NOT NULL,name TEXT NOT NULL,seconds REAL NOT NULL,category TEXT NOT NULL);"); } add(boot) { const result = this.db.prepare("INSERT INTO boots (observed_at,booted_at,duration_seconds,source) VALUES (?,?,?,?)").run(boot.observedAt,boot.bootedAt,boot.durationSeconds,boot.source); const insert = this.db.prepare("INSERT INTO contributors (boot_id,name,seconds,category) VALUES (?,?,?,?)"); for (const item of boot.contributors) insert.run(Number(result.lastInsertRowid), item.name, item.seconds, item.category); return Number(result.lastInsertRowid); } history() { return this.db.prepare("SELECT * FROM boots ORDER BY observed_at DESC").all(); } contributors(limit=30) { return this.db.prepare("SELECT contributors.*,boots.observed_at FROM contributors JOIN boots ON boots.id=contributors.boot_id ORDER BY seconds DESC LIMIT ?").all(limit); } close(){this.db.close();} }

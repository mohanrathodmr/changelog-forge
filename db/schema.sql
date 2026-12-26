-- ChangelogForge archive model (SQLite / Postgres-compatible subset).
--
-- The web studio keeps its archive in localStorage; this schema is the
-- same model expressed relationally for anyone who wants a server-side
-- archive (e.g. importing the studio's "Export archive JSON").
-- It is documentation-grade SQL: no server in this repo runs it.

CREATE TABLE IF NOT EXISTS projects (
    id          INTEGER PRIMARY KEY,
    name        TEXT NOT NULL UNIQUE,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS releases (
    id           INTEGER PRIMARY KEY,
    project_id   INTEGER NOT NULL REFERENCES projects(id),
    version      TEXT NOT NULL,              -- e.g. '2.0.0'
    from_version TEXT NOT NULL DEFAULT '',   -- e.g. '1.4.2'
    bump         TEXT NOT NULL CHECK (bump IN ('major','minor','patch','none')),
    released_on  TEXT NOT NULL,              -- ISO date, e.g. '2026-12-26'
    commit_count INTEGER NOT NULL DEFAULT 0 CHECK (commit_count >= 0),
    notes_md     TEXT NOT NULL DEFAULT '',
    UNIQUE (project_id, version)
);

CREATE TABLE IF NOT EXISTS release_commits (
    id         INTEGER PRIMARY KEY,
    release_id INTEGER NOT NULL REFERENCES releases(id) ON DELETE CASCADE,
    hash       TEXT NOT NULL DEFAULT '',
    type       TEXT NOT NULL DEFAULT '',     -- feat / fix / perf / docs / ...
    scope      TEXT NOT NULL DEFAULT '',
    subject    TEXT NOT NULL,
    breaking   INTEGER NOT NULL DEFAULT 0 CHECK (breaking IN (0, 1)),
    author     TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS contributors (
    id         INTEGER PRIMARY KEY,
    release_id INTEGER NOT NULL REFERENCES releases(id) ON DELETE CASCADE,
    name       TEXT NOT NULL,
    commits    INTEGER NOT NULL DEFAULT 0,
    co_authored INTEGER NOT NULL DEFAULT 0,
    UNIQUE (release_id, name)
);

CREATE INDEX IF NOT EXISTS idx_releases_project_date
    ON releases (project_id, released_on DESC);
CREATE INDEX IF NOT EXISTS idx_commits_release
    ON release_commits (release_id);

-- The studio's two archive charts, as queries:
--   releases per month:
--     SELECT substr(released_on, 1, 7) AS month, COUNT(*) AS releases
--     FROM releases GROUP BY month ORDER BY month;
--   commits by type for one release:
--     SELECT CASE WHEN breaking THEN 'breaking' ELSE type END AS kind,
--            COUNT(*) AS n
--     FROM release_commits WHERE release_id = ? GROUP BY kind;

-- One counter per person or network and time window. A request is counted only if every counter has room (see take() in index.ts).
CREATE TABLE hits (
  who  TEXT    NOT NULL,          -- what is counted and for whom, e.g. h:v:<visitor> or d:all
  ends INTEGER NOT NULL,          -- the hour (since 1970) in which the window closes; older rows are deleted every night
  n    INTEGER NOT NULL,
  PRIMARY KEY (who, ends)
) WITHOUT ROWID;
-- The tables usage and tally are no longer used. They stay until the next migration, because the old Worker still reads them
-- in the half minute between this migration and the new Worker.

-- What the AI has cost, per day and episode. Money in billionths of a dollar, because one answer costs so little.
CREATE TABLE ai_days (
  day      TEXT    NOT NULL,
  level    INTEGER NOT NULL,
  answers  INTEGER NOT NULL,
  tok_in   INTEGER NOT NULL,
  tok_hit  INTEGER NOT NULL,      -- the part of tok_in that came from the provider's cache
  tok_out  INTEGER NOT NULL,
  nano_usd INTEGER NOT NULL,
  PRIMARY KEY (day, level)
) WITHOUT ROWID;
-- whole cents already reported to the analytics, so that every cent is reported once
CREATE TABLE ai_told (id INTEGER PRIMARY KEY CHECK (id = 1), cents INTEGER NOT NULL);
INSERT INTO ai_told VALUES (1, 0);

-- Results in one row per stage: reading them costs one row instead of one per player.
CREATE TABLE results (
  stage INTEGER PRIMARY KEY,
  total INTEGER NOT NULL,
  votes TEXT    NOT NULL           -- {"kg": 12, "ge": 7}
);
INSERT INTO results SELECT stage, SUM(votes), json_group_object(player, votes) FROM tally WHERE votes > 0 GROUP BY stage;
DROP TRIGGER ballot_added;
DROP TRIGGER ballot_changed;

ALTER TABLE ballots ADD COLUMN changes INTEGER NOT NULL DEFAULT 0;
DROP INDEX ballots_net;
CREATE INDEX ballots_net ON ballots (stage, net, at);

CREATE TRIGGER ballot_added AFTER INSERT ON ballots BEGIN
  INSERT INTO results (stage, total, votes) VALUES (new.stage, 1, json_object(new.player, 1))
  ON CONFLICT (stage) DO UPDATE SET total = total + 1,
    votes = json_set(votes, '$.' || new.player, COALESCE(json_extract(votes, '$.' || new.player), 0) + 1);
END;
CREATE TRIGGER ballot_moved AFTER UPDATE OF player ON ballots WHEN old.player <> new.player BEGIN
  UPDATE results SET votes = json_set(votes,
    '$.' || old.player, json_extract(votes, '$.' || old.player) - 1,
    '$.' || new.player, COALESCE(json_extract(votes, '$.' || new.player), 0) + 1) WHERE stage = old.stage;
END;
-- so that stuffed ballots can be removed with a plain DELETE
CREATE TRIGGER ballot_removed AFTER DELETE ON ballots BEGIN
  UPDATE results SET total = total - 1,
    votes = json_set(votes, '$.' || old.player, json_extract(votes, '$.' || old.player) - 1) WHERE stage = old.stage;
END;

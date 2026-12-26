-- One ballot per visitor and stage (stage = last episode watched). Changing your mind replaces it.
CREATE TABLE ballots (
  stage  INTEGER NOT NULL,
  voter  TEXT    NOT NULL,          -- random id from a cookie, nothing about the person
  player TEXT    NOT NULL,
  net    TEXT    NOT NULL,          -- salted hash of the network address, only to stop ballot stuffing
  at     INTEGER NOT NULL,
  PRIMARY KEY (stage, voter)
) WITHOUT ROWID;
CREATE INDEX ballots_net ON ballots (stage, net);

-- Kept by the triggers below, so reading results never means counting every ballot.
CREATE TABLE tally (
  stage  INTEGER NOT NULL,
  player TEXT    NOT NULL,
  votes  INTEGER NOT NULL,
  PRIMARY KEY (stage, player)
) WITHOUT ROWID;

CREATE TRIGGER ballot_added AFTER INSERT ON ballots BEGIN
  INSERT INTO tally (stage, player, votes) VALUES (new.stage, new.player, 1)
  ON CONFLICT (stage, player) DO UPDATE SET votes = votes + 1;
END;

CREATE TRIGGER ballot_changed AFTER UPDATE OF player ON ballots WHEN old.player <> new.player BEGIN
  UPDATE tally SET votes = votes - 1 WHERE stage = old.stage AND player = old.player;
  INSERT INTO tally (stage, player, votes) VALUES (new.stage, new.player, 1)
  ON CONFLICT (stage, player) DO UPDATE SET votes = votes + 1;
END;

-- Questions asked per day, per network and in total: the brake on the AI bill.
CREATE TABLE usage (
  day   TEXT    NOT NULL,
  who   TEXT    NOT NULL,           -- salted hash, or 'all'
  asked INTEGER NOT NULL,
  PRIMARY KEY (day, who)
) WITHOUT ROWID;

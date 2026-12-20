-- CGYBallers Postgres schema
-- Run once against an empty database, e.g.:
--   psql -U <user> -d <db_name> -f db/schema.sql

CREATE TABLE teams (
  id    text PRIMARY KEY,          -- slug, e.g. 'jacque-jons'
  name  text NOT NULL,
  color text NOT NULL,
  logo  text,
  venue text,
  featured_photo text,             -- home page matchup card photo; NULL shows the logo
  ranked_last boolean NOT NULL DEFAULT false  -- league ruling (e.g. backed out of a game): sorted to the bottom of the standings
);

CREATE TABLE players (
  id              text PRIMARY KEY,        -- e.g. 'jacque-jons-daclag'
  team_id         text NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  name            text NOT NULL,
  number          integer,
  position        text,
  position_label  text,
  height_cm       integer,
  height_display  text,
  weight_kg       integer,
  age             integer,
  experience      text,
  pic             text
);

CREATE INDEX idx_players_team_id ON players(team_id);

-- A season (e.g. 'Season 4, Amlans Cup'). Games belong to one season; teams and
-- players carry over between seasons. Exactly one season is_current.
CREATE TABLE seasons (
  id         integer PRIMARY KEY,       -- internal key; (number, division) is what people see
  number     integer NOT NULL,          -- the season number, e.g. 4
  name       text NOT NULL,
  division   text NOT NULL DEFAULT 'open',   -- 'open' (Open Age) or '40up' (40 Up)
  is_current boolean NOT NULL DEFAULT false
);
CREATE UNIQUE INDEX one_current_season ON seasons (is_current) WHERE is_current;
CREATE UNIQUE INDEX one_season_per_division ON seasons (number, division);

-- Which teams are in a season, and which players are on which team (and
-- number) that season. A player profile (players) is shared across seasons.
CREATE TABLE season_teams (
  season_id integer NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  team_id   text    NOT NULL REFERENCES teams(id)   ON DELETE CASCADE,
  PRIMARY KEY (season_id, team_id)
);

CREATE TABLE season_players (
  season_id integer NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  player_id text    NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  team_id   text    NOT NULL REFERENCES teams(id)   ON DELETE CASCADE,
  number    integer,
  PRIMARY KEY (season_id, player_id)
);
CREATE INDEX idx_season_players_team ON season_players(season_id, team_id);

CREATE TABLE games (
  id               text PRIMARY KEY,        -- e.g. 'g1'
  date             date NOT NULL,
  time             text,
  venue            text,
  home_team_id     text NOT NULL REFERENCES teams(id),
  away_team_id     text NOT NULL REFERENCES teams(id),
  status           text NOT NULL DEFAULT 'scheduled',
  home_score       integer,
  away_score       integer,
  winner           text REFERENCES teams(id),  -- set for forfeited games only
  boxscore_source  text,                    -- path to the source image, if any
  -- Which part of the season: 'elimination' (round robin, counts toward
  -- standings), or a playoff round: 'playin', 'qf', 'sf', 'final'.
  stage            text NOT NULL DEFAULT 'elimination',
  season_id        integer NOT NULL REFERENCES seasons(id)
);

CREATE INDEX idx_games_date ON games(date);
CREATE INDEX idx_games_season_id ON games(season_id);
CREATE INDEX idx_games_home_team_id ON games(home_team_id);
CREATE INDEX idx_games_away_team_id ON games(away_team_id);

CREATE TABLE boxscore_lines (
  id        serial PRIMARY KEY,
  game_id   text NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  player_id text NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  pts       integer NOT NULL DEFAULT 0,
  reb       integer NOT NULL DEFAULT 0,
  ast       integer NOT NULL DEFAULT 0,
  blk       integer NOT NULL DEFAULT 0,
  stl       integer NOT NULL DEFAULT 0,
  tpa       integer NOT NULL DEFAULT 0,
  tpm       integer NOT NULL DEFAULT 0,
  fta       integer NOT NULL DEFAULT 0,
  ftm       integer NOT NULL DEFAULT 0,
  UNIQUE (game_id, player_id)
);

CREATE INDEX idx_boxscore_lines_player_id ON boxscore_lines(player_id);

-- Admin/dashboard accounts. No public sign-up — accounts are created
-- directly with scripts/create-user.mjs. A surrogate `id` makes sense here
-- (unlike teams/players/games) because a username isn't guaranteed stable
-- the way a slug is, and isn't referenced anywhere else as a foreign key.
CREATE TABLE users (
  id            serial PRIMARY KEY,
  username      text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- One row per login (per person, per device). The cookie holds a random
-- token; only its SHA-256 hash is stored here. Deleting a row logs that
-- device out immediately; deleting a user logs them out everywhere.
CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  user_id    integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_sessions_user_id ON sessions(user_id);

CREATE TABLE news (
  id      text PRIMARY KEY,
  title   text NOT NULL,
  date    date NOT NULL,
  excerpt text,
  body    text,
  tag     text
);

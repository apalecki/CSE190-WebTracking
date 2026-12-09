CREATE TABLE IF NOT EXISTS clients (
    client_id   UUID PRIMARY KEY,
    first_seen  TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_seen   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS requests (
    request_id  BIGSERIAL PRIMARY KEY,
    client_id   UUID REFERENCES clients(client_id),
    ts          TIMESTAMPTZ NOT NULL DEFAULT now(),
    ip          INET,
    referer     TEXT,
    path        TEXT
);

CREATE TABLE IF NOT EXISTS searches (
    search_id   BIGSERIAL PRIMARY KEY,
    client_id   UUID REFERENCES clients(client_id),
    request_id  BIGINT REFERENCES requests(request_id),
    query       TEXT NOT NULL,
    ts          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS searches_by_client ON searches (client_id, ts DESC, search_id DESC);
CREATE INDEX IF NOT EXISTS requests_by_client ON requests (client_id, ts DESC, request_id DESC);

CREATE TABLE IF NOT EXISTS auctions (
    auction_id  TEXT PRIMARY KEY,
    client_id   UUID,
    ts          TIMESTAMPTZ NOT NULL DEFAULT now(),
    segments    TEXT[] NOT NULL DEFAULT '{}',
    seat        TEXT,
    bid_id      TEXT,
    crid        TEXT,
    adomain     TEXT[],
    bid_price   DOUBLE PRECISION,
    clear_price DOUBLE PRECISION
);

CREATE TABLE IF NOT EXISTS complaints (
    complaint_id BIGSERIAL PRIMARY KEY,
    auction_id   TEXT NOT NULL,
    ts           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS complaints_by_auction ON complaints (auction_id);

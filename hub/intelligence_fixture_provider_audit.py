"""Private SQLite attempt ledger and durable quota, for ephemeral Hub tests only."""
import time

SCHEMA = """
CREATE TABLE intelligence_fixture_provider_event (
 seq INTEGER PRIMARY KEY AUTOINCREMENT,
 correlation_id TEXT NOT NULL, ts REAL NOT NULL,
 actor_id INTEGER, tenant_id INTEGER, operation TEXT NOT NULL,
 phase TEXT NOT NULL CHECK(phase IN ('authorize','dispatch','outcome','release','terminal')),
 attempt INTEGER NOT NULL CHECK(attempt BETWEEN 0 AND 2),
 provider TEXT CHECK(provider IS NULL OR provider IN ('mock-primary','mock-secondary','mock-fallback')),
 snapshot_id TEXT REFERENCES intelligence_fixture_audit(correlation_id),
 status INTEGER NOT NULL, detail TEXT NOT NULL
);
CREATE INDEX intelligence_fixture_provider_correlation
 ON intelligence_fixture_provider_event(correlation_id,seq);
CREATE INDEX intelligence_fixture_provider_quota
 ON intelligence_fixture_provider_event(phase,status,tenant_id,actor_id,ts);
CREATE TRIGGER intelligence_fixture_provider_append_only_update
 BEFORE UPDATE ON intelligence_fixture_provider_event BEGIN SELECT RAISE(ABORT,'append-only'); END;
CREATE TRIGGER intelligence_fixture_provider_append_only_delete
 BEFORE DELETE ON intelligence_fixture_provider_event BEGIN SELECT RAISE(ABORT,'append-only'); END;
"""

def install_provider_schema(hub):
    if hub.cfg.get('test_mode') is not True:raise RuntimeError('fixture-only')
    with hub.lock:
        if hub.db.in_transaction:raise RuntimeError('fixture transaction active')
        try:hub.db.executescript('BEGIN IMMEDIATE;\n'+SCHEMA+'\nCOMMIT;')
        except Exception:
            if hub.db.in_transaction:hub.db.execute('ROLLBACK')
            raise

def append(hub, correlation, phase, attempt, provider, meta, snapshot, status, detail, now=None):
    if hub.cfg.get('test_mode') is not True or not hub.db.in_transaction:
        raise RuntimeError('fixture transaction required')
    hub.db.execute("""INSERT INTO intelligence_fixture_provider_event
     (correlation_id,ts,actor_id,tenant_id,operation,phase,attempt,provider,snapshot_id,status,detail)
     VALUES(?,?,?,?,?,?,?,?,?,?,?)""",
     (correlation,time.time() if now is None else now,meta['actor_id'],meta['tenant_id'],
      meta['operation'],phase,attempt,provider,snapshot,status,detail))

def quota_allows(hub,meta,limit,window,max_keys,now):
    # The authorization event is also the durable admission reservation.
    # A clock rollback retains future timestamped reservations conservatively.
    args=(now-window,)
    count=hub.one("""SELECT COUNT(*) AS n FROM intelligence_fixture_provider_event
      WHERE phase='authorize' AND status=200 AND ts>? AND tenant_id=? AND actor_id=?""",
      (*args,meta['tenant_id'],meta['actor_id']))['n']
    if count>=limit:return False
    if count:return True
    distinct=hub.one("""SELECT COUNT(*) AS n FROM (SELECT tenant_id,actor_id
      FROM intelligence_fixture_provider_event WHERE phase='authorize' AND status=200 AND ts>?
      GROUP BY tenant_id,actor_id LIMIT ?)""",(*args,max_keys))['n']
    return distinct<max_keys

def record(hub,correlation,phase,attempt,provider,env,status,detail):
    """Standalone outcome/terminal event; never logs raw request or mock output."""
    if hub.cfg.get('test_mode') is not True:return False
    meta=dict(actor_id=env.actor if env else None,tenant_id=env.tenant if env else None,
              operation=env.operation if env else 'unvalidated')
    with hub.lock:
        if hub.db.in_transaction:return False
        try:
            hub.db.execute('BEGIN IMMEDIATE')
            append(hub,correlation,phase,attempt,provider,meta,None,status,detail)
            hub.db.execute('COMMIT')
            return True
        except Exception:
            if hub.db.in_transaction:hub.db.execute('ROLLBACK')
            return False

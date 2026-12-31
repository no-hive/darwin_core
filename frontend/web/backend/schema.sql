-- Darwin Core Protocol v1. Initialize an empty database only.
-- One atomic statement; an existing dwc schema causes the entire operation to fail.
DO $initialize$
BEGIN
  CREATE SCHEMA dwc;
  ALTER DEFAULT PRIVILEGES IN SCHEMA dwc REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
  CREATE TABLE dwc.profiles (
    id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
    subject text NOT NULL UNIQUE,
    handle text NOT NULL UNIQUE DEFAULT gen_random_uuid()::text,
    name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 100),
    job text NOT NULL DEFAULT '' CHECK (char_length(job) <= 200),
    month integer NOT NULL DEFAULT 0 CHECK (month BETWEEN 0 AND 12),
    year integer NOT NULL DEFAULT 0 CHECK (year = 0 OR year BETWEEN 1900 AND 2100),
    scores jsonb NOT NULL DEFAULT '[1,1,1,1,1,1]'::jsonb CHECK (
      jsonb_typeof(scores) = 'array' AND jsonb_array_length(scores) = 6
      AND NOT jsonb_path_exists(scores, '$[*] ? (@.type() != "number" || @ < 1 || @ > 10)')),
    power integer NOT NULL DEFAULT 0 CHECK (power BETWEEN 0 AND 1000000),
    version integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE dwc.groups (
    id text PRIMARY KEY CHECK (id ~ '^[a-z0-9-]{1,80}$'),
    name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
    description jsonb NOT NULL DEFAULT '{}'::jsonb,
    rules jsonb NOT NULL DEFAULT '{}'::jsonb,
    news jsonb NOT NULL DEFAULT '{}'::jsonb
  );
  CREATE TABLE dwc.memberships (
    group_id text NOT NULL REFERENCES dwc.groups(id),
    profile_id text NOT NULL REFERENCES dwc.profiles(id),
    joined_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (group_id, profile_id)
  );
  CREATE INDEX memberships_profile_group ON dwc.memberships(profile_id, group_id);
  CREATE TABLE dwc.research (
    id text PRIMARY KEY CHECK (id ~ '^[a-z0-9-]{1,80}$'),
    title jsonb NOT NULL,
    description jsonb NOT NULL DEFAULT '{}'::jsonb
  );
  CREATE TABLE dwc.research_groups (
    research_id text NOT NULL REFERENCES dwc.research(id),
    group_id text NOT NULL REFERENCES dwc.groups(id),
    PRIMARY KEY (research_id, group_id)
  );
  CREATE INDEX research_groups_group ON dwc.research_groups(group_id, research_id);
  CREATE TABLE dwc.findings (
    id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
    author_id text NOT NULL REFERENCES dwc.profiles(id),
    title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
    scientific_name text NOT NULL CHECK (char_length(btrim(scientific_name)) BETWEEN 1 AND 120),
    description text NOT NULL CHECK (char_length(btrim(description)) BETWEEN 1 AND 3000),
    observed_on date NOT NULL,
    location text NOT NULL CHECK (char_length(btrim(location)) BETWEEN 1 AND 200),
    evidence text NOT NULL CHECK (char_length(btrim(evidence)) BETWEEN 1 AND 1000),
    status text NOT NULL DEFAULT 'review' CHECK (status IN ('review','verified')),
    visibility text NOT NULL DEFAULT 'private' CHECK (visibility IN ('private','group','public')),
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE INDEX findings_author_id ON dwc.findings(author_id, id);
  CREATE TABLE dwc.finding_groups (
    finding_id text NOT NULL REFERENCES dwc.findings(id),
    group_id text NOT NULL REFERENCES dwc.groups(id),
    PRIMARY KEY (finding_id, group_id)
  );
  CREATE INDEX finding_groups_group ON dwc.finding_groups(group_id, finding_id);
  CREATE TABLE dwc.finding_research (
    finding_id text NOT NULL REFERENCES dwc.findings(id),
    research_id text NOT NULL REFERENCES dwc.research(id),
    PRIMARY KEY (finding_id, research_id)
  );
  CREATE TABLE dwc.proposals (
    id text PRIMARY KEY CHECK (id ~ '^[a-z0-9-]{1,80}$'),
    group_id text NOT NULL REFERENCES dwc.groups(id),
    title jsonb NOT NULL,
    description jsonb NOT NULL DEFAULT '{}'::jsonb,
    status text NOT NULL CHECK (status IN ('active','executed','defeated','closed')),
    closes_at timestamptz
  );
  CREATE INDEX proposals_group ON dwc.proposals(group_id, id);
  CREATE TABLE dwc.votes (
    proposal_id text NOT NULL REFERENCES dwc.proposals(id),
    profile_id text NOT NULL REFERENCES dwc.profiles(id),
    choice text NOT NULL CHECK (choice IN ('for','against','abstain')),
    weight integer NOT NULL CHECK (weight BETWEEN 0 AND 1000000),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (proposal_id, profile_id)
  );
  CREATE TABLE dwc.tasks (
    id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
    owner_id text NOT NULL REFERENCES dwc.profiles(id),
    title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
    status text NOT NULL DEFAULT 'next' CHECK (status IN ('next','doing','review')),
    version integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE INDEX tasks_owner ON dwc.tasks(owner_id, id);
  CREATE TABLE dwc.command_receipts (
    profile_id text NOT NULL REFERENCES dwc.profiles(id),
    idempotency_key text NOT NULL,
    operation text NOT NULL,
    payload jsonb NOT NULL,
    result jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (profile_id, idempotency_key)
  );
  CREATE TABLE dwc.outbox (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    entity_type text NOT NULL,
    entity_id text NOT NULL,
    operation text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    processed_at timestamptz,
    attempts integer NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 8),
    available_at timestamptz NOT NULL DEFAULT now(),
    last_error_code text,
    source_cursor text NOT NULL DEFAULT ''
  );
  REVOKE ALL ON ALL TABLES IN SCHEMA dwc FROM PUBLIC;

CREATE FUNCTION dwc.search_fold(value text)
RETURNS text LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE SET search_path=pg_catalog
AS $function$
  SELECT lower(translate(normalize(value,NFC),
    'ÁÀÂÄÃÅáàâäãåÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÖÕóòôöõÚÙÛÜúùûüÑñÇçÝŸýÿ',
    'AAAAAAaaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuNnCcYYyy'))
$function$;

  CREATE TABLE dwc.search_documents (
    kind text NOT NULL CHECK(kind IN ('profiles','groups','research','findings','proposals','tasks','articles')),
    entity_id text NOT NULL,
    locale text NOT NULL CHECK(locale IN ('en','es')),
    title text NOT NULL CHECK(char_length(title)<=500),
    body text NOT NULL CHECK(char_length(body)<=12000),
    href text NOT NULL,
    source_hash text NOT NULL,
    indexed_at timestamptz NOT NULL DEFAULT now(),
    terms tsvector GENERATED ALWAYS AS (
      setweight(to_tsvector('simple'::regconfig,dwc.search_fold(title)),'A') ||
      setweight(to_tsvector('simple'::regconfig,dwc.search_fold(body)),'B')
    ) STORED,
    PRIMARY KEY(locale,kind,entity_id)
  );
  CREATE INDEX search_documents_terms ON dwc.search_documents USING gin(terms);
  CREATE INDEX search_documents_entity ON dwc.search_documents(kind,entity_id);
  CREATE INDEX outbox_ready ON dwc.outbox(available_at,id) WHERE processed_at IS NULL AND attempts<8;
  CREATE INDEX outbox_dead ON dwc.outbox(id) WHERE processed_at IS NULL AND attempts=8;
  -- Published CMS input is staged by generation. Activation is a single pointer
  -- update, so missing/deleted articles disappear from search immediately.
  CREATE TABLE dwc.article_search_runs (
    id text PRIMARY KEY,
    source_project text NOT NULL,
    source_dataset text NOT NULL,
    release_id text NOT NULL,
    expected_count integer NOT NULL CHECK(expected_count BETWEEN 0 AND 200000),
    status text NOT NULL DEFAULT 'staging' CHECK(status IN ('staging','active','superseded')),
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE dwc.article_search_rows (
    run_id text NOT NULL REFERENCES dwc.article_search_runs(id),
    article_id text NOT NULL CHECK(article_id ~ '^[a-zA-Z0-9_-]{1,160}$'),
    locale text NOT NULL CHECK(locale IN ('en','es')),
    slug text NOT NULL CHECK(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    title text NOT NULL CHECK(char_length(title) BETWEEN 1 AND 500),
    body text NOT NULL CHECK(char_length(body)<=12000),
    PRIMARY KEY(run_id,article_id,locale),
    UNIQUE(run_id,locale,slug)
  );
  CREATE TABLE dwc.article_search_state (
    singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
    active_run text REFERENCES dwc.article_search_runs(id),
    revision integer NOT NULL DEFAULT 0
  );
  INSERT INTO dwc.article_search_state(singleton) VALUES(true);
  REVOKE ALL ON ALL TABLES IN SCHEMA dwc FROM PUBLIC;

CREATE FUNCTION dwc.identity(p_subject text, p_name text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, dwc
AS $function$
DECLARE actor dwc.profiles%ROWTYPE;
BEGIN
  IF p_subject IS NULL OR char_length(p_subject) NOT BETWEEN 1 AND 200 THEN
    RAISE EXCEPTION 'unauthenticated';
  END IF;
  IF p_name IS NOT NULL THEN
    INSERT INTO dwc.profiles(subject, name)
    VALUES(p_subject, left(coalesce(nullif(btrim(p_name),''),'Researcher'),100))
    ON CONFLICT (subject) DO NOTHING RETURNING * INTO actor;
    IF FOUND THEN INSERT INTO dwc.outbox(entity_type,entity_id,operation) VALUES('profiles',actor.id,'profile.create'); END IF;
  END IF;
  SELECT * INTO actor FROM dwc.profiles WHERE subject=p_subject;
  IF NOT FOUND THEN RETURN NULL; END IF;
  RETURN to_jsonb(actor) - 'subject';
END
$function$;

CREATE FUNCTION dwc.command(p_subject text, p_key text, p_operation text, p_payload jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, dwc
AS $function$
DECLARE
  actor dwc.profiles%ROWTYPE;
  receipt dwc.command_receipts%ROWTYPE;
  proposal dwc.proposals%ROWTYPE;
  target text;
  group_key text;
  research_key text;
  finding dwc.findings%ROWTYPE;
  task dwc.tasks%ROWTYPE;
  outcome jsonb;
  entity text;
BEGIN
  -- Serialise commands for one authenticated actor, including idempotent retries.
  SELECT * INTO actor FROM dwc.profiles WHERE subject=p_subject FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'enrollment_required'; END IF;
  IF p_key IS NULL OR p_key !~ '^[a-zA-Z0-9-]{16,80}$'
    OR jsonb_typeof(p_payload) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'invalid_input'; END IF;
  SELECT * INTO receipt FROM dwc.command_receipts WHERE profile_id=actor.id AND idempotency_key=p_key;
  IF FOUND THEN
    IF receipt.operation<>p_operation OR receipt.payload<>p_payload THEN RAISE EXCEPTION 'idempotency_conflict'; END IF;
    RETURN receipt.result;
  END IF;
  target := p_payload->>'id';
  group_key := nullif(p_payload->>'groupId','');
  research_key := nullif(p_payload->>'researchId','');

  IF p_operation IN ('join','leave') THEN
    PERFORM 1 FROM dwc.groups WHERE id=target FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'not_found'; END IF;
    IF p_operation='join' THEN
      INSERT INTO dwc.memberships(group_id,profile_id) VALUES(target,actor.id) ON CONFLICT DO NOTHING;
    ELSE DELETE FROM dwc.memberships WHERE group_id=target AND profile_id=actor.id;
    END IF;
    entity:='groups';outcome:=jsonb_build_object('id',target,'member',p_operation='join');

  ELSIF p_operation='finding.create' THEN
    IF coalesce(p_payload->>'visibility','private') NOT IN ('private','group','public') THEN RAISE EXCEPTION 'invalid_input'; END IF;
    IF p_payload->>'visibility'='group' AND group_key IS NULL THEN RAISE EXCEPTION 'invalid_input'; END IF;
    IF group_key IS NOT NULL THEN
      PERFORM 1 FROM dwc.groups WHERE id=group_key FOR UPDATE;
      IF NOT EXISTS(SELECT 1 FROM dwc.memberships WHERE group_id=group_key AND profile_id=actor.id) THEN RAISE EXCEPTION 'forbidden'; END IF;
    END IF;
    IF research_key IS NOT NULL AND NOT EXISTS(
      SELECT 1 FROM dwc.research_groups rg JOIN dwc.memberships m ON m.group_id=rg.group_id
      WHERE rg.research_id=research_key AND m.profile_id=actor.id AND (group_key IS NULL OR rg.group_id=group_key)
    ) THEN RAISE EXCEPTION 'forbidden'; END IF;
    INSERT INTO dwc.findings(author_id,title,scientific_name,description,observed_on,location,evidence,visibility)
    VALUES(actor.id,(p_payload->>'title'),(p_payload->>'scientificName'),(p_payload->>'description'),
      (p_payload->>'date')::date,(p_payload->>'location'),(p_payload->>'evidence'),coalesce(p_payload->>'visibility','private'))
    RETURNING * INTO finding;
    target:=finding.id;
    IF group_key IS NOT NULL THEN INSERT INTO dwc.finding_groups VALUES(target,group_key); END IF;
    IF research_key IS NOT NULL THEN INSERT INTO dwc.finding_research VALUES(target,research_key); END IF;
    entity:='findings';outcome:=to_jsonb(finding);

  ELSIF p_operation='finding.attach' THEN
    PERFORM 1 FROM dwc.groups WHERE id=group_key FOR UPDATE;
    IF NOT EXISTS(SELECT 1 FROM dwc.memberships WHERE group_id=group_key AND profile_id=actor.id) THEN RAISE EXCEPTION 'forbidden'; END IF;
    SELECT * INTO finding FROM dwc.findings WHERE id=target AND author_id=actor.id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'not_found'; END IF;
    INSERT INTO dwc.finding_groups VALUES(target,group_key) ON CONFLICT DO NOTHING;
    entity:='findings';outcome:=jsonb_build_object('id',target,'groupId',group_key);

  ELSIF p_operation='vote' THEN
    SELECT * INTO proposal FROM dwc.proposals WHERE id=target FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'not_found'; END IF;
    IF proposal.status<>'active' OR (proposal.closes_at IS NOT NULL AND proposal.closes_at<=now()) THEN RAISE EXCEPTION 'proposal_closed'; END IF;
    IF NOT EXISTS(SELECT 1 FROM dwc.memberships WHERE group_id=proposal.group_id AND profile_id=actor.id) THEN RAISE EXCEPTION 'forbidden'; END IF;
    IF coalesce(p_payload->>'choice','') NOT IN ('for','against','abstain') THEN RAISE EXCEPTION 'invalid_input'; END IF;
    INSERT INTO dwc.votes(proposal_id,profile_id,choice,weight) VALUES(target,actor.id,p_payload->>'choice',actor.power)
    ON CONFLICT(proposal_id,profile_id) DO UPDATE SET choice=excluded.choice,weight=excluded.weight,updated_at=now();
    entity:='proposals';outcome:=jsonb_build_object('id',target,'choice',p_payload->>'choice','weight',actor.power);

  ELSIF p_operation='profile.update' THEN
    IF actor.version IS DISTINCT FROM (p_payload->>'version')::integer THEN RAISE EXCEPTION 'version_conflict'; END IF;
    UPDATE dwc.profiles SET name=(p_payload->>'name'),job=p_payload->>'job',
      month=(p_payload->>'month')::integer,year=(p_payload->>'year')::integer,scores=p_payload->'scores',version=version+1
    WHERE id=actor.id RETURNING * INTO actor;
    target:=actor.id;entity:='profiles';outcome:=to_jsonb(actor)-'subject';

  ELSIF p_operation='task.create' THEN
    INSERT INTO dwc.tasks(owner_id,title) VALUES(actor.id,(p_payload->>'title')) RETURNING * INTO task;
    target:=task.id;entity:='tasks';outcome:=to_jsonb(task);

  ELSIF p_operation='task.advance' THEN
    SELECT * INTO task FROM dwc.tasks WHERE id=target AND owner_id=actor.id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'not_found'; END IF;
    IF task.version IS DISTINCT FROM (p_payload->>'version')::integer THEN RAISE EXCEPTION 'version_conflict'; END IF;
    UPDATE dwc.tasks SET status=CASE status WHEN 'next' THEN 'doing' WHEN 'doing' THEN 'review' ELSE 'next' END,version=version+1
    WHERE id=target RETURNING * INTO task;
    entity:='tasks';outcome:=to_jsonb(task);
  ELSE RAISE EXCEPTION 'invalid_operation';
  END IF;
  INSERT INTO dwc.outbox(entity_type,entity_id,operation) VALUES(entity,target,p_operation);
  INSERT INTO dwc.command_receipts(profile_id,idempotency_key,operation,payload,result) VALUES(actor.id,p_key,p_operation,p_payload,outcome);
  RETURN outcome;
END
$function$;

CREATE FUNCTION dwc.page(p_subject text,p_kind text,p_after text,p_limit integer,p_id text DEFAULT NULL)
RETURNS SETOF jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, dwc
AS $function$
DECLARE actor_id text;
BEGIN
  SELECT id INTO actor_id FROM dwc.profiles WHERE subject=p_subject;
  IF NOT FOUND THEN RAISE EXCEPTION 'enrollment_required'; END IF;
  IF p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 101 OR char_length(coalesce(p_after,''))>80 THEN RAISE EXCEPTION 'invalid_input'; END IF;
  IF p_kind='profiles' THEN
    RETURN QUERY SELECT (to_jsonb(p)-'subject'-'month'-'year') || CASE WHEN p.id=actor_id THEN jsonb_build_object('month',p.month,'year',p.year) ELSE '{}'::jsonb END
      FROM dwc.profiles p WHERE p.id>coalesce(p_after,'') AND (p_id IS NULL OR p.id=p_id) ORDER BY p.id LIMIT p_limit;
  ELSIF p_kind='groups' THEN
    RETURN QUERY SELECT to_jsonb(g) || jsonb_build_object(
      'member',EXISTS(SELECT 1 FROM dwc.memberships m WHERE m.group_id=g.id AND m.profile_id=actor_id),
      'memberCount',(SELECT count(*) FROM dwc.memberships m WHERE m.group_id=g.id))
      FROM dwc.groups g WHERE g.id>coalesce(p_after,'') AND (p_id IS NULL OR g.id=p_id) ORDER BY g.id LIMIT p_limit;
  ELSIF p_kind='research' THEN
    RETURN QUERY SELECT to_jsonb(r) FROM dwc.research r WHERE r.id>coalesce(p_after,'') AND (p_id IS NULL OR r.id=p_id) ORDER BY r.id LIMIT p_limit;
  ELSIF p_kind='findings' THEN
    RETURN QUERY SELECT to_jsonb(f) FROM dwc.findings f WHERE f.id>coalesce(p_after,'') AND (p_id IS NULL OR f.id=p_id)
      AND (f.author_id=actor_id OR f.visibility='public' OR (f.visibility='group' AND EXISTS(
        SELECT 1 FROM dwc.finding_groups fg JOIN dwc.memberships m ON m.group_id=fg.group_id WHERE fg.finding_id=f.id AND m.profile_id=actor_id)))
      ORDER BY f.id LIMIT p_limit;
  ELSIF p_kind='tasks' THEN
    RETURN QUERY SELECT to_jsonb(t) FROM dwc.tasks t WHERE t.owner_id=actor_id AND t.id>coalesce(p_after,'') AND (p_id IS NULL OR t.id=p_id) ORDER BY t.id LIMIT p_limit;
  ELSIF p_kind='proposals' THEN
    RETURN QUERY SELECT to_jsonb(p) || jsonb_build_object(
      'choice',(SELECT v.choice FROM dwc.votes v WHERE v.proposal_id=p.id AND v.profile_id=actor_id),
      'totals',jsonb_build_object(
        'for',coalesce((SELECT sum(v.weight) FROM dwc.votes v WHERE v.proposal_id=p.id AND v.choice='for'),0),
        'against',coalesce((SELECT sum(v.weight) FROM dwc.votes v WHERE v.proposal_id=p.id AND v.choice='against'),0),
        'abstain',coalesce((SELECT sum(v.weight) FROM dwc.votes v WHERE v.proposal_id=p.id AND v.choice='abstain'),0)))
      FROM dwc.proposals p WHERE p.id>coalesce(p_after,'') AND (p_id IS NULL OR p.id=p_id) ORDER BY p.id LIMIT p_limit;
  ELSE RAISE EXCEPTION 'invalid_input';
  END IF;
END
$function$;

CREATE FUNCTION dwc.search_source(p_kind text,p_id text,p_locale text)
RETURNS TABLE(title text,body text,href text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,dwc
AS $function$
BEGIN
  IF p_locale NOT IN ('en','es') THEN RAISE EXCEPTION 'invalid_input'; END IF;
  IF p_kind='profiles' THEN
    RETURN QUERY SELECT p.name,concat_ws(' ',p.job,p.handle),'/'||p_locale||'/app/profile/?profile='||p.id FROM dwc.profiles p WHERE p.id=p_id;
  ELSIF p_kind='groups' THEN
    RETURN QUERY SELECT g.name,left(concat_ws(' ',coalesce(g.description->>p_locale,g.description->>'en'),coalesce(g.rules->>p_locale,g.rules->>'en'),coalesce(g.news->>p_locale,g.news->>'en')),12000),'/'||p_locale||'/app/groups/'||g.id||'/' FROM dwc.groups g WHERE g.id=p_id;
  ELSIF p_kind='research' THEN
    RETURN QUERY SELECT left(coalesce(r.title->>p_locale,r.title->>'en',''),500),left(coalesce(r.description->>p_locale,r.description->>'en',''),12000),'/'||p_locale||'/app/research/'||r.id||'/' FROM dwc.research r WHERE r.id=p_id;
  ELSIF p_kind='findings' THEN
    RETURN QUERY SELECT f.title,left(concat_ws(' ',f.scientific_name,f.description,f.location,f.evidence,p.name),12000),'/'||p_locale||'/app/records/view/?record='||f.id FROM dwc.findings f JOIN dwc.profiles p ON p.id=f.author_id WHERE f.id=p_id;
  ELSIF p_kind='proposals' THEN
    RETURN QUERY SELECT left(coalesce(p.title->>p_locale,p.title->>'en',''),500),left(coalesce(p.description->>p_locale,p.description->>'en',''),12000),'/'||p_locale||'/app/groups/'||p.group_id||'/proposals/'||p.id||'/' FROM dwc.proposals p WHERE p.id=p_id;
  ELSIF p_kind='tasks' THEN
    RETURN QUERY SELECT t.title,t.status,'/'||p_locale||'/app/tasks/' FROM dwc.tasks t WHERE t.id=p_id;
  ELSIF p_kind='articles' THEN
    RETURN QUERY SELECT a.title,a.body,'/'||a.locale||'/blog/'||a.slug||'/' FROM dwc.article_search_rows a JOIN dwc.article_search_state s ON s.active_run=a.run_id WHERE a.article_id=p_id AND a.locale=p_locale;
  ELSE RAISE EXCEPTION 'invalid_input';
  END IF;
END
$function$;

CREATE FUNCTION dwc.search_allowed(p_actor text,p_kind text,p_id text,p_scope text,p_group text,p_author text)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,dwc
AS $function$
BEGIN
  IF p_kind='profiles' THEN RETURN p_author='' AND (p_scope<>'mine' OR p_id=p_actor) AND (p_group='' OR EXISTS(SELECT 1 FROM dwc.memberships WHERE profile_id=p_id AND group_id=p_group));
  ELSIF p_kind='groups' THEN RETURN p_author='' AND (p_group='' OR p_group=p_id)
    AND (p_scope<>'mine' OR EXISTS(SELECT 1 FROM dwc.memberships WHERE profile_id=p_actor AND group_id=p_id))
    AND (p_scope<>'discover' OR NOT EXISTS(SELECT 1 FROM dwc.memberships WHERE profile_id=p_actor AND group_id=p_id));
  ELSIF p_kind='research' THEN RETURN p_author='' AND (p_group='' OR EXISTS(SELECT 1 FROM dwc.research_groups WHERE research_id=p_id AND group_id=p_group))
    AND (p_scope<>'mine' OR EXISTS(SELECT 1 FROM dwc.research_groups rg JOIN dwc.memberships m ON m.group_id=rg.group_id WHERE rg.research_id=p_id AND m.profile_id=p_actor));
  ELSIF p_kind='findings' THEN RETURN EXISTS(SELECT 1 FROM dwc.findings f WHERE f.id=p_id
    AND (f.author_id=p_actor OR f.visibility='public' OR (f.visibility='group' AND EXISTS(SELECT 1 FROM dwc.finding_groups fg JOIN dwc.memberships m ON m.group_id=fg.group_id WHERE fg.finding_id=f.id AND m.profile_id=p_actor)))
    AND (p_scope<>'mine' OR f.author_id=p_actor) AND (p_author='' OR f.author_id=p_author)
    AND (p_group='' OR EXISTS(SELECT 1 FROM dwc.finding_groups WHERE finding_id=f.id AND group_id=p_group)));
  ELSIF p_kind='proposals' THEN RETURN p_author='' AND EXISTS(SELECT 1 FROM dwc.proposals p WHERE p.id=p_id AND (p_group='' OR p.group_id=p_group)
    AND (p_scope<>'mine' OR EXISTS(SELECT 1 FROM dwc.memberships WHERE group_id=p.group_id AND profile_id=p_actor)));
  ELSIF p_kind='tasks' THEN RETURN p_group='' AND p_author='' AND EXISTS(SELECT 1 FROM dwc.tasks WHERE id=p_id AND owner_id=p_actor);
  ELSIF p_kind='articles' THEN RETURN p_scope<>'mine' AND p_group='' AND p_author='';
  END IF;
  RETURN false;
END
$function$;

CREATE FUNCTION dwc.search(p_subject text,p_query text,p_locale text,p_types text[],p_scope text,p_group text,p_author text,p_mode text,p_score integer,p_kind text,p_id text,p_limit integer)
RETURNS SETOF jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,dwc
AS $function$
DECLARE actor_id text; query tsquery; lexemes text[];
BEGIN
  SELECT id INTO actor_id FROM dwc.profiles WHERE subject=p_subject;
  IF NOT FOUND THEN RAISE EXCEPTION 'enrollment_required'; END IF;
  IF p_query IS NULL OR char_length(btrim(p_query)) NOT BETWEEN 2 AND 200 OR p_locale NOT IN ('en','es')
    OR p_scope NOT IN ('all','mine','discover') OR p_mode NOT IN ('search','suggest')
    OR p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 101 OR p_types IS NULL OR cardinality(p_types) NOT BETWEEN 1 AND 7
    OR NOT p_types<@ARRAY['profiles','groups','research','findings','proposals','tasks','articles']::text[]
    OR p_score IS NULL OR p_score NOT BETWEEN -1 AND 1000000 THEN RAISE EXCEPTION 'invalid_input'; END IF;
  IF p_mode='suggest' THEN
    lexemes:=tsvector_to_array(to_tsvector('simple'::regconfig,dwc.search_fold(p_query)));
    IF cardinality(lexemes) NOT BETWEEN 1 AND 8 OR EXISTS(SELECT 1 FROM unnest(lexemes) l WHERE char_length(l)<2) THEN RAISE EXCEPTION 'query_too_broad'; END IF;
    SELECT to_tsquery('simple'::regconfig,string_agg(quote_literal(l)||':*',' & ')) INTO query FROM unnest(lexemes) l;
  ELSE query:=websearch_to_tsquery('simple'::regconfig,dwc.search_fold(p_query));
  END IF;
  IF numnode(query)>64 OR coalesce(querytree(query),'') IN ('','T') THEN RAISE EXCEPTION 'query_too_broad'; END IF;
  RETURN QUERY
    WITH matching AS NOT MATERIALIZED (
      SELECT d.kind,d.entity_id,d.locale,d.source_hash,round(ts_rank_cd(d.terms,query,32)::numeric*1000000)::integer AS score
      FROM dwc.search_documents d WHERE d.locale=p_locale AND d.kind=ANY(p_types) AND d.terms@@query
    )
    SELECT jsonb_build_object('kind',m.kind,'id',m.entity_id,'locale',m.locale,'title',s.title,'summary',left(s.body,300),'href',s.href,'score',m.score)
    FROM matching m CROSS JOIN LATERAL dwc.search_source(m.kind,m.entity_id,m.locale) s
    WHERE dwc.search_allowed(actor_id,m.kind,m.entity_id,p_scope,coalesce(p_group,''),coalesce(p_author,''))
      -- Never expose an old matching term after content was edited/deleted.
      AND m.source_hash=encode(sha256(convert_to(jsonb_build_array(s.title,s.body,s.href)::text,'UTF8')),'hex')
      AND (p_score=-1 OR m.score<p_score OR (m.score=p_score AND (m.kind,m.entity_id)>(p_kind,p_id)))
    ORDER BY m.score DESC,m.kind,m.entity_id LIMIT p_limit;
END
$function$;

CREATE FUNCTION dwc.index_project(p_kind text,p_id text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,dwc
AS $function$
DECLARE language text; source record;
BEGIN
  FOR language IN SELECT unnest(ARRAY['en','es']) LOOP
    SELECT * INTO source FROM dwc.search_source(p_kind,p_id,language);
    IF NOT FOUND THEN DELETE FROM dwc.search_documents WHERE kind=p_kind AND entity_id=p_id AND locale=language;
    ELSE
      INSERT INTO dwc.search_documents(kind,entity_id,locale,title,body,href,source_hash)
      VALUES(p_kind,p_id,language,source.title,source.body,source.href,encode(sha256(convert_to(jsonb_build_array(source.title,source.body,source.href)::text,'UTF8')),'hex'))
      ON CONFLICT(locale,kind,entity_id) DO UPDATE SET title=excluded.title,body=excluded.body,href=excluded.href,source_hash=excluded.source_hash,indexed_at=now();
    END IF;
  END LOOP;
END
$function$;

CREATE FUNCTION dwc.index_ids(p_kind text,p_after text,p_limit integer)
RETURNS SETOF text LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,dwc
AS $function$
  SELECT id FROM (
    (SELECT id FROM dwc.profiles WHERE p_kind='profiles' AND id>p_after ORDER BY id LIMIT 100)
    UNION (SELECT id FROM dwc.groups WHERE p_kind='groups' AND id>p_after ORDER BY id LIMIT 100)
    UNION (SELECT id FROM dwc.research WHERE p_kind='research' AND id>p_after ORDER BY id LIMIT 100)
    UNION (SELECT id FROM dwc.findings WHERE p_kind='findings' AND id>p_after ORDER BY id LIMIT 100)
    UNION (SELECT id FROM dwc.proposals WHERE p_kind='proposals' AND id>p_after ORDER BY id LIMIT 100)
    UNION (SELECT id FROM dwc.tasks WHERE p_kind='tasks' AND id>p_after ORDER BY id LIMIT 100)
    UNION (SELECT DISTINCT a.article_id FROM dwc.article_search_rows a JOIN dwc.article_search_state s ON s.active_run=a.run_id WHERE p_kind='articles' AND a.article_id>p_after ORDER BY a.article_id LIMIT 100)
    UNION (SELECT DISTINCT entity_id FROM dwc.search_documents WHERE kind=p_kind AND entity_id>p_after ORDER BY entity_id LIMIT 100)
  ) candidates ORDER BY id LIMIT greatest(0,least(p_limit,100))
$function$;

CREATE FUNCTION dwc.index_batch(p_limit integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,dwc
AS $function$
DECLARE job dwc.outbox%ROWTYPE; target text; last_id text; n integer; done integer:=0; failed integer:=0; err text;
BEGIN
  IF p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 50 THEN RAISE EXCEPTION 'invalid_input'; END IF;
  -- No remote side effects: projection and acknowledgement commit in this one
  -- transaction. Row locks replace cross-request leases; rollback releases them.
  FOR job IN SELECT * FROM dwc.outbox WHERE processed_at IS NULL AND attempts<8 AND available_at<=now()
    ORDER BY available_at,id LIMIT p_limit FOR UPDATE SKIP LOCKED
  LOOP
    BEGIN
      IF job.entity_type='rebuild' THEN
        IF job.entity_id NOT IN ('profiles','groups','research','findings','proposals','tasks','articles') THEN RAISE EXCEPTION 'invalid_input'; END IF;
        n:=0;last_id:='';
        FOR target IN SELECT dwc.index_ids(job.entity_id,job.source_cursor,100) LOOP
          INSERT INTO dwc.outbox(entity_type,entity_id,operation) VALUES(job.entity_id,target,'search.reindex');n:=n+1;last_id:=target;
        END LOOP;
        IF n=100 THEN INSERT INTO dwc.outbox(entity_type,entity_id,operation,source_cursor) VALUES('rebuild',job.entity_id,'search.rebuild',last_id); END IF;
      ELSIF job.entity_type='author-findings' THEN
        n:=0;last_id:='';
        FOR target IN SELECT id FROM dwc.findings WHERE author_id=job.entity_id AND id>job.source_cursor ORDER BY id LIMIT 100 LOOP
          INSERT INTO dwc.outbox(entity_type,entity_id,operation) VALUES('findings',target,'search.reindex');n:=n+1;last_id:=target;
        END LOOP;
        IF n=100 THEN INSERT INTO dwc.outbox(entity_type,entity_id,operation,source_cursor) VALUES('author-findings',job.entity_id,'search.fanout',last_id); END IF;
      ELSE
        PERFORM dwc.index_project(job.entity_type,job.entity_id);
        IF job.entity_type='profiles' AND job.operation='profile.update' THEN
          INSERT INTO dwc.outbox(entity_type,entity_id,operation) VALUES('author-findings',job.entity_id,'search.fanout');
        END IF;
      END IF;
      UPDATE dwc.outbox SET processed_at=now(),last_error_code=NULL WHERE id=job.id;
      done:=done+1;
    EXCEPTION WHEN OTHERS THEN
      GET STACKED DIAGNOSTICS err=RETURNED_SQLSTATE;
      -- Per-job subtransaction rolls back partial projections/continuations.
      UPDATE dwc.outbox SET attempts=attempts+1,last_error_code=err,
        available_at=now()+make_interval(secs=>least(3600,30*power(2,attempts+1)::integer)) WHERE id=job.id;
      failed:=failed+1;
    END;
  END LOOP;
  RETURN jsonb_build_object('processed',done,'failed',failed,'claimed',done+failed);
END
$function$;

CREATE FUNCTION dwc.index_maintenance(p_operation text,p_kind text DEFAULT NULL,p_ids bigint[] DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,dwc
AS $function$
DECLARE affected integer;
BEGIN
  IF p_operation='rebuild' THEN
    IF p_kind IS NULL OR p_kind NOT IN ('profiles','groups','research','findings','proposals','tasks','articles') THEN RAISE EXCEPTION 'invalid_input'; END IF;
    -- Always start at the beginning: an older in-flight continuation may have
    -- passed IDs newly introduced by a CMS generation or a restored database.
    INSERT INTO dwc.outbox(entity_type,entity_id,operation) VALUES('rebuild',p_kind,'search.rebuild');
  ELSIF p_operation='retry' THEN
    IF p_ids IS NULL OR cardinality(p_ids) NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'invalid_input'; END IF;
    UPDATE dwc.outbox SET attempts=0,available_at=now(),last_error_code=NULL WHERE id=ANY(p_ids) AND processed_at IS NULL AND attempts=8;
    GET DIAGNOSTICS affected=ROW_COUNT;
    RETURN jsonb_build_object('retried',affected);
  ELSIF p_operation<>'status' THEN RAISE EXCEPTION 'invalid_operation';
  END IF;
  RETURN jsonb_build_object(
    'pending',(SELECT count(*) FROM dwc.outbox WHERE processed_at IS NULL AND attempts<8),
    'dead',(SELECT count(*) FROM dwc.outbox WHERE processed_at IS NULL AND attempts=8),
    'oldestPendingAt',(SELECT min(created_at) FROM dwc.outbox WHERE processed_at IS NULL AND attempts<8),
    'deadJobs',(SELECT coalesce(jsonb_agg(j),'[]'::jsonb) FROM (SELECT id::text,last_error_code FROM dwc.outbox WHERE processed_at IS NULL AND attempts=8 ORDER BY id LIMIT 100) j));
END
$function$;

CREATE FUNCTION dwc.article_search_sync(p_operation text,p_run text,p_payload jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,dwc
AS $function$
DECLARE run dwc.article_search_runs%ROWTYPE; current_run text; current_revision integer; item jsonb; total integer;
BEGIN
  IF p_operation='begin' THEN
    INSERT INTO dwc.article_search_runs(id,source_project,source_dataset,release_id,expected_count)
    VALUES(p_run,p_payload->>'projectId',p_payload->>'dataset',p_payload->>'release',(p_payload->>'count')::integer);
    RETURN jsonb_build_object('run',p_run);
  END IF;
  -- Lock order agrees for every writer. Multiple staging runs are allowed;
  -- activation compares the revision observed before staging to reject races.
  SELECT active_run,revision INTO current_run,current_revision FROM dwc.article_search_state WHERE singleton FOR UPDATE;
  SELECT * INTO run FROM dwc.article_search_runs WHERE id=p_run FOR UPDATE;
  IF NOT FOUND OR run.status<>'staging' THEN RAISE EXCEPTION 'invalid_input'; END IF;
  IF p_operation='stage' THEN
    IF jsonb_typeof(p_payload) IS DISTINCT FROM 'array' OR jsonb_array_length(p_payload) NOT BETWEEN 1 AND 50 THEN RAISE EXCEPTION 'invalid_input'; END IF;
    FOR item IN SELECT * FROM jsonb_array_elements(p_payload) LOOP
      INSERT INTO dwc.article_search_rows(run_id,article_id,locale,slug,title,body)
      VALUES(p_run,item->>'id',item->>'locale',item->>'slug',item->>'title',item->>'body')
      ON CONFLICT(run_id,article_id,locale) DO UPDATE SET slug=excluded.slug,title=excluded.title,body=excluded.body;
    END LOOP;
    RETURN jsonb_build_object('staged',jsonb_array_length(p_payload));
  ELSIF p_operation='activate' THEN
    IF current_revision IS DISTINCT FROM (p_payload->>'revision')::integer THEN RAISE EXCEPTION 'version_conflict'; END IF;
    SELECT count(*) INTO total FROM dwc.article_search_rows WHERE run_id=p_run;
    IF total<>run.expected_count OR EXISTS(SELECT 1 FROM dwc.article_search_rows WHERE run_id=p_run GROUP BY article_id HAVING count(*)<>2 OR count(DISTINCT slug)<>1) THEN RAISE EXCEPTION 'invalid_input'; END IF;
    UPDATE dwc.article_search_runs SET status='superseded' WHERE id=current_run;
    UPDATE dwc.article_search_runs SET status='active' WHERE id=p_run;
    UPDATE dwc.article_search_state SET active_run=p_run,revision=revision+1 WHERE singleton;
    PERFORM dwc.index_maintenance('rebuild','articles');
    RETURN jsonb_build_object('run',p_run,'active',true);
  ELSE RAISE EXCEPTION 'invalid_operation';
  END IF;
END
$function$;

CREATE FUNCTION dwc.index_prune()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,dwc
AS $function$
DECLARE expired_run text; events integer; articles integer:=0;
BEGIN
  DELETE FROM dwc.outbox WHERE id IN (SELECT id FROM dwc.outbox WHERE processed_at<now()-interval '7 days' ORDER BY id LIMIT 500 FOR UPDATE SKIP LOCKED);
  GET DIAGNOSTICS events=ROW_COUNT;
  SELECT id INTO expired_run FROM dwc.article_search_runs WHERE status<>'active' AND created_at<now()-interval '7 days' ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED;
  IF FOUND THEN
    DELETE FROM dwc.article_search_rows WHERE (run_id,article_id,locale) IN (
      SELECT a.run_id,a.article_id,a.locale FROM dwc.article_search_rows a WHERE a.run_id=expired_run ORDER BY a.article_id,a.locale LIMIT 500);
    GET DIAGNOSTICS articles=ROW_COUNT;
    IF NOT EXISTS(SELECT 1 FROM dwc.article_search_rows a WHERE a.run_id=expired_run) THEN DELETE FROM dwc.article_search_runs WHERE id=expired_run; END IF;
  END IF;
  RETURN jsonb_build_object('events',events,'articleRows',articles);
END
$function$;

  REVOKE ALL ON ALL FUNCTIONS IN SCHEMA dwc FROM PUBLIC;
  REVOKE ALL ON ALL SEQUENCES IN SCHEMA dwc FROM PUBLIC;
  REVOKE ALL ON SCHEMA dwc FROM PUBLIC;
  ALTER DEFAULT PRIVILEGES IN SCHEMA dwc REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

  REVOKE ALL ON ALL TABLES IN SCHEMA dwc FROM PUBLIC;
  REVOKE ALL ON ALL FUNCTIONS IN SCHEMA dwc FROM PUBLIC;

END
$initialize$;

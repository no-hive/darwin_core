-- Run only against the disposable CI database, never a published instance.
BEGIN;
CREATE ROLE ci_reader NOLOGIN;
DO $test$
DECLARE actor jsonb; result jsonb; observation text; count integer;
BEGIN
  IF dwc.search_fold('Árbol') <> 'arbol' THEN RAISE EXCEPTION 'search normalization'; END IF;
  IF has_schema_privilege('ci_reader','dwc','USAGE') THEN RAISE EXCEPTION 'public schema access'; END IF;
  IF has_function_privilege('ci_reader','dwc.identity(text,text)','EXECUTE') THEN RAISE EXCEPTION 'public function access'; END IF;
  actor := dwc.identity('ci-observer','CI Observer');
  IF actor->>'name' <> 'CI Observer' OR actor ? 'subject' THEN RAISE EXCEPTION 'identity contract'; END IF;
  INSERT INTO dwc.groups(id,name) VALUES('ci-group','CI group');
  result := dwc.command('ci-observer','ci-join-request-0001','join','{"id":"ci-group"}'::jsonb);
  result := dwc.command('ci-observer','ci-create-request-0001','finding.create',
    '{"title":"River frog","scientificName":"Rana temporaria","description":"Observed beside the river","date":"2026-06-01","location":"River bank","evidence":"Field notes","visibility":"group","groupId":"ci-group"}'::jsonb);
  observation := result->>'id';
  IF observation IS NULL THEN RAISE EXCEPTION 'observation creation'; END IF;
  SELECT count(*) INTO count FROM dwc.page('ci-observer','findings','',25,observation);
  IF count <> 1 THEN RAISE EXCEPTION 'observation read'; END IF;
  IF NOT EXISTS(SELECT 1 FROM dwc.outbox WHERE entity_id=observation AND attempts=0 AND available_at IS NOT NULL AND source_cursor='') THEN RAISE EXCEPTION 'initial outbox columns'; END IF;
END
$test$;
ROLLBACK;

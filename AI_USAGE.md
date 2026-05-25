# AI Usage Guide

This MCP server is designed for troubleshooting logs, metrics, and traces in OpenObserve.

## Goal

Help the AI find the most likely root cause quickly, with as few tool calls as possible.

## Recommended Tool Order

### 1. If the data shape is unclear

Use:

- `list_streams`
- `get_stream_settings`
- `get_stream_schema`
- `search_values`
- `search_sql`

Purpose:

- find the right log stream or trace stream
- inspect stream-level query settings, indexed fields, and distinct fields
- identify useful fields such as `service_name`, `level`, `trace_id`, `span_id`, `status_code`
- discover valid field values before filtering
- fall back to `search_sql` only when a custom query shape is needed

### 2. If the user already has a log clue or business clue

Use:

- `search_logs`
- `get_log_context`
- `search_sql`

Purpose:

- pull a small set of recent evidence logs
- inspect surrounding context for one representative event

Suggested flow:

1. run `search_logs` with `service_name`, keyword, order ID, request ID, trace ID, or other structured filters
2. choose the most relevant log line
3. run `get_log_context`
4. if generic filtering is not enough, use `search_sql`

### 3. If broad error aggregation or pattern analysis is needed

Use:

- `top_errors`
- `search_logs`
- `analyze_log_patterns`
- `analyze_log_topk`
- `analyze_log_timeline`
- `search_sql`

Purpose:

- identify dominant error patterns across a time window
- rank the most frequent field values (service, namespace, status code)
- pinpoint when an anomaly spiked using time buckets
- then fetch representative evidence logs

Suggested flow:

1. run `top_errors` for a fast broad scan of dominant error messages
2. run `search_logs` to pull a representative sample
3. run `analyze_log_patterns` to normalize dynamic message values into recurring shapes
4. run `analyze_log_topk` to see which service, level, or status code dominates
5. run `analyze_log_timeline` to see when the spike concentrated
6. use `search_sql` only if further custom aggregation is needed

### 4. If the user needs current metric values or trends

Use:

- `list_metric_names`
- `query_metrics_instant`
- `query_metrics_range`

Purpose:

- discover metric names when the exact name is unclear
- check the current value of a metric to confirm whether it is abnormal right now
- review a trend over a time range and align a metric anomaly with logs or traces

Suggested flow:

1. if the metric name is unclear, run `list_metric_names` first
2. run `query_metrics_instant` for the current value
3. run `query_metrics_range` to review recent trends, spikes, or fluctuations
4. align the anomaly window with `search_logs` or `find_slow_requests` to correlate across signals

### 5. If the user needs alert coverage or rule context

Use:

- `list_alerts`

Purpose:

- check whether a stream, service, or failure mode already has alert coverage
- understand rule definitions and trigger conditions before escalating

Suggested flow:

1. run `list_alerts` to list all configured alert definitions
2. filter by stream name or service to confirm existing coverage
3. use the rule context to decide whether the incident was expected to fire an alert

### 6. If the user says "requests are slow" or "trace analysis"

Use:

- `find_slow_requests`
- `get_trace_summary`
- `correlate_logs_and_traces`

Purpose:

- find the slowest traces first
- identify root operations and affected services
- connect a trace back to matching logs

Suggested flow:

1. run `find_slow_requests`
2. choose a suspicious trace
3. run `get_trace_summary`
4. if more detail is needed, rerun `get_trace_summary` with `includeTraceDag=true`
5. run `correlate_logs_and_traces`

### 7. If the user already has a trace ID

Use:

- `get_trace_summary`
- `correlate_logs_and_traces`

Purpose:

- understand the trace shape quickly
- retrieve related logs using `trace_id`, `span_id`, and `service_name`

## Good Defaults

- Start with the default time window unless the user asks for a broader period.
- Prefer a small `limit` such as `10` to `20` for exploration.
- Increase the window only after checking the first result set.

## What The AI Should Return

The AI should not just dump raw rows back to the user.

It should summarize:

- the likely root cause
- the affected service or operation
- the most important evidence
- what is still uncertain
- the next best query if more confirmation is needed

## Tool Roles

- `list_streams`: discover available streams
- `get_stream_settings`: inspect stream metadata, stats, and query-relevant settings
- `get_stream_schema`: understand fields and field hints
- `search_values`: discover valid values for filtering
- `search_logs`: fetch raw log evidence
- `search_sql`: run custom read-only SQL when generic tools are not enough
- `top_errors`: aggregate dominant error messages for broad scans
- `analyze_log_patterns`: normalize and rank dominant recurring log patterns
- `analyze_log_topk`: summarize the most frequent values for a chosen field
- `analyze_log_timeline`: bucket a log slice over time to reveal spikes and burst windows
- `get_log_context`: inspect nearby lines around one event
- `list_metric_names`: discover available metric names in a recent window
- `query_metrics_instant`: evaluate a PromQL expression at one point in time
- `query_metrics_range`: evaluate a PromQL expression over a time range for trend analysis
- `list_alerts`: list alert definitions configured in the current organization
- `find_slow_requests`: identify slow traces
- `get_trace_summary`: summarize one trace DAG and optionally include full DAG details
- `correlate_logs_and_traces`: connect trace evidence back to logs

## Preferred Behavior

- Use the smallest sufficient tool first.
- Prefer structured filters over broad keyword-only scans when possible.
- Use schema and value discovery before guessing field names.
- Use stream settings to understand which fields are better suited for filtering.
- Use `search_sql` as a fallback, not as the first tool by default.
- Keep queries bounded and iterative.

## Tool Boundaries

Understanding when to switch tools prevents unnecessary calls:

- `list_streams` → finds candidate streams; does not explain field structure or return log evidence
- `get_stream_settings` → stream-level config; `get_stream_schema` is field-structure-oriented
- `get_stream_schema` → answers "which fields exist?"; `search_values` answers "which values exist?"
- `search_logs` → raw evidence by ID, keyword, or service; not for pattern analysis or aggregation
- `top_errors` → fixed shortcut error aggregation; `analyze_log_patterns` is message-pattern-oriented; `analyze_log_topk` is field-distribution-oriented
- `analyze_log_patterns` → message normalization and clustering; not field TopK or time distribution
- `analyze_log_topk` → most frequent values of one field; not message patterns or time buckets
- `analyze_log_timeline` → time-distribution of a log slice; not message patterns or field TopK
- `get_log_context` → surrounding lines around a known timestamp; always use after `search_logs`, not instead of it
- `query_metrics_instant` → single evaluation point; `query_metrics_range` is for a time series
- `find_slow_requests` → finds candidate slow traces; `get_trace_summary` inspects a known trace ID
- `get_trace_summary` → trace topology and summary; `correlate_logs_and_traces` bridges trace evidence to logs

# OpenObserve MCP — AI Agent Prompts by Scenario

Copy-paste prompts for each real-world use case. Replace placeholders (`<...>`) with your actual values.

**Tips for all prompts:**
- Be specific about time window when you know it (e.g. "last 1 hour", "since 14:30 UTC").
- Include any IDs you already have (order ID, trace ID, request ID).
- Ask for a structured RCA: root cause, affected service, evidence, next steps.

---

## 1. On-call incident triage (unknown blast radius)

**Primary prompt:**
```
We just got paged for a production incident but I don't know which service is affected. Investigate the last 1 hour in OpenObserve: find the most impacted services, top error patterns, and whether errors spiked suddenly or are steady. Give me a ranked hypothesis list with evidence and which stream(s) you used.
```

**Follow-up prompt:**
```
Drill into the top hypothesis from your last answer — pull representative error logs and tell me the most likely root cause.
```

---

## 2. Checkout failing for some users (business clue, no stack trace)

**Primary prompt:**
```
Support reported checkout failures for order ID <ORD-12345> around <2026-07-09 14:20 UTC>. Search OpenObserve logs for this order (and related request/user IDs if found). Reconstruct what happened end-to-end and summarize the root cause in plain language for the support team.
```

**Follow-up prompt:**
```
If you found a trace_id in those logs, correlate traces and logs and show me the failing step in the request path.
```

---

## 3. Post-deploy regression (errors jumped after release)

**Primary prompt:**
```
We deployed <payment-service v2.4.1> to production about 30 minutes ago and error rates jumped. Compare the last 1 hour vs baseline: find new error patterns introduced after the deploy, which service is responsible, and whether metrics (error rate / latency) correlate with the log spike. Recommend rollback or hotfix based on evidence.
```

**Follow-up prompt:**
```
Show me 5 representative log lines for the top new error pattern and what changed compared to pre-deploy behavior.
```

---

## 4. Latency complaints (API feels slow)

**Primary prompt:**
```
Users report the API feels slow in the last 2 hours, but average dashboards look fine. Find the slowest traces in OpenObserve, identify which service/span dominates latency, and correlate with logs at the slow point. Tell me the bottleneck (e.g. DB query, external API) with p95/p99 evidence if available.
```

**Follow-up prompt:**
```
Pull the full trace DAG for the slowest request and summarize each span's duration — which hop should we optimize first?
```

---

## 5. Intermittent 500 errors (hard to reproduce)

**Primary prompt:**
```
We're seeing intermittent HTTP 500 errors over the last 6 hours — sparse and hard to reproduce. Cluster the dominant error patterns, group them into recurring failure classes, and pull exemplar logs for each class. Tell me how many distinct root causes you see and which is most frequent.
```

**Follow-up prompt:**
```
For the top failure class, show log context before and after the error to identify what triggers it.
```

---

## 6. Cross-service failure (microservices, unclear owner)

**Primary prompt:**
```
Errors are showing up on our API gateway but I suspect the root cause is downstream. Using request/trace ID <abc123-def456> (or the last hour of gateway errors if no ID), map the full service chain, find which downstream service has the most errors, and tell me who should own the fix.
```

**Follow-up prompt:**
```
Gather correlated logs from each hop in the trace and build a timeline of where the request first failed.
```

---

## 7. New engineer / stream onboarding

**Primary prompt:**
```
I'm new to on-call for this project and don't know our OpenObserve setup. List the available log and trace streams, show me the schema for the most likely application log stream, and explain which fields are best for filtering (service_name, level, trace_id, etc.). Give me a 3-step cheat sheet for investigating errors here.
```

**Follow-up prompt:**
```
Show me the most common values for service_name, level, and namespace in the last 24 hours so I know what filters to use.
```

---

## 8. Alert tuning and coverage gaps

**Primary prompt:**
```
Audit our OpenObserve alert coverage: list existing alert rules, then find the top recurring errors in the last 7 days that do NOT appear to have a matching alert. For each gap, suggest whether we need a new alert or should tune an existing one. Include metric threshold recommendations if relevant.
```

**Follow-up prompt:**
```
For the highest-frequency unalerted error pattern, propose a concrete alert rule (condition, threshold, stream) I can add.
```

---

## 9. Capacity / saturation before outage

**Primary prompt:**
```
CPU and memory averages look fine, but I suspect we're heading toward saturation. Check metrics for queue depth, connection pool usage, GC pauses, and throttle counters over the last 24 hours. Correlate any metric inflection points with WARN logs mentioning timeout, rejected, or pool exhausted. Tell me if we're in a brownout before a hard outage.
```

**Follow-up prompt:**
```
Zoom into the time window where metrics first degraded — show me the surrounding logs and which service is exhausting resources.
```

---

## 10. Security / abuse investigation (suspicious traffic)

**Primary prompt:**
```
We have a sudden traffic spike with elevated 401/403 responses in the last 2 hours. Analyze top values for status_code, client_ip, path, and user_agent. Determine whether this looks like DDoS, credential stuffing, a misconfigured client, or legitimate viral traffic. Include when the spike started.
```

**Follow-up prompt:**
```
Pull sample logs for the top offending IP and path — show me the request pattern so we can decide block vs. allow.
```

---

## 11. Data pipeline / ETL failure (batch jobs)

**Primary prompt:**
```
Our nightly ETL job <daily-orders-sync> did not complete. Job run ID is <run-20260709-001> (or search the last 12 hours if unknown). Find logs across scheduler, worker, and sink streams, identify whether the failure is in scheduling, transformation, or destination write, and show log context around the last successful step.
```

**Follow-up prompt:**
```
Cluster failure reasons across all workers for this job run and tell me the single most common failure mode.
```

---

## 12. Kubernetes / platform noise reduction

**Primary prompt:**
```
Our app in namespace <production> / pod prefix <checkout-> is misbehaving but kube logs are noisy. Filter to our application scope, find the top error reasons in the last 2 hours, and separate cluster/platform issues from application bugs. If there's a CrashLoopBackOff or OOM, show context around that event.
```

**Follow-up prompt:**
```
Show me only application-level errors (not kube-system noise) and rank them by frequency.
```

---

## 13. Customer escalation with trace ID

**Primary prompt:**
```
Enterprise customer escalated with trace ID <7a8b9c0d1e2f3g4h5i6j7k8l9m0n1o2p>. Produce a customer-ready RCA: full request path, latency breakdown per service, correlated error logs, and a plain-language explanation of what failed and why. Mask any sensitive fields.
```

**Follow-up prompt:**
```
Expand the trace DAG for this ID and highlight the span where latency or errors first appeared.
```

---

## 14. Compliance / audit (what happened at time T?)

**Primary prompt:**
```
I need a read-only audit reconstruction for admin/API activity between <2026-07-09 09:55 UTC> and <2026-07-09 10:05 UTC>. Search audit and admin logs in that window, show surrounding context for any config changes or privileged access, and summarize who did what. Do not include secrets or credentials in the output.
```

**Follow-up prompt:**
```
Focus on any DELETE, UPDATE CONFIG, or permission-change events in that window and list them chronologically.
```

---

## 15. General SRE copilot (open-ended investigation)

**Primary prompt:**
```
Act as my SRE copilot connected to OpenObserve. I have a production issue: <describe symptoms in plain language>. Investigate using logs, metrics, and traces as needed. Return a structured RCA with: (1) likely root cause, (2) affected service, (3) key evidence, (4) what's still uncertain, (5) recommended next query or action.
```

**Follow-up prompt:**
```
Based on your RCA, run one more targeted query to confirm or rule out the top hypothesis, then update your conclusion.
```

---

## Quick reference: prompt → expected MCP tool path

| # | Scenario | Agent will likely use |
|---|---|---|
| 1 | Incident triage | `list_streams` → `top_errors` / `analyze_log_patterns` → `analyze_log_topk` → `analyze_log_timeline` |
| 2 | Business clue | `search_logs` → `get_log_context` → `correlate_logs_and_traces` |
| 3 | Post-deploy | `analyze_log_timeline` → `analyze_log_patterns` → `search_logs` → `query_metrics_range` |
| 4 | Latency | `find_slow_requests` → `get_trace_summary` → `correlate_logs_and_traces` → `query_metrics_range` |
| 5 | Intermittent 500s | `top_errors` → `analyze_log_patterns` → `search_logs` → `get_log_context` |
| 6 | Cross-service | `search_logs` → `get_trace_summary` → `correlate_logs_and_traces` → `analyze_log_topk` |
| 7 | Onboarding | `list_streams` → `get_stream_schema` → `get_stream_settings` → `search_values` |
| 8 | Alert gaps | `list_alerts` → `top_errors` / `analyze_log_patterns` → `query_metrics_range` |
| 9 | Capacity | `list_metric_names` → `query_metrics_range` → `analyze_log_timeline` → `search_logs` |
| 10 | Security | `analyze_log_topk` → `analyze_log_timeline` → `search_logs` → `search_sql` |
| 11 | ETL failure | `list_streams` → `search_logs` → `get_log_context` → `analyze_log_patterns` |
| 12 | K8s noise | `search_values` → `search_logs` → `analyze_log_topk` → `get_log_context` |
| 13 | Customer trace | `get_trace_summary` → `correlate_logs_and_traces` → `get_log_context` |
| 14 | Audit | `search_logs` → `get_log_context` |
| 15 | SRE copilot | Agent chooses path based on symptoms |

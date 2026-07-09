# OpenObserve MCP — Prompt AI Agent theo từng kịch bản

Các prompt copy-paste cho từng use case thực tế. Thay placeholder (`<...>`) bằng giá trị thực tế của bạn.

**Mẹo chung cho mọi prompt:**
- Nêu rõ khoảng thời gian nếu biết (ví dụ: "1 giờ qua", "từ 14:30 UTC").
- Đưa sẵn các ID nếu có (order ID, trace ID, request ID).
- Yêu cầu RCA có cấu trúc: nguyên nhân gốc, service bị ảnh hưởng, bằng chứng, bước tiếp theo.

---

## 1. Phân loại sự cố on-call (phạm vi ảnh hưởng chưa rõ)

**Prompt chính:**
```
Vừa bị pager cho sự cố production nhưng tôi chưa biết service nào bị ảnh hưởng. Điều tra 1 giờ qua trên OpenObserve: tìm các service bị ảnh hưởng nặng nhất, pattern lỗi hàng đầu, và xem lỗi tăng đột biến hay ổn định. Cho tôi danh sách giả thuyết xếp hạng kèm bằng chứng và stream(s) bạn đã dùng.
```

**Prompt tiếp theo:**
```
Đi sâu vào giả thuyết hàng đầu từ câu trả lời trước — kéo log lỗi đại diện và cho tôi biết nguyên nhân gốc có khả năng nhất.
```

---

## 2. Thanh toán thất bại với một số người dùng (manh mối nghiệp vụ, không có stack trace)

**Prompt chính:**
```
Bộ phận hỗ trợ báo thanh toán thất bại cho order ID <ORD-12345> khoảng <2026-07-09 14:20 UTC>. Tìm log OpenObserve cho order này (và request/user ID liên quan nếu tìm thấy). Tái hiện end-to-end điều gì đã xảy ra và tóm tắt nguyên nhân gốc bằng ngôn ngữ đơn giản cho team hỗ trợ.
```

**Prompt tiếp theo:**
```
Nếu bạn tìm thấy trace_id trong các log đó, đối chiếu trace và log rồi chỉ cho tôi bước thất bại trên đường request.
```

---

## 3. Hồi quy sau deploy (lỗi tăng sau khi release)

**Prompt chính:**
```
Chúng tôi vừa deploy <payment-service v2.4.1> lên production khoảng 30 phút trước và tỷ lệ lỗi tăng vọt. So sánh 1 giờ qua với baseline: tìm pattern lỗi mới sau deploy, service nào chịu trách nhiệm, và metric (error rate / latency) có khớp với đỉnh log không. Đề xuất rollback hoặc hotfix dựa trên bằng chứng.
```

**Prompt tiếp theo:**
```
Cho tôi 5 dòng log đại diện cho pattern lỗi mới hàng đầu và điều gì đã thay đổi so với trước deploy.
```

---

## 4. Khiếu nại độ trễ (API chậm)

**Prompt chính:**
```
Người dùng báo API chậm trong 2 giờ qua, nhưng dashboard trung bình vẫn ổn. Tìm các trace chậm nhất trên OpenObserve, xác định service/span nào chiếm ưu thế latency, và đối chiếu với log tại điểm chậm. Cho tôi biết nút thắt cổ chai (ví dụ: truy vấn DB, API bên ngoài) kèm bằng chứng p95/p99 nếu có.
```

**Prompt tiếp theo:**
```
Kéo trace DAG đầy đủ cho request chậm nhất và tóm tắt duration từng span — nên tối ưu hop nào trước?
```

---

## 5. Lỗi 500 gián đoạn (khó tái hiện)

**Prompt chính:**
```
Chúng tôi thấy lỗi HTTP 500 gián đoạn trong 6 giờ qua — thưa và khó tái hiện. Gom cụm các pattern lỗi chủ đạo, nhóm thành các lớp lỗi lặp lại, và kéo log mẫu cho từng lớp. Cho tôi biết có bao nhiêu nguyên nhân gốc khác nhau và cái nào thường gặp nhất.
```

**Prompt tiếp theo:**
```
Với lớp lỗi hàng đầu, hiển thị log context trước và sau lỗi để xác định điều gì kích hoạt nó.
```

---

## 6. Lỗi xuyên service (microservices, không rõ owner)

**Prompt chính:**
```
Lỗi hiện trên API gateway nhưng tôi nghi nguyên nhân gốc ở downstream. Dùng request/trace ID <abc123-def456> (hoặc lỗi gateway 1 giờ qua nếu không có ID), vẽ chuỗi service đầy đủ, tìm downstream nào có nhiều lỗi nhất, và cho tôi biết ai nên sở hữu việc fix.
```

**Prompt tiếp theo:**
```
Thu thập log đã đối chiếu từ mỗi hop trong trace và dựng timeline nơi request lần đầu thất bại.
```

---

## 7. Onboarding kỹ sư mới / stream mới

**Prompt chính:**
```
Tôi mới vào on-call cho project này và chưa biết setup OpenObserve. Liệt kê các log và trace stream có sẵn, cho tôi xem schema của stream log ứng dụng có khả năng nhất, và giải thích field nào tốt nhất để lọc (service_name, level, trace_id, v.v.). Cho tôi cheat sheet 3 bước để điều tra lỗi ở đây.
```

**Prompt tiếp theo:**
```
Cho tôi xem các giá trị phổ biến nhất của service_name, level và namespace trong 24 giờ qua để tôi biết dùng bộ lọc gì.
```

---

## 8. Tinh chỉnh cảnh báo và khoảng trống phủ sóng

**Prompt chính:**
```
Kiểm tra phủ sóng alert OpenObserve: liệt kê rule alert hiện có, rồi tìm các lỗi lặp lại hàng đầu trong 7 ngày qua mà KHÔNG có alert tương ứng. Với mỗi khoảng trống, đề xuất cần alert mới hay tinh chỉnh alert hiện có. Bao gồm đề xuất ngưỡng metric nếu liên quan.
```

**Prompt tiếp theo:**
```
Với pattern lỗi tần suất cao nhất chưa có alert, đề xuất rule alert cụ thể (điều kiện, ngưỡng, stream) tôi có thể thêm.
```

---

## 9. Capacity / bão hòa trước outage

**Prompt chính:**
```
CPU và memory trung bình ổn, nhưng tôi nghi chúng ta đang hướng tới bão hòa. Kiểm tra metric về độ sâu hàng đợi, pool connection, GC pause và throttle counter trong 24 giờ qua. Đối chiếu điểm uốn metric với log WARN có timeout, rejected hoặc pool exhausted. Cho tôi biết có đang brownout trước outage nặng không.
```

**Prompt tiếp theo:**
```
Zoom vào cửa sổ thời gian metric bắt đầu suy giảm — cho tôi xem log xung quanh và service nào đang cạn tài nguyên.
```

---

## 10. Điều tra bảo mật / lạm dụng (traffic đáng ngờ)

**Prompt chính:**
```
Có đột biến traffic đột ngột với 401/403 tăng trong 2 giờ qua. Phân tích giá trị hàng đầu của status_code, client_ip, path và user_agent. Xác định có giống DDoS, credential stuffing, client cấu hình sai, hay traffic viral hợp lệ không. Bao gồm thời điểm đỉnh bắt đầu.
```

**Prompt tiếp theo:**
```
Kéo log mẫu cho IP và path vi phạm hàng đầu — cho tôi xem pattern request để quyết định chặn hay cho phép.
```

---

## 11. Lỗi pipeline dữ liệu / ETL (batch jobs)

**Prompt chính:**
```
Job ETL đêm <daily-orders-sync> không hoàn thành. Job run ID là <run-20260709-001> (hoặc tìm 12 giờ qua nếu không biết). Tìm log trên các stream scheduler, worker và sink, xác định lỗi ở scheduling, transformation hay ghi đích, và hiển thị log context quanh bước thành công cuối cùng.
```

**Prompt tiếp theo:**
```
Gom cụm lý do lỗi trên tất cả worker cho job run này và cho tôi biết failure mode phổ biến nhất.
```

---

## 12. Giảm nhiễu Kubernetes / platform

**Prompt chính:**
```
App của chúng tôi trong namespace <production> / pod prefix <checkout-> đang lỗi nhưng log kube rất nhiễu. Lọc theo phạm vi ứng dụng, tìm lý do lỗi hàng đầu trong 2 giờ qua, và tách vấn đề cluster/platform khỏi bug ứng dụng. Nếu có CrashLoopBackOff hoặc OOM, hiển thị context quanh sự kiện đó.
```

**Prompt tiếp theo:**
```
Chỉ cho tôi lỗi cấp ứng dụng (không phải nhiễu kube-system) và xếp hạng theo tần suất.
```

---

## 13. Escalation khách hàng với trace ID

**Prompt chính:**
```
Khách hàng doanh nghiệp escalate với trace ID <7a8b9c0d1e2f3g4h5i6j7k8l9m0n1o2p>. Tạo RCA sẵn sàng cho khách hàng: đường request đầy đủ, phân tích latency theo service, log lỗi đã đối chiếu, và giải thích đơn giản điều gì thất bại và vì sao. Che mọi field nhạy cảm.
```

**Prompt tiếp theo:**
```
Mở rộng trace DAG cho ID này và làm nổi bật span nơi latency hoặc lỗi xuất hiện đầu tiên.
```

---

## 14. Tuân thủ / audit (điều gì xảy ra tại thời điểm T?)

**Prompt chính:**
```
Tôi cần tái hiện audit read-only cho hoạt động admin/API giữa <2026-07-09 09:55 UTC> và <2026-07-09 10:05 UTC>. Tìm log audit và admin trong cửa sổ đó, hiển thị context xung quanh mọi thay đổi cấu hình hoặc truy cập đặc quyền, và tóm tắt ai làm gì. Không đưa secret hoặc credential vào output.
```

**Prompt tiếp theo:**
```
Tập trung vào mọi sự kiện DELETE, UPDATE CONFIG hoặc thay đổi quyền trong cửa sổ đó và liệt kê theo thời gian.
```

---

## 15. SRE copilot tổng quát (điều tra mở)

**Prompt chính:**
```
Hãy đóng vai SRE copilot của tôi kết nối OpenObserve. Tôi có sự cố production: <mô tả triệu chứng bằng ngôn ngữ đơn giản>. Điều tra bằng logs, metrics và traces khi cần. Trả về RCA có cấu trúc gồm: (1) nguyên nhân gốc có khả năng, (2) service bị ảnh hưởng, (3) bằng chứng chính, (4) điều còn chưa chắc chắn, (5) truy vấn hoặc hành động tiếp theo đề xuất.
```

**Prompt tiếp theo:**
```
Dựa trên RCA của bạn, chạy thêm một truy vấn nhắm mục tiêu để xác nhận hoặc loại trừ giả thuyết hàng đầu, rồi cập nhật kết luận.
```

---

## Tham chiếu nhanh: prompt → luồng công cụ MCP dự kiến

| # | Kịch bản | Agent có thể dùng |
|---|---|---|
| 1 | Phân loại sự cố | `list_streams` → `top_errors` / `analyze_log_patterns` → `analyze_log_topk` → `analyze_log_timeline` |
| 2 | Manh mối nghiệp vụ | `search_logs` → `get_log_context` → `correlate_logs_and_traces` |
| 3 | Sau deploy | `analyze_log_timeline` → `analyze_log_patterns` → `search_logs` → `query_metrics_range` |
| 4 | Độ trễ | `find_slow_requests` → `get_trace_summary` → `correlate_logs_and_traces` → `query_metrics_range` |
| 5 | Lỗi 500 gián đoạn | `top_errors` → `analyze_log_patterns` → `search_logs` → `get_log_context` |
| 6 | Xuyên service | `search_logs` → `get_trace_summary` → `correlate_logs_and_traces` → `analyze_log_topk` |
| 7 | Onboarding | `list_streams` → `get_stream_schema` → `get_stream_settings` → `search_values` |
| 8 | Khoảng trống alert | `list_alerts` → `top_errors` / `analyze_log_patterns` → `query_metrics_range` |
| 9 | Capacity | `list_metric_names` → `query_metrics_range` → `analyze_log_timeline` → `search_logs` |
| 10 | Bảo mật | `analyze_log_topk` → `analyze_log_timeline` → `search_logs` → `search_sql` |
| 11 | Lỗi ETL | `list_streams` → `search_logs` → `get_log_context` → `analyze_log_patterns` |
| 12 | Nhiễu K8s | `search_values` → `search_logs` → `analyze_log_topk` → `get_log_context` |
| 13 | Trace khách hàng | `get_trace_summary` → `correlate_logs_and_traces` → `get_log_context` |
| 14 | Audit | `search_logs` → `get_log_context` |
| 15 | SRE copilot | Agent chọn luồng theo triệu chứng |

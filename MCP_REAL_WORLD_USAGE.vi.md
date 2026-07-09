# OpenObserve MCP — Gợi ý sử dụng thực tế

Dưới đây là danh sách ưu tiên các **vấn đề cụ thể** mà MCP này được xây dựng để giải quyết, kèm theo công cụ và quy trình làm cho từng kịch bản trở nên thực tế khi điều tra bằng AI.

---

## 1. Phân loại sự cố on-call (phạm vi ảnh hưởng chưa rõ)

**Vấn đề:** Pager reo lúc 2 giờ sáng. Bạn biết có gì đó bị hỏng, nhưng không rõ service nào, stream nào, hay đó là logs, metrics hay traces.

**MCP hỗ trợ như thế nào:**
1. `list_streams` → thu hẹp còn 1–3 stream có khả năng nhất (theo tên, môi trường, service)
2. `top_errors` hoặc `analyze_log_patterns` → làm nổi bật các kiểu lỗi chủ đạo trong giờ qua
3. `analyze_log_topk` trên `service_name` / `namespace` → xác định service bị ảnh hưởng nặng nhất
4. `analyze_log_timeline` → xác nhận đó là đỉnh đột biến hay rò rỉ ổn định

**Kết quả:** Có giả thuyết có ý nghĩa đầu tiên trong vài phút, thay vì 20 lần click thủ công trên UI.

---

## 2. "Thanh toán thất bại với một số người dùng" (manh mối nghiệp vụ, không có stack trace)

**Vấn đề:** Bộ phận hỗ trợ báo order ID hoặc email người dùng; engineering cần tìm log lỗi tương ứng nhanh.

**MCP hỗ trợ như thế nào:**
1. `search_logs` với order ID / request ID / user ID làm bộ lọc có cấu trúc
2. `get_log_context` quanh dòng lỗi đại diện
3. `correlate_logs_and_traces` nếu log có `trace_id`

**Kết quả:** Tái hiện end-to-end một request thất bại và gửi bộ phận hỗ trợ bản tóm tắt nguyên nhân gốc.

---

## 3. Hồi quy sau deploy ("vừa ship 30 phút trước và lỗi tăng vọt")

**Vấn đề:** Bản release vừa lên; bạn cần tách lỗi mới khỏi nhiễu nền.

**MCP hỗ trợ như thế nào:**
1. `analyze_log_timeline` với `lookback` chặt (ví dụ `1h`) → xác định cửa sổ đỉnh đột biến
2. `analyze_log_patterns` → gom cụm các dạng message mới do deploy đưa vào
3. `search_logs` lọc theo `service_name` của component vừa deploy
4. `query_metrics_range` trên PromQL error-rate / latency → đối chiếu đỉnh log với xu hướng metric

**Kết quả:** Quyết định rollback hoặc hotfix có bằng chứng trong một luồng điều tra.

---

## 4. Khiếu nại độ trễ ("API chậm")

**Vấn đề:** Người dùng báo chậm; dashboard trung bình vẫn ổn.

**MCP hỗ trợ như thế nào:**
1. `find_slow_requests` → làm nổi bật trace đuôi latency, không chỉ trung bình
2. `get_trace_summary` (tùy chọn `includeTraceDag=true`) → xem span/service nào chiếm ưu thế
3. `correlate_logs_and_traces` → kéo log tại timestamp của span chậm
4. `query_metrics_range` trên latency p95/p99 → xác nhận đuôi có dịch chuyển không

**Kết quả:** Từ "chậm ở đâu đó" sang "payment-service → truy vấn DB trên bảng `orders`, 4.2s".

---

## 5. Lỗi 500 gián đoạn (khó tái hiện)

**Vấn đề:** Lỗi thưa và không xác định; grep trên log thô rất nhiễu.

**MCP hỗ trợ như thế nào:**
1. `top_errors` trong `6h` → xem một tập message nhỏ có chiếm hầu hết lỗi 500 không
2. `analyze_log_patterns` → chuẩn hóa giá trị động (ID, timestamp) thành pattern ổn định
3. `search_logs` trên pattern hàng đầu với `limit=10` → lấy bằng chứng đại diện
4. `get_log_context` → kiểm tra điều gì xảy ra ngay trước mỗi lần lỗi

**Kết quả:** Biến "500 ngẫu nhiên" thành 2–3 lớp lỗi lặp lại kèm log mẫu.

---

## 6. Lỗi xuyên service (microservices, không rõ owner)

**Vấn đề:** Lỗi hiện ở gateway, nhưng nguyên nhân gốc cách ba bước.

**MCP hỗ trợ như thế nào:**
1. `search_logs` trên gateway với request/trace ID
2. `get_trace_summary` → vẽ chuỗi service đầy đủ
3. `correlate_logs_and_traces` → thu thập log từ mỗi bước
4. `analyze_log_topk` trên `service_name` trong cửa sổ sự cố → xem downstream nào có nhiều lỗi nhất

**Kết quả:** Bàn giao owner rõ ràng: "gateway đỏ, nhưng auth-service xác thực token mới là lỗi thực sự."

---

## 7. Onboarding kỹ sư mới / stream mới ("tôi nên nhìn vào đâu?")

**Vấn đề:** Người mới vào on-call hoặc service mới bắt đầu gửi log; tên field và bố cục stream chưa biết.

**MCP hỗ trợ như thế nào:**
1. `list_streams` → khám phá những gì có sẵn
2. `get_stream_schema` → học tên field (`trace_id`, `level`, `service_name`, v.v.)
3. `get_stream_settings` → hiểu field được index vs. full-text
4. `search_values` trên `level`, `service_name`, `namespace` → xem giá trị enum thực tế trước khi lọc

**Kết quả:** Tự định hướng mà không cần senior engineer hướng dẫn qua UI.

---

## 8. Tinh chỉnh cảnh báo và khoảng trống phủ sóng

**Vấn đề:** Quá nhiều cảnh báo false-positive, hoặc lỗi lặp lại không có alert.

**MCP hỗ trợ như thế nào:**
1. `list_alerts` → kiểm tra những gì đã được giám sát
2. `top_errors` / `analyze_log_patterns` → tìm vấn đề tần suất cao chưa có rule tương ứng
3. `query_metrics_instant` + `query_metrics_range` → xác thực ngưỡng metric có khớp hình dạng sự cố thực tế không

**Kết quả:** Backlog alert dựa trên dữ liệu: thêm rule nơi đau thật, tắt nơi nhiễu chi phối.

---

## 9. Tín hiệu capacity / bão hòa trước outage

**Vấn đề:** CPU và memory trung bình ổn, nhưng độ sâu hàng đợi hoặc cạn connection pool đang tích lũy.

**MCP hỗ trợ như thế nào:**
1. `list_metric_names` → khám phá tín hiệu có sẵn
2. `query_metrics_range` trên độ sâu hàng đợi, pool usage, GC pause, throttle counters
3. `analyze_log_timeline` trên log cấp WARN có "timeout", "rejected", "pool exhausted"
4. `search_logs` với các từ khóa đó quanh điểm uốn metric

**Kết quả:** Bắt brownout sớm — đối chiếu xu hướng metric với cảnh báo log trước khi sự cố nặng.

---

## 10. Điều tra bảo mật / lạm dụng (đột biến traffic đáng ngờ)

**Vấn đề:** Traffic tăng đột ngột, 401/403 cao, hoặc WAF chặn; cần đặc tả pattern.

**MCP hỗ trợ như thế nào:**
1. `analyze_log_topk` trên `status_code`, `client_ip`, `path`, `user_agent`
2. `analyze_log_timeline` → đỉnh bắt đầu khi nào
3. `search_logs` trên IP hoặc path vi phạm hàng đầu
4. `search_sql` cho aggregation tùy chỉnh nếu công cụ chung chưa đủ

**Kết quả:** Phân biệt DDoS, credential stuffing, client cấu hình sai, hay traffic viral hợp lệ.

---

## 11. Lỗi pipeline dữ liệu / ETL (batch jobs)

**Vấn đề:** Job đêm không hoàn thành; log rải rác trên stream scheduler, worker và sink.

**MCP hỗ trợ như thế nào:**
1. `list_streams` → tìm stream job/worker/scheduler
2. `search_logs` với tên job / batch ID / run ID
3. `get_log_context` quanh bước thành công cuối cùng
4. `analyze_log_patterns` → gom cụm lý do lỗi trên các worker

**Kết quả:** Xác định lỗi ở scheduling, transformation hay ghi đích.

---

## 12. Giảm nhiễu Kubernetes / platform

**Vấn đề:** Log platform rất lớn; tìm tín hiệu ứng dụng trong stream `kube-*` rất khó.

**MCP hỗ trợ như thế nào:**
1. `search_values` trên `namespace`, `pod`, `container` → thu hẹp phạm vi
2. `search_logs` với bộ lọc `namespace` + label ứng dụng
3. `analyze_log_topk` trên `reason` / `message` trong events stream
4. `get_log_context` trên sự kiện CrashLoopBackOff hoặc OOM

**Kết quả:** Tách "cluster hiccup" khỏi "bug ứng dụng của tôi."

---

## 13. Escalation khách hàng với trace ID

**Vấn đề:** Khách hàng doanh nghiệp cung cấp `trace_id` từ ticket hỗ trợ.

**MCP hỗ trợ như thế nào:**
1. `get_trace_summary` → đường request đầy đủ và phân tích latency
2. `correlate_logs_and_traces` → tất cả dòng log liên quan tự động
3. `get_log_context` tại timestamp span lỗi nếu cần chi tiết cục bộ hơn

**Kết quả:** RCA sẵn sàng cho khách hàng với trace DAG + bằng chứng log trong một lần.

---

## 14. Tuân thủ / audit "điều gì xảy ra tại thời điểm T?"

**Vấn đề:** Cần tái hiện read-only có giới hạn hoạt động quanh timestamp cụ thể (truy cập, đổi cấu hình, hành động admin).

**MCP hỗ trợ như thế nào:**
1. `search_logs` với `start` / `end` chặt quanh sự kiện
2. `get_log_context` cho các dòng audit admin/API xung quanh
3. Che field tích hợp (`OPENOBSERVE_MASK_FIELDS`) giảm rò rỉ secret ngẫu nhiên trong tóm tắt

**Kết quả:** Audit trail giới hạn thời gian mà không export toàn bộ stream.

---

## 15. AI agent làm SRE copilot (use case meta)

**Vấn đề:** Kỹ sư muốn điều tra sự cố bằng ngôn ngữ tự nhiên mà không học cú pháp truy vấn OpenObserve.

**MCP hỗ trợ như thế nào:** Kết nối server vào Cursor, Claude Desktop, Cherry Studio, hoặc bất kỳ MCP client `stdio` nào. Agent theo luồng công cụ có giới hạn (khám phá → tìm kiếm → đối chiếu → tóm tắt) thay vì truy cập API mở.

**Kết quả:** "Hỏi bằng tiếng Việt hoặc tiếng Anh, nhận RCA có cấu trúc" — với guardrail về khoảng thời gian, giới hạn dòng, và che field nhạy cảm.

---

## Định vị đề xuất

| Đối tượng | Ưu tiên các kịch bản |
|---|---|
| **SRE on-call** | #1, #3, #4, #5 |
| **Backend engineer** | #2, #6, #13 |
| **Platform / K8s** | #7, #12 |
| **Bảo mật / lạm dụng** | #10 |
| **Data / batch** | #11 |
| **Engineering manager** | #8, #15 |

## Vì sao chọn MCP này thay vì UI OpenObserve thuần

- **Truy vấn có giới hạn** — lookback mặc định, max range, giới hạn dòng ngăn quét quá mức
- **Quy trình có định hướng** — công cụ ánh xạ theo giai đoạn điều tra, không chỉ endpoint API
- **Cầu nối log ↔ trace** — `correlate_logs_and_traces` là luồng first-class, không phải join thủ công
- **Mặc định an toàn cho AI** — quy tắc cắt ngắn giữ chi tiết ERROR/WARN; che field nhạy cảm đệ quy

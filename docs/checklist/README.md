# Checklist theo task – VIMARU TKB

Mỗi task một file, cùng tên với file spec trong `../spec/`. Dev tick dần từ B1 đến B6 trong lúc làm và commit file cùng code; chỉ mở PR khi B1 → B5 đã tick hết. Cách dùng đầy đủ: [WORKFLOW.md mục 3](../WORKFLOW.md).

File sinh một lần từ `docs/_nguon/data.mjs`:

```bash
cd docs/_nguon
node build_docs.mjs
```

Lệnh ghi đè file sinh ra; **checklist là file làm việc** nên nếu đã tick thì đừng chạy lại (hoặc chạy trên bản sao).

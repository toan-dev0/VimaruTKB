// Sinh docs/spec/** và docs/checklist/** từ data.mjs.
// Chạy:  node build_docs.mjs
// Không sửa tay các file được sinh ra.
import { tasks, order, modules, phases, project } from "./data.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, ".."); // docs/

const byId = Object.fromEntries(tasks.map((t) => [t.id, t]));
const fileName = (t) => `${t.id}-${t.slug}.md`;

function rel(fromPhase, toPhase, toFile) {
  return fromPhase === toPhase ? toFile : `../giai-doan-${toPhase}/${toFile}`;
}

function depLinks(t) {
  if (!t.deps.length) return "—";
  return t.deps
    .map((id) => {
      const d = byId[id];
      return `[${id} ${d.title}](${rel(t.phase, d.phase, fileName(d))})`;
    })
    .join("\n- ");
}

function bullet(items) {
  return items.map((x) => `- ${x}`).join("\n");
}
function numbered(items) {
  return items.map((x, i) => `${i + 1}. ${x}`).join("\n");
}
function checkbox(items) {
  return items.map((x) => `- [ ] ${x}`).join("\n");
}

function specDoc(t) {
  return `# ${t.id}: ${t.title}

| | |
| --- | --- |
| Phân hệ | ${modules[t.module]} |
| Vị trí mã nguồn | \`${t.path}\` |
| Tác nhân | ${t.actors} |
| Loại | ${t.type} |
| Đợt | ${phases[t.phase]} |
| Màn hình / IPC | ${t.artifact} |
| Dữ liệu | ${t.data} |

## Phụ thuộc

- ${depLinks(t)}

Được dùng bởi: ${t.usedBy}

## Mô tả

${t.desc}

## Điều kiện trước

${bullet(t.pre)}

## Luồng chính

${numbered(t.main)}

## Luồng thay thế / ngoại lệ

${bullet(t.alt)}

## Tiêu chí nghiệm thu

${checkbox(t.accept)}

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

${checkbox(t.tests)}

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
`;
}

function checklistDoc(t) {
  const branch = `feature/${t.id}-${t.slug}`;
  return `# Checklist ${t.id}: ${t.title}

| | |
| --- | --- |
| Spec | [${t.id}](../../spec/giai-doan-${t.phase}/${fileName(t)}) |
| Phân hệ | ${modules[t.module]} |
| Dev | |
| Nhánh | \`${branch}\` |
| PR | |

Cách dùng (WORKFLOW.md mục 3): đổi \`[ ]\` thành \`[x]\` khi xong và commit file này cùng code. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)". Chỉ mở PR khi B1 → B5 đã tick hết. Phần review nằm trong mô tả PR; kết quả kiểm thử ghi trong bảng phân công.

## B1. Nhận task

- [ ] Task đã giao cho mình; đổi tình trạng sang "Đang làm", điền Dev và Nhánh ở bảng đầu file này.
- [ ] Các task phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành": ${t.deps.length ? t.deps.join(", ") : "không có"}.
- [ ] Tạo nhánh từ \`main\` mới nhất: \`${branch}\`.

## B2. Đọc spec

- [ ] Đọc hết [spec](../../spec/giai-doan-${t.phase}/${fileName(t)}), gồm luồng chính, ngoại lệ và tiêu chí nghiệm thu.
- [ ] Đọc [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md) và mục liên quan trong [WORKFLOW.md](../../WORKFLOW.md).
- [ ] Chỗ chưa rõ đã hỏi và có trả lời (ghi ở mục Ghi chú). Nếu câu trả lời làm đổi spec: dừng, sửa \`docs/_nguon/data.mjs\` trên nhánh \`chot/\`.

## B3. Code

${bullet(t.code)}

## B4. Test

Mỗi dòng ít nhất một test, lấy từ mục "Test tối thiểu" của spec:

${checkbox(t.tests)}

- [ ] Không thực hiện thao tác ghi lên tài khoản (không click Đăng ký/Đổi lịch/Hủy); không gọi mạng thật ngoài \`dktt.vimaru.edu.vn\`.

## B5. Tự kiểm trước khi mở PR

- [ ] Đã đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [ ] Đạt mọi tiêu chí nghiệm thu của spec.
- [ ] \`npm run typecheck\` và \`npm run lint\` sạch.
- [ ] Test xanh (\`npm test\`; riêng T-09: \`npm run test:e2e\`).
- [ ] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [ ] Đã rebase theo \`main\` mới nhất.

## B6. Mở pull request

- [ ] Tiêu đề PR: \`${t.id}: ${t.title}\`.
- [ ] Mô tả PR theo mẫu: link tới file checklist này, thay đổi chính, cách kiểm thử, tiêu chí nghiệm thu.
- [ ] File checklist này nằm trong PR, các mục B1 → B5 đã tick.
- [ ] Cập nhật tình trạng sang "Chờ review" và dán link PR.

## Ghi chú

Câu hỏi đã hỏi và trả lời, quyết định của trưởng nhóm, phần cố ý để lại cho task khác:

- 
`;
}

function specReadme() {
  const rows = order
    .map((id, i) => {
      const t = byId[id];
      const deps = t.deps.length
        ? t.deps.map((d) => `[${d}](giai-doan-${byId[d].phase}/${fileName(byId[d])})`).join(", ")
        : "—";
      return `| ${i + 1} | [${t.id}](giai-doan-${t.phase}/${fileName(t)}) | ${t.title} | ${t.phase} | ${t.module} | ${t.type} | ${deps} |`;
    })
    .join("\n");
  return `<!-- Sinh tự động bằng docs/_nguon/build_docs.mjs. Không sửa tay. -->

# Spec theo task – ${project.name}

${project.full}. Mỗi task một file, sinh từ \`docs/_nguon/data.mjs\`. Đây là chỗ dev đọc ở bước B2 của [WORKFLOW.md](../WORKFLOW.md).

Bảng xếp theo thứ tự phụ thuộc: làm từ trên xuống; task chỉ bắt đầu khi các task nó phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành".

Phân hệ: A. Nền tảng · B. Đọc dữ liệu Vimaru · C. Lập thời khóa biểu · D. Xuất & phát hành · E. Cài đặt.

| # | Mã | Tên | Đợt | Phân hệ | Loại | Phụ thuộc |
| --- | --- | --- | --- | --- | --- | --- |
${rows}
`;
}

function checklistReadme() {
  return `# Checklist theo task – ${project.name}

Mỗi task một file, cùng tên với file spec trong \`../spec/\`. Dev tick dần từ B1 đến B6 trong lúc làm và commit file cùng code; chỉ mở PR khi B1 → B5 đã tick hết. Cách dùng đầy đủ: [WORKFLOW.md mục 3](../WORKFLOW.md).

File sinh một lần từ \`docs/_nguon/data.mjs\`:

\`\`\`bash
cd docs/_nguon
node build_docs.mjs
\`\`\`

Lệnh ghi đè file sinh ra; **checklist là file làm việc** nên nếu đã tick thì đừng chạy lại (hoặc chạy trên bản sao).
`;
}

// ---- ghi file ----
let n = 0;
for (const id of order) {
  const t = byId[id];
  const specDir = join(root, "spec", `giai-doan-${t.phase}`);
  const chkDir = join(root, "checklist", `giai-doan-${t.phase}`);
  mkdirSync(specDir, { recursive: true });
  mkdirSync(chkDir, { recursive: true });
  writeFileSync(join(specDir, fileName(t)), specDoc(t), "utf8");
  writeFileSync(join(chkDir, fileName(t)), checklistDoc(t), "utf8");
  n++;
}
writeFileSync(join(root, "spec", "README.md"), specReadme(), "utf8");
writeFileSync(join(root, "checklist", "README.md"), checklistReadme(), "utf8");
console.log(`Sinh xong ${n} task (spec + checklist) và 2 README.`);

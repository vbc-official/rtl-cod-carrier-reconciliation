import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
  "id": "207",
  "slug": "rtl-cod-carrier-reconciliation",
  "title": "Đối soát tiền thu hộ COD và cước phí GHN, GHTK, ViettelPost, SPX",
  "description": "Thiết lập quy trình đối soát tự động và bán tự động giữa dữ liệu đơn hàng trên POS/OMS với bảng kê đối soát của các hãng vận chuyển (GHN, GHTK, ViettelPost, SPX, J&T) để phát hiện thất thoát COD, sai cước và đơn hoàn treo.",
  "category": "Bán lẻ, POS, Kho vận & Chuỗi cung ứng",
  "language": "vi",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Dữ liệu đơn hàng nội bộ",
      "detail": "File xuất từ POS/OMS gồm: Mã đơn, Mã vận đơn, Ngày gửi, Trạng thái, Tiền thu hộ (COD), Trọng lượng khai báo."
    },
    {
      "field": "Bảng kê đối soát từ Hãng VC",
      "detail": "File Excel đối soát phiên chuyển tiền từ GHN, GHTK, VTP, SPX, J&T gồm: Mã vận đơn, COD thực thu, Cước chính, Phụ phí, Tiền chuyển khoản."
    },
    {
      "field": "Biểu cước hợp đồng",
      "detail": "Bảng giá cước theo nấc trọng lượng, vùng miền và chính sách miễn phí hoàn/bảo hiểm đã ký với từng hãng."
    },
    {
      "field": "Sao kê ngân hàng",
      "detail": "Dòng tiền thực tế đã về tài khoản ngân hàng của doanh nghiệp theo từng phiên đối soát."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Chuẩn hóa dữ liệu và khớp mã vận đơn (Tracking Number)",
      "actions": [
        "Tải toàn bộ file bảng kê đối soát của các hãng vận chuyển trong kỳ và chuẩn hóa cột Mã vận đơn (loại bỏ khoảng trắng, ký tự thừa).",
        "Dùng hàm VLOOKUP/XLOOKUP hoặc Power Query ghép nối dữ liệu nội bộ với bảng kê hãng VC lấy Mã vận đơn làm khóa chính (Primary Key)."
      ]
    },
    {
      "stepTitle": "Đối soát 3 lớp: Trạng thái - Tiền COD - Cước phí",
      "actions": [
        "Lớp 1 (Trạng thái): Kiểm tra các đơn quá 15-20 ngày vẫn ở trạng thái 'Đang giao' hoặc 'Đang hoàn' (đơn treo/mất hàng).",
        "Lớp 2 (Tiền COD): So sánh COD dự kiến trên POS với COD thực thu trên bảng kê; phát hiện đơn giao thành công nhưng COD = 0 hoặc bị thu thiếu.",
        "Lớp 3 (Cước phí): So sánh cước thực thu với biểu cước hợp đồng, lọc ra các đơn bị phạt 'vượt cân nặng' hoặc phụ phí bất thường."
      ]
    },
    {
      "stepTitle": "Đối chiếu hàng hoàn vật lý và cước hoàn",
      "actions": [
        "Đối chiếu danh sách đơn báo 'Đã trả hàng cho shop' trên hệ thống hãng VC với Biên bản nhận hàng hoàn thực tế tại kho.",
        "Kiểm tra điều kiện miễn phí hoàn (nếu có trong hợp đồng) để tránh bị trừ nhầm cước chiều về."
      ]
    },
    {
      "stepTitle": "Lập danh sách khiếu nại (Dispute) gửi bưu cục/AM",
      "actions": [
        "Tổng hợp các đơn sai lệch kèm bằng chứng (video đóng gói đối với khiếu nại vượt cân/mất hàng, ảnh chụp đơn hàng) gửi ticket khiếu nại trong thời hạn hợp đồng.",
        "Theo dõi mã ticket cho đến khi hãng vận chuyển cấn trừ tiền vào phiên đối soát kế tiếp hoặc đền bù."
      ]
    },
    {
      "stepTitle": "Khớp sao kê ngân hàng và hạch toán kế toán",
      "actions": [
        "Kiểm tra tổng số tiền thực nhận trên bảng kê khớp 100% với giao dịch báo Có trên sao kê ngân hàng.",
        "Hạch toán doanh thu, chi phí vận chuyển và công nợ COD còn phải thu (những đơn đã giao nhưng chưa đến kỳ thanh toán) vào sổ sách."
      ]
    }
  ],
  "rules": [
    "Công thức kiểm tra tiền về thực tế: Tiền chuyển khoản thực nhận = Tổng COD thực thu - Tổng Cước vận chuyển - Phụ phí (vượt cân, hoàn, bảo hiểm) + Tiền đền bù (nếu có) - Phí chuyển khoản (nếu có).",
    "Chênh lệch cần kiểm tra: Delta_COD = COD_POS - COD_HangVC (phải bằng 0 với đơn giao thành công; nếu > 0 phải kiểm tra hủy đơn/giảm giá giữa chừng hay lỗi hệ thống).",
    "Quy tắc đối soát công nợ mở: Mọi mã vận đơn đã bàn giao cho bưu tá bắt buộc phải kết thúc ở một trong 3 trạng thái cuối: Đã đối soát tiền về, Đã nhận lại hàng hoàn nguyên vẹn, hoặc Đã lập hồ sơ đền bù."
  ],
  "pitfalls": [
    "Tin tưởng hoàn toàn vào bảng kê của hãng vận chuyển, chỉ kiểm tra tổng tiền về mà không đối soát chi tiết từng mã vận đơn.",
    "Bỏ sót các đơn hàng 'treo' ở trạng thái đang giao/đang hoàn quá 30 ngày cho đến khi quá thời hiệu khiếu nại đền bù của hãng vận chuyển.",
    "Không tách riêng phí vượt cân do nhân viên kho nhập sai trọng lượng lúc tạo đơn với lỗi cân sai của bưu cục."
  ],
  "checklist": [
    "Mẫu file Excel/Power Query đối soát COD tự động 3 lớp (Trạng thái - COD - Cước phí).",
    "Danh sách đơn hàng sai lệch, vượt cân, mất hàng kèm hồ sơ khiếu nại gửi đối tác vận chuyển.",
    "Bảng theo dõi tuổi nợ đơn COD chưa thanh toán và đơn đang hoàn chưa về kho.",
    "Báo cáo tổng hợp đối soát COD khớp sao kê ngân hàng cuối kỳ phục vụ kế toán."
  ]
};

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

export function buildDetailedAuditReport(payload: Record<string, unknown>): string {
  const summary = validateSkillInput(payload);
  const lines: string[] = [
    `# Audit Report: [${SKILL_SPEC.id}] ${SKILL_SPEC.title}`,
    `- Ready: ${summary.ready}`,
    `- Readiness: ${summary.readinessPercent}%`,
    `- Missing: ${summary.missingFields.join(", ") || "None"}`,
    "",
    "## Workflow Steps",
  ];
  SKILL_SPEC.workflowSteps.forEach((step, idx) => {
    lines.push(`${idx + 1}. **${step.stepTitle}**`);
    step.actions.forEach((a) => lines.push(`   - ${a}`));
  });
  lines.push("", "## Guardrails");
  SKILL_SPEC.rules.forEach((r) => lines.push(`- ${r}`));
  return lines.join("\n");
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}

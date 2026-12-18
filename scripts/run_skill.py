#!/usr/bin/env python3
"""Python runner and input validator for rtl-cod-carrier-reconciliation."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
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
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())

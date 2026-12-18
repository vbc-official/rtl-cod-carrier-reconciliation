#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="207"
SKILL_SLUG="rtl-cod-carrier-reconciliation"
REPO_URL="https://github.com/vbc-official/rtl-cod-carrier-reconciliation.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Dữ liệu đơn hàng nội bộ" "File xuất từ POS/OMS gồm: Mã đơn, Mã vận đơn, Ngày gửi, Trạng thái, Tiền thu hộ (COD), Trọng lượng khai báo."
  printf '  - %s: %s\n' "Bảng kê đối soát từ Hãng VC" "File Excel đối soát phiên chuyển tiền từ GHN, GHTK, VTP, SPX, J&T gồm: Mã vận đơn, COD thực thu, Cước chính, Phụ phí, Tiền chuyển khoản."
  printf '  - %s: %s\n' "Biểu cước hợp đồng" "Bảng giá cước theo nấc trọng lượng, vùng miền và chính sách miễn phí hoàn/bảo hiểm đã ký với từng hãng."
  printf '  - %s: %s\n' "Sao kê ngân hàng" "Dòng tiền thực tế đã về tài khoản ngân hàng của doanh nghiệp theo từng phiên đối soát."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Mẫu file Excel/Power Query đối soát COD tự động 3 lớp (Trạng thái - COD - Cước phí)."
  printf '%s\n' "2. [ ] Danh sách đơn hàng sai lệch, vượt cân, mất hàng kèm hồ sơ khiếu nại gửi đối tác vận chuyển."
  printf '%s\n' "3. [ ] Bảng theo dõi tuổi nợ đơn COD chưa thanh toán và đơn đang hoàn chưa về kho."
  printf '%s\n' "4. [ ] Báo cáo tổng hợp đối soát COD khớp sao kê ngân hàng cuối kỳ phục vụ kế toán."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac

<#
.SYNOPSIS
PowerShell runner for standalone skill repository rtl-cod-carrier-reconciliation.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/rtl-cod-carrier-reconciliation'
)

$ErrorActionPreference = 'Stop'
$SkillId = '207'
$SkillSlug = 'rtl-cod-carrier-reconciliation'
$RepoUrl = 'https://github.com/vbc-official/rtl-cod-carrier-reconciliation.git'

$RequiredInputs = @(
    @{ Field = 'Dữ liệu đơn hàng nội bộ'; Detail = 'File xuất từ POS/OMS gồm: Mã đơn, Mã vận đơn, Ngày gửi, Trạng thái, Tiền thu hộ (COD), Trọng lượng khai báo.' },
    @{ Field = 'Bảng kê đối soát từ Hãng VC'; Detail = 'File Excel đối soát phiên chuyển tiền từ GHN, GHTK, VTP, SPX, J&T gồm: Mã vận đơn, COD thực thu, Cước chính, Phụ phí, Tiền chuyển khoản.' },
    @{ Field = 'Biểu cước hợp đồng'; Detail = 'Bảng giá cước theo nấc trọng lượng, vùng miền và chính sách miễn phí hoàn/bảo hiểm đã ký với từng hãng.' },
    @{ Field = 'Sao kê ngân hàng'; Detail = 'Dòng tiền thực tế đã về tài khoản ngân hàng của doanh nghiệp theo từng phiên đối soát.' }
)
$Checklist = @(
    'Mẫu file Excel/Power Query đối soát COD tự động 3 lớp (Trạng thái - COD - Cước phí).',
    'Danh sách đơn hàng sai lệch, vượt cân, mất hàng kèm hồ sơ khiếu nại gửi đối tác vận chuyển.',
    'Bảng theo dõi tuổi nợ đơn COD chưa thanh toán và đơn đang hoàn chưa về kho.',
    'Báo cáo tổng hợp đối soát COD khớp sao kê ngân hàng cuối kỳ phục vụ kế toán.'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Đối soát tiền thu hộ COD và cước phí GHN, GHTK, ViettelPost, SPX'
            Category = 'Bán lẻ, POS, Kho vận & Chuỗi cung ứng'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}

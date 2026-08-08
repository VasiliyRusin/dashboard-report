# Evolution Proposal: Пользователь многократно фиксирует ошибки при преобразовании данных из Excel в UI — нужно всегда валидировать корректность расчётов.

- Proposal-ID: evo-2026-08-07-validate-data-transformations
- Status: approved
- Signature: validate-data-transformations
- Created-At: 2026-08-07 21:21
- Last-Seen-At: 2026-08-07 21:21
- Target-File: MEMORY.md
- Trigger-Type: preference
- Confidence: medium

## Why This Matters
- Пользователь многократно фиксирует ошибки при преобразовании данных из Excel в UI — нужно всегда валидировать корректность расчётов.

## Evidence
- Interactive proposal card was present in the session UI.
- The original pending draft file was unavailable at approval time.
- AutoClaw reconstructed this draft from the proposal payload so the review result can still be recorded.

## Duplicate Check
- Checked: pending draft path + signature/proposal fallback
- Result: original draft file missing
- Decision: create surrogate draft from proposal payload

## Proposed Change
### MEMORY.md

# MEMORY.md - Long-Term Memory

## Ключевые принципы работы

### Точность данных при трансформации Excel → UI
- Пользователь критически относится к корректности данных: если в исходнике (Excel) у сотрудника 0 часов, UI должен показывать 0, а не «наибольшее количество часов».
- **Правило:** при любой обработке данных из Excel всегда запускать независимую валидацию: сравнить промежуточные и финальные результаты с исходными значениями из Excel-файла.
- Если данные проходят через несколько этапов трансформации (парсинг → агрегация → UI), проверять каждый этап отдельно, а не только конечный результат.
- Пользователь готов тратить ресурсы на отдельного агента-валидатора — это приоритет, а не оптимизация.

## Apply Plan
1. Keep this reconstructed draft as the approval artifact.
2. Record the proposal content exactly as shown in the interactive card.
3. Append an audit note after approval or rejection.

## User Approval
- Approve: 批准 evo-2026-08-07-validate-data-transformations
- Reject: 拒绝 evo-2026-08-07-validate-data-transformations
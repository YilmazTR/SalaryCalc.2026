# SalaryCalc 2026

Take-home pay calculator for Nova Scotia employees (tax years 2026 and 2027), with a plain explanation of each deduction and a salary or wage comparison.

## Features
- Yearly salary or hourly wage, shown per pay and per year
- Overtime under the Nova Scotia general rule, including the change from 48 to 44 hours a week on April 1, 2027
- RRSP or workplace pension contributions
- The same pay in 2026 and 2027, side by side

## Run
Open `index.html` in a browser. Tests: `node --test`

## Limits
An estimate, not payroll or tax advice. It uses only basic credits, and leaves out the Nova Scotia low-income tax reduction and workplace benefits. RRSP and pension amounts are assumed to be within the deduction limit. Overtime assumes the same hours every week and does not cover jobs with special rules, such as construction, or jobs exempt from overtime.

Sources: [CRA T4127](https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/t4127-payroll-deductions-formulas/t4127-jan/t4127-jan-payroll-deductions-formulas-computer-programs.html), [Nova Scotia tax rates](https://www.novascotia.ca/personal-income-tax-rates-and-indexation), [Nova Scotia overtime rules](https://novascotia.ca/lae/employmentrights/overtime.asp), [Bill 256](https://nslegislature.ca/legislative-business/bills-statutes/bills/assembly-65-session-1/bill-256)

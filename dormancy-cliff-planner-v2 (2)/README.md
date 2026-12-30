# Dormancy Cliff Planner

Large platforms covered by India's DPDP Rules 2025 must erase certain data after three years of user inactivity.
The clock starts at the latest of the last approach, a rights request, or commencement of the Rules,
so already-dormant users can share one erasure date ("Same-Day Amnesia").
This tool shows that cohort from a CSV file, entirely in your browser, with a cliff chart, a what-if slider for returning users and a comparison of both start dates.

## Run
Open `index.html`, then press **Try 5,000 made-up users**. No install, no server.

## Test
    node --test

## Input
`user_id,last_approach,last_rights_request,legal_hold` with dates as `YYYY-MM-DD`. Use pseudonymous IDs.
Quoted CSV fields are not supported.

## Rules implemented
- erase_by = latest of (commencement, last approach, rights request) + 3 years
- notify_by = 3 days before erase_by (the Rules require at least 48 hours)
- Commencement is selectable: 2025-11-13 or 2027-05-13, because it is read both ways

## Limits
Not legal advice. It does not check whether you are a covered platform, apply purpose exceptions
(account access, virtual tokens), handle the separate one-year log retention, send notices or delete data.
`legal_hold` only flags a row for human review.

## License
MIT

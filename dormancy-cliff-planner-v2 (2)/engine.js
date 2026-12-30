// Pure date logic for DPDP Rule 8 planning. No network, no dependencies.
(function (root) {
  const READINGS = { '2025-11-13': 'Rules notified', '2027-05-13': 'Rule 8 in force' };

  function parseDate(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((s || '').trim());
    if (!m) return null;
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.toISOString().slice(0, 10) === m[0] ? d : null;
  }
  const iso = d => d.toISOString().slice(0, 10);
  // 29 Feb + 3 years rolls back to 28 Feb, so we never plan past the earlier date.
  function addYears(d, n) {
    const r = new Date(d);
    r.setUTCFullYear(r.getUTCFullYear() + n);
    if (r.getUTCMonth() !== d.getUTCMonth()) r.setUTCDate(0);
    return r;
  }
  const minusDays = (d, n) => new Date(d - n * 86400000);

  function plan(rows, { commencement = '2025-11-13', today = iso(new Date()), noticeDays = 3 } = {}) {
    const start0 = parseDate(commencement), now = parseDate(today);
    if (!start0 || !now) throw new Error('commencement and today must be YYYY-MM-DD');
    if (!(noticeDays >= 2)) throw new Error('noticeDays must be at least 2 (48 hours)');
    const users = [], errors = [], seen = new Set();
    rows.forEach((row, i) => {
      const line = i + 2, id = (row.user_id || '').trim();
      const fail = why => errors.push({ line, why });
      if (!id) return fail('missing user_id');
      if (seen.has(id)) return fail('duplicate user_id');
      seen.add(id);
      const last = parseDate(row.last_approach);
      if (!last) return fail('bad last_approach date');
      const rightsText = (row.last_rights_request || '').trim();
      const rights = rightsText ? parseDate(rightsText) : null;
      if (rightsText && !rights) return fail('bad last_rights_request date');
      if (last > now || rights > now) return fail('date is in the future');
      const start = new Date(Math.max(start0, last, rights || 0));
      const due = addYears(start, 3);
      const hold = /^(yes|true|1)$/i.test((row.legal_hold || '').trim());
      users.push({
        user_id: id, clock_start: iso(start), erase_by: iso(due),
        notify_by: iso(minusDays(due, noticeDays)),
        shared_cohort: +start === +start0,
        status: hold ? 'legal_review' : due <= now ? 'overdue' : 'scheduled'
      });
    });
    return { users, errors };
  }

  function parseCSV(text) {
    const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
    if (!lines.length) throw new Error('empty file');
    if (text.includes('"')) throw new Error('quoted fields are not supported');
    const head = lines[0].split(',').map(h => h.trim().toLowerCase());
    for (const need of ['user_id', 'last_approach'])
      if (!head.includes(need)) throw new Error('missing column: ' + need);
    return lines.slice(1).map(l => {
      const cells = l.split(',');
      return Object.fromEntries(head.map((h, i) => [h, cells[i] || '']));
    });
  }

  function toCSV(users) {
    const keys = ['user_id', 'clock_start', 'erase_by', 'notify_by', 'shared_cohort', 'status'];
    // Prefix formula-like cells so spreadsheets do not execute them.
    const safe = v => /^[=+\-@\t]/.test(String(v)) ? "'" + v : String(v);
    return [keys.join(','), ...users.map(u => keys.map(k => safe(u[k])).join(','))].join('\n');
  }

  // What-if: pct% of the shared cohort returns, spread evenly from today to the day before erasure.
  // Returns a new list; only erase_by changes. Real plans are never modified.
  function whatIf(users, pct, today) {
    const share = Math.min(100, Math.max(0, pct)) / 100, now = parseDate(today);
    let seen = 0, moved = 0;
    return users.map(u => {
      if (!u.shared_cohort || u.status !== 'scheduled') return u;
      seen++;
      if (Math.floor(seen * share) === moved) return u;
      moved++;
      const span = Math.max(0, minusDays(parseDate(u.erase_by), 1) - now);
      const back = new Date(+now + Math.floor(span * ((moved * 0.618034) % 1) / 86400000) * 86400000);
      return { ...u, erase_by: iso(addYears(back, 3)) };
    });
  }

  const api = { whatIf, READINGS, parseDate, addYears, plan, parseCSV, toCSV };
  if (typeof module !== 'undefined') module.exports = api; else root.Cliff = api;
})(this);

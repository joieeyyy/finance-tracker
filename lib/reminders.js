// Works out which reminder (if any) to send each user today. Pure logic, no network.
const MN = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MF = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const peso = n => '₱' + Math.round(+n || 0).toLocaleString('en-PH');
const ymOf = d => d.slice(0, 7);
const addM = (ym, n) => { let [y, m] = ym.split('-').map(Number); m += n; while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; } return y + '-' + String(m).padStart(2, '0'); };
const days = (a, b) => Math.round((Date.UTC(...a.split('-').map((x, i) => i === 1 ? x - 1 : +x)) - Date.UTC(...b.split('-').map((x, i) => i === 1 ? x - 1 : +x))) / 864e5);

function when(d) { return d < 0 ? (d === -1 ? 'was due yesterday' : 'is overdue') : d === 0 ? 'due today' : d === 1 ? 'due tomorrow' : 'due in ' + d + ' days'; }

// docs: { 'fin/config': {...}, 'months/2026-12': {...}, ... } for ONE user. today: 'YYYY-MM-DD' (Manila).
function buildReminder(docs, today) {
  const cur = ymOf(today), day = +today.slice(8);
  const bills = [];
  [addM(cur, -1), cur, addM(cur, 1)].forEach(ym => ((docs['months/' + ym] || {}).bills || []).forEach(b => bills.push(b)));
  const soon = bills.filter(b => !b.paid && b.due).map(b => ({ ...b, d: days(b.due, today) }))
    .filter(b => b.d === 3 || b.d === 1 || b.d === 0 || (b.d < 0 && b.d >= -2))
    .sort((a, b) => a.d - b.d);
  const lines = soon.map(b => `${b.name}${b.amt ? ' ' + peso(b.amt) : ''} ${when(b.d)}`);

  const cfg = docs['fin/config'] || {};
  const m = docs['months/' + cur];
  if (day === 1 && (!m || !m.bills) && (cfg.recurring || []).length) {
    lines.push(`New month. Set up ${MF[+cur.slice(5) - 1]}'s bills and add due dates.`);
  } else if ((day === 1 || day === 3) && m && m.bills) {
    const nd = m.bills.filter(b => !b.paid && !b.due && !b.ro).length;
    if (nd) lines.push(nd > 1 ? `${nd} bills still need a due date.` : '1 bill still needs a due date.');
  }
  if (!lines.length) return null;
  const overdue = soon.some(b => b.d < 0);
  return {
    title: overdue ? 'A bill is overdue' : soon.length ? (soon.length === 1 ? 'Bill coming up' : soon.length + ' bills coming up') : 'Bills',
    body: lines.join('\n'),
    url: '/#bills',
    tag: 'bills-' + today,
  };
}

module.exports = { buildReminder };

'use client';
import {useCallback, useEffect, useMemo, useState} from 'react';
import {api, qs} from '../lib/api';
import {errorInLanguage} from '../lib/copy';
import {adminCopy, banMessage, daysLeft, daysText, formatDate, formatMoney, formatShortDate, hoursText, planSourceText} from '../lib/admin-copy';
import {Ban, CheckCircle2, ClipboardList, CreditCard, Crown, LoaderCircle, RefreshCw, Search, ShieldCheck, Undo2, Users, XCircle} from 'lucide-react';

const PAID = ['premium', 'pro', 'elite'];
const DAY_PRESETS = [7, 30, 90, 180, 365];
const BAN_PRESETS = [{key: 'h1', hours: 1}, {key: 'd1', hours: 24}, {key: 'd3', hours: 72}, {key: 'd7', hours: 168}, {key: 'd30', hours: 720}];

export default function AdminControlCenter({locale = 'ru'}) {
  const c = adminCopy(locale);
  const [overview, setOverview] = useState(null);
  const [payments, setPayments] = useState([]);
  const [users, setUsers] = useState([]);
  const [moderation, setModeration] = useState({reports: [], tickets: []});
  const [audit, setAudit] = useState([]);
  const [tab, setTab] = useState('users');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [panel, setPanel] = useState(null); // {kind: 'plan' | 'ban', user}
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');

  const fail = e => setError(errorInLanguage(e.message, locale));

  const load = useCallback(async () => {
    setError('');
    try {
      const [o, p, u, m, a] = await Promise.all([api('/admin/overview'), api('/admin/payments'), api(`/admin/users${query.trim() ? `?${qs({q: query.trim()})}` : ''}`), api('/admin/moderation'), api('/admin/audit')]);
      setOverview(o); setPayments(p.payments); setUsers(u.users); setModeration(m); setAudit(a.logs);
    } catch (e) { fail(e); }
  }, [locale, query]);
  useEffect(() => { load(); }, []);

  // Search asks the server, so people beyond the first 200 can still be found.
  useEffect(() => {
    if (!overview) return undefined;
    const timer = setTimeout(async () => {
      try { setUsers((await api(`/admin/users${query.trim() ? `?${qs({q: query.trim()})}` : ''}`)).users); } catch (e) { fail(e); }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  async function run(id, job) {
    setBusy(id); setError(''); setNotice('');
    try { await job(); } catch (e) { fail(e); } finally { setBusy(''); }
  }
  const decision = (id, value) => run(id, async () => { await api(`/admin/payments/${id}/decision`, {method: 'POST', body: {decision: value}}); await load(); });
  const moderate = (kind, id, status) => run(id, async () => { await api(`/admin/moderation/${kind}/${id}`, {method: 'PATCH', body: {status}}); await load(); });
  const setPrice = (code, value) => {
    const price = Number(value);
    if (!Number.isSafeInteger(price) || price < 0) return;
    run(code, async () => { await api(`/admin/plans/${code}`, {method: 'PATCH', body: {price}}); await load(); });
  };
  const unban = user => run(user.id, async () => {
    await api(`/admin/users/${user.id}/status`, {method: 'PATCH', body: {status: 'active'}});
    setNotice(c.unbanDone); await load();
  });
  async function viewReceipt(id) {
    const tabWindow = window.open('about:blank', '_blank');
    setBusy(id); setError('');
    try {
      const r = await api(`/admin/payments/${id}/receipt`);
      const bytes = Uint8Array.from(atob(r.receipt.dataBase64), ch => ch.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], {type: r.receipt.mime}));
      if (tabWindow) tabWindow.location.href = url; else setError(c.popup);
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) { if (tabWindow) tabWindow.close(); fail(e); } finally { setBusy(''); }
  }

  const shown = useMemo(() => users.filter(u => {
    if (filter === 'banned') return u.status === 'suspended';
    if (filter === 'paid') return !!u.subscription;
    if (filter === 'free') return !u.subscription;
    return true;
  }), [users, filter]);
  const userById = useMemo(() => Object.fromEntries(users.map(u => [u.id, u])), [users]);
  const planName = code => overview?.plans.find(p => p.code === code)?.name || String(code || '').toUpperCase();

  if (!overview) {
    return <section className="panel"><LoaderCircle className="spin" /> {c.loading}{error && <p className="error-message">{error}</p>}</section>;
  }

  const tabs = [['users', c.tabUsers, Users], ['payments', c.tabPayments, CreditCard], ['plans', c.tabPlans, Crown], ['moderation', c.tabModeration, ClipboardList], ['audit', c.tabAudit, ShieldCheck]];

  return <div className="admin-center">
    <header className="page-heading">
      <div><div className="page-eyebrow">{c.eyebrow}</div><h1>{c.title}</h1><p>{c.sub}</p></div>
      <button className="button button-outline" onClick={load}><RefreshCw size={16} /> {c.refresh}</button>
    </header>
    {error && <div className="error-message">{error}</div>}
    {notice && <div className="success-message admin-note">{notice}</div>}

    <div className="stats-grid admin-stats">
      <div className="metric"><Users /><span>{c.stUsers}</span><strong>{overview.counts.users}</strong></div>
      <div className="metric"><Crown /><span>{c.stPremium}</span><strong>{overview.counts.premiumUsers ?? overview.counts.activeSubscriptions}</strong></div>
      <div className="metric"><CreditCard /><span>{c.stPending}</span><strong>{overview.counts.pendingPayments}</strong></div>
      <div className="metric"><Ban /><span>{c.stBanned}</span><strong>{overview.counts.suspendedUsers ?? 0}</strong></div>
    </div>

    <nav className="admin-tabs" role="tablist">
      {tabs.map(([id, label, Icon]) => <button key={id} role="tab" aria-selected={tab === id} className={`admin-tab ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}><Icon size={15} /> {label}</button>)}
    </nav>

    {tab === 'users' && <section className="panel">
      <div className="admin-toolbar">
        <label className="admin-search"><Search size={16} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder={c.search} aria-label={c.search} /></label>
        <div className="chip-row">{[['all', c.fAll], ['banned', c.fBanned], ['paid', c.fPaid], ['free', c.fFree]].map(([id, label]) => <button key={id} className={`chip-btn ${filter === id ? 'active' : ''}`} onClick={() => setFilter(id)}>{label}</button>)}</div>
      </div>
      {!shown.length && <p className="muted-text">{c.none}</p>}
      {shown.map(u => <div className="admin-user" key={u.id}>
        <div className="admin-user-head">
          <div><b>{u.name}</b><small>{u.email} · {c.role[u.role] || u.role}</small></div>
          <div className="admin-chips">
            {u.subscription
              ? <span className="admin-chip ok" title={planSourceText(u.subscription.source, locale)}><Crown size={12} /> {planName(u.subscription.planCode)} {c.until} {formatShortDate(u.subscription.endsAt, locale)} · {daysText(daysLeft(u.subscription.endsAt), locale)}</span>
              : <span className="admin-chip">{c.free}</span>}
            {u.status === 'suspended' && <span className="admin-chip warn"><Ban size={12} /> {u.ban?.permanent || !u.ban?.until ? c.bannedForever : `${c.bannedUntil} ${formatShortDate(u.ban.until, locale, true)}`}</span>}
          </div>
          {u.role !== 'admin' && <div className="admin-actions">
            <button className="button button-outline button-sm" disabled={!!busy} onClick={() => setPanel({kind: 'plan', user: u})}><Crown size={14} /> {c.btnPlan}</button>
            {u.status === 'suspended'
              ? <button className="button button-outline button-sm" disabled={!!busy} onClick={() => unban(u)}><Undo2 size={14} /> {c.btnUnban}</button>
              : <button className="button button-outline button-sm" disabled={!!busy} onClick={() => setPanel({kind: 'ban', user: u})}><Ban size={14} /> {c.btnBan}</button>}
          </div>}
        </div>
        {panel?.user.id === u.id && panel.kind === 'plan' && <PlanPanel c={c} locale={locale} user={u} plans={overview.plans.filter(p => PAID.includes(p.code) && p.active)} planName={planName}
          onClose={() => setPanel(null)} onFail={fail} onDone={async message => { setNotice(message); setPanel(null); await load(); }} />}
        {panel?.user.id === u.id && panel.kind === 'ban' && <BanPanel c={c} locale={locale} user={u}
          onClose={() => setPanel(null)} onFail={fail} onDone={async () => { setNotice(c.banDone); setPanel(null); await load(); }} />}
      </div>)}
    </section>}

    {tab === 'payments' && <section className="panel"><h2><CreditCard size={19} /> {c.payments}</h2>
      {!payments.length && <p className="muted-text">{c.noPayments}</p>}
      {payments.map(p => <div className="billing-history-row" key={p.id}>
        <div><b>{p.userEmail || p.userId}</b><small>{planName(p.planCode)} · {formatMoney(p.amount, locale)} · {c.payStatus[p.status] || p.status} · {formatShortDate(p.createdAt, locale, true)}</small></div>
        <div className="admin-actions">
          {p.status !== 'pending_receipt' && <button className="button button-outline button-sm" disabled={!!busy} onClick={() => viewReceipt(p.id)}>{c.viewReceipt}</button>}
          {p.status === 'pending_receipt' && <span className="muted-text">{c.awaiting}</span>}
          {p.status === 'under_review' && <>
            <button className="button button-outline button-sm" disabled={!!busy} onClick={() => decision(p.id, 'reject')}><XCircle size={15} /> {c.reject}</button>
            <button className="button button-primary button-sm" disabled={!!busy} onClick={() => decision(p.id, 'approve')}><CheckCircle2 size={15} /> {c.approve}</button>
          </>}
        </div>
      </div>)}
    </section>}

    {tab === 'plans' && <section className="panel"><h2><Crown size={19} /> {c.plans}</h2>
      {overview.plans.map(p => <div className="billing-history-row" key={p.code}>
        <b>{p.name}</b>
        <label>{p.code === 'free' ? c.freeLabel : <input aria-label={c.priceOf(p.name)} type="number" min="0" step="1000" defaultValue={p.price} onBlur={e => setPrice(p.code, e.target.value)} />}</label>
      </div>)}
    </section>}

    {tab === 'moderation' && <section className="panel"><h2><ClipboardList size={19} /> {c.moderation}</h2>
      {![...moderation.reports, ...moderation.tickets].length && <p className="muted-text">{c.noModeration}</p>}
      {[...moderation.reports.map(x => ({...x, kind: 'report'})), ...moderation.tickets.map(x => ({...x, kind: 'ticket'}))].slice(0, 40).map(x => <div className="billing-history-row" key={x.kind + x.id}>
        <div><b>{x.kind === 'report' ? c.report : c.ticket} · {c.modStatus[x.status] || x.status}</b><small>{String(x.description || x.message || '').slice(0, 160)}</small></div>
        <div className="admin-actions">{['reviewing', 'resolved', 'dismissed'].map(status => <button key={status} className="button button-outline button-sm" disabled={!!busy} onClick={() => moderate(x.kind, x.id, status)}>{c.modStatus[status]}</button>)}</div>
      </div>)}
    </section>}

    {tab === 'audit' && <section className="panel"><h2><ShieldCheck size={19} /> {c.audit}</h2>
      {!audit.length && <p className="muted-text">{c.noAudit}</p>}
      {audit.slice(0, 50).map(x => {
        const target = x.targetType === 'user' ? (userById[x.targetId]?.email || x.targetId) : x.targetId;
        return <div className="billing-history-row" key={x.id}><b>{c.actions[x.action] || x.action}</b><small>{c.targets[x.targetType] || x.targetType}: {target} · {formatShortDate(x.createdAt, locale, true)}</small></div>;
      })}
    </section>}
  </div>;
}

function PlanPanel({c, locale, user, plans, planName, onClose, onFail, onDone}) {
  const current = user.subscription;
  const [planCode, setPlanCode] = useState(current?.planCode && PAID.includes(current.planCode) ? current.planCode : plans[0]?.code || 'premium');
  const [days, setDays] = useState(30);
  const [busy, setBusy] = useState(false);
  const valid = Number.isInteger(days) && days >= 1 && days <= 3650;

  async function send(action) {
    setBusy(true);
    try {
      const body = action === 'revoke' ? {action} : {action, days, ...(action === 'grant' ? {planCode} : {})};
      const result = await api(`/admin/users/${user.id}/subscription`, {method: 'POST', body});
      onDone(action === 'revoke' ? c.revokeDone : c.planDone(planName(result.subscription.planCode), formatDate(result.subscription.endsAt, locale)));
    } catch (e) { onFail(e); } finally { setBusy(false); }
  }

  return <div className="admin-pane">
    <h4>{c.planFor(user.name)}</h4>
    <p className="muted-text">{c.planNow}: {current ? `${planName(current.planCode)} ${c.until} ${formatDate(current.endsAt, locale)} (${daysText(daysLeft(current.endsAt), locale)}) · ${planSourceText(current.source, locale)}` : c.planNoneNow}</p>
    <div className="admin-field"><span>{c.planPick}</span><div className="chip-row">{plans.map(p => <button key={p.code} className={`chip-btn ${planCode === p.code ? 'active' : ''}`} onClick={() => setPlanCode(p.code)}>{p.name}</button>)}</div></div>
    <div className="admin-field"><span>{c.planDays}</span><div className="chip-row">
      {DAY_PRESETS.map(n => <button key={n} className={`chip-btn ${days === n ? 'active' : ''}`} onClick={() => setDays(n)}>{daysText(n, locale)}</button>)}
      <input className="admin-number" type="number" min="1" max="3650" step="1" value={days} aria-label={c.planCustom} onChange={e => setDays(Number(e.target.value))} />
    </div></div>
    <div className="admin-actions">
      <button className="button button-primary button-sm" disabled={busy || !valid} onClick={() => send('grant')} title={c.grantHint}>{busy ? <LoaderCircle className="spin" size={14} /> : <Crown size={14} />} {c.grant}</button>
      {current && <button className="button button-outline button-sm" disabled={busy || !valid} onClick={() => send('extend')} title={c.extendHint}>{c.extend(daysText(days, locale))}</button>}
      {current && <button className="button button-outline button-sm" disabled={busy} onClick={() => send('revoke')}>{c.revoke}</button>}
      <button className="button button-ghost button-sm" onClick={onClose}>{c.close}</button>
    </div>
    <small className="muted-text">{c.grantHint} {current ? c.extendHint : ''}</small>
  </div>;
}

function BanPanel({c, locale, user, onClose, onFail, onDone}) {
  const [hours, setHours] = useState(24);
  const [forever, setForever] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const valid = forever || (Number.isFinite(hours) && hours >= 1 && hours <= 87600);
  const preview = banMessage(forever ? {permanent: true, until: null, reason} : {permanent: false, until: new Date(Date.now() + (hours || 0) * 3600000).toISOString(), reason}, locale);

  async function send() {
    setBusy(true);
    try {
      await api(`/admin/users/${user.id}/status`, {method: 'PATCH', body: {status: 'suspended', reason: reason.trim(), ...(forever ? {permanent: true} : {durationHours: hours})}});
      onDone();
    } catch (e) { onFail(e); } finally { setBusy(false); }
  }

  return <div className="admin-pane">
    <h4>{c.banFor(user.name)}</h4>
    <div className="admin-field"><span>{c.banLength}</span><div className="chip-row">
      {BAN_PRESETS.map(p => <button key={p.key} className={`chip-btn ${!forever && hours === p.hours ? 'active' : ''}`} onClick={() => { setForever(false); setHours(p.hours); }}>{c[p.key]}</button>)}
      <button className={`chip-btn ${forever ? 'active' : ''}`} onClick={() => setForever(true)}>{c.banForever}</button>
      {!forever && <input className="admin-number" type="number" min="1" max="87600" step="1" value={hours} aria-label={c.banCustom} onChange={e => setHours(Number(e.target.value))} />}
      {!forever && <small className="muted-text">{hoursText(hours || 0, locale)}</small>}
    </div></div>
    <label className="admin-field"><span>{c.banReason}</span><textarea rows={2} maxLength={300} value={reason} onChange={e => setReason(e.target.value)} /></label>
    <div className="admin-preview"><small>{c.banPreview}</small><b>{preview.title}</b><p>{preview.lines.join(' ')}</p></div>
    <div className="admin-actions">
      <button className="button button-primary button-sm admin-danger" disabled={busy || !valid} onClick={send}>{busy ? <LoaderCircle className="spin" size={14} /> : <Ban size={14} />} {c.banConfirm}</button>
      <button className="button button-ghost button-sm" onClick={onClose}>{c.close}</button>
    </div>
  </div>;
}

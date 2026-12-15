// Business Owner score configuration page (T-A3, FR-SCORE / FR-OWN) on Alhassan's API (T-B3).
// Criteria: weight, label, active. Pathways (destinations): add, edit requirements, activate / deactivate.
// Changes apply to reports generated afterwards; released reports keep their content.
import { useCallback, useEffect, useState } from 'react';
import { ownerApi } from '../../api/ownerApi';
import { EDUCATION_LEVELS, LANGUAGE_LEVELS, labelOf } from '../../api/customerApi';
import Notice from '../../components/Notice';
import Loading from '../../components/Loading';

export default function ScoreConfig() {
  const [config, setConfig] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [notice, setNotice] = useState(null);

  const load = useCallback(() => ownerApi.scoreConfig().then(setConfig).catch(setLoadError), []);
  useEffect(() => { load(); }, [load]);

  if (loadError) return <Notice error={loadError} />;
  if (!config) return <Loading />;

  const done = (text) => { setNotice(text); load(); };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Score configuration</h1>
          <p className="muted">Changes apply to reports generated from now on. Released reports do not change.</p>
        </div>
      </div>
      {notice && <Notice kind="ok">{notice}</Notice>}
      {/* Remount only when the saved criteria change, so a repeated load never wipes unsaved edits. */}
      <CriteriaForm key={JSON.stringify(config.criteria)} criteria={config.criteria} onSaved={() => done('Criteria weights saved.')} />
      <Pathways pathways={config.pathways} onChanged={done} />
    </>
  );
}

function CriteriaForm({ criteria, onSaved }) {
  const [rows, setRows] = useState(() => criteria.map((c) => ({ ...c, weight: String(c.weight) })));
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const change = (key, patch) => setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const activeTotal = rows.filter((r) => r.active).reduce((s, r) => s + (Number(r.weight) || 0), 0);

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await ownerApi.saveCriteria(rows.map((r) => ({ key: r.key, label: r.label.trim(), weight: Number(r.weight), active: r.active })));
      onSaved();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card">
      <h2>Scoring criteria</h2>
      <p className="muted small">Each weight is relative (0-1000). A pathway score is the weighted average of the active criteria.</p>
      <form onSubmit={onSubmit}>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Criterion</th><th>Label shown in reports</th><th>Weight</th><th>Share</th><th>Active</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key}>
                  <td><code>{r.key}</code></td>
                  <td><input aria-label={`Label for ${r.key}`} className="input" maxLength={60} value={r.label} onChange={(e) => change(r.key, { label: e.target.value })} /></td>
                  <td><input aria-label={`Weight for ${r.key}`} className="input input-num" type="number" min="0" max="1000" step="1" value={r.weight} onChange={(e) => change(r.key, { weight: e.target.value })} /></td>
                  <td className="muted">{r.active && activeTotal > 0 ? `${Math.round(((Number(r.weight) || 0) / activeTotal) * 100)}%` : '–'}</td>
                  <td><input aria-label={`${r.key} active`} type="checkbox" checked={r.active} onChange={(e) => change(r.key, { active: e.target.checked })} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {error && <Notice error={error} />}
        <div className="btn-row" style={{ marginTop: '0.85rem' }}>
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save criteria'}</button>
        </div>
      </form>
    </section>
  );
}

function Pathways({ pathways, onChanged }) {
  const [editing, setEditing] = useState(null); // pathway id, or 'new'
  const [error, setError] = useState(null);

  async function toggle(p) {
    setError(null);
    try {
      await ownerApi.updatePathway(p.id, { active: !p.active });
      onChanged(`${p.country}: ${p.name} ${p.active ? 'deactivated' : 'activated'}.`);
    } catch (err) {
      setError(err);
    }
  }

  return (
    <section className="card">
      <div className="queue-head">
        <h2>Destinations and pathways</h2>
        {editing !== 'new' && <button type="button" className="btn" onClick={() => setEditing('new')}>Add pathway</button>}
      </div>
      {error && <Notice error={error} />}
      {editing === 'new' && (
        <PathwayForm
          onCancel={() => setEditing(null)}
          onSave={async (body) => { await ownerApi.createPathway(body); setEditing(null); onChanged(`${body.country}: ${body.name} added.`); }}
        />
      )}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Country</th><th>Pathway</th><th>Requirements</th><th>Status</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
          <tbody>
            {pathways.map((p) => (
              editing === p.id ? (
                <tr key={p.id}><td colSpan={5}>
                  <PathwayForm
                    initial={p}
                    onCancel={() => setEditing(null)}
                    onSave={async (body) => { await ownerApi.updatePathway(p.id, body); setEditing(null); onChanged(`${body.country}: ${body.name} saved.`); }}
                  />
                </td></tr>
              ) : (
                <tr key={p.id} className={p.active ? undefined : 'row-inactive'}>
                  <td>{p.country}</td>
                  <td>{p.name}{p.description && <div className="muted small">{p.description}</div>}</td>
                  <td className="small">
                    Age {p.requirements.ideal_age[0]}-{p.requirements.ideal_age[1]} · {labelOf(EDUCATION_LEVELS, p.requirements.education)} ·{' '}
                    {p.requirements.experience_years}+ yrs · {labelOf(LANGUAGE_LEVELS, p.requirements.language)} language ·{' '}
                    ${p.requirements.funds_usd.toLocaleString()} funds
                    <div className="muted">In demand: {p.requirements.in_demand.join(', ')}</div>
                  </td>
                  <td>{p.active ? <span className="badge badge-released">Active</span> : <span className="badge">Inactive</span>}</td>
                  <td>
                    <div className="btn-row">
                      <button type="button" className="btn" onClick={() => setEditing(p.id)}>Edit</button>
                      <button type="button" className="btn btn-ghost" onClick={() => toggle(p)}>{p.active ? 'Deactivate' : 'Activate'}</button>
                    </div>
                  </td>
                </tr>
              )
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const BLANK = {
  country: '', name: '', description: '',
  requirements: { ideal_age: [21, 45], education: 'bachelor', experience_years: 2, language: 'intermediate', funds_usd: 10000, in_demand: [] },
};

function PathwayForm({ initial = BLANK, onSave, onCancel }) {
  const r0 = initial.requirements;
  const [f, setF] = useState({
    country: initial.country, name: initial.name, description: initial.description || '',
    ageMin: String(r0.ideal_age[0]), ageMax: String(r0.ideal_age[1]), education: r0.education,
    experience: String(r0.experience_years), language: r0.language, funds: String(r0.funds_usd), keywords: r0.in_demand.join(', '),
  });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { const { value } = e.target; setF((prev) => ({ ...prev, [k]: value })); };

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await onSave({
        country: f.country.trim(),
        name: f.name.trim(),
        description: f.description.trim(),
        requirements: {
          ideal_age: [Number(f.ageMin), Number(f.ageMax)],
          education: f.education,
          experience_years: Number(f.experience),
          language: f.language,
          funds_usd: Number(f.funds),
          in_demand: f.keywords.split(',').map((k) => k.trim()).filter(Boolean),
        },
      });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  return (
    <form className="form pathway-form" onSubmit={onSubmit}>
      <div className="form-grid">
        <label>Country<input required maxLength={80} value={f.country} onChange={set('country')} /></label>
        <label>Pathway name<input required maxLength={120} value={f.name} onChange={set('name')} /></label>
      </div>
      <label>Description<textarea maxLength={1000} value={f.description} onChange={set('description')} /></label>
      <div className="form-grid">
        <label>Ideal age from<input type="number" min="16" max="80" required value={f.ageMin} onChange={set('ageMin')} /></label>
        <label>Ideal age to<input type="number" min="16" max="80" required value={f.ageMax} onChange={set('ageMax')} /></label>
        <label>Minimum education
          <select value={f.education} onChange={set('education')}>{EDUCATION_LEVELS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        </label>
        <label>Years of experience<input type="number" min="0" max="60" required value={f.experience} onChange={set('experience')} /></label>
        <label>Language level
          <select value={f.language} onChange={set('language')}>{LANGUAGE_LEVELS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        </label>
        <label>Funds needed (USD)<input type="number" min="0" required value={f.funds} onChange={set('funds')} /></label>
      </div>
      <label>
        In-demand occupations
        <span className="hint">Keywords separated by commas, for example: software, nurse, engineer.</span>
        <input required value={f.keywords} onChange={set('keywords')} />
      </label>
      {error && <Notice error={error} />}
      <div className="btn-row">
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save pathway'}</button>
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

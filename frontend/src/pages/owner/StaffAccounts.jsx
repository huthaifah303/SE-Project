// Business Owner creates reviewer and owner accounts (FR-AUTH-05). Public signup only creates customers.
import { useState } from 'react';
import { ownerApi } from '../../api/ownerApi';
import Notice from '../../components/Notice';

const EMPTY = { name: '', email: '', password: '', role: 'reviewer' };

export default function StaffAccounts() {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState(null);
  const [created, setCreated] = useState([]);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { const { value } = e.target; setForm((prev) => ({ ...prev, [k]: value })); };

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const user = await ownerApi.createStaff({ ...form, name: form.name.trim(), email: form.email.trim() });
      setCreated((prev) => [user, ...prev]);
      setForm(EMPTY);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Staff accounts</h1>
          <p className="muted">Create reviewer and business owner accounts. Customers sign up themselves.</p>
        </div>
      </div>
      <section className="card narrow-left">
        <form className="form" onSubmit={onSubmit}>
          <label>Full name<input required minLength={2} maxLength={100} value={form.name} onChange={set('name')} /></label>
          <label>Email<input type="email" required value={form.email} onChange={set('email')} autoComplete="off" /></label>
          <label>
            Temporary password
            <span className="hint">At least 8 characters. Give it to the person privately.</span>
            <input type="password" required minLength={8} value={form.password} onChange={set('password')} autoComplete="new-password" />
          </label>
          <label>
            Role
            <select value={form.role} onChange={set('role')}>
              <option value="reviewer">Reviewer / assessor</option>
              <option value="business_owner">Business owner</option>
            </select>
          </label>
          {error && <Notice error={error} />}
          <div className="btn-row">
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
          </div>
        </form>
      </section>
      {created.length > 0 && (
        <section className="card">
          <h2>Created in this session</h2>
          <ul>
            {created.map((u) => <li key={u.id}>{u.name} · {u.email} · {u.role === 'reviewer' ? 'Reviewer' : 'Business owner'}</li>)}
          </ul>
        </section>
      )}
    </>
  );
}

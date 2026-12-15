// Business Owner dashboard (T-A4, FR-DASH): assessments done / in process, revenue, status breakdown.
// Layout follows Ahsan's WayPoint design (tiles + bars); data comes from GET /dashboard.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ownerApi, money } from '../../api/ownerApi';
import Notice from '../../components/Notice';
import Loading from '../../components/Loading';

const STATUS_LABEL = {
  draft: 'Draft (unpaid)', paid: 'Paid, not submitted', submitted: 'Waiting for review',
  in_review: 'In review', released: 'Report released', rejected: 'Rejected',
};

export default function OwnerDashboard() {
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => { ownerApi.dashboard().then(setD).catch(setError); }, []);

  if (error) return <Notice error={error} />;
  if (!d) return <Loading />;

  const total = Object.values(d.by_status).reduce((a, b) => a + b, 0);
  const stats = [
    ['Assessments done', d.assessments_done],
    ['Assessments in process', d.assessments_in_process],
    ['Waiting on customer', d.awaiting_submission],
    ['Customers', d.total_customers],
    ['Payments confirmed', d.payments_confirmed],
    ['Revenue (test payments)', money(d.revenue_cents)],
    ['Average reviewer score', d.average_reviewer_score ?? '–'],
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Business dashboard</h1>
          <p className="muted">Assessment fee: {money(d.assessment_fee_cents)} per application.</p>
        </div>
        <Link to="/owner/score-config" className="btn btn-primary">Score configuration</Link>
      </div>

      <div className="stats">
        {stats.map(([label, value]) => (
          <div className="stat" key={label}>
            <div className="stat-value">{value}</div>
            <div className="stat-label">{label}</div>
          </div>
        ))}
      </div>

      <section className="card">
        <h2>Applications by status</h2>
        {total === 0 ? (
          <p className="muted">No applications yet. Numbers appear once customers apply.</p>
        ) : (
          <ul className="bars">
            {Object.entries(d.by_status).map(([status, n]) => (
              <li className="bar-row owner-bar-row" key={status}>
                <span>{STATUS_LABEL[status] || status}</span>
                <span className="bar" aria-hidden="true"><span style={{ width: `${(n / total) * 100}%` }} /></span>
                <span className="muted">{n}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

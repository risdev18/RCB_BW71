import { CheckCircle2, ShieldCheck } from 'lucide-react';

export function AutoResponseStepper({ currentPlan, threats, routes, alerts, lastAutoResponse }) {
  const activeThreats = threats.filter((t) => t.active).length;
  const blockedRoutes = routes.filter((r) => r.blocked).map((r) => r.id);
  const hasPlan = Boolean(currentPlan);
  const isReviewed =
    currentPlan &&
    (currentPlan.status === 'approved' ||
      currentPlan.status === 'modified' ||
      currentPlan.status === 'rejected');

  const steps = [
    {
      num: '01',
      title: 'Crisis change detected',
      detail: lastAutoResponse
        ? lastAutoResponse.trigger
        : `${activeThreats} active threat(s) · ${alerts.length} alert(s)`,
      done: true,
    },
    {
      num: '02',
      title: 'Sectors & routes evaluated',
      detail: blockedRoutes.length > 0 ? `Blocked: ${blockedRoutes.join(', ')}` : 'All routes open',
      done: routes.length > 0,
    },
    {
      num: '03',
      title: 'Prior plan evaluated',
      detail: lastAutoResponse?.previousPlanId
        ? `Compared ${lastAutoResponse.previousPlanId}`
        : 'Baseline evaluated',
      done: hasPlan,
    },
    {
      num: '04',
      title: 'Hard constraints checked',
      detail: currentPlan
        ? `${currentPlan.rejected_constraints_log.length} rejected · ${currentPlan.conflict_resolutions.length} resolved`
        : 'Stock, cap, range, threats',
      done: hasPlan,
    },
    {
      num: '05',
      title: 'New allocation generated',
      detail: currentPlan ? `${currentPlan.id} (${currentPlan.allocations.length} items)` : 'Pending',
      done: hasPlan,
    },
    {
      num: '06',
      title: 'Explanation ready',
      detail: currentPlan ? `Fulfillment ${currentPlan.metrics.overall_fulfillment_pct}%` : 'Pending',
      done: hasPlan,
    },
    {
      num: '07',
      title: 'Human approval',
      detail: isReviewed ? `${currentPlan.status.toUpperCase()} (${currentPlan.reviewed_by})` : 'Awaiting operator',
      done: Boolean(isReviewed),
      active: hasPlan && !isReviewed,
    },
  ];

  return (
    <section className="panel" aria-label="Automatic Response Sequence">
      <div className="panel-head">
        <h3>
          <ShieldCheck size={14} color="#E66B35" />
          Autonomous response pipeline
        </h3>
        <span className="micro">
          {lastAutoResponse ? `LAST TRIGGER: ${lastAutoResponse.trigger.toUpperCase()}` : 'COORDINATOR PIPELINE'}
        </span>
      </div>
      <div className="panel-body">
        <div className="pipeline-grid">
          {steps.map((st) => (
            <div
              key={st.num}
              className={`pipeline-step${st.done ? ' done' : ''}${st.active ? ' active' : ''}`}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span className="mono" style={{ fontSize: 9, color: st.active ? '#E66B35' : '#727873', fontWeight: 600 }}>
                  STEP {st.num}
                </span>
                <CheckCircle2 size={13} color={st.done ? '#82977D' : st.active ? '#E66B35' : '#C6C4BA'} />
              </div>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: '#202629' }}>{st.title}</div>
              <div style={{ fontSize: 10, color: '#727873', marginTop: 2 }}>{st.detail}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

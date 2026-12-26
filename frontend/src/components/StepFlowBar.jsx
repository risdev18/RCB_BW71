export function StepFlowBar({ currentPlan, activeNav, onNavigate }) {
  const hasPlan = Boolean(currentPlan);
  const isApproved =
    currentPlan && (currentPlan.status === 'approved' || currentPlan.status === 'modified');
  const hasDelivered =
    currentPlan?.allocations?.some(
      (a) => a.delivery_status === 'in_transit' || a.delivery_status === 'delivered'
    ) || false;

  const steps = [
    { num: 1, label: 'See the crisis', done: true, target: 'overview' },
    { num: 2, label: 'Make plan', done: hasPlan, target: 'overview' },
    { num: 3, label: 'Check reasons', done: hasPlan && activeNav === 'plan', target: 'plan' },
    { num: 4, label: 'Approve', done: isApproved, target: 'plan' },
    { num: 5, label: 'Track delivery', done: hasDelivered, target: 'plan' },
  ];

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
        gap: 8,
      }}
      aria-label="Step by step workflow"
    >
      {steps.map((s) => (
        <button
          key={s.num}
          type="button"
          onClick={() => onNavigate(s.target)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '8px 12px',
            borderRadius: 8,
            border: `1px solid ${s.done ? '#16A34A' : '#CBD5E1'}`,
            background: s.done ? '#F0FDF4' : '#FFFFFF',
            color: '#0F172A',
            fontSize: 12.5,
            fontWeight: 600,
            cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          <span
            className="mono"
            style={{
              width: 22,
              height: 22,
              borderRadius: 999,
              background: s.done ? '#16A34A' : '#E2E8F0',
              color: s.done ? '#FFFFFF' : '#334155',
              display: 'grid',
              placeItems: 'center',
              fontSize: 11,
              flexShrink: 0,
            }}
          >
            {s.num}
          </span>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {s.label}
          </span>
        </button>
      ))}
    </div>
  );
}

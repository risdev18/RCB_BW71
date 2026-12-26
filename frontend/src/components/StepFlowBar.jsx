import { Check } from 'lucide-react';

export function StepFlowBar({ currentPlan, activeNav, onNavigate }) {
  const hasPlan = Boolean(currentPlan);
  const isApproved =
    currentPlan && (currentPlan.status === 'approved' || currentPlan.status === 'modified');
  const hasDelivered =
    currentPlan?.allocations?.some(
      (a) => a.delivery_status === 'in_transit' || a.delivery_status === 'delivered'
    ) || false;

  // Determine the single active step number (1..5)
  let currentStep = 1;
  if (hasDelivered) {
    currentStep = 5;
  } else if (isApproved) {
    currentStep = 5;
  } else if (hasPlan && activeNav === 'plan') {
    currentStep = 4;
  } else if (hasPlan) {
    currentStep = 2;
  } else {
    currentStep = 1;
  }

  const steps = [
    { num: 1, label: 'See the crisis', target: 'overview' },
    { num: 2, label: 'Make plan', target: 'overview' },
    { num: 3, label: 'Check reasons', target: 'plan' },
    { num: 4, label: 'Approve', target: 'plan' },
    { num: 5, label: 'Track delivery', target: 'plan', scrollTarget: 'delivery-tracking-section' },
  ];

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
        gap: 8,
      }}
      aria-label="Step by step workflow"
    >
      {steps.map((s) => {
        const isCurrent = s.num === currentStep;
        const isDone = s.num < currentStep;
        return (
          <button
            key={s.num}
            type="button"
            onClick={() => onNavigate(s.target, s.scrollTarget)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 12px',
              borderRadius: 8,
              border: `1.5px solid ${
                isCurrent ? '#075B38' : isDone ? '#86EFAC' : '#DCD9CC'
              }`,
              background: isCurrent
                ? '#075B38'
                : isDone
                ? 'rgba(22, 163, 74, 0.10)'
                : '#FFFFFF',
              color: isCurrent ? '#FFFFFF' : '#112D1E',
              fontSize: 12.5,
              fontWeight: isCurrent ? 700 : 600,
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'all 0.15s ease',
            }}
          >
            <span
              className="mono"
              style={{
                width: 22,
                height: 22,
                borderRadius: 999,
                background: isCurrent ? '#16A34A' : isDone ? '#16A34A' : '#E2E8F0',
                color: isCurrent || isDone ? '#FFFFFF' : '#334155',
                display: 'grid',
                placeItems: 'center',
                fontSize: 11,
                flexShrink: 0,
              }}
            >
              {isDone ? <Check size={12} strokeWidth={3} /> : s.num}
            </span>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {s.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

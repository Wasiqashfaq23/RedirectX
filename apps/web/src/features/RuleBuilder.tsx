import { useEffect, useState } from 'react';
import { ArrowUp, ArrowDown, Copy, Plus, Trash2, GripVertical } from 'lucide-react';
import { toast } from 'sonner';
import type { ConditionGroup, Condition, Operator, Rule } from '@scalelink/shared';
import { useData, useAction } from '../hooks/data';
import { api } from '../services/api';
import { Button } from '../components/ui/button';
import { SmartForm, Loading, ErrorState } from '../components/common';
type EditableRule = Rule & { name: string };
type Simulation = { rule: { name: string } | null; destination: string; note: string };
const blankGroup = (): ConditionGroup => ({
  mode: 'AND',
  conditions: [{ field: 'country', operator: 'eq', value: 'US' }],
});
const fields: [string, string][] = [
  ['country', 'Country (ISO code)'],
  ['region', 'Region'],
  ['device', 'Device type (mobile, tablet, desktop)'],
  ['os', 'Operating system'],
  ['browser', 'Browser'],
  ['language', 'Browser language'],
  ['date', 'Date (YYYY-MM-DD, UTC)'],
  ['time', 'Time (HH:mm, UTC)'],
  ['weekday', 'Day of week (0 = Sunday)'],
  ['referrer', 'Referrer'],
  ['query.source', 'Query parameter (query.<name>)'],
];
const operators: [Operator, string][] = [
  ['eq', 'equals'],
  ['neq', 'does not equal'],
  ['contains', 'contains'],
  ['not_contains', 'does not contain'],
  ['gt', 'greater than'],
  ['lt', 'less than'],
  ['in', 'is in list'],
  ['not_in', 'is not in list'],
];
function GroupEditor({
  value,
  onChange,
  depth = 0,
}: {
  value: ConditionGroup;
  onChange: (g: ConditionGroup) => void;
  depth?: number;
}) {
  const update = (index: number, change: Partial<Condition>) =>
    onChange({
      ...value,
      conditions: value.conditions.map((c, i) => (i === index ? { ...c, ...change } : c)),
    });
  return (
    <fieldset className="rule-card">
      <legend>Condition group</legend>
      <label>
        Match{' '}
        <select
          aria-label="Group match mode"
          value={value.mode}
          onChange={(e) => onChange({ ...value, mode: e.target.value as 'AND' | 'OR' })}
        >
          <option value="AND">All conditions (AND)</option>
          <option value="OR">Any condition (OR)</option>
        </select>
      </label>
      {value.conditions.map((c, i) => (
        <div key={i} className="rule-condition">
          <input
            list={`condition-fields-${depth}`}
            aria-label="Visitor attribute"
            value={c.field}
            onChange={(e) => update(i, { field: e.target.value })}
          />
          <datalist id={`condition-fields-${depth}`}>
            {fields.map(([f, label]) => (
              <option key={f} value={f} label={label} />
            ))}
          </datalist>
          <select
            aria-label="Condition operator"
            value={c.operator}
            onChange={(e) => update(i, { operator: e.target.value as Operator })}
          >
            {operators.map(([o, label]) => (
              <option key={o} value={o}>
                {label}
              </option>
            ))}
          </select>
          <input
            aria-label="Condition value"
            placeholder={['in', 'not_in'].includes(c.operator) ? 'Comma-separated values' : 'Value'}
            value={Array.isArray(c.value) ? c.value.join(', ') : c.value}
            onChange={(e) =>
              update(i, {
                value: ['in', 'not_in'].includes(c.operator)
                  ? e.target.value.split(',').map((s) => s.trim())
                  : e.target.value,
              })
            }
          />
          <Button
            variant="ghost"
            aria-label="Remove condition"
            onClick={() => onChange({ ...value, conditions: value.conditions.filter((_, j) => j !== i) })}
          >
            <Trash2 size={16} />
          </Button>
        </div>
      ))}
      {value.groups?.map((g, i) => (
        <div key={i}>
          <GroupEditor
            value={g}
            depth={depth + 1}
            onChange={(next) =>
              onChange({ ...value, groups: value.groups!.map((x, j) => (j === i ? next : x)) })
            }
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onChange({ ...value, groups: value.groups!.filter((_, j) => j !== i) })}
          >
            Remove group
          </Button>
        </div>
      ))}
      <div className="actions">
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            onChange({
              ...value,
              conditions: [...value.conditions, { field: 'device', operator: 'eq', value: 'mobile' }],
            })
          }
        >
          Add condition
        </Button>
        {depth < 4 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onChange({ ...value, groups: [...(value.groups ?? []), blankGroup()] })}
          >
            Add group
          </Button>
        )}
      </div>
    </fieldset>
  );
}
export function RuleBuilder({ linkId }: { linkId: string }) {
  const query = useData<EditableRule[]>(`/links/${linkId}/rules`);
  const [rules, setRules] = useState<EditableRule[]>([]);
  const [dragged, setDragged] = useState<number>();
  const [simulation, setSimulation] = useState<Simulation>();
  const [dirty, setDirty] = useState(false);
  const save = useAction(
    () => api.put(`/links/${linkId}/rules`, { rules: rules.map((r, i) => ({ ...r, priority: i })) }),
    'Rules saved',
  );
  useEffect(() => {
    if (query.data && !dirty) setRules(query.data.data);
  }, [query.data, dirty]);
  useEffect(() => {
    const before = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener('beforeunload', before);
    return () => window.removeEventListener('beforeunload', before);
  }, [dirty]);
  const change = (next: EditableRule[]) => {
    setRules(next);
    setDirty(true);
  };
  const update = (id: string, patch: Partial<EditableRule>) =>
    change(rules.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const move = (from: number, to: number) => {
    if (to < 0 || to >= rules.length) return;
    const next = [...rules];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    change(next);
  };
  if (query.isPending) return <Loading />;
  if (query.isError) return <ErrorState error={query.error} />;
  const signatures = rules.map((r) => JSON.stringify(r.conditions));
  return (
    <section data-dirty={dirty}>
      <p className="muted">
        Rules run in priority order. The first matching enabled rule wins. Date and time conditions use UTC;
        unknown attributes never match.
      </p>
      {new Set(signatures).size !== signatures.length && (
        <div className="notice">Identical rule conditions detected. Earlier rules take precedence.</div>
      )}
      {rules.map((r, i) => (
        <article
          className="rule-card"
          key={r.id}
          draggable
          onDragStart={() => setDragged(i)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => {
            if (dragged !== undefined) move(dragged, i);
            setDragged(undefined);
          }}
        >
          <div className="actions">
            <GripVertical size={18} />
            <strong>Rule {i + 1}</strong>
            <input
              aria-label="Rule name"
              value={r.name}
              onChange={(e) => update(r.id, { name: e.target.value })}
            />
            <label className="actions">
              <input
                type="checkbox"
                checked={r.enabled}
                onChange={(e) => update(r.id, { enabled: e.target.checked })}
              />
              Enabled
            </label>
            <Button
              variant="ghost"
              aria-label="Move rule up"
              onClick={() => move(i, i - 1)}
              disabled={i === 0}
            >
              <ArrowUp size={16} />
            </Button>
            <Button
              variant="ghost"
              aria-label="Move rule down"
              onClick={() => move(i, i + 1)}
              disabled={i === rules.length - 1}
            >
              <ArrowDown size={16} />
            </Button>
            <Button
              variant="ghost"
              aria-label="Duplicate rule"
              onClick={() =>
                change([
                  ...rules,
                  { ...structuredClone(r), id: crypto.randomUUID(), name: `${r.name} (copy)` },
                ])
              }
            >
              <Copy size={16} />
            </Button>
            <Button
              variant="ghost"
              aria-label="Remove rule"
              onClick={() => change(rules.filter((x) => x.id !== r.id))}
            >
              <Trash2 size={16} />
            </Button>
          </div>
          <div className="field section-gap">
            <label>
              Destination URL
              <input
                type="url"
                value={r.destination}
                onChange={(e) => update(r.id, { destination: e.target.value })}
              />
            </label>
          </div>
          <GroupEditor value={r.conditions} onChange={(conditions) => update(r.id, { conditions })} />
        </article>
      ))}
      <div className="actions">
        <Button
          variant="outline"
          onClick={() =>
            change([
              ...rules,
              {
                id: crypto.randomUUID(),
                name: `Rule ${rules.length + 1}`,
                priority: rules.length,
                enabled: true,
                destination: '',
                conditions: blankGroup(),
              },
            ])
          }
        >
          <Plus size={16} />
          Add rule
        </Button>
        <Button
          disabled={!dirty || save.isPending}
          onClick={async () => {
            try {
              await save.mutateAsync();
              setDirty(false);
            } catch {
              toast.error('Rules were not saved');
            }
          }}
        >
          Save rules
        </Button>
      </div>
      <div className="card section-gap compact-form">
        <h2>Simulate a visitor</h2>
        <p className="muted">
          Leave an attribute empty to treat it as unknown, exactly as a real visitor would be.
        </p>
        <SmartForm
          fields={[
            { name: 'country', label: 'Country (ISO code)' },
            { name: 'region', label: 'Region' },
            {
              name: 'device',
              label: 'Device',
              type: 'select',
              options: [
                { value: '', label: 'Unknown' },
                { value: 'mobile', label: 'Mobile' },
                { value: 'tablet', label: 'Tablet' },
                { value: 'desktop', label: 'Desktop' },
              ],
            },
            { name: 'browser', label: 'Browser' },
            { name: 'os', label: 'Operating system' },
            { name: 'language', label: 'Language' },
            { name: 'date', label: 'Date (YYYY-MM-DD)' },
            { name: 'time', label: 'Time (HH:mm UTC)' },
            {
              name: 'weekday',
              label: 'Day of week',
              type: 'select',
              options: [
                { value: '', label: 'Unknown' },
                ...['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(
                  (day, i) => ({ value: String(i), label: day }),
                ),
              ],
            },
            { name: 'referrer', label: 'Referrer' },
            { name: 'query', label: 'Query parameters (JSON)', type: 'json' },
          ]}
          label="Run simulation"
          onSubmit={async (d) => {
            const result = await api.post<Simulation>(
              `/links/${linkId}/simulate`,
              Object.fromEntries(Object.entries(d).filter(([, v]) => v !== '')),
            );
            setSimulation(result.data);
          }}
        />
        {simulation && (
          <div className="simulation-result" role="status">
            <p>
              <strong>{simulation.rule ? `Matched rule: ${simulation.rule.name}` : 'No rule matched'}</strong>
            </p>
            <p>
              Destination: <code>{simulation.destination}</code>
            </p>
            <p className="muted">{simulation.note}</p>
          </div>
        )}
      </div>
    </section>
  );
}

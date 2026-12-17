import { ChevronRight } from 'lucide-react';
import './management.css';

export function ManagementNavigation({
  label,
  sections,
  current,
  onChange,
}: {
  label: string;
  sections: string[];
  current: string;
  onChange: (section: string) => void;
}) {
  return (
    <nav className="management-navigation" aria-label={label}>
      {sections.map((section) => (
        <button
          type="button"
          key={section}
          aria-pressed={current === section}
          onClick={() => onChange(section)}
        >
          {section === 'keys'
            ? 'API keys'
            : section.charAt(0).toUpperCase() + section.slice(1).replaceAll('-', ' ')}
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      ))}
    </nav>
  );
}

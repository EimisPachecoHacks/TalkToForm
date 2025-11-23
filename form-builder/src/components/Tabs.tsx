import React from 'react';

export type StudioTab = 'content' | 'design' | 'templates' | 'share' | 'results';

interface TabsProps {
  activeTab: StudioTab;
  onChange: (tab: StudioTab) => void;
}

const Tabs: React.FC<TabsProps> = ({ activeTab, onChange }) => {
  const tabs: { id: StudioTab; label: string }[] = [
    { id: 'content', label: 'Content' },
    { id: 'design', label: 'Design' },
    { id: 'share', label: 'Share' },
    { id: 'results', label: 'Results' },
    { id: 'templates', label: 'My Templates' }
  ];

  return (
    <div className="tabs">
      {tabs.map((t) => (
        <button
          key={t.id}
          className={`tab${activeTab === t.id ? ' active' : ''}`}
          onClick={() => onChange(t.id)}
          type="button"
        >
          {t.label}
        </button>
      ))}
    </div>
  );
};

export default Tabs;



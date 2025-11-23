import React from 'react';
import { Question } from '../services/watsonxService';

interface SidebarProps {
  questions: Question[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
  onTypeChange: (id: string, type: Question['type']) => void;
  onEdit: (id: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ questions, selectedId, onSelect, onAdd, onMoveUp, onMoveDown, onTypeChange, onEdit }) => {
  return (
    <aside className="sidebar">
      <ul className="question-list">
        {questions.map((q, idx) => (
          <li key={q.id} className={`question-item${selectedId === q.id ? ' selected' : ''}`}>
            <button className="question-title" type="button" onClick={() => onSelect(q.id)}>
              <span className="q-number">{idx + 1}.</span>
              <span className="q-label">{q.label}</span>
              <select
                className="q-type-select"
                value={q.type}
                onChange={(e) => onTypeChange(q.id, e.target.value as Question['type'])}
              >
                <option value="text">text</option>
                <option value="email">email</option>
                <option value="number">number</option>
                <option value="date">date</option>
                <option value="textarea">textarea</option>
                <option value="select">select</option>
                <option value="radio">radio</option>
                <option value="checkbox">checkbox</option>
              </select>
            </button>
            <div className="question-controls">
              <button type="button" aria-label="Edit with natural language" onClick={() => onEdit(q.id)} className="edit-btn">✏️</button>
              <button type="button" aria-label="Move up" onClick={() => onMoveUp(q.id)} disabled={idx === 0}>↑</button>
              <button type="button" aria-label="Move down" onClick={() => onMoveDown(q.id)} disabled={idx === questions.length - 1}>↓</button>
            </div>
          </li>
        ))}
      </ul>
      <button className="add-question" type="button" onClick={onAdd}>+</button>
    </aside>
  );
};

export default Sidebar;



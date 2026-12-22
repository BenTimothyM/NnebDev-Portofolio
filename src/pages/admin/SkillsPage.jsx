import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { QUERY_KEYS, useSkills } from '../../hooks/usePortfolioData';
import { AdminTableSkeleton } from '../../components/Skeletons';

const TABS = [
  { key: 'language', label: 'programming languages' },
  { key: 'framework', label: 'frameworks' },
  { key: 'tool', label: 'tools' },
];

export function SkillsPage() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useSkills();
  const [activeTab, setActiveTab] = useState('language');
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const visibleSkills = data.filter((s) => s.category === activeTab);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!name.trim()) {
      toast.error('Skill name is required.');
      return;
    }

    setSaving(true);
    try {
      const payload = { name: name.trim(), category: activeTab };
      const query = editingId
        ? supabase.from('skills').update(payload).eq('id', editingId)
        : supabase.from('skills').insert(payload);
      const { error } = await query;
      if (error) throw error;

      setName('');
      setEditingId(null);
      qc.invalidateQueries({ queryKey: QUERY_KEYS.skills });
      toast.success(editingId ? 'Skill updated.' : 'Skill added.');
    } catch (err) {
      toast.error(err.message || 'Failed to save skill.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const { error } = await supabase.from('skills').delete().eq('id', id);
    if (error) {
      toast.error(error.message || 'Failed to delete skill.');
      return;
    }
    qc.invalidateQueries({ queryKey: QUERY_KEYS.skills });
    toast.success('Skill deleted.');
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="type-mono-sm text-muted">cms</p>
        <h1 className="type-h1 text-ink">tech stack & skills</h1>
      </div>

      <div className="flex flex-wrap gap-1 border-b border-hairline pb-3" role="tablist">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            onClick={() => {
              setActiveTab(tab.key);
              setEditingId(null);
              setName('');
            }}
            className={`rounded-xs border px-3 py-1.5 text-[13px] font-medium lowercase transition-colors ${
              activeTab === tab.key
                ? 'border-accent bg-accent text-accent-fg'
                : 'border-hairline bg-surface text-ink hover:bg-surface-raised'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="card flex flex-col gap-3 p-4 sm:flex-row">
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={`Add ${activeTab}...`}
          className="input flex-1"
        />
        <div className="flex gap-2">
          <button type="submit" disabled={saving} className="btn-primary">
            <Plus className="h-3.5 w-3.5" />
            {editingId ? 'update' : 'add skill'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setName('');
              }}
              className="btn-ghost"
            >
              cancel
            </button>
          )}
        </div>
      </form>

      {isLoading ? (
        <AdminTableSkeleton rows={3} />
      ) : visibleSkills.length === 0 ? (
        <div className="card p-6 text-center text-[13px] text-muted">
          No items in this category yet.
        </div>
      ) : (
        <div className="card divide-y divide-hairline">
          {visibleSkills.map((skill) => (
            <div key={skill.id} className="flex items-center justify-between gap-3 p-4">
              <span className="type-mono-sm text-ink">{skill.name}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(skill.id);
                    setName(skill.name);
                  }}
                  className="btn-ghost"
                >
                  edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(skill.id)}
                  className="btn-ghost text-danger"
                  aria-label={`Delete ${skill.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

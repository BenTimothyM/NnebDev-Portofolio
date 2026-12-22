import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { QUERY_KEYS, useExperiences } from '../../hooks/usePortfolioData';
import { AdminTableSkeleton } from '../../components/Skeletons';

const EMPTY = { organization: '', position: '', period: '', description: '', sort_order: 0 };

export function ExperiencePage() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useExperiences();
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.organization.trim() || !form.position.trim() || !form.period.trim()) {
      toast.error('Organization, position, and period are required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        organization: form.organization.trim(),
        position: form.position.trim(),
        period: form.period.trim(),
        description: form.description.trim(),
        sort_order: Number(form.sort_order) || 0,
      };
      const query = editingId
        ? supabase.from('experiences').update(payload).eq('id', editingId)
        : supabase.from('experiences').insert(payload);

      const { error } = await query;
      if (error) throw error;

      setForm(EMPTY);
      setEditingId(null);
      qc.invalidateQueries({ queryKey: QUERY_KEYS.experiences });
      toast.success(editingId ? 'Experience updated.' : 'Experience added.');
    } catch (err) {
      toast.error(err.message || 'Failed to save experience.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const { error } = await supabase.from('experiences').delete().eq('id', id);
    if (error) {
      toast.error(error.message || 'Failed to delete record.');
      return;
    }
    qc.invalidateQueries({ queryKey: QUERY_KEYS.experiences });
    toast.success('Experience deleted.');
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="type-mono-sm text-muted">cms</p>
        <h1 className="type-h1 text-ink">experience</h1>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="type-label text-ink">organization / company</span>
            <input
              type="text"
              required
              value={form.organization}
              onChange={(e) => setForm((f) => ({ ...f, organization: e.target.value }))}
              className="input"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="type-label text-ink">position / role</span>
            <input
              type="text"
              required
              value={form.position}
              onChange={(e) => setForm((f) => ({ ...f, position: e.target.value }))}
              className="input"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="type-label text-ink">period</span>
            <input
              type="text"
              required
              value={form.period}
              onChange={(e) => setForm((f) => ({ ...f, period: e.target.value }))}
              placeholder="2024 – Present"
              className="input font-mono text-[13px]"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="type-label text-ink">sort order</span>
            <input
              type="number"
              value={form.sort_order}
              onChange={(e) => setForm((f) => ({ ...f, sort_order: e.target.value }))}
              className="input font-mono text-[13px]"
            />
          </label>
        </div>

        <label className="block space-y-1.5">
          <span className="type-label text-ink">description</span>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            className="input resize-y"
          />
        </label>

        <div className="flex gap-2">
          <button type="submit" disabled={saving} className="btn-primary">
            <Plus className="h-3.5 w-3.5" />
            {editingId ? 'update experience' : 'add experience'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY);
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
      ) : data.length === 0 ? (
        <div className="card p-6 text-center text-[13px] text-muted">
          No experience records yet.
        </div>
      ) : (
        <div className="card divide-y divide-hairline">
          {data.map((item) => (
            <div key={item.id} className="flex flex-wrap items-start justify-between gap-4 p-4">
              <div className="space-y-1">
                <h3 className="type-h3 text-ink">{item.position}</h3>
                <p className="text-[13px] text-muted">
                  {item.organization} · <span className="type-mono-sm">{item.period}</span>
                </p>
                {item.description && (
                  <p className="text-[13px] text-ink">{item.description}</p>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(item.id);
                    setForm({
                      organization: item.organization,
                      position: item.position,
                      period: item.period,
                      description: item.description || '',
                      sort_order: item.sort_order || 0,
                    });
                  }}
                  className="btn-ghost"
                >
                  edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="btn-ghost text-danger"
                  aria-label={`Delete ${item.position}`}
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

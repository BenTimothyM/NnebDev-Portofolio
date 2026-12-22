import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { QUERY_KEYS, useCategories, useProjects } from '../../hooks/usePortfolioData';
import { isValidHttpUrl, parseLanguagesInput } from '../../lib/utils';
import { AdminTableSkeleton } from '../../components/Skeletons';

const EMPTY_PROJECT = {
  title: '',
  description: '',
  category_id: '',
  languages: '',
  github_url: '',
  demo_url: '',
  show_demo: false,
};

export function ProjectsPage() {
  const qc = useQueryClient();
  const categoriesQuery = useCategories();
  const projectsQuery = useProjects();

  const [newCategory, setNewCategory] = useState('');
  const [addingCat, setAddingCat] = useState(false);

  const [form, setForm] = useState(EMPTY_PROJECT);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleAddCategory = async (event) => {
    event.preventDefault();
    const trimmed = newCategory.trim();
    if (!trimmed) return;

    setAddingCat(true);
    try {
      const { error } = await supabase.from('project_categories').insert({ name: trimmed });
      if (error) throw error;
      setNewCategory('');
      qc.invalidateQueries({ queryKey: QUERY_KEYS.categories });
      toast.success('Category added.');
    } catch (err) {
      toast.error(err.message || 'Failed to add category.');
    } finally {
      setAddingCat(false);
    }
  };

  const handleDeleteCategory = async (cat) => {
    const { error } = await supabase.from('project_categories').delete().eq('id', cat.id);
    if (error) {
      toast.error(error.message || 'Failed to delete category.');
      return;
    }
    qc.invalidateQueries({ queryKey: QUERY_KEYS.categories });
    qc.invalidateQueries({ queryKey: QUERY_KEYS.projects });
    toast.success(`Deleted "${cat.name}". Assigned projects are now Uncategorized.`);
  };

  const handleSaveProject = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) {
      toast.error('Project title is required.');
      return;
    }
    if (form.github_url.trim() && !isValidHttpUrl(form.github_url)) {
      toast.error('GitHub URL must start with http:// or https://.');
      return;
    }
    if (form.demo_url.trim() && !isValidHttpUrl(form.demo_url)) {
      toast.error('Demo URL must start with http:// or https://.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        category_id: form.category_id || null,
        languages: parseLanguagesInput(form.languages),
        github_url: form.github_url.trim() || null,
        demo_url: form.demo_url.trim() || null,
        show_demo: Boolean(form.show_demo),
        updated_at: new Date().toISOString(),
      };
      const query = editingId
        ? supabase.from('projects').update(payload).eq('id', editingId)
        : supabase.from('projects').insert(payload);

      const { error } = await query;
      if (error) throw error;

      setForm(EMPTY_PROJECT);
      setEditingId(null);
      qc.invalidateQueries({ queryKey: QUERY_KEYS.projects });
      toast.success(editingId ? 'Project updated.' : 'Project added.');
    } catch (err) {
      toast.error(err.message || 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleDemo = async (project) => {
    const { error } = await supabase
      .from('projects')
      .update({ show_demo: !project.show_demo, updated_at: new Date().toISOString() })
      .eq('id', project.id);
    if (error) {
      toast.error(error.message || 'Failed to toggle demo visibility.');
      return;
    }
    qc.invalidateQueries({ queryKey: QUERY_KEYS.projects });
    toast.success(`Demo preview ${!project.show_demo ? 'enabled' : 'hidden'}.`);
  };

  const handleDeleteProject = async (id) => {
    const { error } = await supabase.from('projects').delete().eq('id', id);
    if (error) {
      toast.error(error.message || 'Failed to delete project.');
      return;
    }
    qc.invalidateQueries({ queryKey: QUERY_KEYS.projects });
    toast.success('Project deleted.');
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="type-mono-sm text-muted">cms</p>
        <h1 className="type-h1 text-ink">projects & categories</h1>
      </div>

      {/* Category Manager */}
      <section className="card space-y-4 p-5">
        <div className="space-y-1">
          <h2 className="type-h2 text-ink">categories</h2>
          <p className="text-[12px] text-muted">
            Deleting a category keeps its projects and marks them as Uncategorized.
          </p>
        </div>

        <form onSubmit={handleAddCategory} className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="New category name (e.g., Security)"
            maxLength={60}
            className="input flex-1"
          />
          <button type="submit" disabled={addingCat} className="btn-outline">
            <Plus className="h-3.5 w-3.5" />
            add category
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {(categoriesQuery.data || []).length === 0 ? (
            <span className="text-[12px] text-muted">No categories yet.</span>
          ) : (
            categoriesQuery.data.map((cat) => (
              <span
                key={cat.id}
                className="inline-flex items-center gap-1.5 rounded-none border border-hairline bg-surface-raised px-2.5 py-1 text-[12px] font-medium text-ink"
              >
                {cat.name}
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(cat)}
                  aria-label={`Delete category ${cat.name}`}
                  className="text-muted hover:text-danger"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))
          )}
        </div>
      </section>

      {/* Project Form */}
      <form onSubmit={handleSaveProject} className="card space-y-4 p-5">
        <h2 className="type-h2 text-ink">{editingId ? 'edit project' : 'add project'}</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="type-label text-ink">title</span>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="input"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="type-label text-ink">category</span>
            <select
              value={form.category_id}
              onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
              className="input"
            >
              <option value="">Uncategorized</option>
              {(categoriesQuery.data || []).map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="type-label text-ink">github url</span>
            <input
              type="url"
              value={form.github_url}
              onChange={(e) => setForm((f) => ({ ...f, github_url: e.target.value }))}
              placeholder="https://github.com/..."
              className="input font-mono text-[13px]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="type-label text-ink">demo preview url</span>
            <input
              type="url"
              value={form.demo_url}
              onChange={(e) => setForm((f) => ({ ...f, demo_url: e.target.value }))}
              placeholder="https://..."
              className="input font-mono text-[13px]"
            />
          </label>
        </div>

        <label className="block space-y-1.5">
          <span className="type-label text-ink">Programming Languages</span>
          <input
            type="text"
            value={form.languages}
            onChange={(e) => setForm((f) => ({ ...f, languages: e.target.value }))}
            placeholder="e.g., JavaScript, Python, Go (pisahkan dengan koma)"
            className="input font-mono text-[13px]"
          />
          {parseLanguagesInput(form.languages).length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {parseLanguagesInput(form.languages).map((lang) => (
                <span
                  key={lang}
                  className="type-mono-sm rounded-none border border-hairline bg-surface-raised px-2 py-0.5 text-ink"
                >
                  {lang}
                </span>
              ))}
            </div>
          )}
        </label>

        <label className="block space-y-1.5">
          <span className="type-label text-ink">description</span>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            className="input resize-y"
          />
        </label>

        <label className="flex items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={form.show_demo}
            onClick={() => setForm((f) => ({ ...f, show_demo: !f.show_demo }))}
            className={`relative h-6 w-11 rounded-xs border transition-colors ${
              form.show_demo ? 'border-success bg-success' : 'border-hairline bg-surface-raised'
            }`}
          >
            <span
              className={`block h-4 w-4 rounded-xs bg-surface transition-transform ${
                form.show_demo ? 'translate-x-5' : 'translate-x-1'
              }`}
            />
          </button>
          <span className="text-[13px] font-medium text-ink">
            Show live demo preview button on portfolio
          </span>
        </label>

        <div className="flex gap-2">
          <button type="submit" disabled={saving} className="btn-primary">
            <Plus className="h-3.5 w-3.5" />
            {editingId ? 'update project' : 'add project'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_PROJECT);
              }}
              className="btn-ghost"
            >
              cancel
            </button>
          )}
        </div>
      </form>

      {/* Projects List */}
      {projectsQuery.isLoading ? (
        <AdminTableSkeleton rows={4} />
      ) : (projectsQuery.data || []).length === 0 ? (
        <div className="card p-6 text-center text-[13px] text-muted">No projects yet.</div>
      ) : (
        <div className="card divide-y divide-hairline">
          {projectsQuery.data.map((project) => (
            <div key={project.id} className="flex flex-wrap items-start justify-between gap-4 p-4">
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="type-h3 text-ink">{project.title}</h3>
                  <span className="type-badge rounded-none border border-hairline bg-surface-raised px-1.5 py-0.5 text-muted">
                    {project.project_categories?.name || 'Uncategorized'}
                  </span>
                  <span
                    className={`type-badge rounded-none border px-1.5 py-0.5 ${
                      project.show_demo
                        ? 'border-success text-success'
                        : 'border-hairline text-muted'
                    }`}
                  >
                    {project.show_demo ? 'DEMO ON' : 'DEMO OFF'}
                  </span>
                </div>
                {project.description && (
                  <p className="text-[13px] text-ink">{project.description}</p>
                )}
                {Array.isArray(project.languages) && project.languages.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {project.languages.map((lang) => (
                      <span
                        key={lang}
                        className="type-mono-sm rounded-none border border-hairline bg-surface-raised px-2 py-0.5 text-ink"
                      >
                        {lang}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleDemo(project)}
                  className="btn-ghost text-[12px]"
                >
                  {project.show_demo ? 'hide demo' : 'show demo'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(project.id);
                    setForm({
                      title: project.title,
                      description: project.description || '',
                      category_id: project.category_id || '',
                      languages: Array.isArray(project.languages) ? project.languages.join(', ') : '',
                      github_url: project.github_url || '',
                      demo_url: project.demo_url || '',
                      show_demo: Boolean(project.show_demo),
                    });
                  }}
                  className="btn-ghost"
                >
                  edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteProject(project.id)}
                  className="btn-ghost text-danger"
                  aria-label={`Delete ${project.title}`}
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

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Eye, Plus, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { QUERY_KEYS, useCertificates } from '../../hooks/usePortfolioData';
import { removePortfolioFile, uploadImageAsset } from '../../lib/upload';
import { SafeImage } from '../../components/SafeImage';
import { CertificateLightbox } from '../../components/CertificateLightbox';
import { AdminTableSkeleton } from '../../components/Skeletons';

const EMPTY = { title: '', type: 'certificate', year: String(new Date().getFullYear()), image_url: '' };

export function CertificatesPage() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useCertificates();

  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [originalImageUrl, setOriginalImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewCert, setPreviewCert] = useState(null);

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploading(true);
    try {
      const publicUrl = await uploadImageAsset(file, 'certificates');
      setForm((f) => ({ ...f, image_url: publicUrl }));
      toast.success('Proof image compressed and uploaded.');
    } catch (err) {
      toast.error(err.message || 'Failed to upload image.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.title.trim() || !form.year.trim()) {
      toast.error('Title and year are required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        type: form.type,
        year: form.year.trim(),
        image_url: form.image_url || null,
      };
      const query = editingId
        ? supabase.from('certificates').update(payload).eq('id', editingId)
        : supabase.from('certificates').insert(payload);

      const { error } = await query;
      if (error) throw error;

      if (editingId && originalImageUrl && originalImageUrl !== form.image_url) {
        await removePortfolioFile(originalImageUrl);
      }

      setForm(EMPTY);
      setEditingId(null);
      setOriginalImageUrl('');
      qc.invalidateQueries({ queryKey: QUERY_KEYS.certificates });
      toast.success(editingId ? 'Record updated.' : 'Record added.');
    } catch (err) {
      toast.error(err.message || 'Failed to save certificate.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cert) => {
    const { error } = await supabase.from('certificates').delete().eq('id', cert.id);
    if (error) {
      toast.error(error.message || 'Failed to delete certificate.');
      return;
    }
    if (cert.image_url) {
      await removePortfolioFile(cert.image_url);
    }
    qc.invalidateQueries({ queryKey: QUERY_KEYS.certificates });
    toast.success('Certificate deleted.');
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="type-mono-sm text-muted">cms</p>
        <h1 className="type-h1 text-ink">certificates & achievements</h1>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block space-y-1.5 sm:col-span-2">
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
            <span className="type-label text-ink">year</span>
            <input
              type="text"
              required
              value={form.year}
              onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
              placeholder="2026"
              className="input font-mono text-[13px]"
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
          <label className="block space-y-1.5">
            <span className="type-label text-ink">type</span>
            <select
              value={form.type}
              onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
              className="input"
            >
              <option value="certificate">Certificate</option>
              <option value="achievement">Achievement</option>
            </select>
          </label>

          <div className="flex items-center gap-3">
            <label className="btn-outline cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? 'compressing...' : 'upload proof image'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={uploading}
                onChange={handleImageUpload}
              />
            </label>
            {form.image_url && (
              <span className="type-mono-sm text-success">image ready</span>
            )}
          </div>
        </div>

        {form.image_url && (
          <div className="w-48 border border-hairline bg-surface-raised p-1">
            <SafeImage
              src={form.image_url}
              alt="Proof preview"
              className="aspect-[4/3] w-full rounded-none object-cover"
            />
          </div>
        )}

        <div className="flex gap-2">
          <button type="submit" disabled={saving || uploading} className="btn-primary">
            <Plus className="h-3.5 w-3.5" />
            {editingId ? 'update record' : 'add record'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setOriginalImageUrl('');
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
          No certificates or achievements added yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((cert) => (
            <article key={cert.id} className="card flex flex-col overflow-hidden">
              <SafeImage
                src={cert.image_url}
                alt={cert.title}
                fallbackLabel="no image"
                className="aspect-[4/3] w-full rounded-none border-b border-hairline object-cover"
              />
              <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="type-badge rounded-none border border-hairline bg-surface-raised px-1.5 py-0.5 text-ink">
                      {cert.type === 'achievement' ? 'ACHIEVEMENT' : 'CERT'}
                    </span>
                    <span className="type-mono-sm text-muted">{cert.year}</span>
                  </div>
                  <h3 className="type-h3 text-ink">{cert.title}</h3>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewCert(cert)}
                    className="btn-ghost flex-1"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    preview
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(cert.id);
                      setOriginalImageUrl(cert.image_url || '');
                      setForm({
                        title: cert.title,
                        type: cert.type,
                        year: cert.year,
                        image_url: cert.image_url || '',
                      });
                    }}
                    className="btn-ghost"
                  >
                    edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(cert)}
                    className="btn-ghost text-danger"
                    aria-label={`Delete ${cert.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <CertificateLightbox certificate={previewCert} onClose={() => setPreviewCert(null)} />
    </div>
  );
}

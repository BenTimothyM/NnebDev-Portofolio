import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { FileText, Link as LinkIcon, Plus, Save, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { QUERY_KEYS, useProfile, useSocialLinks } from '../../hooks/usePortfolioData';
import { ICON_NAMES, getSocialIcon } from '../../lib/iconMap';
import { removePortfolioFile, uploadImageAsset, uploadPdfAsset } from '../../lib/upload';
import { isValidHttpUrl, sanitizeHref } from '../../lib/utils';
import { SafeImage } from '../../components/SafeImage';
import { AdminTableSkeleton } from '../../components/Skeletons';

const EMPTY_SOCIAL = { platform: '', url: '', icon_name: 'Github', sort_order: 0 };

export function ProfilePage() {
  const qc = useQueryClient();
  const profileQuery = useProfile();
  const socialQuery = useSocialLinks();

  const [form, setForm] = useState({
    name: '',
    headline: '',
    role: '',
    bio: '',
    avatar_url: '',
    cta_label: 'get in touch',
    cta_url: '#contact',
    cv_source: 'upload',
    cv_url: '',
    cv_external_url: '',
  });
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCv, setUploadingCv] = useState(false);

  const [socialForm, setSocialForm] = useState(EMPTY_SOCIAL);
  const [editingSocialId, setEditingSocialId] = useState(null);
  const [savingSocial, setSavingSocial] = useState(false);

  useEffect(() => {
    if (profileQuery.data) {
      const p = profileQuery.data;
      setForm({
        name: p.name || '',
        headline: p.headline || '',
        role: p.role || '',
        bio: p.bio || '',
        avatar_url: p.avatar_url || '',
        cta_label: p.cta_label || 'get in touch',
        cta_url: p.cta_url || '#contact',
        cv_source: p.cv_source === 'link' ? 'link' : 'upload',
        cv_url: p.cv_url || '',
        cv_external_url: p.cv_external_url || '',
      });
    }
  }, [profileQuery.data]);

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      toast.error('Name is required.');
      return;
    }
    if (form.cta_url && !sanitizeHref(form.cta_url, { allowHash: true })) {
      toast.error('CTA link must be a valid http(s) URL or #anchor.');
      return;
    }
    if (form.cv_source === 'link' && form.cv_external_url && !isValidHttpUrl(form.cv_external_url)) {
      toast.error('External CV link must start with http:// or https://.');
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.from('profile').upsert({
        id: 1,
        name: form.name.trim(),
        headline: form.headline.trim(),
        role: form.role.trim(),
        bio: form.bio.trim(),
        avatar_url: form.avatar_url || null,
        cta_label: form.cta_label.trim() || 'get in touch',
        cta_url: form.cta_url.trim() || '#contact',
        cv_source: form.cv_source,
        cv_url: form.cv_url || null,
        cv_external_url: form.cv_external_url.trim() || null,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      qc.invalidateQueries({ queryKey: QUERY_KEYS.profile });
      toast.success('Profile saved.');
    } catch (err) {
      toast.error(err.message || 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadingAvatar(true);
    const oldUrl = form.avatar_url;
    try {
      const publicUrl = await uploadImageAsset(file, 'avatars');
      const { error } = await supabase
        .from('profile')
        .upsert({ id: 1, avatar_url: publicUrl, updated_at: new Date().toISOString() });
      if (error) throw error;

      setForm((f) => ({ ...f, avatar_url: publicUrl }));
      if (oldUrl && oldUrl !== publicUrl) {
        await removePortfolioFile(oldUrl);
      }
      qc.invalidateQueries({ queryKey: QUERY_KEYS.profile });
      toast.success('Avatar uploaded and compressed.');
    } catch (err) {
      toast.error(err.message || 'Failed to upload avatar.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleCvUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadingCv(true);
    const oldUrl = form.cv_url;
    try {
      const publicUrl = await uploadPdfAsset(file);
      const { error } = await supabase.from('profile').upsert({
        id: 1,
        cv_url: publicUrl,
        cv_source: 'upload',
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;

      setForm((f) => ({ ...f, cv_url: publicUrl, cv_source: 'upload' }));
      if (oldUrl && oldUrl !== publicUrl) {
        await removePortfolioFile(oldUrl);
      }
      qc.invalidateQueries({ queryKey: QUERY_KEYS.profile });
      toast.success('CV PDF uploaded.');
    } catch (err) {
      toast.error(err.message || 'Failed to upload CV PDF.');
    } finally {
      setUploadingCv(false);
    }
  };

  const handleSaveSocial = async (event) => {
    event.preventDefault();
    if (!socialForm.platform.trim()) {
      toast.error('Platform name is required.');
      return;
    }
    if (!isValidHttpUrl(socialForm.url)) {
      toast.error('Social URL must start with http:// or https://.');
      return;
    }

    setSavingSocial(true);
    try {
      const payload = {
        platform: socialForm.platform.trim(),
        url: socialForm.url.trim(),
        icon_name: socialForm.icon_name || 'Link2',
        sort_order: Number(socialForm.sort_order) || 0,
      };
      const query = editingSocialId
        ? supabase.from('social_links').update(payload).eq('id', editingSocialId)
        : supabase.from('social_links').insert(payload);

      const { error } = await query;
      if (error) throw error;

      setSocialForm(EMPTY_SOCIAL);
      setEditingSocialId(null);
      qc.invalidateQueries({ queryKey: QUERY_KEYS.socialLinks });
      toast.success(editingSocialId ? 'Social link updated.' : 'Social link added.');
    } catch (err) {
      toast.error(err.message || 'Failed to save social link.');
    } finally {
      setSavingSocial(false);
    }
  };

  const handleDeleteSocial = async (id) => {
    const { error } = await supabase.from('social_links').delete().eq('id', id);
    if (error) {
      toast.error(error.message || 'Failed to delete social link.');
      return;
    }
    qc.invalidateQueries({ queryKey: QUERY_KEYS.socialLinks });
    toast.success('Social link deleted.');
  };

  if (profileQuery.isLoading) {
    return <AdminTableSkeleton rows={5} />;
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="type-mono-sm text-muted">cms</p>
        <h1 className="type-h1 text-ink">hero & profile</h1>
      </div>

      {/* Main Profile Form */}
      <form onSubmit={handleSaveProfile} className="card space-y-5 p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="w-28 shrink-0 space-y-2">
            <div className="border border-hairline bg-surface-raised p-1">
              <SafeImage
                src={form.avatar_url}
                alt="Avatar preview"
                fallbackLabel="avatar"
                className="aspect-square w-full rounded-none object-cover"
              />
            </div>
            <label className="btn-ghost w-full cursor-pointer text-[12px]">
              <Upload className="h-3.5 w-3.5" />
              {uploadingAvatar ? 'uploading...' : 'avatar'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={uploadingAvatar}
                onChange={handleAvatarUpload}
              />
            </label>
          </div>

          <div className="grid flex-1 gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="type-label text-ink">name</span>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="input"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="type-label text-ink">role</span>
              <input
                type="text"
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                placeholder="full-stack developer"
                className="input"
              />
            </label>

            <label className="block space-y-1.5 sm:col-span-2">
              <span className="type-label text-ink">headline</span>
              <input
                type="text"
                value={form.headline}
                onChange={(e) => setForm((f) => ({ ...f, headline: e.target.value }))}
                className="input"
              />
            </label>
          </div>
        </div>

        <label className="block space-y-1.5">
          <span className="type-label text-ink">bio</span>
          <textarea
            rows={4}
            value={form.bio}
            onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
            className="input resize-y"
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="type-label text-ink">cta button label</span>
            <input
              type="text"
              value={form.cta_label}
              onChange={(e) => setForm((f) => ({ ...f, cta_label: e.target.value }))}
              className="input"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="type-label text-ink">cta button link</span>
            <input
              type="text"
              value={form.cta_url}
              onChange={(e) => setForm((f) => ({ ...f, cta_url: e.target.value }))}
              placeholder="#contact or https://..."
              className="input font-mono text-[13px]"
            />
          </label>
        </div>

        {/* Dual-mode CV source */}
        <div className="space-y-3 border-t border-hairline pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="type-label text-ink">download cv source</span>
            <div className="flex gap-1 rounded-xs border border-hairline bg-bg p-1">
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, cv_source: 'upload' }))}
                className={`inline-flex items-center gap-1.5 rounded-xs px-2.5 py-1 text-[12px] font-medium ${
                  form.cv_source === 'upload'
                    ? 'bg-accent text-accent-fg'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                pdf upload
              </button>
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, cv_source: 'link' }))}
                className={`inline-flex items-center gap-1.5 rounded-xs px-2.5 py-1 text-[12px] font-medium ${
                  form.cv_source === 'link'
                    ? 'bg-accent text-accent-fg'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <LinkIcon className="h-3.5 w-3.5" />
                external link
              </button>
            </div>
          </div>

          {form.cv_source === 'upload' ? (
            <div className="flex flex-wrap items-center gap-3 rounded-xs border border-hairline bg-surface-raised p-3">
              <label className="btn-outline cursor-pointer">
                <Upload className="h-3.5 w-3.5" />
                {uploadingCv ? 'uploading...' : 'upload pdf (max 5mb)'}
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  disabled={uploadingCv}
                  onChange={handleCvUpload}
                />
              </label>
              {form.cv_url ? (
                <a
                  href={form.cv_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="type-mono-sm text-ink underline underline-offset-4"
                >
                  view uploaded pdf
                </a>
              ) : (
                <span className="text-[12px] text-muted">No PDF uploaded yet.</span>
              )}
            </div>
          ) : (
            <label className="block space-y-1.5">
              <span className="text-[12px] text-muted">External CV URL (http/https)</span>
              <input
                type="url"
                value={form.cv_external_url}
                onChange={(e) => setForm((f) => ({ ...f, cv_external_url: e.target.value }))}
                placeholder="https://bentimothy.cv"
                className="input font-mono text-[13px]"
              />
            </label>
          )}
        </div>

        <button type="submit" disabled={saving} className="btn-primary">
          <Save className="h-3.5 w-3.5" />
          {saving ? 'saving...' : 'save profile'}
        </button>
      </form>

      {/* Social Links Manager */}
      <section className="space-y-4">
        <h2 className="type-h2 text-ink">social links</h2>

        <form onSubmit={handleSaveSocial} className="card space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block space-y-1.5">
              <span className="type-label text-ink">platform</span>
              <input
                type="text"
                required
                value={socialForm.platform}
                onChange={(e) => setSocialForm((s) => ({ ...s, platform: e.target.value }))}
                placeholder="GitHub"
                className="input"
              />
            </label>
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="type-label text-ink">url</span>
              <input
                type="url"
                required
                value={socialForm.url}
                onChange={(e) => setSocialForm((s) => ({ ...s, url: e.target.value }))}
                placeholder="https://github.com/BenTimothyM"
                className="input font-mono text-[13px]"
              />
            </label>
          </div>

          <div className="space-y-2">
            <span className="type-label text-ink">icon ({socialForm.icon_name})</span>
            <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
              {ICON_NAMES.map((name) => {
                const Icon = getSocialIcon(name);
                const selected = socialForm.icon_name === name;
                return (
                  <button
                    key={name}
                    type="button"
                    title={name}
                    onClick={() => setSocialForm((s) => ({ ...s, icon_name: name }))}
                    className={`flex h-9 items-center justify-center rounded-xs border transition-colors ${
                      selected
                        ? 'border-accent bg-accent text-accent-fg'
                        : 'border-hairline bg-surface text-ink hover:bg-surface-raised'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" disabled={savingSocial} className="btn-primary">
              <Plus className="h-3.5 w-3.5" />
              {editingSocialId ? 'update link' : 'add social link'}
            </button>
            {editingSocialId && (
              <button
                type="button"
                onClick={() => {
                  setEditingSocialId(null);
                  setSocialForm(EMPTY_SOCIAL);
                }}
                className="btn-ghost"
              >
                cancel
              </button>
            )}
          </div>
        </form>

        <div className="card divide-y divide-hairline">
          {(socialQuery.data || []).length === 0 ? (
            <p className="p-5 text-[13px] text-muted">No social links added yet.</p>
          ) : (
            socialQuery.data.map((link) => {
              const Icon = getSocialIcon(link.icon_name);
              return (
                <div key={link.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-hairline bg-surface-raised">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[14px] font-bold text-ink">{link.platform}</p>
                      <p className="type-mono-sm truncate text-muted">{link.url}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSocialId(link.id);
                        setSocialForm({
                          platform: link.platform,
                          url: link.url,
                          icon_name: link.icon_name,
                          sort_order: link.sort_order || 0,
                        });
                      }}
                      className="btn-ghost"
                    >
                      edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSocial(link.id)}
                      className="btn-ghost text-danger"
                      aria-label={`Delete ${link.platform}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}

import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';

export const QUERY_KEYS = {
  profile: ['profile'],
  socialLinks: ['social_links'],
  educations: ['educations'],
  experiences: ['experiences'],
  skills: ['skills'],
  categories: ['project_categories'],
  projects: ['projects'],
  certificates: ['certificates'],
  contactSettings: ['contact_settings'],
  messages: ['messages'],
  pageViews: ['page_views'],
};

async function fetchTable(table, { orderBy, ascending = true, single = false } = {}) {
  if (!supabase) return single ? null : [];
  let query = supabase.from(table).select('*');
  if (orderBy) query = query.order(orderBy, { ascending });
  if (single) query = query.eq('id', 1).maybeSingle();
  const { data, error } = await query;
  if (error) throw error;
  return data ?? (single ? null : []);
}

export function useProfile() {
  return useQuery({
    queryKey: QUERY_KEYS.profile,
    queryFn: () => fetchTable('profile', { single: true }),
    staleTime: 60_000,
  });
}

export function useSocialLinks() {
  return useQuery({
    queryKey: QUERY_KEYS.socialLinks,
    queryFn: () => fetchTable('social_links', { orderBy: 'sort_order', ascending: true }),
    staleTime: 60_000,
  });
}

export function useEducations() {
  return useQuery({
    queryKey: QUERY_KEYS.educations,
    queryFn: () => fetchTable('educations', { orderBy: 'sort_order', ascending: true }),
    staleTime: 60_000,
  });
}

export function useExperiences() {
  return useQuery({
    queryKey: QUERY_KEYS.experiences,
    queryFn: () => fetchTable('experiences', { orderBy: 'sort_order', ascending: true }),
    staleTime: 60_000,
  });
}

export function useSkills() {
  return useQuery({
    queryKey: QUERY_KEYS.skills,
    queryFn: () => fetchTable('skills', { orderBy: 'sort_order', ascending: true }),
    staleTime: 60_000,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: QUERY_KEYS.categories,
    queryFn: () => fetchTable('project_categories', { orderBy: 'name', ascending: true }),
    staleTime: 60_000,
  });
}

export function useProjects() {
  return useQuery({
    queryKey: QUERY_KEYS.projects,
    queryFn: async () => {
      if (!supabase) return [];
      const { data, error } = await supabase
        .from('projects')
        .select('*, project_categories(id, name)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60_000,
  });
}

export function useCertificates() {
  return useQuery({
    queryKey: QUERY_KEYS.certificates,
    queryFn: () => fetchTable('certificates', { orderBy: 'year', ascending: false }),
    staleTime: 60_000,
  });
}

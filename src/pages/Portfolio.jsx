import { useEffect, useMemo, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Download,
  ExternalLink,
  Eye,
  Github,
  Menu,
  Search,
  Send,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  getDeviceType,
  getVisitorSession,
  isValidEmail,
  isValidHttpUrl,
  sanitizeHref,
} from '../lib/utils';
import { getSocialIcon } from '../lib/iconMap';
import {
  useCategories,
  useCertificates,
  useEducations,
  useExperiences,
  useProfile,
  useProjects,
  useSkills,
  useSocialLinks,
} from '../hooks/usePortfolioData';
import { ThemeToggle } from '../components/ThemeToggle';
import { FooterCredit } from '../components/FooterCredit';
import { RevealHeading } from '../components/RevealHeading';
import { SafeImage } from '../components/SafeImage';
import { CertificateLightbox } from '../components/CertificateLightbox';
import {
  CertificatesSkeleton,
  HeroSkeleton,
  ProjectsSkeleton,
  SkillsSkeleton,
  TimelineSkeleton,
} from '../components/Skeletons';

gsap.registerPlugin(ScrollTrigger);

const NAV_LINKS = [
  { href: '#experience', label: 'experience' },
  { href: '#skills', label: 'skills' },
  { href: '#projects', label: 'projects' },
  { href: '#certificates', label: 'certificates' },
  { href: '#contact', label: 'contact' },
];

const SKILL_GROUPS = [
  { key: 'language', label: 'programming languages' },
  { key: 'framework', label: 'frameworks' },
  { key: 'tool', label: 'tools' },
];

const INITIAL_PROJECTS_COUNT = 4;

function EmptyState({ message }) {
  return (
    <div className="card px-5 py-8 text-center text-[13px] text-muted">
      {message}
    </div>
  );
}

export function Portfolio() {
  const lenisRef = useRef(null);
  const loggedViewRef = useRef(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllProjects, setShowAllProjects] = useState(false);
  const [lightboxCert, setLightboxCert] = useState(null);

  // Contact form state
  const [form, setForm] = useState({ name: '', email: '', message: '', website: '' });
  const [submitting, setSubmitting] = useState(false);

  const profileQuery = useProfile();
  const socialQuery = useSocialLinks();
  const educationsQuery = useEducations();
  const experiencesQuery = useExperiences();
  const skillsQuery = useSkills();
  const categoriesQuery = useCategories();
  const projectsQuery = useProjects();
  const certificatesQuery = useCertificates();

  // Lenis smooth scroll strictly on '/', synced with GSAP ScrollTrigger
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
      lenisRef.current = null;
      ScrollTrigger.getAll().forEach((st) => st.kill());
    };
  }, []);

  // Silent anonymous page_views logger (public '/' only)
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || loggedViewRef.current) return;
    loggedViewRef.current = true;

    const payload = {
      path: '/',
      visitor_session: getVisitorSession(),
      referrer: (document.referrer || '').slice(0, 500),
      device_type: getDeviceType(navigator.userAgent, window.innerWidth),
    };

    supabase.from('page_views').insert(payload).then(() => {});
  }, []);

  const profile = profileQuery.data;
  const cvHref = useMemo(() => {
    if (!profile) return null;
    const raw = profile.cv_source === 'link' ? profile.cv_external_url : profile.cv_url;
    return sanitizeHref(raw);
  }, [profile]);

  const ctaHref = sanitizeHref(profile?.cta_url || '#contact', { allowHash: true });

  const groupedSkills = useMemo(() => {
    const items = skillsQuery.data || [];
    return SKILL_GROUPS.map((group) => ({
      ...group,
      items: items.filter((s) => s.category === group.key),
    }));
  }, [skillsQuery.data]);

  const filteredProjects = useMemo(() => {
    const items = projectsQuery.data || [];
    const q = searchQuery.trim().toLowerCase();
    return items.filter((project) => {
      const matchesCategory =
        activeCategory === 'all' || project.category_id === activeCategory;
      if (!matchesCategory) return false;
      if (!q) return true;
      const categoryName = project.project_categories?.name || 'uncategorized';
      const languagesText = Array.isArray(project.languages)
        ? project.languages.join(' ').toLowerCase()
        : '';
      return (
        project.title.toLowerCase().includes(q) ||
        (project.description || '').toLowerCase().includes(q) ||
        categoryName.toLowerCase().includes(q) ||
        languagesText.includes(q)
      );
    });
  }, [projectsQuery.data, activeCategory, searchQuery]);

  const visibleProjects = showAllProjects
    ? filteredProjects
    : filteredProjects.slice(0, INITIAL_PROJECTS_COUNT);
  const hasMoreProjects = filteredProjects.length > INITIAL_PROJECTS_COUNT;

  const handleAnchorClick = (event, href) => {
    if (!href?.startsWith('#')) return;
    const target = document.querySelector(href);
    if (!target) return;
    event.preventDefault();
    setMobileMenuOpen(false);
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { offset: -72 });
    } else {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleContactSubmit = async (event) => {
    event.preventDefault();
    const name = form.name.trim();
    const email = form.email.trim();
    const message = form.message.trim();

    if (name.length < 2) {
      toast.error('Please enter your name (at least 2 characters).');
      return;
    }
    if (!isValidEmail(email)) {
      toast.error('Please enter a valid email address.');
      return;
    }
    if (message.length < 10) {
      toast.error('Message must be at least 10 characters long.');
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      toast.error('Contact form is unavailable until Supabase is configured.');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke('submit-contact', {
        body: { name, email, message, website: form.website },
      });

      if (error || data?.error) {
        throw new Error(data?.error || error?.message || 'Failed to send message.');
      }

      setForm({ name: '', email: '', message: '', website: '' });
      toast.success('Message sent! Thank you for reaching out.');
    } catch (err) {
      toast.error(err.message || 'Could not send your message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg text-ink">
      {/* Top Navbar */}
      <header className="header-glass sticky top-0 z-40 border-b border-hairline">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <a
            href="#top"
            onClick={(e) => handleAnchorClick(e, '#top')}
            className="font-mono text-[18px] font-bold tracking-tight text-ink"
          >
            nneb.dev
          </a>

          <nav className="hidden items-center gap-6 md:flex" aria-label="Primary">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => handleAnchorClick(e, link.href)}
                className="text-[14px] font-medium text-muted transition-colors hover:text-ink"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xs border border-hairline bg-surface text-ink md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="border-t border-hairline px-6 py-3 md:hidden" aria-label="Mobile">
            <div className="flex flex-col gap-2">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleAnchorClick(e, link.href)}
                  className="py-1.5 text-[14px] font-medium text-ink"
                >
                  {link.label}
                </a>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main id="top" className="mx-auto max-w-5xl space-y-20 px-6 py-14">
        {!isSupabaseConfigured && (
          <div className="rounded-xs border border-warning bg-surface px-4 py-3 text-[13px] text-ink">
            <strong className="font-bold">Setup required:</strong> Add{' '}
            <code className="type-mono-sm">VITE_SUPABASE_URL</code> and{' '}
            <code className="type-mono-sm">VITE_SUPABASE_ANON_KEY</code> to{' '}
            <code className="type-mono-sm">.env</code> and run{' '}
            <code className="type-mono-sm">supabase/migrations/001_init.sql</code> to load live
            portfolio content.
          </div>
        )}

        {/* Hero & Profile */}
        <section aria-labelledby="hero-heading">
          {profileQuery.isLoading ? (
            <HeroSkeleton />
          ) : (
            <div className="flex flex-col items-center gap-10 text-center md:grid md:grid-cols-[1fr_220px] md:items-start md:text-left">
              <div className="order-2 w-full space-y-5 md:order-1">
                <p className="type-label text-muted">
                  {profile?.role || 'Full-Stack Developer'}
                </p>

                <RevealHeading
                  as="h1"
                  immediate
                  text={profile?.name || 'Ben Timothy'}
                  className="type-display-xl text-ink"
                />

                {profile?.headline && (
                  <p className="text-[18px] font-medium leading-snug text-ink">
                    {profile.headline}
                  </p>
                )}

                <p className="mx-auto max-w-2xl text-[15.2px] leading-[1.55] text-ink whitespace-pre-line md:mx-0">
                  {profile?.bio ||
                    'Personal portfolio powered by a self-hosted Supabase CMS. Configure your profile in /admin/profile to personalize this space.'}
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-1 md:justify-start">
                  {ctaHref && (
                    <a
                      href={ctaHref}
                      onClick={(e) =>
                        ctaHref.startsWith('#') ? handleAnchorClick(e, ctaHref) : undefined
                      }
                      target={ctaHref.startsWith('#') ? undefined : '_blank'}
                      rel={ctaHref.startsWith('#') ? undefined : 'noopener noreferrer'}
                      className="btn-primary"
                    >
                      {profile?.cta_label || 'get in touch'}
                      <ArrowUpRight className="h-4 w-4" />
                    </a>
                  )}

                  {cvHref && (
                    <a
                      href={cvHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-outline"
                    >
                      <Download className="h-4 w-4" />
                      download cv
                    </a>
                  )}
                </div>

                {(socialQuery.data || []).length > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-2 md:justify-start">
                    {socialQuery.data.map((item) => {
                      const href = sanitizeHref(item.url);
                      if (!href) return null;
                      const Icon = getSocialIcon(item.icon_name);
                      return (
                        <a
                          key={item.id}
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={item.platform}
                          className="inline-flex items-center gap-1.5 rounded-xs border border-hairline bg-surface px-2.5 py-1.5 text-[12px] font-medium text-ink transition-colors hover:bg-surface-raised"
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{item.platform}</span>
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="order-1 mx-auto w-44 md:order-2 md:mx-0 md:w-full">
                <div className="border border-hairline bg-surface p-1.5">
                  <SafeImage
                    src={profile?.avatar_url}
                    alt={profile?.name || 'Ben Timothy'}
                    fallbackLabel="avatar"
                    className="mx-auto aspect-square w-full rounded-none object-cover"
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Education & Experience */}
        <section id="experience" className="grid gap-12 lg:grid-cols-2">
          <div className="space-y-5">
            <RevealHeading text="experience" className="type-h1 text-ink" />
            {experiencesQuery.isLoading ? (
              <TimelineSkeleton />
            ) : (experiencesQuery.data || []).length === 0 ? (
              <EmptyState message="No experience entries published yet." />
            ) : (
              <div className="space-y-3">
                {experiencesQuery.data.map((exp) => (
                  <article key={exp.id} className="card p-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="type-h3 text-ink">{exp.position}</h3>
                      <span className="type-mono-sm text-muted">{exp.period}</span>
                    </div>
                    <p className="mt-0.5 text-[14px] font-medium text-muted">
                      {exp.organization}
                    </p>
                    {exp.description && (
                      <p className="mt-2.5 text-[14px] leading-relaxed text-ink whitespace-pre-line">
                        {exp.description}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-5">
            <RevealHeading text="education" className="type-h1 text-ink" />
            {educationsQuery.isLoading ? (
              <TimelineSkeleton />
            ) : (educationsQuery.data || []).length === 0 ? (
              <EmptyState message="No education entries published yet." />
            ) : (
              <div className="space-y-3">
                {educationsQuery.data.map((edu) => (
                  <article key={edu.id} className="card p-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="type-h3 text-ink">{edu.institution}</h3>
                      <span className="type-mono-sm text-muted">{edu.period}</span>
                    </div>
                    <p className="mt-0.5 text-[14px] font-medium text-muted">{edu.major}</p>
                    {edu.description && (
                      <p className="mt-2.5 text-[14px] leading-relaxed text-ink whitespace-pre-line">
                        {edu.description}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Tech Stack & Skills */}
        <section id="skills" className="space-y-5">
          <RevealHeading text="tech stack & skills" className="type-h1 text-ink" />
          {skillsQuery.isLoading ? (
            <SkillsSkeleton />
          ) : (skillsQuery.data || []).length === 0 ? (
            <EmptyState message="No skills added yet." />
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {groupedSkills.map((group) => (
                <div key={group.key} className="card p-5">
                  <h3 className="type-label mb-3 text-muted">{group.label}</h3>
                  {group.items.length === 0 ? (
                    <p className="text-[13px] text-muted">None listed.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {group.items.map((skill) => (
                        <span
                          key={skill.id}
                          className="type-mono-sm rounded-none border border-hairline bg-surface-raised px-2 py-1 text-ink"
                        >
                          {skill.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Projects Showcase */}
        <section id="projects" className="space-y-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <RevealHeading text="projects" className="type-h1 text-ink" />

            <div className="relative w-full md:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects..."
                aria-label="Search projects"
                className="input pl-8 text-[13px]"
              />
            </div>
          </div>

          {/* Dynamic Category Pills */}
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Project categories">
            {[
              { id: 'all', name: 'All' },
              ...(categoriesQuery.data || []),
            ].map((cat) => {
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setActiveCategory(cat.id);
                    setShowAllProjects(false);
                  }}
                  className={`relative rounded-xs border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                    isActive
                      ? 'border-accent text-accent-fg'
                      : 'border-hairline bg-surface text-ink hover:bg-surface-raised'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeProjectCategory"
                      transition={{ type: 'spring', stiffness: 450, damping: 36 }}
                      className="absolute inset-0 z-0 rounded-xs bg-accent"
                    />
                  )}
                  <span className="relative z-10">{cat.name}</span>
                </button>
              );
            })}
          </div>

          {projectsQuery.isLoading ? (
            <ProjectsSkeleton />
          ) : filteredProjects.length === 0 ? (
            <EmptyState
              message={
                searchQuery.trim() || activeCategory !== 'all'
                  ? 'No projects match your current filter or search.'
                  : 'No projects published yet.'
              }
            />
          ) : (
            <div className="space-y-4">
              <motion.div layout className="grid gap-4 md:grid-cols-2">
                {visibleProjects.map((project) => {
                const githubHref = sanitizeHref(project.github_url);
                const demoHref =
                  project.show_demo && isValidHttpUrl(project.demo_url)
                    ? project.demo_url.trim()
                    : null;
                const categoryName = project.project_categories?.name || 'Uncategorized';

                return (
                  <motion.article
                    layout
                    key={project.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22 }}
                    className="card flex flex-col justify-between p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="type-h3 text-ink">{project.title}</h3>
                        <span className="type-badge shrink-0 rounded-none border border-hairline bg-surface-raised px-2 py-0.5 text-muted">
                          {categoryName}
                        </span>
                      </div>
                      {project.description && (
                        <p className="mt-2.5 text-[14px] leading-relaxed text-ink whitespace-pre-line">
                          {project.description}
                        </p>
                      )}
                      {Array.isArray(project.languages) && project.languages.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Programming languages">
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

                    {(githubHref || demoHref) && (
                      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-hairline pt-4">
                        {githubHref && (
                          <a
                            href={githubHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-ghost"
                          >
                            <Github className="h-3.5 w-3.5" />
                            github
                          </a>
                        )}
                        {demoHref && (
                          <a
                            href={demoHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-primary"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            demo preview
                          </a>
                        )}
                      </div>
                    )}
                  </motion.article>
                );
              })}
              </motion.div>

              {hasMoreProjects && (
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAllProjects((prev) => !prev)}
                    className="btn-outline"
                  >
                    {showAllProjects
                      ? 'Show Less'
                      : `Show More (${filteredProjects.length - INITIAL_PROJECTS_COUNT})`}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Certificates & Achievements */}
        <section id="certificates" className="space-y-5">
          <RevealHeading text="certificates & achievements" className="type-h1 text-ink" />
          {certificatesQuery.isLoading ? (
            <CertificatesSkeleton />
          ) : (certificatesQuery.data || []).length === 0 ? (
            <EmptyState message="No certificates or achievements published yet." />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {certificatesQuery.data.map((cert) => (
                <article key={cert.id} className="card flex flex-col overflow-hidden">
                  <div className="border-b border-hairline bg-surface-raised">
                    <SafeImage
                      src={cert.image_url}
                      alt={cert.title}
                      fallbackLabel="no proof image"
                      className="aspect-[4/3] w-full rounded-none object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="type-badge rounded-none border border-hairline bg-surface-raised px-1.5 py-0.5 text-ink">
                          {cert.type === 'achievement' ? 'ACHIEVEMENT' : 'CERT'}
                        </span>
                        <span className="type-mono-sm text-muted">{cert.year}</span>
                      </div>
                      <h3 className="type-h3 text-ink">{cert.title}</h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => setLightboxCert(cert)}
                      className="btn-outline w-full"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      preview
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Contact Form */}
        <section id="contact" className="space-y-5">
          <div className="grid gap-8 md:grid-cols-[1fr_1.3fr] md:items-start">
            <div className="space-y-2">
              <RevealHeading text="get in touch" className="type-h1 text-ink" />
              <p className="text-[15.2px] leading-[1.55] text-ink">
                Have a project inquiry, collaboration idea, or question? Send a message directly
                through this form.
              </p>
            </div>

            <form onSubmit={handleContactSubmit} className="card space-y-4 p-6" noValidate>
              {/* Hidden honeypot to block automated bots */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="contact-website">Website</label>
                <input
                  id="contact-website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="type-label text-ink">name</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Your name"
                    className="input"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="type-label text-ink">email</span>
                  <input
                    type="email"
                    required
                    maxLength={254}
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="you@example.com"
                    className="input"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="type-label text-ink">message</span>
                <textarea
                  required
                  rows={5}
                  minLength={10}
                  maxLength={4000}
                  value={form.message}
                  onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                  placeholder="Tell me about your project or inquiry..."
                  className="input resize-y"
                />
              </label>

              <button type="submit" disabled={submitting} className="btn-primary">
                <Send className="h-3.5 w-3.5" />
                {submitting ? 'sending...' : 'send message'}
              </button>
            </form>
          </div>
        </section>
      </main>

      <FooterCredit />

      <CertificateLightbox
        certificate={lightboxCert}
        onClose={() => setLightboxCert(null)}
        lenisRef={lenisRef}
      />
    </div>
  );
}

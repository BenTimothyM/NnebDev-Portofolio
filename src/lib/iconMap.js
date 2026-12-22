import {
  Github,
  Linkedin,
  Instagram,
  Mail,
  Globe,
  Twitter,
  Youtube,
  Send,
  MessageSquare,
  Code2,
  Terminal,
  FileText,
  BookOpen,
  Shield,
  Briefcase,
  Cpu,
  Rss,
  Share2,
  AtSign,
  ExternalLink,
  Smartphone,
  MapPin,
  Award,
  Link2,
} from 'lucide-react';

// Tree-shaken dictionary of social icons; avoids importing * as LucideIcons
export const ICON_MAP = {
  Github,
  Linkedin,
  Instagram,
  Mail,
  Globe,
  Twitter,
  Youtube,
  Send,
  MessageSquare,
  Code2,
  Terminal,
  FileText,
  BookOpen,
  Shield,
  Briefcase,
  Cpu,
  Rss,
  Share2,
  AtSign,
  ExternalLink,
  Smartphone,
  MapPin,
  Award,
  Link2,
};

export const ICON_NAMES = Object.keys(ICON_MAP);

export function getSocialIcon(iconName) {
  return ICON_MAP[iconName] || Link2;
}

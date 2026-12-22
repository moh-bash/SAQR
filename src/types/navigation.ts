import type {LucideIcon} from 'lucide-react';
import type {SourceCategory} from './data-source';

export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  section: 'observatory' | 'system';
  description: string;
  plannedPhase?: string;
}

export interface ModulePlaceholderSpec {
  id: string;
  title: string;
  subtitle: string;
  phase: string;
  category: SourceCategory;
  summary: string;
  plannedCapabilities: string[];
  candidateSourceIds: string[];
  architectureNotes: string;
}

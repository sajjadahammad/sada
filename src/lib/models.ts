export interface ModelOption {
  id: string;
  name: string;
  shortName: string;
  series: 'K2 Horizon' | 'Jais 3' | 'Speech';
  tag: string;
  description: string;
  provider: string;
  parameters: string;
  contextWindow: string;
  architecture: string;
  languages: string;
  badgeColor?: string;
  hosted: boolean;
  huggingFaceUrl?: string;
}

export const IFM_MODELS: ModelOption[] = [
  {
    id: 'IFM/K2-Horizon-375B-A23B',
    name: 'K2 Horizon (375B)',
    shortName: 'K2 Horizon',
    series: 'K2 Horizon',
    tag: 'Deep Reasoning',
    description: 'MBZUAI 375B parameter flagship reasoning model with tool calling, multi-step search & Arabic grounding.',
    provider: 'IFM / MBZUAI',
    parameters: '375B (23B active)',
    contextWindow: '512K',
    architecture: 'Sparse MoE',
    languages: 'English, Arabic, 30+ more',
    badgeColor: 'bg-gold-soft text-gold',
    hosted: true,
    huggingFaceUrl: 'https://huggingface.co/IFM/K2-Horizon-375B-A23B',
  },
  {
    id: 'IFM/Jais-3-MoVA-36B-A4B',
    name: 'Jais-3 MoVA (36B)',
    shortName: 'Jais-3 MoVA',
    series: 'Jais 3',
    tag: 'Fast & Agile',
    description: 'MBZUAI 36B active-4B parameter fast bilingual Arabic & English conversation model.',
    provider: 'IFM / MBZUAI',
    parameters: '36B (4B active)',
    contextWindow: '512K',
    architecture: 'MoVA + MoE',
    languages: 'Arabic + Dialects, English',
    badgeColor: 'bg-accent-soft text-accent-text',
    hosted: true,
    huggingFaceUrl: 'https://huggingface.co/collections/IFM/jais-3',
  },
];

export const HOSTED_IFM_MODELS = IFM_MODELS;

export const DEFAULT_IFM_MODEL = 'IFM/K2-Horizon-375B-A23B';

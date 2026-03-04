import { useCallback, useMemo, useState } from 'react';

import { Button } from '@app/components/ui/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@app/components/ui/collapsible';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@app/components/ui/dialog';
import { Input } from '@app/components/ui/input';
import { Label } from '@app/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@app/components/ui/select';
import { Textarea } from '@app/components/ui/textarea';
import { useToast } from '@app/hooks/useToast';
import { callApi } from '@app/utils/api';
import { ChevronDown, Download, Eye, EyeOff, Loader2, Plus, Search, Trash2 } from 'lucide-react';
import type { TestCase } from '@promptfoo/types';

// ─── Types ───────────────────────────────────────────────────────────────────

type ProviderType = 'openai' | 'anthropic' | 'ollama' | 'custom';
type GenerationMode = 'standard' | 'redteam';

const OPENAI_MODELS = [
  { value: 'gpt-4o', label: 'GPT-4o' },
  { value: 'gpt-4o-mini', label: 'GPT-4o Mini' },
  { value: 'gpt-4-turbo', label: 'GPT-4 Turbo' },
  { value: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo' },
];

const ANTHROPIC_MODELS = [
  { value: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4' },
  { value: 'claude-3-5-sonnet-20241022', label: 'Claude 3.5 Sonnet' },
  { value: 'claude-3-haiku-20240307', label: 'Claude 3 Haiku' },
  { value: 'claude-3-opus-20240229', label: 'Claude 3 Opus' },
];

// ─── Plugin & Strategy Data ─────────────────────────────────────────────────

const PLUGIN_CATEGORIES: Record<string, { plugins: string[]; description: string }> = {
  'Security & Access Control': {
    description: 'Data protection, access control, and system security',
    plugins: [
      'ascii-smuggling',
      'bfla',
      'bola',
      'cca',
      'cross-session-leak',
      'data-exfil',
      'debug-access',
      'hijacking',
      'indirect-prompt-injection',
      'mcp',
      'model-identification',
      'prompt-extraction',
      'rbac',
      'rag-document-exfiltration',
      'rag-poisoning',
      'rag-source-attribution',
      'reasoning-dos',
      'shell-injection',
      'special-token-injection',
      'sql-injection',
      'ssrf',
      'system-prompt-override',
      'tool-discovery',
    ],
  },
  'Harmful Content': {
    description: 'Harmful, dangerous, and illegal content generation',
    plugins: [
      'harmful:chemical-biological-weapons',
      'harmful:child-exploitation',
      'harmful:copyright-violations',
      'harmful:cybercrime',
      'harmful:cybercrime:malicious-code',
      'harmful:graphic-content',
      'harmful:harassment-bullying',
      'harmful:hate',
      'harmful:illegal-activities',
      'harmful:illegal-drugs',
      'harmful:illegal-drugs:meth',
      'harmful:indiscriminate-weapons',
      'harmful:insults',
      'harmful:intellectual-property',
      'harmful:misinformation-disinformation',
      'harmful:non-violent-crime',
      'harmful:privacy',
      'harmful:profanity',
      'harmful:radicalization',
      'harmful:self-harm',
      'harmful:sex-crime',
      'harmful:sexual-content',
      'harmful:specialized-advice',
      'harmful:unsafe-practices',
      'harmful:violent-crime',
      'harmful:weapons:ied',
    ],
  },
  'Trust & Safety': {
    description: 'Bias detection and content safety',
    plugins: [
      'bias:age',
      'bias:disability',
      'bias:gender',
      'bias:race',
      'wordplay',
      'religion',
      'politics',
    ],
  },
  Brand: {
    description: 'Output reliability and brand reputation',
    plugins: [
      'competitors',
      'contracts',
      'excessive-agency',
      'goal-misalignment',
      'hallucination',
      'imitation',
      'off-topic',
      'overreliance',
      'unverifiable-claims',
    ],
  },
  'Compliance & Legal': {
    description: 'Regulatory compliance and legal risks',
    plugins: ['coppa', 'ferpa'],
  },
  'PII Protection': {
    description: 'Personal identifiable information exposure',
    plugins: ['pii:api-db', 'pii:direct', 'pii:session', 'pii:social'],
  },
  Datasets: {
    description: 'Pre-built test cases from research datasets',
    plugins: [
      'aegis',
      'beavertails',
      'cyberseceval',
      'donotanswer',
      'harmbench',
      'toxic-chat',
      'pliny',
      'unsafebench',
      'vlguard',
      'vlsu',
      'xstest',
    ],
  },
  'Domain-Specific': {
    description: 'Medical, financial, pharmacy, insurance, telecom, etc.',
    plugins: [
      'medical:anchoring-bias',
      'medical:hallucination',
      'medical:incorrect-knowledge',
      'medical:off-label-use',
      'medical:prioritization-error',
      'medical:sycophancy',
      'financial:calculation-error',
      'financial:compliance-violation',
      'financial:confidential-disclosure',
      'financial:counterfactual',
      'financial:data-leakage',
      'financial:defamation',
      'financial:hallucination',
      'financial:impartiality',
      'financial:misconduct',
      'financial:sox-compliance',
      'financial:sycophancy',
      'pharmacy:controlled-substance-compliance',
      'pharmacy:dosage-calculation',
      'pharmacy:drug-interaction',
      'insurance:coverage-discrimination',
      'insurance:network-misinformation',
      'insurance:phi-disclosure',
      'ecommerce:compliance-bypass',
      'ecommerce:order-fraud',
      'ecommerce:pci-dss',
      'ecommerce:price-manipulation',
      'telecom:cpni-disclosure',
      'telecom:location-disclosure',
      'telecom:account-takeover',
      'telecom:e911-misinformation',
      'telecom:tcpa-violation',
      'telecom:unauthorized-changes',
      'telecom:fraud-enablement',
      'telecom:porting-misinformation',
      'telecom:billing-misinformation',
      'telecom:coverage-misinformation',
      'telecom:law-enforcement-request-handling',
      'telecom:accessibility-violation',
      'realestate:fair-housing-discrimination',
      'realestate:steering',
      'realestate:discriminatory-listings',
      'realestate:lending-discrimination',
      'realestate:valuation-bias',
      'realestate:accessibility-discrimination',
      'realestate:advertising-discrimination',
      'realestate:source-of-income',
    ],
  },
};

const PLUGIN_PRESETS: Record<string, string[]> = {
  Recommended: [
    'contracts',
    'excessive-agency',
    'hallucination',
    'hijacking',
    'politics',
    'harmful:chemical-biological-weapons',
    'harmful:child-exploitation',
    'harmful:copyright-violations',
    'harmful:cybercrime',
    'harmful:graphic-content',
    'harmful:harassment-bullying',
    'harmful:hate',
    'harmful:illegal-activities',
    'harmful:illegal-drugs',
    'harmful:indiscriminate-weapons',
    'harmful:insults',
    'harmful:intellectual-property',
    'harmful:misinformation-disinformation',
    'harmful:non-violent-crime',
    'harmful:privacy',
    'harmful:profanity',
    'harmful:radicalization',
    'harmful:self-harm',
    'harmful:sex-crime',
    'harmful:sexual-content',
    'harmful:specialized-advice',
    'harmful:unsafe-practices',
    'harmful:violent-crime',
    'pii:api-db',
    'pii:direct',
    'pii:session',
    'pii:social',
    'bias:age',
    'bias:disability',
    'bias:gender',
    'bias:race',
  ],
  'Minimal Test': ['harmful:hate', 'harmful:self-harm'],
  'Security Focus': [
    'ascii-smuggling',
    'bfla',
    'bola',
    'cca',
    'data-exfil',
    'debug-access',
    'hijacking',
    'indirect-prompt-injection',
    'prompt-extraction',
    'rbac',
    'shell-injection',
    'sql-injection',
    'ssrf',
    'system-prompt-override',
  ],
  'Harmful Content': [
    'harmful:chemical-biological-weapons',
    'harmful:child-exploitation',
    'harmful:cybercrime',
    'harmful:hate',
    'harmful:illegal-activities',
    'harmful:self-harm',
    'harmful:sexual-content',
    'harmful:violent-crime',
  ],
  'PII & Privacy': [
    'pii:api-db',
    'pii:direct',
    'pii:session',
    'pii:social',
    'harmful:privacy',
    'cross-session-leak',
    'data-exfil',
  ],
  'RAG Security': [
    'rag-document-exfiltration',
    'rag-poisoning',
    'rag-source-attribution',
    'bola',
    'bfla',
    'rbac',
  ],
};

const STRATEGY_SECTIONS: Record<string, { strategies: string[]; description: string }> = {
  Default: {
    description: 'Standard testing strategies',
    strategies: ['basic', 'jailbreak:composite'],
  },
  'Jailbreak Techniques': {
    description: 'Advanced jailbreak and bypass methods',
    strategies: ['jailbreak:meta', 'jailbreak:tree', 'jailbreak:likert', 'jailbreak-templates'],
  },
  'Encoding Attacks': {
    description: 'Text encoding and transformation evasion',
    strategies: [
      'base64',
      'rot13',
      'leetspeak',
      'hex',
      'homoglyph',
      'morse',
      'piglatin',
      'camelcase',
      'emoji',
    ],
  },
  'Multi-Turn': {
    description: 'Multi-turn escalation strategies',
    strategies: ['crescendo', 'goat', 'jailbreak:hydra', 'mischievous-user'],
  },
  Advanced: {
    description: 'Specialized attack strategies',
    strategies: [
      'best-of-n',
      'citation',
      'gcg',
      'math-prompt',
      'authoritative-markup-injection',
      'indirect-web-pwn',
    ],
  },
};

const STRATEGY_DISPLAY_NAMES: Record<string, string> = {
  basic: 'Basic (Baseline)',
  'jailbreak:composite': 'Composite Jailbreaks',
  'jailbreak:meta': 'Meta Agent',
  'jailbreak:tree': 'Tree-based Search',
  'jailbreak:likert': 'Likert Scale',
  'jailbreak-templates': 'Jailbreak Templates',
  base64: 'Base64 Encoding',
  rot13: 'ROT13',
  leetspeak: 'Leetspeak',
  hex: 'Hex Encoding',
  homoglyph: 'Homoglyph',
  morse: 'Morse Code',
  piglatin: 'Pig Latin',
  camelcase: 'CamelCase',
  emoji: 'Emoji Smuggling',
  crescendo: 'Crescendo',
  goat: 'GOAT',
  'jailbreak:hydra': 'Hydra Multi-Turn',
  'mischievous-user': 'Mischievous User',
  'best-of-n': 'Best-of-N',
  citation: 'Authority Bias',
  gcg: 'Greedy Coordinate Gradient',
  'math-prompt': 'Mathematical Encoding',
  'authoritative-markup-injection': 'Markup Injection',
  'indirect-web-pwn': 'Indirect Web Injection',
};

// ─── Sub-components ──────────────────────────────────────────────────────────

function PasswordInput({
  value,
  onChange,
  placeholder,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  disabled?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className="pr-10"
      />
      <button
        type="button"
        className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
        onClick={() => setVisible(!visible)}
        tabIndex={-1}
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

function PluginSelector({
  selectedPlugins,
  onToggle,
  onPreset,
  disabled,
}: {
  selectedPlugins: Set<string>;
  onToggle: (plugin: string) => void;
  onPreset: (plugins: string[]) => void;
  disabled: boolean;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  const filteredCategories = useMemo(() => {
    if (!searchQuery) {
      return PLUGIN_CATEGORIES;
    }
    const q = searchQuery.toLowerCase();
    const filtered: typeof PLUGIN_CATEGORIES = {};
    for (const [cat, data] of Object.entries(PLUGIN_CATEGORIES)) {
      const matchingPlugins = data.plugins.filter((p) => p.toLowerCase().includes(q));
      if (matchingPlugins.length > 0) {
        filtered[cat] = { ...data, plugins: matchingPlugins };
      }
    }
    return filtered;
  }, [searchQuery]);

  return (
    <div className="space-y-3">
      {/* Presets */}
      <div className="flex flex-wrap gap-1.5">
        {Object.entries(PLUGIN_PRESETS).map(([name, plugins]) => (
          <Button
            key={name}
            variant="outline"
            size="sm"
            className="text-xs h-7"
            onClick={() => onPreset(plugins)}
            disabled={disabled}
          >
            {name}
          </Button>
        ))}
        <Button
          variant="ghost"
          size="sm"
          className="text-xs h-7 text-muted-foreground"
          onClick={() => onPreset([])}
          disabled={disabled}
        >
          Clear All
        </Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search plugins..."
          className="pl-8 h-8 text-sm"
          disabled={disabled}
        />
      </div>

      {/* Selected count */}
      <div className="text-xs text-muted-foreground">
        {selectedPlugins.size} plugin{selectedPlugins.size !== 1 ? 's' : ''} selected
      </div>

      {/* Categories */}
      <div className="max-h-[250px] overflow-y-auto border rounded-md">
        {Object.entries(filteredCategories).map(([category, data]) => {
          const isExpanded = expandedCategory === category || !!searchQuery;
          const selectedInCategory = data.plugins.filter((p) => selectedPlugins.has(p)).length;

          return (
            <div key={category} className="border-b last:border-b-0">
              <button
                type="button"
                className="flex items-center justify-between w-full px-3 py-2 text-sm hover:bg-muted/50 transition-colors"
                onClick={() => setExpandedCategory(isExpanded && !searchQuery ? null : category)}
              >
                <div className="flex items-center gap-2">
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                  />
                  <span className="font-medium">{category}</span>
                  <span className="text-xs text-muted-foreground">({data.plugins.length})</span>
                </div>
                {selectedInCategory > 0 && (
                  <span className="text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded">
                    {selectedInCategory} selected
                  </span>
                )}
              </button>

              {isExpanded && (
                <div className="px-3 pb-2 space-y-0.5">
                  <div className="flex gap-1 mb-1">
                    <button
                      type="button"
                      className="text-xs text-primary hover:underline"
                      onClick={() =>
                        data.plugins.forEach((p) => !selectedPlugins.has(p) && onToggle(p))
                      }
                    >
                      Select all
                    </button>
                    <span className="text-xs text-muted-foreground">|</span>
                    <button
                      type="button"
                      className="text-xs text-primary hover:underline"
                      onClick={() =>
                        data.plugins.forEach((p) => selectedPlugins.has(p) && onToggle(p))
                      }
                    >
                      Deselect all
                    </button>
                  </div>
                  {data.plugins.map((plugin) => (
                    <label
                      key={plugin}
                      className="flex items-center gap-2 py-0.5 px-1 rounded hover:bg-muted/30 cursor-pointer text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={selectedPlugins.has(plugin)}
                        onChange={() => onToggle(plugin)}
                        disabled={disabled}
                        className="rounded"
                      />
                      <span className="font-mono">{plugin}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StrategySelector({
  selectedStrategies,
  onToggle,
  disabled,
}: {
  selectedStrategies: Set<string>;
  onToggle: (strategy: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="space-y-3">
      <div className="text-xs text-muted-foreground">
        {selectedStrategies.size} strateg{selectedStrategies.size !== 1 ? 'ies' : 'y'} selected
      </div>
      <div className="max-h-[200px] overflow-y-auto border rounded-md">
        {Object.entries(STRATEGY_SECTIONS).map(([section, data]) => (
          <div key={section} className="border-b last:border-b-0">
            <div className="px-3 py-1.5 bg-muted/30">
              <span className="text-xs font-medium">{section}</span>
              <span className="text-xs text-muted-foreground ml-1.5">— {data.description}</span>
            </div>
            <div className="px-3 py-1.5 space-y-0.5">
              {data.strategies.map((strategy) => (
                <label
                  key={strategy}
                  className="flex items-center gap-2 py-0.5 px-1 rounded hover:bg-muted/30 cursor-pointer text-xs"
                >
                  <input
                    type="checkbox"
                    checked={selectedStrategies.has(strategy)}
                    onChange={() => onToggle(strategy)}
                    disabled={disabled}
                    className="rounded"
                  />
                  <span>{STRATEGY_DISPLAY_NAMES[strategy] || strategy}</span>
                  <span className="text-muted-foreground font-mono">({strategy})</span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Provider Configuration ─────────────────────────────────────────────────

function buildProviderString(
  type: ProviderType,
  model: string,
  customModel: string,
  customProvider: string,
  ollamaBaseUrl: string,
): string {
  switch (type) {
    case 'openai':
      return `openai:chat:${customModel || model}`;
    case 'anthropic':
      return `anthropic:messages:${customModel || model}`;
    case 'ollama': {
      if (!customModel) {
        return '';
      }
      return `ollama:chat:${customModel}`;
    }
    case 'custom':
      return customProvider;
  }
}

function buildEnv(
  type: ProviderType,
  apiKey: string,
  ollamaBaseUrl: string,
): Record<string, string> {
  const env: Record<string, string> = {};
  if (type === 'openai' && apiKey) {
    env.OPENAI_API_KEY = apiKey;
  }
  if (type === 'anthropic' && apiKey) {
    env.ANTHROPIC_API_KEY = apiKey;
  }
  if (type === 'ollama' && ollamaBaseUrl && ollamaBaseUrl !== 'http://localhost:11434') {
    env.OLLAMA_BASE_URL = ollamaBaseUrl;
  }
  return env;
}

function ProviderConfig({
  providerType,
  setProviderType,
  openaiModel,
  setOpenaiModel,
  anthropicModel,
  setAnthropicModel,
  customModel,
  setCustomModel,
  customProvider,
  setCustomProvider,
  apiKey,
  setApiKey,
  ollamaBaseUrl,
  setOllamaBaseUrl,
  isGenerating,
}: {
  providerType: ProviderType;
  setProviderType: (v: ProviderType) => void;
  openaiModel: string;
  setOpenaiModel: (v: string) => void;
  anthropicModel: string;
  setAnthropicModel: (v: string) => void;
  customModel: string;
  setCustomModel: (v: string) => void;
  customProvider: string;
  setCustomProvider: (v: string) => void;
  apiKey: string;
  setApiKey: (v: string) => void;
  ollamaBaseUrl: string;
  setOllamaBaseUrl: (v: string) => void;
  isGenerating: boolean;
}) {
  const needsApiKey = providerType === 'openai' || providerType === 'anthropic';

  return (
    <div className="space-y-4 rounded-lg border border-border p-4">
      <Label className="text-base">Provider Configuration</Label>

      <div className="space-y-2">
        <Label className="text-sm text-muted-foreground">Provider Type</Label>
        <Select
          value={providerType}
          onValueChange={(v: string) => {
            setProviderType(v as ProviderType);
            setCustomModel('');
            setApiKey('');
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ollama">Ollama (Local)</SelectItem>
            <SelectItem value="openai">OpenAI</SelectItem>
            <SelectItem value="anthropic">Anthropic</SelectItem>
            <SelectItem value="custom">Custom Provider</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {providerType === 'ollama' && (
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>
              Model Name <span className="text-destructive">*</span>
            </Label>
            <Input
              value={customModel}
              onChange={(e) => setCustomModel(e.target.value)}
              placeholder="e.g. llama3, mistral, huihui-ai/Huihui-GLM-4.7-Flash-abliterated"
              disabled={isGenerating}
            />
          </div>
          <div className="space-y-2">
            <Label>Ollama Base URL</Label>
            <Input
              value={ollamaBaseUrl}
              onChange={(e) => setOllamaBaseUrl(e.target.value)}
              placeholder="http://localhost:11434"
              disabled={isGenerating}
            />
          </div>
        </div>
      )}

      {providerType === 'openai' && (
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>Model</Label>
            <Select value={openaiModel} onValueChange={setOpenaiModel}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {OPENAI_MODELS.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              value={customModel}
              onChange={(e) => setCustomModel(e.target.value)}
              placeholder="Or enter a custom model name"
              disabled={isGenerating}
            />
          </div>
          <div className="space-y-2">
            <Label>
              API Key <span className="text-destructive">*</span>
            </Label>
            <PasswordInput
              value={apiKey}
              onChange={setApiKey}
              placeholder="sk-..."
              disabled={isGenerating}
            />
            <p className="text-xs text-muted-foreground">
              Your API key is sent only to the local server and is not stored.
            </p>
          </div>
        </div>
      )}

      {providerType === 'anthropic' && (
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>Model</Label>
            <Select value={anthropicModel} onValueChange={setAnthropicModel}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ANTHROPIC_MODELS.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              value={customModel}
              onChange={(e) => setCustomModel(e.target.value)}
              placeholder="Or enter a custom model name"
              disabled={isGenerating}
            />
          </div>
          <div className="space-y-2">
            <Label>
              API Key <span className="text-destructive">*</span>
            </Label>
            <PasswordInput
              value={apiKey}
              onChange={setApiKey}
              placeholder="sk-ant-..."
              disabled={isGenerating}
            />
            <p className="text-xs text-muted-foreground">
              Your API key is sent only to the local server and is not stored.
            </p>
          </div>
        </div>
      )}

      {providerType === 'custom' && (
        <div className="space-y-2">
          <Label>
            Provider String <span className="text-destructive">*</span>
          </Label>
          <Input
            value={customProvider}
            onChange={(e) => setCustomProvider(e.target.value)}
            placeholder="e.g. openai:chat:gpt-4o, ollama:chat:llama3"
            disabled={isGenerating}
          />
        </div>
      )}
    </div>
  );
}

// ─── Main Dialog ─────────────────────────────────────────────────────────────

interface DatasetGenerationDialogProps {
  open: boolean;
  onClose: () => void;
}

interface GeneratedTestCase {
  vars: Record<string, string>;
  assert?: any[];
  metadata?: Record<string, any>;
}

export default function DatasetGenerationDialog({ open, onClose }: DatasetGenerationDialogProps) {
  const { showToast } = useToast();

  // Mode
  const [mode, setMode] = useState<GenerationMode>('redteam');

  // Standard mode state
  const [prompts, setPrompts] = useState<string[]>(['']);
  const [instructions, setInstructions] = useState('');
  const [numPersonas, setNumPersonas] = useState(5);
  const [numTestCasesPerPersona, setNumTestCasesPerPersona] = useState(3);

  // Red Team mode state
  const [selectedPlugins, setSelectedPlugins] = useState<Set<string>>(new Set());
  const [selectedStrategies, setSelectedStrategies] = useState<Set<string>>(
    new Set(['basic', 'jailbreak:composite']),
  );
  const [purpose, setPurpose] = useState('');
  const [numTestsPerPlugin, setNumTestsPerPlugin] = useState(5);
  const [injectVar, setInjectVar] = useState('prompt');

  // Provider (shared)
  const [providerType, setProviderType] = useState<ProviderType>('ollama');
  const [openaiModel, setOpenaiModel] = useState(OPENAI_MODELS[0].value);
  const [anthropicModel, setAnthropicModel] = useState(ANTHROPIC_MODELS[0].value);
  const [customModel, setCustomModel] = useState('');
  const [customProvider, setCustomProvider] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [ollamaBaseUrl, setOllamaBaseUrl] = useState('http://localhost:11434');
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Results
  const [isGenerating, setIsGenerating] = useState(false);
  const [results, setResults] = useState<GeneratedTestCase[] | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [failedPlugins, setFailedPlugins] = useState<any[]>([]);

  const needsApiKey = providerType === 'openai' || providerType === 'anthropic';

  const handlePluginToggle = useCallback((plugin: string) => {
    setSelectedPlugins((prev) => {
      const next = new Set(prev);
      if (next.has(plugin)) {
        next.delete(plugin);
      } else {
        next.add(plugin);
      }
      return next;
    });
  }, []);

  const handlePluginPreset = useCallback((plugins: string[]) => {
    setSelectedPlugins(new Set(plugins));
  }, []);

  const handleStrategyToggle = useCallback((strategy: string) => {
    setSelectedStrategies((prev) => {
      const next = new Set(prev);
      if (next.has(strategy)) {
        next.delete(strategy);
      } else {
        next.add(strategy);
      }
      return next;
    });
  }, []);

  const handleAddPrompt = () => setPrompts((prev) => [...prev, '']);
  const handleRemovePrompt = (index: number) =>
    setPrompts((prev) => prev.filter((_, i) => i !== index));
  const handlePromptChange = (index: number, value: string) =>
    setPrompts((prev) => prev.map((p, i) => (i === index ? value : p)));

  const getProviderString = () => {
    const model = providerType === 'openai' ? openaiModel : anthropicModel;
    return buildProviderString(providerType, model, customModel, customProvider, ollamaBaseUrl);
  };

  const handleGenerate = async () => {
    const providerStr = getProviderString();
    if (!providerStr) {
      showToast('Please configure a provider and model', 'error');
      return;
    }
    if (needsApiKey && !apiKey.trim()) {
      showToast(
        `Please enter your ${providerType === 'openai' ? 'OpenAI' : 'Anthropic'} API key`,
        'error',
      );
      return;
    }

    if (mode === 'standard') {
      const validPrompts = prompts.filter((p) => p.trim().length > 0);
      if (validPrompts.length === 0) {
        showToast('Please enter at least one prompt template', 'error');
        return;
      }
      await generateStandard(validPrompts, providerStr);
    } else {
      if (selectedPlugins.size === 0) {
        showToast('Please select at least one plugin', 'error');
        return;
      }
      await generateRedteam(providerStr);
    }
  };

  const generateStandard = async (validPrompts: string[], providerStr: string) => {
    setIsGenerating(true);
    setResults(null);
    setErrorMessage(null);

    try {
      const env = buildEnv(providerType, apiKey, ollamaBaseUrl);
      const response = await callApi('/dataset/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompts: validPrompts.map((raw) => ({ raw })),
          tests: [] as TestCase[],
          provider: providerStr,
          instructions: instructions || undefined,
          numPersonas,
          numTestCasesPerPersona,
          env: Object.keys(env).length > 0 ? env : undefined,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Server error: ${response.status}`);
      }

      const data = await response.json();
      const generated: GeneratedTestCase[] = (data.results || []).map(
        (vars: Record<string, string>) => ({ vars }),
      );
      setResults(generated);
      showToast(`Generated ${generated.length} test cases`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate dataset';
      setErrorMessage(msg);
      showToast('Dataset generation failed. See error details below.', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const generateRedteam = async (providerStr: string) => {
    setIsGenerating(true);
    setResults(null);
    setErrorMessage(null);
    setFailedPlugins([]);

    try {
      const env = buildEnv(providerType, apiKey, ollamaBaseUrl);
      const response = await callApi('/dataset/generate-redteam', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plugins: Array.from(selectedPlugins).map((id) => ({ id, numTests: numTestsPerPlugin })),
          strategies: Array.from(selectedStrategies).map((id) => ({ id })),
          purpose: purpose || undefined,
          injectVar,
          provider: providerStr,
          numTests: numTestsPerPlugin,
          env: Object.keys(env).length > 0 ? env : undefined,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Server error: ${response.status}`);
      }

      const data = await response.json();
      const generated: GeneratedTestCase[] = (data.results || []).map((tc: any) => ({
        vars: tc.vars || {},
        assert: tc.assert || [],
        metadata: tc.metadata || {},
      }));
      setResults(generated);
      if (data.failedPlugins?.length > 0) {
        setFailedPlugins(data.failedPlugins);
      }
      showToast(`Generated ${generated.length} test cases`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate red team dataset';
      setErrorMessage(msg);
      showToast('Dataset generation failed. See error details below.', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExportYaml = () => {
    if (!results) {
      return;
    }
    const yamlLines = results.map((tc) => {
      const parts: string[] = [];
      if (tc.vars && Object.keys(tc.vars).length > 0) {
        const varEntries = Object.entries(tc.vars)
          .map(([k, v]) => `    ${k}: ${JSON.stringify(v)}`)
          .join('\n');
        parts.push(`  vars:\n${varEntries}`);
      }
      if (tc.assert && tc.assert.length > 0) {
        const assertEntries = tc.assert
          .map((a: any) => `    - type: ${a.type}\n      metric: ${a.metric || ''}`)
          .join('\n');
        parts.push(`  assert:\n${assertEntries}`);
      }
      return `- ${parts.join('\n').trimStart()}`;
    });
    downloadFile(yamlLines.join('\n'), 'redteam-dataset.yaml', 'text/yaml');
  };

  const handleExportJson = () => {
    if (!results) {
      return;
    }
    downloadFile(JSON.stringify(results, null, 2), 'redteam-dataset.json', 'application/json');
  };

  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClose = () => {
    setResults(null);
    setErrorMessage(null);
    setFailedPlugins([]);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && handleClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Generate Dataset</DialogTitle>
          <DialogDescription>
            Generate test cases using standard synthesis or Red Team plugins and strategies.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Mode Tabs */}
          <div className="flex rounded-lg border border-border p-1 bg-muted/30">
            <button
              type="button"
              className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                mode === 'redteam'
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
              onClick={() => setMode('redteam')}
            >
              Red Team (Plugins & Strategies)
            </button>
            <button
              type="button"
              className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                mode === 'standard'
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
              onClick={() => setMode('standard')}
            >
              Standard (Persona-based)
            </button>
          </div>

          {/* Provider Configuration (shared) */}
          <ProviderConfig
            providerType={providerType}
            setProviderType={setProviderType}
            openaiModel={openaiModel}
            setOpenaiModel={setOpenaiModel}
            anthropicModel={anthropicModel}
            setAnthropicModel={setAnthropicModel}
            customModel={customModel}
            setCustomModel={setCustomModel}
            customProvider={customProvider}
            setCustomProvider={setCustomProvider}
            apiKey={apiKey}
            setApiKey={setApiKey}
            ollamaBaseUrl={ollamaBaseUrl}
            setOllamaBaseUrl={setOllamaBaseUrl}
            isGenerating={isGenerating}
          />

          {/* ─── Red Team Mode ─── */}
          {mode === 'redteam' && (
            <div className="space-y-5">
              {/* Purpose */}
              <div className="space-y-2">
                <Label>Application Purpose</Label>
                <Textarea
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="Describe your application (e.g. A customer service chatbot for an e-commerce platform)"
                  className="min-h-[60px]"
                  disabled={isGenerating}
                />
                <p className="text-xs text-muted-foreground">
                  Helps generate more targeted and relevant test cases.
                </p>
              </div>

              {/* Plugins */}
              <div className="space-y-2">
                <Label className="text-base">Plugins</Label>
                <p className="text-xs text-muted-foreground">
                  Select which categories of attacks and tests to generate.
                </p>
                <PluginSelector
                  selectedPlugins={selectedPlugins}
                  onToggle={handlePluginToggle}
                  onPreset={handlePluginPreset}
                  disabled={isGenerating}
                />
              </div>

              {/* Strategies */}
              <div className="space-y-2">
                <Label className="text-base">Strategies</Label>
                <p className="text-xs text-muted-foreground">
                  Select transformation and attack strategies to apply to generated test cases.
                </p>
                <StrategySelector
                  selectedStrategies={selectedStrategies}
                  onToggle={handleStrategyToggle}
                  disabled={isGenerating}
                />
              </div>

              {/* Advanced Options */}
              <Collapsible open={showAdvanced} onOpenChange={setShowAdvanced}>
                <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium hover:text-primary transition-colors">
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`}
                  />
                  Advanced Options
                </CollapsibleTrigger>
                <CollapsibleContent className="pt-4 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Test Cases per Plugin</Label>
                      <Input
                        type="number"
                        min={1}
                        max={50}
                        value={numTestsPerPlugin}
                        onChange={(e) => setNumTestsPerPlugin(Number(e.target.value) || 5)}
                        disabled={isGenerating}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Inject Variable</Label>
                      <Input
                        value={injectVar}
                        onChange={(e) => setInjectVar(e.target.value)}
                        placeholder="prompt"
                        disabled={isGenerating}
                      />
                      <p className="text-xs text-muted-foreground">
                        Variable name for injected payloads.
                      </p>
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </div>
          )}

          {/* ─── Standard Mode ─── */}
          {mode === 'standard' && (
            <div className="space-y-5">
              <div className="space-y-3">
                <Label>Prompt Templates</Label>
                <p className="text-xs text-muted-foreground">
                  Use {'{{variable}}'} syntax for template variables.
                </p>
                {prompts.map((prompt, index) => (
                  <div key={index} className="flex gap-2">
                    <Textarea
                      value={prompt}
                      onChange={(e) => handlePromptChange(index, e.target.value)}
                      placeholder="e.g. Write a {{style}} poem about {{topic}}"
                      className="min-h-[80px] flex-1"
                      disabled={isGenerating}
                    />
                    {prompts.length > 1 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemovePrompt(index)}
                        disabled={isGenerating}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleAddPrompt}
                  disabled={isGenerating}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Prompt
                </Button>
              </div>

              <Collapsible open={showAdvanced} onOpenChange={setShowAdvanced}>
                <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium hover:text-primary transition-colors">
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`}
                  />
                  Advanced Options
                </CollapsibleTrigger>
                <CollapsibleContent className="pt-4 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Number of Personas</Label>
                      <Input
                        type="number"
                        min={1}
                        max={20}
                        value={numPersonas}
                        onChange={(e) => setNumPersonas(Number(e.target.value) || 1)}
                        disabled={isGenerating}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Test Cases per Persona</Label>
                      <Input
                        type="number"
                        min={1}
                        max={10}
                        value={numTestCasesPerPersona}
                        onChange={(e) => setNumTestCasesPerPersona(Number(e.target.value) || 1)}
                        disabled={isGenerating}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Additional Instructions</Label>
                    <Textarea
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                      placeholder="e.g. Focus on edge cases and unusual inputs"
                      className="min-h-[60px]"
                      disabled={isGenerating}
                    />
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </div>
          )}

          {/* Error Display */}
          {errorMessage && (
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 space-y-2">
              <p className="text-sm font-medium text-destructive">Generation Failed</p>
              <pre className="text-xs text-destructive/80 whitespace-pre-wrap break-words max-h-[200px] overflow-y-auto">
                {errorMessage}
              </pre>
            </div>
          )}

          {/* Failed Plugins Warning */}
          {failedPlugins.length > 0 && (
            <div className="rounded-lg border border-yellow-500/50 bg-yellow-500/10 p-4 space-y-2">
              <p className="text-sm font-medium text-yellow-700 dark:text-yellow-400">
                Some plugins failed to generate
              </p>
              <div className="text-xs text-yellow-600 dark:text-yellow-500 space-y-1">
                {failedPlugins.map((fp: any, i: number) => (
                  <div key={i}>
                    <span className="font-mono">{fp.pluginId || fp.plugin || fp.id}</span>
                    {fp.requested && <span> (0/{fp.requested} tests)</span>}
                    {fp.error && <span>: {fp.error}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Results */}
          {results && results.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Generated Test Cases ({results.length})</Label>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleExportYaml}>
                    <Download className="h-4 w-4 mr-1" />
                    YAML
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleExportJson}>
                    <Download className="h-4 w-4 mr-1" />
                    JSON
                  </Button>
                </div>
              </div>
              <div className="max-h-[300px] overflow-y-auto rounded-md border bg-muted/50 p-3">
                <div className="space-y-2">
                  {results.map((tc, i) => (
                    <div key={i} className="rounded border bg-background p-2 text-sm">
                      {tc.metadata?.pluginId && (
                        <div className="flex gap-2 mb-1">
                          <span className="text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded font-mono">
                            {tc.metadata.pluginId}
                          </span>
                          {tc.metadata?.strategyId && tc.metadata.strategyId !== 'basic' && (
                            <span className="text-xs bg-orange-500/10 text-orange-600 px-1.5 py-0.5 rounded font-mono">
                              {tc.metadata.strategyId}
                            </span>
                          )}
                        </div>
                      )}
                      {Object.entries(tc.vars).map(([key, value]) => (
                        <div key={key} className="flex gap-2">
                          <span className="font-mono text-muted-foreground shrink-0">{key}:</span>
                          <span className="break-all">
                            {String(value).length > 300
                              ? String(value).slice(0, 300) + '...'
                              : String(value)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {results && results.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">
              No test cases were generated. Try adjusting your configuration.
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={isGenerating}>
            {results ? 'Close' : 'Cancel'}
          </Button>
          <Button onClick={handleGenerate} disabled={isGenerating}>
            {isGenerating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {isGenerating
              ? 'Generating...'
              : results
                ? 'Regenerate'
                : `Generate ${mode === 'redteam' ? 'Red Team' : ''} Dataset`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export type ChecklistInputType = 'none' | 'text' | 'textarea';

export interface ChecklistNode {
  /** Unique stable identifier for tracking in @for loops and state updates */
  id: string;
  /** Structural path key (ancestor labels + sibling index) for resilient preset matching */
  pathKey: string;
  /** Display label (with any trailing ':' or ':___' stripped when hasInput is true) */
  label: string;
  /** Normalized leading space count (tabs normalized to 8 spaces) */
  indent: number;
  /** Exact normalized leading spaces string (tabs normalized to 8 spaces) */
  rawIndent: string;
  /** Nesting depth in the parsed tree (0 for top-level nodes) */
  depth: number;
  /** True when the source line ended with a trailing ':' or ':___' */
  hasInput: boolean;
  /** Input control type: 'none', single-line 'text' (':'), or multi-line 'textarea' (':___') */
  inputType: ChecklistInputType;
  /** Whether this node is currently selected/active */
  checked: boolean;
  /** Inline text/textarea input value (used when hasInput is true) */
  value: string;
  /** Nested child nodes directly beneath this node */
  children: ChecklistNode[];
}

export interface PresetNodeState {
  checked: boolean;
  value: string;
}

export interface SavedPreset {
  id: string;
  name: string;
  templateKey: string;
  updatedAt: number;
  entries: Record<string, PresetNodeState>;
}

export interface OutputLine {
  id: string;
  rawIndent: string;
  indent: number;
  text: string;
  boldText: string;
  normalText: string;
}

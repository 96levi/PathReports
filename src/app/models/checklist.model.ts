export type ChecklistInputType = 'none' | 'text' | 'textarea';

export interface RomChoice {
  /** Text preceding the (ROM: ...) group */
  before: string;
  /** Semicolon-separated selectable ROM options */
  options: string[];
  /** Text following the closing ')' of (ROM: ...) */
  after: string;
}

export interface ChecklistNode {
  /** Unique stable identifier for tracking in @for loops and state updates */
  id: string;
  /** Structural path key (ancestor labels + sibling index) for resilient preset matching */
  pathKey: string;
  /** Display label (with any trailing ':' / ':___' and '# note' stripped) */
  label: string;
  /** Optional inline reference notes parsed from '# note1 # note2 ...' (one (i) icon per note, omitted from report output) */
  notes: string[];
  /** Parsed multi-option (ROM: opt1; opt2; ...) metadata when present */
  romChoice: RomChoice | null;
  /** Index of the currently selected ROM option (when romChoice is present) */
  selectedRomIndex: number;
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
  /** True when the source line started with '^' (allows duplicating/removing instances) */
  repeatable: boolean;
  /** Shared group key linking a repeatable template node and its added clones */
  repeatGroupId: string | null;
  /** True for user-added duplicate instances of a repeatable node */
  isClone: boolean;
  /** Nested child nodes directly beneath this node */
  children: ChecklistNode[];
}

export interface PresetNodeState {
  checked: boolean;
  value: string;
  selectedRomIndex?: number;
}

export interface SavedPreset {
  id: string;
  name: string;
  templateKey: string;
  updatedAt: number;
  entries: Record<string, PresetNodeState>;
  /** Number of instances for repeatable groups that have more than 1 instance */
  repeatCounts?: Record<string, number>;
}

export interface NoteSegment {
  type: 'text' | 'link';
  text: string;
  href?: string;
}

export interface OutputLine {
  id: string;
  rawIndent: string;
  indent: number;
  depth: number;
  text: string;
  boldText: string;
  normalText: string;
  /** Additional lines entered in a multi-line textarea (rendered with the same indent as the first line) */
  extraLines: string[];
}

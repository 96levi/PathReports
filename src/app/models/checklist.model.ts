export interface ChecklistNode {
  /** Unique stable identifier for tracking in @for loops and state updates */
  id: string;
  /** Display label (with any trailing ':' stripped when hasInput is true) */
  label: string;
  /** Normalized leading space count (tabs normalized to 8 spaces) */
  indent: number;
  /** Exact normalized leading spaces string (tabs normalized to 8 spaces) */
  rawIndent: string;
  /** Nesting depth in the parsed tree (0 for top-level nodes) */
  depth: number;
  /** True when the source line ended with a trailing ':' */
  hasInput: boolean;
  /** Whether this node is currently selected/active */
  checked: boolean;
  /** Inline text input value (used when hasInput is true) */
  value: string;
  /** Nested child nodes directly beneath this node */
  children: ChecklistNode[];
}

export interface OutputLine {
  id: string;
  rawIndent: string;
  indent: number;
  text: string;
  isUppercase: boolean;
}

import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ChecklistNode } from '../../models/checklist.model';
import { ChecklistService } from '../../services/checklist.service';

@Component({
  selector: 'app-tree-node',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="tree-node"
      [class.is-root]="node().depth === 0"
      [class.is-parent]="hasChildren()"
      [class.is-checked]="node().checked"
    >
      <div class="node-row">
        <input
          type="checkbox"
          class="node-checkbox"
          [id]="checkboxId()"
          [checked]="node().checked"
          (change)="onToggle($event)"
        />

        <label
          class="node-label"
          [for]="checkboxId()"
          [class.is-bold]="node().indent === 0"
        >
          {{ node().label }}
        </label>

        @if (node().inputType === 'text') {
          <input
            type="text"
            class="inline-input"
            [value]="node().value"
            [attr.aria-label]="node().label"
            placeholder="Enter value..."
            (input)="onValueInput($event)"
          />
        }

        @if (hasChildren()) {
          <span class="branch-badge" [class.expanded]="node().checked" aria-hidden="true">
            {{ node().checked ? '▾' : '▸' }} {{ node().children.length }}
          </span>
        }
      </div>

      @if (node().inputType === 'textarea') {
        <textarea
          class="inline-textarea"
          rows="3"
          [value]="node().value"
          [attr.aria-label]="node().label"
          placeholder="Enter details..."
          (input)="onValueInput($event)"
        ></textarea>
      }

      @if (node().checked && hasChildren()) {
        <div class="node-children" role="group" [attr.aria-label]="node().label">
          @for (child of node().children; track child.id) {
            <app-tree-node [node]="child" />
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      .tree-node {
        display: block;
      }

      .tree-node.is-root {
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 10px;
        padding: 0.7rem 0.95rem;
        margin-bottom: 0.65rem;
        transition: border-color 0.15s ease, box-shadow 0.15s ease;
      }

      .tree-node.is-root.is-checked {
        border-color: var(--accent-border, #93c5fd);
        box-shadow: 0 1px 4px rgba(37, 99, 235, 0.08);
      }

      .node-row {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 0.5rem;
        min-height: 1.9rem;
        padding: 0.15rem 0;
      }

      .node-checkbox {
        width: 1.05rem;
        height: 1.05rem;
        margin: 0;
        flex-shrink: 0;
        accent-color: var(--accent, #2563eb);
        cursor: pointer;
      }

      .node-label {
        font-size: 0.94rem;
        line-height: 1.4;
        color: var(--text-primary, #0f172a);
        cursor: pointer;
        user-select: none;
      }

      .tree-node.is-root > .node-row > .node-label {
        font-weight: 600;
        font-size: 0.96rem;
      }

      .node-label.is-bold {
        font-weight: 700;
      }

      .inline-input {
        flex: 1 1 180px;
        min-width: 140px;
        max-width: 420px;
        padding: 0.3rem 0.6rem;
        font-family: inherit;
        font-size: 0.9rem;
        color: var(--text-primary, #0f172a);
        background: var(--surface-input, #f8fafc);
        border: 1px solid var(--border-input, #cbd5e1);
        border-radius: 6px;
        transition: border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
      }

      .inline-input:focus,
      .inline-textarea:focus {
        outline: none;
        background: #ffffff;
        border-color: var(--accent, #2563eb);
        box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.14);
      }

      .inline-textarea {
        display: block;
        width: calc(100% - 1.55rem);
        margin: 0.25rem 0 0.3rem 1.55rem;
        padding: 0.45rem 0.65rem;
        font-family: inherit;
        font-size: 0.9rem;
        line-height: 1.45;
        color: var(--text-primary, #0f172a);
        background: var(--surface-input, #f8fafc);
        border: 1px solid var(--border-input, #cbd5e1);
        border-radius: 6px;
        resize: vertical;
        min-height: 4.5rem;
        transition: border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
      }

      .branch-badge {
        margin-left: auto;
        font-size: 0.74rem;
        font-weight: 600;
        color: var(--text-muted, #64748b);
        background: var(--surface-muted, #f1f5f9);
        padding: 0.1rem 0.45rem;
        border-radius: 999px;
        line-height: 1.4;
      }

      .branch-badge.expanded {
        color: var(--accent, #2563eb);
        background: var(--accent-soft, #eff6ff);
      }

      .node-children {
        margin-left: 0.52rem;
        padding-left: 1.05rem;
        margin-top: 0.25rem;
        border-left: 2px solid var(--border-branch, #e2e8f0);
        display: flex;
        flex-direction: column;
        gap: 0.15rem;
      }
    `,
  ],
})
export class TreeNodeComponent {
  private readonly checklistService = inject(ChecklistService);

  readonly node = input.required<ChecklistNode>();

  readonly checkboxId = computed(() => `chk-${this.node().id}`);
  readonly hasChildren = computed(() => this.node().children.length > 0);

  onToggle(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.checklistService.toggleNode(this.node().id, target.checked);
  }

  onValueInput(event: Event): void {
    const target = event.target as HTMLInputElement | HTMLTextAreaElement;
    this.checklistService.updateNodeValue(this.node().id, target.value);
  }
}

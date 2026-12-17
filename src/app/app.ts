import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { TemplateMenuComponent } from './components/template-menu/template-menu.component';
import { TreeNodeComponent } from './components/tree-node/tree-node.component';
import { TemplateCatalogItem } from './data/template-catalog';
import { ChecklistService } from './services/checklist.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [TreeNodeComponent, TemplateMenuComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly checklist = inject(ChecklistService);

  protected readonly isPrintPreview = signal(false);
  protected readonly isMenuOpen = signal(true);
  protected readonly isEditorOpen = signal(false);
  protected readonly editorDraft = signal(this.checklist.rawTemplate());
  protected readonly copyStatus = signal<'idle' | 'copied' | 'error'>('idle');
  protected readonly isDraggingFile = signal(false);
  protected readonly fileError = signal<string | null>(null);

  private copyResetTimer: ReturnType<typeof setTimeout> | null = null;

  protected togglePrintPreview(): void {
    this.isPrintPreview.update((v) => !v);
  }

  protected toggleMenu(): void {
    this.isMenuOpen.update((v) => !v);
  }

  protected async onSelectCatalogTemplate(item: TemplateCatalogItem): Promise<void> {
    this.fileError.set(null);
    try {
      await this.checklist.loadCatalogTemplate(item);
      this.editorDraft.set(this.checklist.rawTemplate());
      this.isMenuOpen.set(false);
      this.isPrintPreview.set(false);
    } catch {
      this.fileError.set(`Could not load template "${item.name}" (${item.fileName}).`);
    }
  }

  protected toggleEditor(): void {
    const next = !this.isEditorOpen();
    if (next) {
      this.editorDraft.set(this.checklist.rawTemplate());
    }
    this.isEditorOpen.set(next);
  }

  protected onDraftInput(event: Event): void {
    const target = event.target as HTMLTextAreaElement;
    this.editorDraft.set(target.value);
  }

  protected applyTemplateDraft(): void {
    this.fileError.set(null);
    this.checklist.loadTemplate(this.editorDraft(), 'custom-template.txt');
    this.isEditorOpen.set(false);
  }

  protected loadSample(): void {
    this.fileError.set(null);
    this.checklist.loadSampleTemplate();
    this.editorDraft.set(this.checklist.rawTemplate());
  }

  protected onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.readTemplateFile(file);
    }
    input.value = '';
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDraggingFile.set(true);
  }

  protected onDragLeave(event: DragEvent): void {
    if (event.currentTarget === event.target) {
      this.isDraggingFile.set(false);
    }
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDraggingFile.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.readTemplateFile(file);
    }
  }

  protected resetSelections(): void {
    this.checklist.resetSelections();
  }

  protected printReport(): void {
    window.print();
  }

  protected async copyResult(): Promise<void> {
    const ok = await this.checklist.copyOutputToClipboard();
    this.copyStatus.set(ok ? 'copied' : 'error');

    if (this.copyResetTimer !== null) {
      clearTimeout(this.copyResetTimer);
    }
    this.copyResetTimer = setTimeout(() => {
      this.copyStatus.set('idle');
      this.copyResetTimer = null;
    }, 2000);
  }

  private readTemplateFile(file: File): void {
    if (!file.name.toLowerCase().endsWith('.txt') && file.type && file.type !== 'text/plain') {
      this.fileError.set('Please select a plain-text (.txt) checklist template file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      this.fileError.set(null);
      this.checklist.loadTemplate(content, file.name);
      this.editorDraft.set(content);
      this.isPrintPreview.set(false);
    };
    reader.onerror = () => {
      this.fileError.set(`Could not read "${file.name}". Please try again.`);
    };
    reader.readAsText(file, 'utf-8');
  }
}

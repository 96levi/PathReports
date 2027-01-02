import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ContributorsComponent } from './components/contributors/contributors.component';
import { DonationComponent } from './components/donation/donation.component';
import { PresetBarComponent } from './components/preset-bar/preset-bar.component';
import { TemplateMenuComponent } from './components/template-menu/template-menu.component';
import { TreeNodeComponent } from './components/tree-node/tree-node.component';
import { TemplateCatalogItem } from './data/template-catalog';
import { ChecklistService } from './services/checklist.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    TreeNodeComponent,
    TemplateMenuComponent,
    PresetBarComponent,
    DonationComponent,
    ContributorsComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:scroll)': 'onWindowScroll()',
  },
})
export class App implements OnInit {
  protected readonly checklist = inject(ChecklistService);

  protected readonly isPrintPreview = signal(false);
  protected readonly isMenuOpen = signal(true);
  protected readonly isEditorOpen = signal(false);
  protected readonly isDonationOpen = signal(false);
  protected readonly isContributorsOpen = signal(false);
  protected readonly showScrollTop = signal(false);
  protected readonly editorDraft = signal(this.checklist.rawTemplate());
  protected readonly copyStatus = signal<'idle' | 'copied' | 'error'>('idle');
  protected readonly copyTabStatus = signal<'idle' | 'copied' | 'error'>('idle');
  protected readonly isDraggingFile = signal(false);
  protected readonly fileError = signal<string | null>(null);

  private copyResetTimer: ReturnType<typeof setTimeout> | null = null;
  private copyTabResetTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    void this.initSession();
  }

  protected togglePrintPreview(): void {
    this.isPrintPreview.update((v) => !v);
  }

  protected toggleMenu(): void {
    this.isMenuOpen.update((v) => !v);
  }

  protected openDonation(): void {
    this.isDonationOpen.set(true);
  }

  protected closeDonation(): void {
    this.isDonationOpen.set(false);
  }

  protected openContributors(): void {
    this.isContributorsOpen.set(true);
  }

  protected closeContributors(): void {
    this.isContributorsOpen.set(false);
  }

  protected onWindowScroll(): void {
    const shouldShow = typeof window !== 'undefined' && window.scrollY > 240;
    if (this.showScrollTop() !== shouldShow) {
      this.showScrollTop.set(shouldShow);
    }
  }

  protected scrollToTop(): void {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  protected async onSelectCatalogTemplate(item: TemplateCatalogItem): Promise<void> {
    this.fileError.set(null);
    try {
      await this.checklist.loadCatalogTemplate(item);
      this.editorDraft.set(this.checklist.rawTemplate());
      this.isMenuOpen.set(false);
      this.isPrintPreview.set(false);
    } catch {
      this.fileError.set(`Không thể tải mẫu "${item.name}" (${item.fileName}).`);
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
    this.checklist.saveTemplateEdit(this.editorDraft());
    this.isEditorOpen.set(false);
  }

  protected async restoreDefault(): Promise<void> {
    this.fileError.set(null);
    await this.checklist.restoreDefaultTemplate();
    this.editorDraft.set(this.checklist.rawTemplate());
  }

  protected downloadTemplate(): void {
    const content = this.isEditorOpen() ? this.editorDraft() : this.checklist.rawTemplate();
    const rawName = this.checklist.activeFileName() || 'template.txt';
    const fileName = rawName.toLowerCase().endsWith('.txt') ? rawName : `${rawName}.txt`;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  protected loadSample(): void {
    this.fileError.set(null);
    this.checklist.loadSampleTemplate();
    this.editorDraft.set(this.checklist.rawTemplate());
  }

  protected onSavePreset(name: string): void {
    this.checklist.savePreset(name);
  }

  protected onSelectPreset(presetId: string): void {
    this.checklist.applyPreset(presetId);
  }

  protected onDeletePreset(presetId: string): void {
    this.checklist.deletePreset(presetId);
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

  protected async copyTabResult(): Promise<void> {
    const ok = await this.checklist.copyPlainTextToClipboard();
    this.copyTabStatus.set(ok ? 'copied' : 'error');

    if (this.copyTabResetTimer !== null) {
      clearTimeout(this.copyTabResetTimer);
    }
    this.copyTabResetTimer = setTimeout(() => {
      this.copyTabStatus.set('idle');
      this.copyTabResetTimer = null;
    }, 2000);
  }

  private async initSession(): Promise<void> {
    try {
      const restored = await this.checklist.restoreSession();
      this.editorDraft.set(this.checklist.rawTemplate());
      if (restored) {
        this.isMenuOpen.set(false);
      }
    } catch {
      // Fall back silently to default sample template
    }
  }

  private readTemplateFile(file: File): void {
    if (!file.name.toLowerCase().endsWith('.txt') && file.type && file.type !== 'text/plain') {
      this.fileError.set('Vui lòng chọn tệp văn bản thuần (.txt).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      this.fileError.set(null);
      this.checklist.loadTemplate(content, file.name, null, { persistAsOverride: true });
      this.editorDraft.set(content);
      this.isMenuOpen.set(false);
      this.isPrintPreview.set(false);
    };
    reader.onerror = () => {
      this.fileError.set(`Không thể đọc tệp "${file.name}". Vui lòng thử lại.`);
    };
    reader.readAsText(file, 'utf-8');
  }
}

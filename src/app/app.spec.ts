import { TestBed } from '@angular/core/testing';
import { App } from './app';
import {
  ChecklistService,
  parseChecklistText,
  parseNoteSegments,
} from './services/checklist.service';

describe('App & ChecklistService', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('should create the app and render PathReports heading', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('PathReports');
  });

  it('should parse indentation, normalize tabs to 8 spaces, and detect trailing colons only', () => {
    const template = [
      'MÔ TẢ ĐẠI THỂ',
      '        Kích thước u:',
      '\tĐộ 1: Biệt hóa rõ',
      '\t\tChi tiết sâu hơn:',
      'KẾT LUẬN',
    ].join('\n');

    const tree = parseChecklistText(template);
    expect(tree.length).toBe(2);
    expect(tree[0].label).toBe('MÔ TẢ ĐẠI THỂ');
    expect(tree[0].indent).toBe(0);
    expect(tree[0].children.length).toBe(2);

    const sizeNode = tree[0].children[0];
    expect(sizeNode.label).toBe('Kích thước u');
    expect(sizeNode.hasInput).toBeTrue();
    expect(sizeNode.indent).toBe(8);
    expect(sizeNode.rawIndent).toBe('        ');

    const gradeNode = tree[0].children[1];
    expect(gradeNode.label).toBe('Độ 1: Biệt hóa rõ');
    expect(gradeNode.hasInput).toBeFalse();
    expect(gradeNode.indent).toBe(8);
    expect(gradeNode.rawIndent).toBe('        ');
    expect(gradeNode.children.length).toBe(1);
    expect(gradeNode.children[0].label).toBe('Chi tiết sâu hơn');
    expect(gradeNode.children[0].indent).toBe(16);
    expect(gradeNode.children[0].hasInput).toBeTrue();
  });

  it('should normalize non-breaking spaces (U+00A0) used for indentation in uploaded .txt files', () => {
    const nbsp8 = '\u00A0'.repeat(8);
    const template = [
      `+Vị trí khối u${nbsp8}`,
      `${nbsp8}Nửa gần của ruột thừa${nbsp8}`,
      `${nbsp8}${nbsp8}+Sự xâm lấn của u tới gốc ruột thừa${nbsp8}`,
      `${nbsp8}${nbsp8}${nbsp8}Không thể xác định:${nbsp8}`,
    ].join('\n');

    const tree = parseChecklistText(template);
    expect(tree.length).toBe(1);
    expect(tree[0].label).toBe('+Vị trí khối u');
    expect(tree[0].children.length).toBe(1);
    expect(tree[0].children[0].indent).toBe(8);
    expect(tree[0].children[0].rawIndent).toBe('        ');
    expect(tree[0].children[0].children[0].indent).toBe(16);
    const leaf = tree[0].children[0].children[0].children[0];
    expect(leaf.indent).toBe(24);
    expect(leaf.label).toBe('Không thể xác định');
    expect(leaf.hasInput).toBeTrue();
  });

  it('should bold only top-level lines (indent === 0) and keep text after trailing colon regular weight', () => {
    const service = TestBed.inject(ChecklistService);
    service.loadTemplate(
      [
        'Thủ thuật/Phẫu thuật',
        '        UPPERCASE CHILD',
        '        SECOND CHILD',
        'Bệnh phẩm:',
        'Mã block:',
      ].join('\n'),
      'bold-test.txt'
    );

    const [firstRoot, specimenRoot, blockRoot] = service.nodes();
    service.toggleNode(firstRoot.id, true);
    service.toggleNode(firstRoot.children[0].id, true);
    service.toggleNode(firstRoot.children[1].id, true);
    service.updateNodeValue(specimenRoot.id, 'Ruột thừa dài 7 cm');
    service.toggleNode(blockRoot.id, true);

    const lines = service.activeOutputLines();
    expect(lines.map((l) => [l.boldText, l.normalText])).toEqual([
      ['Thủ thuật/Phẫu thuật', ''],
      ['', 'UPPERCASE CHILD'],
      ['', 'SECOND CHILD'],
      ['Bệnh phẩm:', ' Ruột thừa dài 7 cm'],
      ['Mã block:', ''],
    ]);
    expect(service.htmlOutput()).toBe(
      `<div><p style="margin:0;font-family:'Times New Roman',Times,serif;font-size:12pt;"><strong>Thủ thuật/Phẫu thuật</strong></p><p style="margin:0 0 0 24pt;font-family:'Times New Roman',Times,serif;font-size:12pt;">UPPERCASE CHILD</p><p style="margin:0 0 0 24pt;font-family:'Times New Roman',Times,serif;font-size:12pt;">SECOND CHILD</p><p style="margin:0;font-family:'Times New Roman',Times,serif;font-size:12pt;"><strong>Bệnh phẩm:</strong> Ruột thừa dài 7 cm</p><p style="margin:0;font-family:'Times New Roman',Times,serif;font-size:12pt;"><strong>Mã block:</strong></p></div>`
    );
  });

  it('should parse trailing :___ as a textarea input and format multi-line output cleanly', () => {
    const service = TestBed.inject(ChecklistService);
    service.loadTemplate(['Bàn luận:___', '        Ghi chú thêm:___'].join('\n'), 'textarea.txt');

    const root = service.nodes()[0];
    const child = root.children[0];
    expect(root.label).toBe('Bàn luận');
    expect(root.hasInput).toBeTrue();
    expect(root.inputType).toBe('textarea');
    expect(child.label).toBe('Ghi chú thêm');
    expect(child.inputType).toBe('textarea');

    service.updateNodeValue(root.id, 'Dòng 1\nDòng 2');
    service.updateNodeValue(child.id, 'Chi tiết A\nChi tiết B');

    expect(service.plainTextOutput()).toBe(
      'Bàn luận: Dòng 1\nDòng 2\n\tGhi chú thêm: Chi tiết A\n\tChi tiết B'
    );
    expect(service.htmlOutput()).toBe(
      `<div><p style="margin:0;font-family:'Times New Roman',Times,serif;font-size:12pt;"><strong>Bàn luận:</strong> Dòng 1<br>Dòng 2</p><p style="margin:0 0 0 24pt;font-family:'Times New Roman',Times,serif;font-size:12pt;">Ghi chú thêm: Chi tiết A<br>Chi tiết B</p></div>`
    );

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const renderedLines = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.output-line')
    );
    expect(renderedLines.length).toBe(4);
    expect(renderedLines[2].style.marginLeft).toBe('24px');
    expect(renderedLines[3].style.marginLeft).toBe('24px');
    expect(renderedLines[3].textContent).toBe('Chi tiết B');
  });

  it('should render the template menu and load a catalog template via lazy module import', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const cards = compiled.querySelectorAll('.template-card');
    expect(cards.length).toBeGreaterThanOrEqual(11);
    expect(compiled.textContent).toContain('Tế bào học');
    expect(compiled.textContent).toContain('Mô bệnh học');
    expect(compiled.textContent).toContain('Appendix');

    const service = TestBed.inject(ChecklistService);
    const lymphNode = service.catalogTemplates.find((t) => t.id === 'cytology/who-lymph-node');
    expect(lymphNode).toBeDefined();
    await service.loadCatalogTemplate(lymphNode!);
    expect(service.activeTemplateId()).toBe('cytology/who-lymph-node');
    expect(service.nodes().length).toBeGreaterThan(0);
  });

  it('should persist template edits in localStorage and restore defaults cleanly', async () => {
    const service = TestBed.inject(ChecklistService);
    const appendix = service.catalogTemplates.find((t) => t.id === 'histology/appendix')!;
    await service.loadCatalogTemplate(appendix);
    const originalText = service.rawTemplate();

    service.saveTemplateEdit('CUSTOM HEADER\n        Custom item:');
    expect(service.hasTemplateOverride()).toBeTrue();
    expect(service.nodes()[0].label).toBe('CUSTOM HEADER');

    // Switching away and back loads the saved localStorage edit
    const thyroid = service.catalogTemplates.find((t) => t.id === 'cytology/bethesda-thyroid')!;
    await service.loadCatalogTemplate(thyroid);
    await service.loadCatalogTemplate(appendix);
    expect(service.rawTemplate()).toBe('CUSTOM HEADER\n        Custom item:');
    expect(service.hasTemplateOverride()).toBeTrue();

    // Restoring default clears the override and reloads built-in content
    await service.restoreDefaultTemplate();
    expect(service.hasTemplateOverride()).toBeFalse();
    expect(service.rawTemplate()).toBe(originalText);
  });

  it('should save, isolate per template, apply, update, and delete named prefilled presets', () => {
    const service = TestBed.inject(ChecklistService);
    service.loadTemplate(
      ['MÔ TẢ ĐẠI THỂ', '        Kích thước u:', '        Ranh giới rõ'].join('\n'),
      'case-a.txt'
    );

    const rootA = service.nodes()[0];
    service.toggleNode(rootA.id, true);
    service.updateNodeValue(rootA.children[0].id, '1.5 cm');
    const benignPreset = service.savePreset('Benign Small');
    expect(benignPreset).not.toBeNull();

    service.resetSelections();
    service.toggleNode(rootA.id, true);
    service.toggleNode(rootA.children[1].id, true);
    const clearPreset = service.savePreset('Clear Margin');
    expect(clearPreset).not.toBeNull();
    expect(service.currentTemplatePresets().length).toBe(2);

    // Switching to another template isolates presets
    service.loadTemplate('OTHER TEMPLATE\n        Option A', 'case-b.txt');
    expect(service.currentTemplatePresets().length).toBe(0);

    // Switching back restores case-a presets and applies Benign Small accurately
    service.loadTemplate(
      ['MÔ TẢ ĐẠI THỂ', '        Kích thước u:', '        Ranh giới rõ'].join('\n'),
      'case-a.txt'
    );
    expect(service.currentTemplatePresets().length).toBe(2);
    expect(service.applyPreset(benignPreset!.id)).toBeTrue();
    expect(service.plainTextOutput()).toBe('MÔ TẢ ĐẠI THỂ: Kích thước u: 1.5 cm');

    // Deleting a preset removes it from storage
    service.deletePreset(clearPreset!.id);
    expect(service.currentTemplatePresets().length).toBe(1);
  });

  it('should extract single and multiple # inline notes as separate (i) tooltips, omit them from output, and parse clickable URLs', () => {
    const service = TestBed.inject(ChecklistService);
    service.loadTemplate(
      [
        'CAP v5.1.0.0\u00A0# https://www.cap.org/doc.pdf?download=true',
        'Kích thước u: # Measure greatest dimension (see https://example.com/guide#p2). # Note 2 # Note 3',
        'https://tumourclassification.iarc.who.int/chapters/70/5#sec1',
      ].join('\n'),
      'notes.txt'
    );

    const [capNode, sizeNode, urlNode] = service.nodes();
    expect(capNode.label).toBe('CAP v5.1.0.0');
    expect(capNode.notes).toEqual(['https://www.cap.org/doc.pdf?download=true']);
    expect(sizeNode.label).toBe('Kích thước u');
    expect(sizeNode.inputType).toBe('text');
    expect(sizeNode.notes).toEqual([
      'Measure greatest dimension (see https://example.com/guide#p2).',
      'Note 2',
      'Note 3',
    ]);
    expect(urlNode.label).toBe('https://tumourclassification.iarc.who.int/chapters/70/5#sec1');
    expect(urlNode.notes).toEqual([]);

    const segments = parseNoteSegments(sizeNode.notes[0]);
    expect(segments).toEqual([
      { type: 'text', text: 'Measure greatest dimension (see ' },
      {
        type: 'link',
        text: 'https://example.com/guide#p2',
        href: 'https://example.com/guide#p2',
      },
      { type: 'text', text: ').' },
    ]);

    const multilineSegments = parseNoteSegments('Dòng 1\\nXem https://cap.org/a.pdf\\nDòng 3');
    expect(multilineSegments).toEqual([
      { type: 'text', text: 'Dòng 1\nXem ' },
      { type: 'link', text: 'https://cap.org/a.pdf', href: 'https://cap.org/a.pdf' },
      { type: 'text', text: '\nDòng 3' },
    ]);

    service.toggleNode(capNode.id, true);
    service.updateNodeValue(sizeNode.id, '3 cm');
    expect(service.plainTextOutput()).toBe('CAP v5.1.0.0\nKích thước u: 3 cm');

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const triggers = compiled.querySelectorAll<HTMLButtonElement>('button.note-trigger');
    expect(triggers.length).toBe(4);
    const links = compiled.querySelectorAll<HTMLAnchorElement>('a.note-link');
    expect(links.length).toBe(2);
    expect(links[0].href).toContain('https://www.cap.org/doc.pdf?download=true');
    expect(links[0].target).toBe('_blank');
  });

  it('should parse multi-option (ROM: ...; ...) pills, auto-check on click, format selected ROM, and persist in presets', () => {
    const service = TestBed.inject(ChecklistService);
    service.loadTemplate(
      [
        'Phân nhóm:',
        '        KHÔNG ĐIỂN HÌNH (ATYPIA) (ROM: 22% [13-30]; Bệnh nhi: 28% [11-54])',
        '        KHÔNG ĐỦ ĐỂ CHẨN ĐOÁN (ROM: FNAB 0-16%; Sputum 0–100%; BW 38–81%; BB 0–75%), lý do:',
        '        LÀNH TÍNH (ROM: 5% [2-16])',
      ].join('\n'),
      'rom.txt'
    );

    const root = service.nodes()[0];
    const [ausNode, ndNode, benignNode] = root.children;

    expect(ausNode.romChoice?.options).toEqual(['22% [13-30]', 'Bệnh nhi: 28% [11-54]']);
    expect(ndNode.romChoice?.options).toEqual([
      'FNAB 0-16%',
      'Sputum 0–100%',
      'BW 38–81%',
      'BB 0–75%',
    ]);
    expect(ndNode.inputType).toBe('text');
    expect(benignNode.romChoice).toBeNull();

    service.toggleNode(root.id, true);
    service.selectRomOption(ausNode.id, 1);
    service.selectRomOption(ndNode.id, 2);
    service.updateNodeValue(ndNode.id, 'Ít tế bào');

    expect(service.plainTextOutput()).toBe(
      [
        'Phân nhóm:',
        '\tKHÔNG ĐIỂN HÌNH (ATYPIA) (ROM: Bệnh nhi: 28% [11-54])',
        '\tKHÔNG ĐỦ ĐỂ CHẨN ĐOÁN (ROM: BW 38–81%), lý do: Ít tế bào',
      ].join('\n')
    );

    const preset = service.savePreset('Pediatric + BW');
    expect(preset).not.toBeNull();
    service.resetSelections();
    expect(service.activeCount()).toBe(0);

    service.applyPreset(preset!.id);
    expect(service.plainTextOutput()).toContain('(ROM: Bệnh nhi: 28% [11-54])');
    expect(service.plainTextOutput()).toContain('(ROM: BW 38–81%), lý do: Ít tế bào');
  });

  it('should render footer with Cộng sự and Ủng hộ dự án links that open their components', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const footer = compiled.querySelector('footer.app-footer');
    expect(footer?.textContent).toContain('Bs. Lê Vĩ');
    expect(footer?.textContent).toContain('cộng sự');
    expect(footer?.textContent).toContain('Ủng hộ dự án');

    const links = Array.from(compiled.querySelectorAll<HTMLButtonElement>('button.footer-link'));
    const contributorsBtn = links.find((b) => b.textContent?.toLowerCase().includes('cộng sự'));
    const donationBtn = links.find((b) => b.textContent?.includes('Ủng hộ dự án'));

    contributorsBtn?.click();
    fixture.detectChanges();
    const contributorsEl = compiled.querySelector('app-contributors');
    expect(contributorsEl?.textContent).toContain('Bệnh viện Hùng Vương Gia Lai');
    expect(contributorsEl?.textContent).toContain('PGS. TS. Đặng Công Thuận');

    donationBtn?.click();
    fixture.detectChanges();
    const qrImg = compiled.querySelector<HTMLImageElement>('app-donation img.qr-image');
    expect(qrImg).not.toBeNull();
    expect(qrImg?.getAttribute('src')).toBe('bank.jpg');
  });

  it('should inline a single answer for last-level questions and keep multi-line format for multiple answers or subquestions', () => {
    const service = TestBed.inject(ChecklistService);
    service.loadTemplate(
      [
        'KHỐI U',
        '        Độ mô học',
        '                G1, biệt hóa tốt',
        '                G2, biệt hóa vừa',
        '                Khác:',
        '        Phẫu thuật:',
        '                Cắt toàn bộ tuyến giáp',
        '                Cắt thùy phải',
        '        Xâm lấn dưới niêm mạc',
        '                Không tìm thấy',
        '                Có',
        '                        Độ sâu:',
        'BÀN LUẬN',
        '        Bàn luận:___',
      ].join('\n'),
      'inline-single.txt'
    );

    const [tumorRoot, discussionRoot] = service.nodes();
    const [gradeQ, surgeryQ, submucosaQ] = tumorRoot.children;

    service.toggleNode(tumorRoot.id, true);
    service.toggleNode(gradeQ.id, true);
    service.toggleNode(gradeQ.children[1].id, true); // Single answer: G2
    service.toggleNode(surgeryQ.id, true);
    service.toggleNode(surgeryQ.children[0].id, true); // Single answer on trailing-colon question
    service.toggleNode(submucosaQ.id, true);
    service.toggleNode(submucosaQ.children[0].id, true); // Parent has subquestion ('Có'), should stay multi-line
    service.toggleNode(discussionRoot.id, true);
    service.updateNodeValue(discussionRoot.children[0].id, 'Theo dõi thêm'); // Textarea child stays multi-line

    expect(service.plainTextOutput()).toBe(
      [
        'KHỐI U',
        '\tĐộ mô học: G2, biệt hóa vừa',
        '\tPhẫu thuật: Cắt toàn bộ tuyến giáp',
        '\tXâm lấn dưới niêm mạc',
        '\t\tKhông tìm thấy',
        'BÀN LUẬN',
        '\tBàn luận: Theo dõi thêm',
      ].join('\n')
    );

    // Selecting a second answer on Độ mô học switches it back to multi-line format
    service.updateNodeValue(gradeQ.children[2].id, 'ổ G3');
    expect(service.plainTextOutput()).toContain(
      '\tĐộ mô học\n\t\tG2, biệt hóa vừa\n\t\tKhác: ổ G3'
    );
  });

  it('should support ^ repeatable questions with duplication, removal, independent output, and preset persistence', () => {
    const service = TestBed.inject(ChecklistService);
    service.loadTemplate(
      [
        'KHỐI U',
        '        ^Đặc điểm khối u # Ghi chú đa ổ',
        '                Mã khối u:',
        '                Vị trí khối u:',
        '                        Thùy phải',
        '                        Thùy trái',
      ].join('\n'),
      'repeat.txt'
    );

    const root = service.nodes()[0];
    const firstTumor = root.children[0];
    expect(firstTumor.label).toBe('Đặc điểm khối u');
    expect(firstTumor.repeatable).toBeTrue();
    expect(firstTumor.notes).toEqual(['Ghi chú đa ổ']);

    // Cannot remove the only remaining instance
    service.removeNodeInstance(firstTumor.id);
    expect(service.nodes()[0].children.length).toBe(1);

    // Fill first tumor and duplicate it
    service.toggleNode(root.id, true);
    service.toggleNode(firstTumor.id, true);
    service.updateNodeValue(firstTumor.children[0].id, 'U1');
    service.toggleNode(firstTumor.children[1].id, true);
    service.toggleNode(firstTumor.children[1].children[0].id, true);

    service.duplicateNode(firstTumor.id);
    const updatedRoot = service.nodes()[0];
    expect(updatedRoot.children.length).toBe(2);

    const secondTumor = updatedRoot.children[1];
    expect(secondTumor.checked).toBeTrue();
    expect(secondTumor.isClone).toBeTrue();
    service.updateNodeValue(secondTumor.children[0].id, 'U2');
    service.toggleNode(secondTumor.children[1].id, true);
    service.toggleNode(secondTumor.children[1].children[1].id, true);

    const expectedOutput = [
      'KHỐI U',
      '\tĐặc điểm khối u',
      '\t\tMã khối u: U1',
      '\t\tVị trí khối u: Thùy phải',
      '\tĐặc điểm khối u',
      '\t\tMã khối u: U2',
      '\t\tVị trí khối u: Thùy trái',
    ].join('\n');
    expect(service.plainTextOutput()).toBe(expectedOutput);

    // Save preset with 2 instances, reset, and re-apply
    const preset = service.savePreset('Hai ổ u');
    expect(preset?.repeatCounts).toBeDefined();

    service.resetSelections();
    expect(service.nodes()[0].children.length).toBe(1);

    expect(service.applyPreset(preset!.id)).toBeTrue();
    expect(service.nodes()[0].children.length).toBe(2);
    expect(service.plainTextOutput()).toBe(expectedOutput);

    // Remove second instance cleanly
    service.removeNodeInstance(service.nodes()[0].children[1].id);
    expect(service.nodes()[0].children.length).toBe(1);
    expect(service.plainTextOutput()).not.toContain('Mã khối u: U2');
  });

  it('should omit inactive branches, auto-check on input, and format rich HTML & plain text output', () => {
    const service = TestBed.inject(ChecklistService);
    service.loadTemplate(
      ['MÔ TẢ ĐẠI THỂ', '  Kích thước u:', '  Màu sắc', '    Trắng xám'].join('\n'),
      'test.txt'
    );

    const root = service.nodes()[0];
    const sizeNode = root.children[0];
    const colorNode = root.children[1];
    const whiteNode = colorNode.children[0];

    // Typing into a child auto-checks it, but while parent is unchecked it stays omitted
    service.updateNodeValue(sizeNode.id, '2.5 cm');
    service.toggleNode(whiteNode.id, true);
    expect(service.activeOutputLines().length).toBe(0);

    // Checking the root exposes active child sizeNode, but not whiteNode (colorNode still unchecked)
    service.toggleNode(root.id, true);
    expect(service.plainTextOutput()).toBe('MÔ TẢ ĐẠI THỂ\n\tKích thước u: 2.5 cm');
    expect(service.htmlOutput()).toBe(
      `<div><p style="margin:0;font-family:'Times New Roman',Times,serif;font-size:12pt;"><strong>MÔ TẢ ĐẠI THỂ</strong></p><p style="margin:0 0 0 24pt;font-family:'Times New Roman',Times,serif;font-size:12pt;">Kích thước u: 2.5 cm</p></div>`
    );
  });
});

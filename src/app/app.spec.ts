import { TestBed } from '@angular/core/testing';
import { App } from './app';
import {
  ChecklistService,
  isAllUppercase,
  parseChecklistText,
} from './services/checklist.service';

describe('App & ChecklistService', () => {
  beforeEach(async () => {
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

  it('should detect Unicode-aware uppercase strings including Vietnamese', () => {
    expect(isAllUppercase('CHẨN ĐOÁN GIẢI PHẪU BỆNH')).toBeTrue();
    expect(isAllUppercase('MÔ TẢ ĐẠI THỂ:')).toBeTrue();
    expect(isAllUppercase('Độ 1: Biệt hóa rõ')).toBeFalse();
    expect(isAllUppercase('123 - 456')).toBeFalse();
    expect(isAllUppercase('   ')).toBeFalse();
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
    expect(service.plainTextOutput()).toBe('MÔ TẢ ĐẠI THỂ\n  Kích thước u: 2.5 cm');
    expect(service.htmlOutput()).toBe(
      '<div><div><strong>MÔ TẢ ĐẠI THỂ</strong></div><div>&nbsp;&nbsp;Kích thước u: 2.5 cm</div></div>'
    );
  });
});

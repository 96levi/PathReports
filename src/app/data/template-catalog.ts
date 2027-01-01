// Auto-generated from src/template/**/*.txt by scripts/generate-template-manifest.mjs
// Run "npm run sync-templates" after adding or renaming template files.

export interface TemplateCatalogItem {
  id: string;
  name: string;
  category: string;
  fileName: string;
  load: () => Promise<string>;
}

export const TEMPLATE_CATALOG: readonly TemplateCatalogItem[] = [
  {
    id: "cytology/bethesda-thyroid",
    name: "Bethesda — Thyroid",
    category: "Cytology",
    fileName: "bethesda-thyroid.txt",
    load: () => import('./templates/cytology/bethesda-thyroid').then((m) => m.default),
  },
  {
    id: "cytology/cap-cervix",
    name: "CAP — Cervix",
    category: "Cytology",
    fileName: "cap-cervix.txt",
    load: () => import('./templates/cytology/cap-cervix').then((m) => m.default),
  },
  {
    id: "cytology/issfc-fluid",
    name: "ISSFC — Fluid",
    category: "Cytology",
    fileName: "issfc-fluid.txt",
    load: () => import('./templates/cytology/issfc-fluid').then((m) => m.default),
  },
  {
    id: "cytology/milan-salivary",
    name: "Milan — Salivary",
    category: "Cytology",
    fileName: "milan-salivary.txt",
    load: () => import('./templates/cytology/milan-salivary').then((m) => m.default),
  },
  {
    id: "cytology/paris-urine",
    name: "Paris — Urine",
    category: "Cytology",
    fileName: "paris-urine.txt",
    load: () => import('./templates/cytology/paris-urine').then((m) => m.default),
  },
  {
    id: "cytology/who-breast",
    name: "WHO — Breast",
    category: "Cytology",
    fileName: "who-breast.txt",
    load: () => import('./templates/cytology/who-breast').then((m) => m.default),
  },
  {
    id: "cytology/who-cyto",
    name: "WHO — Cyto",
    category: "Cytology",
    fileName: "who-cyto.txt",
    load: () => import('./templates/cytology/who-cyto').then((m) => m.default),
  },
  {
    id: "cytology/who-lung",
    name: "WHO — Lung",
    category: "Cytology",
    fileName: "who-lung.txt",
    load: () => import('./templates/cytology/who-lung').then((m) => m.default),
  },
  {
    id: "cytology/who-lymph-node",
    name: "WHO — Lymph Node",
    category: "Cytology",
    fileName: "who-lymph-node.txt",
    load: () => import('./templates/cytology/who-lymph-node').then((m) => m.default),
  },
  {
    id: "cytology/who-soft-tissue",
    name: "WHO — Soft Tissue",
    category: "Cytology",
    fileName: "who-soft-tissue.txt",
    load: () => import('./templates/cytology/who-soft-tissue').then((m) => m.default),
  },
  {
    id: "histology/appendix-net",
    name: "Appendix NET",
    category: "Histology",
    fileName: "appendix-net.txt",
    load: () => import('./templates/histology/appendix-net').then((m) => m.default),
  },
  {
    id: "histology/appendix",
    name: "Appendix",
    category: "Histology",
    fileName: "appendix.txt",
    load: () => import('./templates/histology/appendix').then((m) => m.default),
  },
  {
    id: "histology/breast-invasive-bx",
    name: "Breast Invasive Bx",
    category: "Histology",
    fileName: "breast-invasive-bx.txt",
    load: () => import('./templates/histology/breast-invasive-bx').then((m) => m.default),
  },
  {
    id: "histology/breast-invasive-res",
    name: "Breast Invasive Res",
    category: "Histology",
    fileName: "breast-invasive-res.txt",
    load: () => import('./templates/histology/breast-invasive-res').then((m) => m.default),
  },
  {
    id: "histology/colon-ex-res",
    name: "Colon Ex Res",
    category: "Histology",
    fileName: "colon-ex-res.txt",
    load: () => import('./templates/histology/colon-ex-res').then((m) => m.default),
  },
  {
    id: "histology/colon-rectum-bmk",
    name: "Colon Rectum Bmk",
    category: "Histology",
    fileName: "colon-rectum-bmk.txt",
    load: () => import('./templates/histology/colon-rectum-bmk').then((m) => m.default),
  },
  {
    id: "histology/esophagus",
    name: "Esophagus",
    category: "Histology",
    fileName: "esophagus.txt",
    load: () => import('./templates/histology/esophagus').then((m) => m.default),
  },
  {
    id: "histology/ovary-ft-perit",
    name: "Ovary Ft Perit",
    category: "Histology",
    fileName: "ovary-ft-perit.txt",
    load: () => import('./templates/histology/ovary-ft-perit').then((m) => m.default),
  },
  {
    id: "histology/thyroid",
    name: "Thyroid",
    category: "Histology",
    fileName: "thyroid.txt",
    load: () => import('./templates/histology/thyroid').then((m) => m.default),
  },
  {
    id: "histology/uterine-sarcoma",
    name: "Uterine Sarcoma",
    category: "Histology",
    fileName: "uterine-sarcoma.txt",
    load: () => import('./templates/histology/uterine-sarcoma').then((m) => m.default),
  }
];

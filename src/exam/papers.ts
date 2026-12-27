/**
 * Question lists for the fixed papers. A paper is exactly these ids, so adding
 * questions to the banks never changes it.
 *
 * To change a paper, edit its list and raise `rev`: results remember the
 * revision, and scores from different revisions are not compared.
 */
export interface PaperDef {
  /** Permanent: saved results and links use it. */
  id: string;
  rev: number;
  /** Exactly 40 question ids, following the real exam's chapter weighting. */
  questions: readonly string[];
}

export const PAPERS: readonly PaperDef[] = [
  {
    id: 'paper-1',
    rev: 2,
    questions: [
      'q005', 'ec01', 'q001', 'q002', 'q007', 'q009', 'q057', 'q010', 'ec02', 'q015',
      'q012', 'q013', 'ec03', 'q011', 'q021', 'ea28', 'q019', 'q020', 'ec04', 'q029',
      'q028', 'q032', 'q031', 'q036', 'q023', 'q025', 'q026', 'q024', 'q058', 'q038',
      'q041', 'q043', 'q039', 'eb31', 'q047', 'q045', 'ec05', 'ec06', 'q050', 'q049',
    ],
  },
  {
    id: 'paper-2',
    rev: 2,
    questions: [
      'q060', 'ec07', 'q004', 'q003', 'q008', 'ea09', 'ec08', 'ec09', 'ec10', 'q016',
      'q014', 'q017', 'ec11', 'ec12', 'ea30', 'ec13', 'q022', 'ea24', 'ec14', 'q030',
      'eb09', 'q033', 'q034', 'q035', 'eb07', 'eb11', 'eb05', 'eb10', 'eb12', 'q042',
      'eb18', 'ec15', 'q048', 'ec16', 'ec17', 'ec18', 'ec19', 'ec20', 'ea32', 'ea34',
    ],
  },
  {
    id: 'paper-3',
    rev: 2,
    questions: [
      'ea05', 'ea11', 'ea06', 'ea01', 'ea07', 'ea10', 'ea08', 'ea12', 'ea13', 'ec21',
      'ea14', 'ea19', 'ea22', 'ea21', 'ea23', 'ea25', 'ea29', 'ea26', 'ec22', 'eb08',
      'eb16', 'eb14', 'ec23', 'eb17', 'eb02', 'eb06', 'eb01', 'eb04', 'eb03', 'eb24',
      'eb19', 'eb25', 'eb26', 'eb29', 'ec24', 'eb20', 'eb23', 'eb22', 'ea31', 'ea33',
    ],
  },
];

/**
 * The whole pool, in order, before papers had fixed lists. Attempts saved back
 * then hold only a seed, and this rebuilds their questions. Never edit it.
 */
export const LEGACY_POOL: readonly string[] = [
  'q001', 'q002', 'q003', 'q004', 'q005', 'q006', 'q007', 'q008', 'q009', 'q010',
  'q011', 'q012', 'q013', 'q014', 'q015', 'q016', 'q017', 'q018', 'q019', 'q020',
  'q021', 'q022', 'q023', 'q024', 'q025', 'q026', 'q027', 'q028', 'q029', 'q030',
  'q031', 'q032', 'q033', 'q034', 'q035', 'q036', 'q037', 'q038', 'q039', 'q040',
  'q041', 'q042', 'q043', 'q044', 'q045', 'q046', 'q047', 'q048', 'q049', 'q050',
  'q057', 'q058', 'q060', 'ea01', 'ea02', 'ea03', 'ea04', 'ea05', 'ea06', 'ea07',
  'ea08', 'ea09', 'ea10', 'ea11', 'ea12', 'ea13', 'ea14', 'ea15', 'ea16', 'ea17',
  'ea18', 'ea19', 'ea20', 'ea21', 'ea22', 'ea23', 'ea24', 'ea25', 'ea26', 'ea27',
  'ea28', 'ea29', 'ea30', 'ea31', 'ea32', 'ea33', 'ea34', 'eb01', 'eb02', 'eb03',
  'eb04', 'eb05', 'eb06', 'eb07', 'eb08', 'eb09', 'eb10', 'eb11', 'eb12', 'eb13',
  'eb14', 'eb15', 'eb16', 'eb17', 'eb18', 'eb19', 'eb20', 'eb21', 'eb22', 'eb23',
  'eb24', 'eb25', 'eb26', 'eb27', 'eb28', 'eb29', 'eb30', 'eb31', 'eb32', 'eb33',
];

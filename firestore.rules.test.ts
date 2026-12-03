// Suite de validation conceptuelle pour les 12 payloads malveillants ZEMOAP
// Exécutable avec @firebase/rules-unit-testing dans un environnement émulateur Firestore.

export interface SecurityTestCase {
  id: string;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  authUid: string;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 'DD-01',
    name: 'Lecture inter-comptes sur products',
    operation: 'list',
    path: 'users/uid_A/products',
    authUid: 'uid_B',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    name: 'Usurpation ownerId à la création',
    operation: 'create',
    path: 'users/uid_A/products/prod_1',
    authUid: 'uid_A',
    emailVerified: true,
    payload: { ownerId: 'uid_B', reference: 'REF-1', name: 'Gilet' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    name: 'Écriture par utilisateur non vérifié',
    operation: 'create',
    path: 'users/uid_A/entries/ent_1',
    authUid: 'uid_A',
    emailVerified: false,
    payload: { ownerId: 'uid_A' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    name: 'Champ fantôme isAdmin sur Product',
    operation: 'create',
    path: 'users/uid_A/products/prod_shadow',
    authUid: 'uid_A',
    emailVerified: true,
    payload: { ownerId: 'uid_A', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    name: 'ID invalide avec caractères spéciaux',
    operation: 'create',
    path: 'users/uid_A/products/bad$id!',
    authUid: 'uid_A',
    emailVerified: true,
    payload: { ownerId: 'uid_A' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    name: 'StockExit avec productId inexistant',
    operation: 'create',
    path: 'users/uid_A/exits/exit_orphan',
    authUid: 'uid_A',
    emailVerified: true,
    payload: { ownerId: 'uid_A', productId: 'non_existent_id', quantity: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    name: 'Double transfert sur TransitOrder déjà transféré',
    operation: 'update',
    path: 'users/uid_A/transitOrders/ord_1',
    authUid: 'uid_A',
    emailVerified: true,
    payload: { transferredEntryId: 'ent_duplicate' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    name: 'Transfert factice sans création atomique dans entries',
    operation: 'update',
    path: 'users/uid_A/transitOrders/ord_2',
    authUid: 'uid_A',
    emailVerified: true,
    payload: { transferredEntryId: 'missing_entry_id' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    name: 'createdAt rétrodaté sur AdSpend',
    operation: 'create',
    path: 'users/uid_A/adSpends/ad_1',
    authUid: 'uid_A',
    emailVerified: true,
    payload: { ownerId: 'uid_A', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    name: 'Modification du champ immuable createdAt',
    operation: 'update',
    path: 'users/uid_A/products/prod_1',
    authUid: 'uid_A',
    emailVerified: true,
    payload: { createdAt: '2027-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    name: 'Débordement tableau chartAccents (> 4 couleurs)',
    operation: 'update',
    path: 'users/uid_A/profile/settings',
    authUid: 'uid_A',
    emailVerified: true,
    payload: { chartAccents: ['#111111', '#222222', '#333333', '#444444', '#555555'] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    name: 'Quantité négative sur StockEntry',
    operation: 'create',
    path: 'users/uid_A/entries/ent_neg',
    authUid: 'uid_A',
    emailVerified: true,
    payload: { ownerId: 'uid_A', quantity: -5, unitPurchasePrice: 1000 },
    expected: 'PERMISSION_DENIED',
  },
];

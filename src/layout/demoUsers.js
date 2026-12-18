export const users = [
  ['Aïcha Koné', 'a.kone', 'Administrateur', 'Actif'],
  ['Boris Kouassi', 'b.kouassi', 'Enseignant', 'Actif', 'Titulaire'],
  ['Fatou Diabaté', 'f.diabate', 'Secrétaire', 'Actif'],
  ['Jean Yao', 'j.yao', 'Enseignant', 'Inactif', 'Vacataire'],
  ['Mariam Traoré', 'm.traore', 'Enseignant', 'Actif', 'Vacataire'],
  ['Noël Koffi', 'n.koffi', 'Directeur', 'Actif'],
  ['Sarah Bamba', 's.bamba', 'Secrétaire', 'Inactif'],
  ['Yves N’Guessan', 'y.nguessan', 'Enseignant', 'Actif', 'Titulaire'],
].map(([name, login, role, status, teacherStatus]) => ({
  name, email: login + '@example.org', role, status, teacherStatus,
}))

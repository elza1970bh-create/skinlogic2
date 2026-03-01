
import { User, TestAttempt } from '../types';

const USERS_KEY = 'mm_users';
const TESTS_KEY = 'mm_tests';
const CLASSES_KEY = 'mm_classes';
const SESSION_KEY = 'mm_session';

// Mock inicial para demonstração
const initialUsers: User[] = [
  { id: 'admin', name: 'Professor Demo', email: 'professor@mathmaster.com', password: '123', role: 'TEACHER', school: 'Colégio Alpha' }
];

export const db = {
  getUsers: (): User[] => {
    const data = localStorage.getItem(USERS_KEY);
    return data ? JSON.parse(data) : initialUsers;
  },
  saveUsers: (users: User[]) => localStorage.setItem(USERS_KEY, JSON.stringify(users)),
  
  updateUserPassword: (email: string, newPassword: string): boolean => {
    const users = db.getUsers();
    const userIndex = users.findIndex(u => u.email === email);
    if (userIndex === -1) return false;
    
    users[userIndex].password = newPassword;
    db.saveUsers(users);
    return true;
  },

  getClasses: (): string[] => {
    const data = localStorage.getItem(CLASSES_KEY);
    return data ? JSON.parse(data) : ['3º Ano A', '4º Ano B', '5º Ano C'];
  },
  saveClasses: (classes: string[]) => localStorage.setItem(CLASSES_KEY, JSON.stringify(classes)),

  updateClass: (oldName: string, newName: string) => {
    const classes = db.getClasses();
    const updatedClasses = classes.map(c => c === oldName ? newName : c);
    db.saveClasses(updatedClasses);

    const users = db.getUsers();
    const updatedUsers = users.map(user => {
      if (user.class === oldName) {
        return { ...user, class: newName };
      }
      return user;
    });
    db.saveUsers(updatedUsers);
  },

  deleteClass: (className: string) => {
    const classes = db.getClasses();
    const updatedClasses = classes.filter(c => c !== className);
    db.saveClasses(updatedClasses);

    const users = db.getUsers();
    const updatedUsers = users.map(user => {
      if (user.class === className) {
        return { ...user, class: '' };
      }
      return user;
    });
    db.saveUsers(updatedUsers);
  },

  getTests: (): TestAttempt[] => {
    const data = localStorage.getItem(TESTS_KEY);
    return data ? JSON.parse(data) : [];
  },
  saveTests: (tests: TestAttempt[]) => localStorage.setItem(TESTS_KEY, JSON.stringify(tests)),

  getStudentTests: (userId: string): TestAttempt[] => {
    return db.getTests().filter(t => t.userId === userId);
  },

  addTest: (test: TestAttempt) => {
    const tests = db.getTests();
    db.saveTests([...tests, test]);
  },

  getCurrentUser: (): User | null => {
    const data = localStorage.getItem(SESSION_KEY);
    return data ? JSON.parse(data) : null;
  },
  setCurrentUser: (user: User | null) => {
    if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    else localStorage.removeItem(SESSION_KEY);
  },

  deleteUser: (id: string) => {
    const users = db.getUsers().filter(u => u.id !== id);
    db.saveUsers(users);
    const tests = db.getTests().filter(t => t.userId !== id);
    db.saveTests(tests);
  }
};

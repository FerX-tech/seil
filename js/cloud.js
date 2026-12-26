// Único archivo que habla con Firebase. Se descarga solo si alguien usa una cuenta.
import { firebaseConfig } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/firebase-';
export const enabled = !!firebaseConfig;

let ready = null;
const load = () => (ready ??= Promise.all(['app', 'auth', 'firestore-lite'].map((m) => import(`${SDK}${m}.js`)))
  .then(([app, A, F]) => {
    const fb = app.initializeApp(firebaseConfig);
    const auth = A.getAuth(fb);
    auth.languageCode = 'es';
    return { A, F, auth, ref: (uid) => F.doc(F.getFirestore(fb), 'users', uid) };
  })
  .catch((e) => { ready = null; throw e; }));

/** Avisa con { uid, email } o null cada vez que cambia la sesión. */
export const connect = async (onUser) => {
  const { A, auth } = await load();
  A.onAuthStateChanged(auth, (u) => onUser(u && { uid: u.uid, email: u.email }));
};

export const google = async () => {
  const { A, auth } = await load();
  await A.signInWithPopup(auth, new A.GoogleAuthProvider());
};
export const login = async (email, password) => {
  const { A, auth } = await load();
  await A.signInWithEmailAndPassword(auth, email, password);
};
export const register = async (email, password) => {
  const { A, auth } = await load();
  await A.createUserWithEmailAndPassword(auth, email, password);
};
export const reset = async (email) => {
  const { A, auth } = await load();
  await A.sendPasswordResetEmail(auth, email);
};
export const logout = async () => {
  const { A, auth } = await load();
  await A.signOut(auth);
};

export const read = async (uid) => {
  const { F, ref } = await load();
  const snap = await F.getDoc(ref(uid));
  return snap.exists() ? snap.data().data : null;
};
export const write = async (uid, data) => {
  const { F, ref } = await load();
  await F.setDoc(ref(uid), { data, updatedAt: F.serverTimestamp() });
};

/** Borra los datos y la cuenta. Firebase exige haber entrado hace poco. */
export const remove = async () => {
  const { A, F, auth, ref } = await load();
  const user = auth.currentUser;
  if (Date.now() - Date.parse(user.metadata.lastSignInTime) > 4 * 60_000) {
    throw Object.assign(new Error(), { code: 'auth/requires-recent-login' });
  }
  await F.deleteDoc(ref(user.uid));
  await A.deleteUser(user);
};

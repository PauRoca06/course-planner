// Signs in with Google and keeps the plan in Firestore, so it follows you between devices.
import {initializeApp} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  setDoc,
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import {firebaseConfig} from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const plan = () => doc(db, "plans", auth.currentUser.uid);
const courseDoc = (id) => doc(plan(), "courses", id);

// Firestore holds offline writes until later, so say straight away when a change can't be saved now.
async function online(write) {
  if (!navigator.onLine) throw new Error("offline");
  await write();
}

export const store = {
  // Calls onPlan now and after every change, on this device or another one.
  start({onPlan, onSignedOut, onError}) {
    let stop = () => {};
    onAuthStateChanged(auth, async (user) => {
      stop();
      if (!user) return onSignedOut();
      const failed = (error) => onError(error.code === "permission-denied" ? "account" : "connection");
      try {
        const programs = (await getDoc(plan())).data()?.programs || [];
        stop = onSnapshot(
          collection(plan(), "courses"),
          (list) => onPlan({programs, courses: list.docs.map((d) => ({...d.data(), id: d.id}))}),
          failed,
        );
      } catch (error) {
        failed(error);
      }
    });
  },

  signIn: () =>
    signInWithPopup(auth, new GoogleAuthProvider().setCustomParameters({prompt: "select_account"})),
  signOut: () => signOut(auth),

  put: ({id, ...course}) => online(() => setDoc(courseDoc(id), course)),
  remove: ({id}) => online(() => deleteDoc(courseDoc(id))),
};

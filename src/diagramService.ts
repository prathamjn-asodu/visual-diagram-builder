import {
  collection,
  addDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  serverTimestamp,
  Timestamp,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db } from './firebase';

const DIAGRAMS = 'diagrams';

export interface DiagramNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: Record<string, unknown>;
}

export interface DiagramEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
}

export interface Diagram {
  id: string;
  userId: string;
  name: string;
  type: string;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

const fromDoc = (snap: QueryDocumentSnapshot<DocumentData>): Diagram => ({
  id: snap.id,
  ...(snap.data() as Omit<Diagram, 'id'>),
});

export const createDiagram = async (
  userId: string,
  name: string,
  type: string,
): Promise<string> => {
  const ref = await addDoc(collection(db, DIAGRAMS), {
    userId,
    name,
    type,
    nodes: [],
    edges: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
};

export const getAllDiagrams = async (): Promise<Diagram[]> => {
  const snap = await getDocs(collection(db, DIAGRAMS));
  return snap.docs
    .map(fromDoc)
    .sort((a, b) => b.updatedAt.toMillis() - a.updatedAt.toMillis());
};

export const getUserDiagrams = async (userId: string): Promise<Diagram[]> => {
  const q = query(
    collection(db, DIAGRAMS),
    where('userId', '==', userId),
  );
  const snap = await getDocs(q);
  return snap.docs
    .map(fromDoc)
    .sort((a, b) => b.updatedAt.toMillis() - a.updatedAt.toMillis());
};

export const getDiagram = async (id: string): Promise<Diagram | null> => {
  const snap = await getDoc(doc(db, DIAGRAMS, id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<Diagram, 'id'>) };
};

export const saveDiagram = async (
  id: string,
  nodes: DiagramNode[],
  edges: DiagramEdge[],
): Promise<void> => {
  await updateDoc(doc(db, DIAGRAMS, id), {
    nodes,
    edges,
    updatedAt: serverTimestamp(),
  });
};

export const renameDiagram = async (id: string, name: string): Promise<void> => {
  await updateDoc(doc(db, DIAGRAMS, id), {
    name,
    updatedAt: serverTimestamp(),
  });
};

export const deleteDiagram = async (id: string): Promise<void> => {
  await deleteDoc(doc(db, DIAGRAMS, id));
};

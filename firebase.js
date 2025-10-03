// Firebase Firestore helpers para Flowpro
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-app.js";
import { getFirestore, doc, getDoc, setDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-firestore.js";
import { firebaseConfig } from './firebaseConfig.js';

// Inicialização com verificação de erro
let app;
let db;

try {
  app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  console.log('Firebase inicializado com sucesso');
} catch (error) {
  console.error('Erro ao inicializar Firebase:', error);
}

const COLLECTION_NAME = 'flowpro';
const DOCUMENT_NAME = 'flowpro-data';

export async function getFlowData() {
  try {
    const docRef = doc(db, COLLECTION_NAME, DOCUMENT_NAME);
    const snap = await getDoc(docRef);
    
    if (snap.exists()) {
      const data = snap.data();
      console.log('Dados encontrados no Firestore:', data);
      return data;
    } else {
      console.log('Documento não encontrado, retornando null');
      return null;
    }
  } catch (error) {
    console.error('Erro ao buscar dados:', error);
    return null;
  }
}

export async function setFlowData(data) {
  try {
    const docRef = doc(db, COLLECTION_NAME, DOCUMENT_NAME);
    await setDoc(docRef, { 
      data: data,
      lastUpdated: new Date().toISOString(),
      updatedBy: 'flowpro-app'
    });
    console.log('Dados salvos com sucesso no Firestore');
    return true;
  } catch (error) {
    console.error('Erro ao salvar dados:', error);
    throw error;
  }
}

export function subscribeFlowData(callback) {
  try {
    const docRef = doc(db, COLLECTION_NAME, DOCUMENT_NAME);
    
    const unsubscribe = onSnapshot(docRef, 
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          console.log('Dados atualizados em tempo real:', data);
          callback(data.data);
        } else {
          console.log('Documento não existe na subscription');
          callback(null);
        }
      },
      (error) => {
        console.error('Erro na subscription:', error);
      }
    );
    
    return unsubscribe;
  } catch (error) {
    console.error('Erro ao criar subscription:', error);
    return () => {}; // Retorna função vazia em caso de erro
  }
}
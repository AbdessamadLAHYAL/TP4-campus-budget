import React, { useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';



type Categorie = 'Cours' | 'Transport' | 'Vie';

type Depense = {
  id: number;
  libelle: string;
  montant: number;
  categorie: Categorie;
  validee: boolean;
};

type Filtre = 'toutes' | 'attente';

const BUDGET = 200;
const CATEGORIES: Categorie[] = ['Cours', 'Transport', 'Vie'];

const DEPENSES_INITIALES: Depense[] = [
  { id: 1, libelle: 'Cahier', montant: 35, categorie: 'Cours', validee: true },
  { id: 2, libelle: 'Transport', montant: 20, categorie: 'Transport', validee: false },
  { id: 3, libelle: 'Livre', montant: 120, categorie: 'Cours', validee: true },
  { id: 4, libelle: 'Café', montant: 15, categorie: 'Vie', validee: false },
];



type ResultatMontant =
  | { ok: true; valeur: number }
  | { ok: false; message: string };


function analyserMontant(texte: string): ResultatMontant {
  
  const t = texte.trim().replace(',', '.');

  if (t === '') {
    return { ok: false, message: 'Le montant est obligatoire.' };
  }
 
  if (!/^-?(\d+(\.\d*)?|\.\d+)$/.test(t)) {
    return {
      ok: false,
      message: 'Le montant doit être un nombre (exemples : 12 ou 12,5).',
    };
  }
  const decimales = t.split('.')[1];
  if (decimales !== undefined && decimales.length > 2) {
    return {
      ok: false,
      message: 'Le montant ne peut avoir que deux chiffres après la virgule.',
    };
  }
  const valeur = Number(t);
  if (!Number.isFinite(valeur) || valeur <= 0) {
    return { ok: false, message: 'Le montant doit être strictement positif.' };
  }
  return { ok: true, valeur };
}


function arrondir(n: number): number {
  return Math.round(n * 100) / 100;
}


function formater(n: number): string {
  return String(arrondir(n)).replace('.', ',');
}



export default function App() {
  const [depenses, setDepenses] = useState<Depense[]>(DEPENSES_INITIALES);
  const [prochainId, setProchainId] = useState<number>(5); 
  const [libelle, setLibelle] = useState<string>('');
  const [montantTexte, setMontantTexte] = useState<string>('');
  const [categorie, setCategorie] = useState<Categorie>('Cours');
  const [erreur, setErreur] = useState<string>('');
  const [idEnEdition, setIdEnEdition] = useState<number | null>(null);
  const [filtre, setFiltre] = useState<Filtre>('toutes');

  
  const nombre = depenses.length;
  const total = arrondir(depenses.reduce((somme, d) => somme + d.montant, 0));
  const valide = arrondir(
    depenses.filter((d) => d.validee).reduce((somme, d) => somme + d.montant, 0)
  );
  const attente = arrondir(
    depenses.filter((d) => !d.validee).reduce((somme, d) => somme + d.montant, 0)
  );
  const reste = arrondir(BUDGET - total);
  const messageBudget =
    reste >= 0
      ? `Budget restant : ${formater(reste)} MAD`
      : `Budget dépassé de ${formater(-reste)} MAD`;


  const visibles =
    filtre === 'attente' ? depenses.filter((d) => !d.validee) : depenses;

  const messageVide =
    depenses.length === 0
      ? 'Aucune dépense enregistrée. Ajoutez-en une avec le formulaire.'
      : 'Aucune dépense en attente.';

  
  const reinitialiserFormulaire = () => {
    setLibelle('');
    setMontantTexte('');
    setCategorie('Cours');
    setErreur('');
    setIdEnEdition(null);
  };

  const soumettre = () => {
    const libelleNet = libelle.trim();
    if (libelleNet === '') {
      setErreur('Le libellé est obligatoire.');
      return;
    }
    const resultat = analyserMontant(montantTexte);
    if (!resultat.ok) {
      setErreur(resultat.message);
      return;
    }
    const montant = arrondir(resultat.valeur);

    if (idEnEdition !== null) {
      
      setDepenses((precedent) =>
        precedent.map((d) =>
          d.id === idEnEdition
            ? { ...d, libelle: libelleNet, montant, categorie }
            : d
        )
      );
    } else {
      
      const nouvelle: Depense = {
        id: prochainId,
        libelle: libelleNet,
        montant,
        categorie,
        validee: false,
      };
      setDepenses((precedent) => [...precedent, nouvelle]);
      setProchainId(prochainId + 1);
    }
    reinitialiserFormulaire();
  };

  const commencerEdition = (d: Depense) => {
    setIdEnEdition(d.id);
    setLibelle(d.libelle);
    setMontantTexte(String(d.montant));
    setCategorie(d.categorie);
    setErreur('');
  };

  const basculerStatut = (id: number) => {
    setDepenses((precedent) =>
      precedent.map((d) => (d.id === id ? { ...d, validee: !d.validee } : d))
    );
  };

  const supprimer = (id: number) => {
    
    if (id === idEnEdition) {
      reinitialiserFormulaire();
    }
    setDepenses((precedent) => precedent.filter((d) => d.id !== id));
  };

 
  const entete = (
    <View>
      <View style={styles.titreBloc}>
        <Text style={styles.titre}>CampusBudget</Text>
      </View>
      <Text style={styles.sousTitre}>Mes dépenses étudiantes</Text>

      <View style={styles.statsBloc}>
        <Text style={styles.statsTotal}>Total : {formater(total)} MAD</Text>
        <Text style={[styles.statsBudget, reste < 0 && styles.statsDepasse]}>
          {messageBudget}
        </Text>
        <View style={styles.statsLigne}>
          <Text style={styles.statsPetit}>Dépenses : {nombre}</Text>
          <Text style={styles.statsPetit}>Validé : {formater(valide)} MAD</Text>
          <Text style={styles.statsPetit}>En attente : {formater(attente)} MAD</Text>
        </View>
      </View>

      <View style={styles.formulaire}>
        <Text style={styles.formTitre}>
          {idEnEdition !== null ? 'Modifier la dépense' : 'Nouvelle dépense'}
        </Text>
        <TextInput
          style={styles.champ}
          placeholder="Libellé (ex. Photocopies)"
          placeholderTextColor="#7a8aa8"
          value={libelle}
          onChangeText={(t) => {
            setLibelle(t);
            setErreur('');
          }}
        />
        <TextInput
          style={styles.champ}
          placeholder="Montant en MAD (ex. 12,5)"
          placeholderTextColor="#7a8aa8"
          value={montantTexte}
          onChangeText={(t) => {
            setMontantTexte(t);
            setErreur('');
          }}
        />

        <View style={styles.ligne}>
          {CATEGORIES.map((c) => {
            const actif = c === categorie;
            return (
              <Pressable
                key={c}
                onPress={() => setCategorie(c)}
                style={[styles.categorie, actif && styles.categorieActive]}
              >
                <Text style={[styles.categorieTexte, actif && styles.categorieTexteActif]}>
                  {c}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {erreur !== '' && <Text style={styles.erreur}>{erreur}</Text>}

        <Pressable style={styles.boutonPrincipal} onPress={soumettre}>
          <Text style={styles.boutonPrincipalTexte}>
            {idEnEdition !== null ? 'Enregistrer' : 'Ajouter'}
          </Text>
        </Pressable>

        {idEnEdition !== null && (
          <Pressable style={styles.boutonSecondaire} onPress={reinitialiserFormulaire}>
            <Text style={styles.boutonSecondaireTexte}>Annuler</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.ligne}>
        <Pressable
          onPress={() => setFiltre('toutes')}
          style={[styles.filtre, filtre === 'toutes' && styles.filtreActif]}
        >
          <Text style={[styles.filtreTexte, filtre === 'toutes' && styles.filtreTexteActif]}>
            Toutes
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setFiltre('attente')}
          style={[styles.filtre, filtre === 'attente' && styles.filtreActif]}
        >
          <Text style={[styles.filtreTexte, filtre === 'attente' && styles.filtreTexteActif]}>
            En attente
          </Text>
        </Pressable>
      </View>
    </View>
  );

  
  return (
    <KeyboardAvoidingView
      style={styles.ecran}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="dark-content" />
      <FlatList
        data={visibles}
        keyExtractor={(d) => String(d.id)}
        ListHeaderComponent={entete}
        ListEmptyComponent={<Text style={styles.vide}>{messageVide}</Text>}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.contenu}
        renderItem={({ item }) => (
          <View style={[styles.carte, item.id === idEnEdition && styles.carteEdition]}>
            <Text style={styles.carteTitre}>
              {item.libelle} : {formater(item.montant)} MAD
            </Text>
            <Text style={styles.carteSousTitre}>
              {item.categorie} | {item.validee ? 'Validée' : 'En attente'}
            </Text>
            <View style={styles.ligneActions}>
              <Pressable style={styles.action} onPress={() => basculerStatut(item.id)}>
                <Text style={styles.actionTexte}>
                  {item.validee ? 'Remettre en attente' : 'Valider'}
                </Text>
              </Pressable>
              <Pressable style={styles.action} onPress={() => commencerEdition(item)}>
                <Text style={styles.actionTexte}>Modifier</Text>
              </Pressable>
              <Pressable style={styles.action} onPress={() => supprimer(item.id)}>
                <Text style={[styles.actionTexte, styles.actionSuppr]}>Supprimer</Text>
              </Pressable>
            </View>
          </View>
        )}
      />
    </KeyboardAvoidingView>
  );
}



const BLEU = '#003399';
const MARINE = '#002255';
const FOND = '#f0f6ff';
const BORD = '#b9c9ea';
const ROUGE = '#b42318';

const styles = StyleSheet.create({
  ecran: {
    flex: 1,
    backgroundColor: FOND,
    paddingTop: Platform.select({
      ios: 56,
      android: (StatusBar.currentHeight ?? 24) + 12,
      default: 16,
    }),
  },
  contenu: { paddingHorizontal: 16, paddingBottom: 40 },

  titreBloc: {
    backgroundColor: BLEU,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  titre: { color: '#fff', fontSize: 22, fontWeight: '700' },
  sousTitre: { textAlign: 'center', color: '#5b6b8c', marginVertical: 8 },

  statsBloc: {
    backgroundColor: '#e3edff',
    borderColor: BORD,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    alignItems: 'center',
  },
  statsTotal: { fontSize: 20, fontWeight: '700', color: MARINE },
  statsBudget: { fontSize: 15, color: BLEU, marginTop: 2, fontWeight: '600' },
  statsDepasse: { color: ROUGE },
  statsLigne: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 8,
  },
  statsPetit: { fontSize: 13, color: '#44557a', marginHorizontal: 6, marginVertical: 1 },

  formulaire: {
    backgroundColor: '#fff',
    borderColor: BORD,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  formTitre: { fontSize: 16, fontWeight: '700', color: MARINE, marginBottom: 8 },
  champ: {
    borderColor: BORD,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    marginBottom: 8,
    color: MARINE,
    backgroundColor: FOND,
  },
  ligne: { flexDirection: 'row', marginBottom: 8 },
  categorie: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORD,
    alignItems: 'center',
    marginHorizontal: 3,
    backgroundColor: '#fff',
  },
  categorieActive: { backgroundColor: BLEU, borderColor: BLEU },
  categorieTexte: { color: MARINE, fontWeight: '600' },
  categorieTexteActif: { color: '#fff' },

  erreur: { color: ROUGE, marginBottom: 8, fontWeight: '600' },

  boutonPrincipal: {
    backgroundColor: BLEU,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  boutonPrincipalTexte: { color: '#fff', fontWeight: '700', fontSize: 16 },
  boutonSecondaire: {
    borderColor: BLEU,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 8,
  },
  boutonSecondaireTexte: { color: BLEU, fontWeight: '700', fontSize: 16 },

  filtre: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    marginHorizontal: 3,
    backgroundColor: '#e3edff',
  },
  filtreActif: { backgroundColor: MARINE },
  filtreTexte: { color: MARINE, fontWeight: '700' },
  filtreTexteActif: { color: '#fff' },

  carte: {
    backgroundColor: '#fff',
    borderColor: BORD,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },
  carteEdition: { borderColor: BLEU, borderWidth: 2 },
  carteTitre: { fontSize: 17, fontWeight: '700', color: MARINE },
  carteSousTitre: { color: '#5b6b8c', marginTop: 2, marginBottom: 8 },
  ligneActions: { flexDirection: 'row', flexWrap: 'wrap' },
  action: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#e3edff',
    marginRight: 8, 
    marginBottom: 4,
  },
  actionTexte: { color: BLEU, fontWeight: '600', fontSize: 13 },
  actionSuppr: { color: ROUGE },

  vide: { textAlign: 'center', color: '#5b6b8c', marginTop: 20, fontSize: 15 },
});

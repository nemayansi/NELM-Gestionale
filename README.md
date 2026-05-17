# 📦 Nelm - Sistema Gestionale ERP

Un'applicazione web ed ERP modulare progettata per ottimizzare la gestione operativa di piccole e medie imprese. Il sistema centralizza in un'unica piattaforma la fatturazione, il controllo dello stock di magazzino e la gestione delle anagrafiche commerciali.

L'applicazione è sviluppata in JavaScript puro (Vanilla JS) lato client e utilizza il `localStorage` per la persistenza dei dati, offrendo un'interfaccia responsive e veloce.

---

### 🚀 Funzionalità Principali

- **📄 Modulo Fatturazione:** Generazione, monitoraggio dello stato dei pagamenti (Pending, Paid, Overdue) ed esportazione professionale delle fatture direttamente in formato **PDF** grazie all'integrazione con *jsPDF*.
- **📦 Gestione Stock & Magazzino:** Controllo in tempo reale delle giacenze, tracciabilità dei prodotti, gestione degli ordini di acquisto e carichi/scarichi di magazzino automatizzati.
- **👥 CRM Clienti e Fornitori:** Registri centralizzati con schede dettagliate per monitorare i contatti commerciali, i prefissi telefonici internazionali e lo storico delle consegne.
- **🚚 Note di Consegna (DDT):** Gestione dei documenti di trasporto integrata con il flusso di fatturazione per data e cliente.
- **🔐 Sistema di Autenticazione:** Pagina di login dedicata per proteggere l'accesso ai dati gestionali.

---

### 🛠 Tecnologie Utilizzate

Nel progetto sono state utilizzate le seguenti tecnologie e librerie:

| Frontend Core | Stile & Icone | Librerie Esterne |
| :--- | :--- | :--- |
| ![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white) | ![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white) | ![jsPDF](https://img.shields.io/badge/jsPDF-v2.5.1-red?style=for-the-badge) |
| ![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black) | ![FontAwesome](https://img.shields.io/badge/Font_Awesome-337AB7?style=for-the-badge&logo=font-awesome&logoColor=white) | **jsPDF-AutoTable** |

---

### 📂 Struttura del Progetto

Il codice è organizzato in modo modulare per dividere nettamente le responsabilità di ciascuna sezione:

- `home.html` & `home.css`: Layout principale della dashboard con sidebar interattiva.
- `invoices.js` & `invoices.css`: Logica di calcolo dei totali, gestione stati e generazione PDF.
- `customer-list.js` & `customer-list.css`: Gestione del database dei clienti.
- `delivery-notes.js` & `delivery-notes.css`: Tracciamento dello stato logistico e delle merci in transito.
- `login.css`: Stile per l'interfaccia di accesso.

---

### 💻 Come Eseguire il Progetto in Locale

Poiché il progetto è sviluppato interamente in frontend, non richiede l'installazione di server web complessi (come Node.js o PHP).

1. Clona il repository sul tuo computer:
   ```bash
   git clone [https://github.com/nemayansi/Nelm.git](https://github.com/nemayansi/Nelm.git)
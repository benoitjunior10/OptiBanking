# 🏦 OptiBanking : Application de Gestion de Retraits Bancaires

OptiBanking est une application web qui permet aux utilisateurs de soumettre des demandes de retrait d'argent de leurs comptes bancaires en ligne, de recevoir un code de retrait unique après approbation, et d'utiliser ce code pour récupérer l'argent dans une succursale.

Elle se compose d'un backend en **Flask (Python)** et d'un frontend en **React (JavaScript)**.

## 🛠️ Configuration de l'Environnement de Développement


### 1. Configuration du Backend (Flask)

1.  **Cloner le dépôt et naviguer dans le dossier du backend :**
    ```bash
    cd Backend
    ```

2.  **Créer et activer un environnement virtuel :**
    ```bash
    python3 -m venv venv
    source venv/bin/activate  # Sur Linux/macOS
    # venv\Scripts\activate   # Sur Windows
    ```

3.  **Installer les dépendances Python :**
    ```bash
    pip install -r requirements.txt
    ```

4.  **Initialiser et migrer la base de données (SQLite par défaut) :**
    ```bash
    flask db upgrade
    ```

5.  **Peupler la base de données avec des données de test :**
    ```bash
    python seed.py
    ```

6.  **Lancer le serveur Flask :**
    ```bash
    flask run -p 5555  # Le serveur sera sur http://localhost:5555
    ```

### 2. Configuration du Frontend (React)

1.  **Naviguer dans le dossier du frontend :**
    ```bash
    cd frontend
    ```

2.  **Installer les dépendances JavaScript/React :**
    ```bash
    npm install
    ```

3.  **Lancer l'application React :**
    ```bash
    npm run dev  # Le frontend sera sur http://localhost:5173
    ```

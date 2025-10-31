from flask import Blueprint, jsonify, request, session
from . import db
from .models import User, WithdrawalRequest, Account, Bank, BankBranch
from functools import wraps
import datetime
from sqlalchemy.exc import IntegrityError

admin_bp = Blueprint('admin', __name__, url_prefix='/api/admin')

# --- Décorateur d'autorisation Admin ---

def admin_required(f):
    """Vérifie si l'utilisateur est un admin connecté."""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        user_id = session.get('user_id')
        if not user_id:
            return jsonify({"errors": ["Accès non autorisé"]}), 401
            
        user = User.query.get(user_id)
        if not user or not user.is_admin:
            return jsonify({"errors": ["Accès interdit. Réservé aux administrateurs."]}), 403
            
        return f(*args, **kwargs)
    return decorated_function


@admin_bp.route('/users', methods=['GET'])
@admin_required
def get_all_users():
    """Récupère tous les utilisateurs (sauf l'admin lui-même)."""
    users = User.query.filter_by(is_admin=False).order_by(User.full_name).all()
    return jsonify([user.to_dict(include_accounts=True) for user in users]), 200

@admin_bp.route('/users/<int:id>', methods=['GET'])
@admin_required
def get_user_details(id):
    """Récupère les détails complets d'un utilisateur."""
    user = User.query.get(id)
    if not user or user.is_admin:
        return jsonify({"errors": ["Utilisateur non trouvé"]}), 404
    return jsonify(user.to_dict(include_accounts=True, include_requests=True)), 200

@admin_bp.route('/requests', methods=['GET'])
@admin_required
def get_all_requests():
    """Récupère toutes les demandes, avec filtre de statut."""
    status_filter = request.args.get('status')
    
    query = WithdrawalRequest.query.order_by(WithdrawalRequest.request_time.desc())
    
    if status_filter:
        query = query.filter_by(status=status_filter)
        
    requests = query.all()
    
    # Inclure les infos de l'utilisateur pour chaque demande
    return jsonify([req.to_dict(include_code=True, include_user=True) for req in requests]), 200

@admin_bp.route('/requests/<int:id>', methods=['PATCH'])
@admin_required
def process_request(id):
    """Traite (approuve, rejette ou complète) une demande."""
    data = request.get_json()
    new_status = data.get('status') # 'approved', 'rejected' ou 'completed'
    
    if new_status not in ['approved', 'rejected', 'completed']: # Ajout de 'completed'
        return jsonify({"errors": ["Statut invalide. Doit être 'approved', 'rejected' ou 'completed'."]}), 400

    req = WithdrawalRequest.query.get(id)
    if not req:
        return jsonify({"errors": ["Demande non trouvée"]}), 404
        
    # --- Traitement PENDING -> (Approved/Rejected) ---
    if new_status == 'approved':
        if req.status != 'pending':
            return jsonify({"errors": ["Seules les demandes 'en attente' peuvent être approuvées."]}), 400
            
        account = req.account
        # Vérifier les fonds AVANT d'approuver
        if account.balance < req.amount:
            req.status = 'rejected' # Rejeter automatiquement si fonds insuffisants
            req.rejection_reason = "Fonds insuffisants lors de la tentative d'approbation."
            db.session.commit()
            return jsonify({"errors": ["Fonds insuffisants. Demande rejetée."]}), 400
        
        try:
            # 1. Débiter le compte
            account.balance -= req.amount
            
            # 2. Mettre à jour le statut
            req.status = 'approved'
            req.processed_time = datetime.datetime.utcnow()
            
            # 3. Générer le code de retrait
            req.generate_pickup_code()
            
            db.session.commit()
            
            # Retourne la demande mise à jour
            return jsonify(req.to_dict(include_code=True, include_user=True)), 200
            
        except Exception as e:
            db.session.rollback()
            return jsonify({"errors": [f"Erreur lors de la transaction: {str(e)}"]}), 500
            
    elif new_status == 'rejected':
        if req.status != 'pending':
            return jsonify({"errors": ["Seules les demandes 'en attente' peuvent être rejetées."]}), 400
            
        rejection_reason = data.get('rejection_reason')
        if not rejection_reason or len(rejection_reason.strip()) < 5:
            return jsonify({"errors": ["Une raison d'au moins 5 caractères est requise pour rejeter une demande."]}), 400
        
        req.status = 'rejected'
        req.rejection_reason = rejection_reason # Sauvegarder la raison
        req.processed_time = datetime.datetime.utcnow()
        db.session.commit()
        return jsonify(req.to_dict(include_user=True)), 200

    # --- NOUVEAU: Traitement APPROVED -> (Completed) ---
    elif new_status == 'completed':
        if req.status != 'approved':
            return jsonify({"errors": ["Seules les demandes 'approuvées' peuvent être complétées."]}), 400
        
        try:
            req.status = 'completed'
            req.processed_time = datetime.datetime.utcnow() # Mettre à jour l'heure de traitement final
            db.session.commit()
            return jsonify(req.to_dict(include_user=True)), 200
        except Exception as e:
            db.session.rollback()
            return jsonify({"errors": [f"Erreur lors de la complétion: {str(e)}"]}), 500
            
    # Fallback au cas où
    return jsonify({"errors": ["Logique de traitement invalide."]}), 400


@admin_bp.route('/banks', methods=['POST'])
@admin_required
def create_bank():
    """
    Crée une nouvelle banque dans le système.
    Accessible uniquement par l'admin.
    """
    data = request.get_json()
    name = data.get('name')

    if not name or len(name.strip()) < 3:
        return jsonify({"errors": ["Le nom de la banque est requis (minimum 3 caractères)."]}), 400

    clean_name = name.strip()

    # Vérifier si la banque existe deja
    existing_bank = Bank.query.filter(db.func.lower(Bank.name) == db.func.lower(clean_name)).first()
    if existing_bank:
        return jsonify({"errors": ["Une banque avec ce nom existe déjà."]}), 409

    try:
        new_bank = Bank(name=clean_name)
        db.session.add(new_bank)
        db.session.commit()
        
        # Retourner la banque nouvellement créée
        return jsonify(new_bank.to_dict()), 201

    except IntegrityError: # Sécurité supplémentaire si la vérification ci-dessus échoue
        db.session.rollback()
        return jsonify({"errors": ["Ce nom de banque est déjà pris."]}), 409
    except Exception as e:
        db.session.rollback()
        return jsonify({"errors": [f"Erreur serveur inattendue: {str(e)}"]}), 500


@admin_bp.route('/branches', methods=['POST'])
@admin_required
def create_bank_branch():
    """
    Crée une nouvelle succursale (branche) pour une banque existante.
    Accessible uniquement par l'admin.
    """
    data = request.get_json()
    bank_id = data.get('bank_id')
    name = data.get('name')
    address = data.get('address')

    if not all([bank_id, name, address]):
        return jsonify({"errors": ["ID de la banque, nom de la succursale et adresse sont requis."]}), 400
    
    if len(name.strip()) < 3 or len(address.strip()) < 5:
            return jsonify({"errors": ["Le nom (min 3) et l'adresse (min 5) de la succursale sont requis."]}), 400

    # Vérifier si la banque parente existe
    bank = Bank.query.get(bank_id)
    if not bank:
        return jsonify({"errors": ["La banque parente n'a pas été trouvée."]}), 404

    try:
        new_branch = BankBranch(
            bank_id=bank_id,
            name=name.strip(),
            address=address.strip()
        )
        db.session.add(new_branch)
        db.session.commit()
        
        # Retourner la branche nouvellement créée
        return jsonify(new_branch.to_dict()), 201

    except IntegrityError:
        db.session.rollback()
        return jsonify({"errors": ["Une erreur d'intégrité s'est produite (ex: nom de branche déjà pris?)."]}), 409
    except Exception as e:
        db.session.rollback()
        return jsonify({"errors": [f"Erreur serveur inattendue: {str(e)}"]}), 500
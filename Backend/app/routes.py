from flask import Blueprint, request, jsonify, session
from sqlalchemy.exc import IntegrityError
from . import db, bcrypt
from .models import User, Account, WithdrawalRequest, Bank
import random

# Crée un Blueprint 'bp' pour préfixer toutes les routes avec /api
bp = Blueprint('api', __name__, url_prefix='/api')

# --- Gestion des Erreurs ---

@bp.errorhandler(ValueError)
def handle_value_error(e):
    return jsonify({"errors": [str(e)]}), 400

@bp.errorhandler(IntegrityError)
def handle_integrity_error(e):
    return jsonify({"errors": ["Une ressource avec cette valeur existe déjà (ex: username, email)."]}), 409

# --- Routes d'Authentification ---

@bp.route('/signup', methods=['POST'])
def signup():
    data = request.get_json()
    try:
        new_user = User(
            username=data.get('username'),
            full_name=data.get('full_name'),
            phone_number=data.get('phone_number')
        )
        new_user.password_hash = data.get('password') # Utilise le setter
        
        db.session.add(new_user)
        db.session.commit()
        
        session['user_id'] = new_user.id
        return jsonify(new_user.to_dict()), 201
        
    except ValueError as e:
        db.session.rollback()
        return jsonify({"errors": [str(e)]}), 400
    except IntegrityError:
        db.session.rollback()
        return jsonify({"errors": ["Ce nom d'utilisateur ou ce téléphone est déjà pris."]}), 409

@bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')

    user = User.query.filter_by(username=username).first()

    if user and user.authenticate(password):
        session['user_id'] = user.id
        return jsonify(user.to_dict()), 200
    else:
        return jsonify({"errors": ["Nom d'utilisateur ou mot de passe invalide."]}), 401

@bp.route('/logout', methods=['DELETE'])
def logout():
    session.pop('user_id', None)
    return jsonify({"message": "Déconnexion réussie."}), 204

@bp.route('/check_session', methods=['GET'])
def check_session():
    user_id = session.get('user_id')
    if user_id:
        user = User.query.get(user_id)
        if user:
            return jsonify(user.to_dict()), 200
    return jsonify({"message": "Aucune session active."}), 401

@bp.route('/me', methods=['GET'])
def get_me():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({"errors": ["Non autorisé"]}), 401
        
    user = User.query.get(user_id)
    if not user:
        return jsonify({"errors": ["Utilisateur non trouvé"]}), 404
        
    # Retourne l'utilisateur avec ses comptes et demandes
    return jsonify(user.to_dict(include_accounts=True, include_requests=True)), 200

# --- CRUD sur WithdrawalRequest ---

# Fonction pour vérifier l'authentification
def get_authorized_user():
    user_id = session.get('user_id')
    if not user_id:
        return None
    return User.query.get(user_id)

# GET (Read All)
@bp.route('/requests', methods=['GET'])
def get_all_requests():
    user = get_authorized_user()
    if not user:
        return jsonify({"errors": ["Non autorisé"]}), 401
    
    requests = WithdrawalRequest.query.filter_by(user_id=user.id).order_by(WithdrawalRequest.request_time.desc()).all()
    return jsonify([req.to_dict() for req in requests]), 200

# GET (Read One)
@bp.route('/requests/<int:id>', methods=['GET'])
def get_one_request(id):
    user = get_authorized_user()
    if not user:
        return jsonify({"errors": ["Non autorisé"]}), 401
        
    req = WithdrawalRequest.query.filter_by(id=id, user_id=user.id).first()
    
    if not req:
        return jsonify({"errors": ["Demande non trouvée"]}), 404
        
    return jsonify(req.to_dict(include_code=True)), 200 # Montre le code si on demande spécifiquement

# POST (Create)
@bp.route('/requests', methods=['POST'])
def create_request():
    user = get_authorized_user()
    if not user:
        return jsonify({"errors": ["Non autorisé"]}), 401
        
    data = request.get_json()
    amount = data.get('amount')
    account_id = data.get('account_id')
    
    if not amount or not account_id:
        return jsonify({"errors": ["Montant et ID de compte requis."]}), 400
        
    account = Account.query.filter_by(id=account_id, user_id=user.id).first()
    
    if not account:
        return jsonify({"errors": ["Compte non trouvé ou n'appartient pas à l'utilisateur."]}), 404
        
    try:
        # Validation métier cruciale
        if account.balance < amount:
            return jsonify({"errors": ["Fonds insuffisants sur ce compte."]}), 400
            
        new_request = WithdrawalRequest(
            amount=amount,
            user_id=user.id,
            account_id=account.id,
            status='pending'
        )
        db.session.add(new_request)
        db.session.commit()
        return jsonify(new_request.to_dict()), 201
        
    except ValueError as e:
        db.session.rollback()
        return jsonify({"errors": [str(e)]}), 400
    except Exception as e:
        db.session.rollback()
        return jsonify({"errors": [f"Erreur interne: {str(e)}"]}), 500

# PATCH (Update) - Utilisé par le client pour ANNULER
@bp.route('/requests/<int:id>', methods=['PATCH'])
def update_request(id):
    user = get_authorized_user()
    if not user:
        return jsonify({"errors": ["Non autorisé"]}), 401

    req = WithdrawalRequest.query.filter_by(id=id, user_id=user.id).first()
    if not req:
        return jsonify({"errors": ["Demande non trouvée"]}), 404

    data = request.get_json()
    new_status = data.get('status')

    # Un utilisateur ne peut qu'annuler une demande 'pending'
    if new_status == 'cancelled' and req.status == 'pending':
        req.status = 'cancelled'
        db.session.commit()
        return jsonify(req.to_dict()), 200
    else:
        return jsonify({"errors": ["Opération non autorisée ou statut invalide."]}), 403

# DELETE (Delete) - L'utilisateur annule sa demande
@bp.route('/requests/<int:id>', methods=['DELETE'])
def delete_request(id):
    user = get_authorized_user()
    if not user:
        return jsonify({"errors": ["Non autorisé"]}), 401
        
    req = WithdrawalRequest.query.filter_by(id=id, user_id=user.id).first()
    
    if not req:
        return jsonify({"errors": ["Demande non trouvée"]}), 404
        
    # On ne peut supprimer que les demandes en attente ou annulées
    if req.status not in ['pending', 'cancelled', 'rejected']:
        return jsonify({"errors": ["Impossible de supprimer une demande approuvée ou terminée."]}), 403
        
    db.session.delete(req)
    db.session.commit()
    return jsonify({"message": "Demande supprimée avec succès."}), 204


@bp.route('/banks', methods=['GET'])
def get_banks():
    """Récupère la liste de toutes les banques."""
    user = get_authorized_user()
    if not user:
        return jsonify({"errors": ["Non autorisé"]}), 401
        
    banks = Bank.query.order_by(Bank.name).all()
    return jsonify([b.to_dict() for b in banks]), 200

@bp.route('/accounts', methods=['POST'])
def create_account():
    """Permet à un utilisateur de lier un nouveau compte."""
    user = get_authorized_user()
    if not user:
        return jsonify({"errors": ["Non autorisé"]}), 401
        
    data = request.get_json()
    bank_id = data.get('bank_id')
    account_number = data.get('account_number')
    
    if not bank_id or not account_number:
        return jsonify({"errors": ["ID de banque et numéro de compte requis."]}), 400
        
    bank = Bank.query.get(bank_id)
    if not bank:
        return jsonify({"errors": ["Banque non trouvée."]}), 404
        
    if len(account_number) < 5: # Validation simple
            return jsonify({"errors": ["Le numéro de compte semble trop court."]}), 400
    
    try:
        new_account = Account(
            user_id=user.id,
            bank_id=bank_id,
            account_number=account_number,
            balance=50000.0  # <--- Balance par défaut de 50000 
        )
        db.session.add(new_account)
        db.session.commit()
        return jsonify(new_account.to_dict()), 201
        
    except IntegrityError:
        db.session.rollback()
        # account_number unique
        return jsonify({"errors": ["Ce numéro de compte est déjà utilisé."]}), 409
    except Exception as e:
        db.session.rollback()
        return jsonify({"errors": [f"Erreur interne: {str(e)}"]}), 500


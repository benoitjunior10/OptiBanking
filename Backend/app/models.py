from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.orm import validates
from sqlalchemy.ext.hybrid import hybrid_property
from . import db, bcrypt 
import random
import string

# Table d'association pour la relation Plusieurs-a-Plusieurs
user_branches = db.Table('user_branches',
    db.Column('user_id', db.Integer, db.ForeignKey('user.id'), primary_key=True),
    db.Column('bank_branch_id', db.Integer, db.ForeignKey('bank_branch.id'), primary_key=True)
)

class User(db.Model):
    __tablename__ = 'user'

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    _password_hash = db.Column(db.String(128), nullable=False)
    full_name = db.Column(db.String(100), nullable=False)
    phone_number = db.Column(db.String(20), unique=True, nullable=False)

    is_admin = db.Column(db.Boolean, default=False, nullable=False)

    # Relations
    accounts = db.relationship('Account', back_populates='user', lazy=True)
    withdrawal_requests = db.relationship('WithdrawalRequest', back_populates='user', lazy=True)
    
    # Relation M-M
    favorite_branches = db.relationship('BankBranch', secondary=user_branches,
        back_populates='users', lazy='dynamic')

    @hybrid_property
    def password_hash(self):
        raise AttributeError('Password hash is not a readable attribute')

    @password_hash.setter
    def password_hash(self, password):
        self._password_hash = bcrypt.generate_password_hash(password).decode('utf-8')

    def authenticate(self, password):
        return bcrypt.check_password_hash(self._password_hash, password)

    @validates('username')
    def validate_username(self, key, username):
        if not username:
            raise ValueError("Le nom d'utilisateur est requis.")
        if len(username) < 4:
            raise ValueError("Le nom d'utilisateur doit contenir au moins 4 caractères.")
        return username

    @validates('phone_number')
    def validate_phone(self, key, phone):
        if not phone:
            raise ValueError("Le numéro de téléphone est requis.")
        return phone

    def to_dict(self, include_accounts=False, include_requests=False):
        user_dict = {
            'id': self.id,
            'username': self.username,
            'full_name': self.full_name,
            'phone_number': self.phone_number,
            'is_admin': self.is_admin
        }
        if include_accounts:
            user_dict['accounts'] = [acc.to_dict() for acc in self.accounts]
        if include_requests:
             user_dict['withdrawal_requests'] = [req.to_dict() for req in self.withdrawal_requests]
        return user_dict

    def __repr__(self):
        return f'<User {self.username}>'

class Bank(db.Model):
    __tablename__ = 'bank'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), unique=True, nullable=False)

    # Relations
    accounts = db.relationship('Account', back_populates='bank', lazy=True)
    branches = db.relationship('BankBranch', back_populates='bank', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name
        }

    def __repr__(self):
        return f'<Bank {self.name}>'

class BankBranch(db.Model):
    __tablename__ = 'bank_branch'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False) 
    address = db.Column(db.String(255), nullable=False)
    bank_id = db.Column(db.Integer, db.ForeignKey('bank.id'), nullable=False)

    # Relation M-M
    users = db.relationship('User', secondary=user_branches,
        back_populates='favorite_branches', lazy='dynamic')
    
    bank = db.relationship('Bank', back_populates='branches')

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'address': self.address,
            'bank_name': self.bank.name
        }

class Account(db.Model):
    __tablename__ = 'account'

    id = db.Column(db.Integer, primary_key=True)
    account_number = db.Column(db.String(50), unique=True, nullable=False)
    balance = db.Column(db.Float, nullable=False, default=0.0)
    
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    bank_id = db.Column(db.Integer, db.ForeignKey('bank.id'), nullable=False)

    # Relations
    user = db.relationship('User', back_populates='accounts')
    bank = db.relationship('Bank', back_populates='accounts')
    withdrawal_requests = db.relationship('WithdrawalRequest', back_populates='account', lazy=True, cascade="all, delete-orphan")

    @validates('balance')
    def validate_balance(self, key, balance):
        if balance < 0:
            raise ValueError("Le solde ne peut pas être négatif.")
        return balance

    def to_dict(self):
        return {
            'id': self.id,
            'account_number': self.account_number,
            'balance': self.balance,
            'user_id': self.user_id,
            'bank_name': self.bank.name
        }

    def __repr__(self):
        return f'<Account {self.account_number}>'

class WithdrawalRequest(db.Model):
    __tablename__ = 'withdrawal_request'
    
    id = db.Column(db.Integer, primary_key=True)
    amount = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(20), nullable=False, default='pending') 
    request_time = db.Column(db.DateTime, server_default=db.func.now())
    processed_time = db.Column(db.DateTime, nullable=True)
    rejection_reason = db.Column(db.String(255), nullable=True)
    # Le code unique pour le retrait
    pickup_code = db.Column(db.String(10), unique=True, nullable=True) 

    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    account_id = db.Column(db.Integer, db.ForeignKey('account.id'), nullable=False)

    # Relations
    user = db.relationship('User', back_populates='withdrawal_requests')
    account = db.relationship('Account', back_populates='withdrawal_requests')

    @validates('amount')
    def validate_amount(self, key, amount):
        if amount <= 0:
            raise ValueError("Le montant du retrait doit être positif.")
        return amount

    def generate_pickup_code(self):
        """Génère un code aléatoire unique."""
        code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
        self.pickup_code = code

    def to_dict(self, include_code=False, include_user=False):
        req_dict = {
            'id': self.id,
            'amount': self.amount,
            'status': self.status,
            'request_time': self.request_time.isoformat(),
            'account_number': self.account.account_number,
            'bank_name': self.account.bank.name,
        }

        # Inclure la raison si la demande est rejetée
        if self.status == 'rejected' and self.rejection_reason:
            req_dict['rejection_reason'] = self.rejection_reason

        if include_user:
            req_dict['user'] = {
                'id': self.user.id,
                'full_name': self.user.full_name
            }

        # Ne montrez le code que s'il est approuvé
        if self.status == 'approved' or include_code:
             req_dict['pickup_code'] = self.pickup_code
             
        return req_dict

    def __repr__(self):
        return f'<WithdrawalRequest {self.id} - {self.status}>'
from app import create_app, db
from app.models import User, Bank, Account, BankBranch, WithdrawalRequest
import random

def seed_data():
    app = create_app()
    with app.app_context():
        print("Nettoyage de la base de données...")
        db.reflect()
        db.drop_all()
        db.create_all()

        print("Création des banques...")
        buh = Bank(name="BUH")
        unibank = Bank(name="Unibank")
        sogebank = Bank(name="Sogebank")
        db.session.add_all([buh, unibank, sogebank])
        db.session.commit()

        print("Création des succursales...")
        buh_pv = BankBranch(name="BUH Pétion-Ville", address="Place St-Pierre", bank=buh)
        unibank_delmas = BankBranch(name="Unibank Delmas 30", address="Delmas 30", bank=unibank)
        sogebank_clc = BankBranch(name="Sogebank Champs de Mars", address="Av. de la République", bank=sogebank)
        db.session.add_all([buh_pv, unibank_delmas, sogebank_clc])
        db.session.commit()

        print("Création des utilisateurs...")
        user1 = User(username="jean_dupont", full_name="Jean Dupont", phone_number="+50933445566")
        user1.password_hash = "123456" 
        user2 = User(username="marie_pierre", full_name="Marie Pierre", phone_number="+50944556677")
        user2.password_hash = "abcdef"

        admin_user = User(
            username="admin", 
            full_name="Admin Bank", 
            phone_number="+50911223344", 
            is_admin=True  
        )
        admin_user.password_hash = "adminpass"
        
        # Associer user1 à des succursales (M-M)
        user1.favorite_branches.append(buh_pv)
        user1.favorite_branches.append(sogebank_clc)
        
        db.session.add_all([user1, user2, admin_user])
        db.session.commit()

        print("Création des comptes...")
        acc1_user1 = Account(account_number="001-123456-001", balance=50000.0, user=user1, bank=buh)
        acc2_user1 = Account(account_number="100-654321-002", balance=120000.0, user=user1, bank=sogebank)
        acc1_user2 = Account(account_number="200-987654-001", balance=7500.0, user=user2, bank=unibank)
        db.session.add_all([acc1_user1, acc2_user1, acc1_user2])
        db.session.commit()

        print("Création des demandes de retrait...")
        req1 = WithdrawalRequest(amount=5000.0, status="pending", user=user1, account=acc1_user1)
        req2 = WithdrawalRequest(amount=10000.0, status="approved", user=user1, account=acc2_user1)
        req2.generate_pickup_code() # Génère un code pour la demande approuvée
        
        # Simuler un débit pour la demande approuvée
        acc2_user1.balance -= req2.amount 
        
        req3 = WithdrawalRequest(amount=8000.0, status="rejected", user=user2, account=acc1_user2)
        
        db.session.add_all([req1, req2, req3])
        db.session.commit()

        print("Seed terminé !")

if __name__ == '__main__':
    seed_data()
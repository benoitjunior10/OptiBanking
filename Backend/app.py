from app import create_app
from app.models import db, User, Bank, Account, WithdrawalRequest, BankBranch

app = create_app()

@app.shell_context_processor
def make_shell_context():
    """Permet d'accéder à ces modèles dans `flask shell`"""
    return {
        'db': db,
        'User': User,
        'Bank': Bank,
        'Account': Account,
        'WithdrawalRequest': WithdrawalRequest,
        'BankBranch': BankBranch
    }

if __name__ == '__main__':
    app.run(port=5555, debug=True)
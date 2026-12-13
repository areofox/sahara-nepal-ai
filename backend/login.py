import hmac

from signup import _connect, init_users_table, hash_password


def authenticate_user(email: str, password: str):
    init_users_table()
    email = email.strip().lower()

    with _connect() as connection:
        row = connection.execute(
            "SELECT id, name, email, password_hash, salt FROM users WHERE email = ?",
            (email,),
        ).fetchone()

    if row is None:
        return None

    password_hash, _ = hash_password(password, row["salt"])
    if not hmac.compare_digest(password_hash, row["password_hash"]):
        return None

    return {"id": row["id"], "name": row["name"], "email": row["email"]}
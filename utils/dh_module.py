
import random

def generate_shared_key():
    p = 23
    g = 5
    a = random.randint(1, 10)
    b = random.randint(1, 10)

    A = pow(g, a, p)
    B = pow(g, b, p)

    shared_A = pow(B, a, p)
    shared_B = pow(A, b, p)

    return {
        "public_p": p,
        "public_g": g,
        "alice_private": a,
        "bob_private": b,
        "alice_public": A,
        "bob_public": B,
        "shared_key_alice": shared_A,
        "shared_key_bob": shared_B
    }

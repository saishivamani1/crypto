
from Crypto.PublicKey import RSA
from Crypto.Signature import pkcs1_15
from Crypto.Hash import SHA256
import base64

def sign_and_verify(message):
    key = RSA.generate(1024)
    h = SHA256.new(message.encode())
    signature = pkcs1_15.new(key).sign(h)

    try:
        pkcs1_15.new(key.publickey()).verify(h, signature)
        verified = True
    except:
        verified = False

    return {
        "signature": base64.b64encode(signature).decode(),
        "verified": verified
    }

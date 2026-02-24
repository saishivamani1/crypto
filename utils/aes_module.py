
from Crypto.Cipher import AES
from Crypto.Random import get_random_bytes
import base64

def encrypt_decrypt(message):
    key = get_random_bytes(16)
    cipher = AES.new(key, AES.MODE_EAX)
    ciphertext, tag = cipher.encrypt_and_digest(message.encode())

    decrypt_cipher = AES.new(key, AES.MODE_EAX, nonce=cipher.nonce)
    decrypted = decrypt_cipher.decrypt(ciphertext)

    return {
        "key": base64.b64encode(key).decode(),
        "cipher": base64.b64encode(ciphertext).decode(),
        "decrypted": decrypted.decode()
    }

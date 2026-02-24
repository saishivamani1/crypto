
import hashlib

def hash_message(message):
    hash_object = hashlib.sha512(message.encode())
    return {"hash": hash_object.hexdigest()}

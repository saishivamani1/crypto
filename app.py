from flask import Flask, request, jsonify, send_from_directory
from utils import rsa_module, dh_module, aes_module
from utils import signature_module, sha_module, caesar_module, ssl_module

app = Flask(__name__)

@app.route("/")
def serve_index():
    return send_from_directory(".", "index.html")

@app.route("/<path:filename>")
def serve_static(filename):
    if filename in ["style.css", "script.js"]:
        return send_from_directory(".", filename)
    return "Not Found", 404

@app.route("/caesar", methods=["POST"])
def caesar():
    data = request.json
    text = data.get("text")
    shift = int(data.get("shift", 0))
    encrypted = caesar_module.encrypt(text, shift)
    # The frontend expects {"result": "..."} in both encrypt and decrypt (it calls this endpoint twice)
    # For simplicity, returning result as encrypted since frontend will just use result
    # We will just return `result` based on the requested shift
    return jsonify({"result": encrypted})

@app.route("/rsa/generate", methods=["GET"])
def rsa_generate():
    return jsonify(rsa_module.generate_keys())

@app.route("/rsa/encrypt", methods=["POST"])
def rsa_encrypt():
    data = request.json
    res = rsa_module.encrypt(data["message"], data["public_key"])
    return jsonify({"ciphertext": res["cipher"]})

@app.route("/rsa/decrypt", methods=["POST"])
def rsa_decrypt():
    data = request.json
    res = rsa_module.decrypt(data["ciphertext"], data["private_key"])
    return jsonify({"message": res["decrypted"]})

@app.route("/diffie", methods=["POST"])
def diffie():
    # Frontend handles mapping the values but we can just return what dh_module generates
    return jsonify(dh_module.generate_shared_key())

@app.route("/aes", methods=["POST"])
def aes():
    data = request.json
    res = aes_module.encrypt_decrypt(data["message"])
    return jsonify(res)

@app.route("/sha512", methods=["POST"])
def sha512():
    data = request.json
    res = sha_module.hash_message(data["message"])
    return jsonify({"hash": res["hash"]})

@app.route("/signature", methods=["POST"])
def signature():
    data = request.json
    return jsonify(signature_module.sign_and_verify(data["message"]))

@app.route("/ssl", methods=["GET"])
def ssl_sim():
    return jsonify(ssl_module.simulate_ssl())

if __name__ == "__main__":
    app.run(debug=True)

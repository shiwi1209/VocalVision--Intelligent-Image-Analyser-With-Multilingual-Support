from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
import os
import pytesseract
from PIL import Image
from gtts import gTTS
from googletrans import Translator
import mysql.connector
import uuid
import random
import string
import re
from datetime import datetime, timedelta
from flask_bcrypt import Bcrypt
from flask_mail import Mail, Message
from transformers import pipeline
from werkzeug.utils import secure_filename
from flask_jwt_extended import (
    JWTManager, create_access_token, create_refresh_token,
    get_jwt_identity, jwt_required
)
from config import BASE_URL

import cv2

load_dotenv()

app = Flask(__name__)
CORS(app)
bcrypt = Bcrypt(app)

# JWT Configuration
app.config["JWT_SECRET_KEY"] = os.getenv("SECRET_KEY", "fallback-secret")
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(minutes=30)
app.config['JWT_REFRESH_TOKEN_EXPIRES'] = timedelta(days=30)
jwt = JWTManager(app)

# Mail Configuration
app.config['MAIL_SERVER'] = 'smtp.gmail.com'
app.config['MAIL_PORT'] = 587
app.config['MAIL_USE_TLS'] = True
app.config['MAIL_USERNAME'] = os.getenv("EMAIL_USER")
app.config['MAIL_PASSWORD'] = os.getenv("EMAIL_PASS")
app.config['MAIL_DEFAULT_SENDER'] = os.getenv("EMAIL_USER")
mail = Mail(app)

# ------------------- FOLDERS -------------------
UPLOAD_FOLDER = "temp"
AUDIO_FOLDER = "static/audio"
PROFILE_FOLDER = "static/profile_images"

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(AUDIO_FOLDER, exist_ok=True)
os.makedirs(PROFILE_FOLDER, exist_ok=True)

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['AUDIO_FOLDER'] = AUDIO_FOLDER
app.config['PROFILE_FOLDER'] = PROFILE_FOLDER
app.config['STATIC_FOLDER'] = "static"

# NLP Tools
summarizer = pipeline("summarization")
translator = Translator()

SUPPORTED_LANGUAGES = {
    "en": "English", "hi": "Hindi", "fr": "French", "es": "Spanish",
    "de": "German", "bn": "Bengali", "ta": "Tamil", "te": "Telugu", "gu": "Gujarati"
}

# DB Connection
def get_connection():
    return mysql.connector.connect(
        host="localhost",
        user="root",
        password="meenu",
        database="screenshot_app"
    )

# Password validation
def is_valid_password(password):
    return (
        len(password) >= 8 and
        re.search(r"[A-Z]", password) and
        re.search(r"[0-9]", password) and
        re.search(r"[!@#$%^&*(),.?\":{}|<>]", password)
    )

# ------------------- AUTH ROUTES -------------------
# ------------------- EMAIL OTP VERIFICATION -------------------

# Store OTPs temporarily in memory
otp_store = {}

@app.route('/send-otp', methods=['POST'])
def send_otp():
    data = request.get_json()
    email = data.get("email")

    if not email:
        return jsonify({"error": "Email required"}), 400

    # Generate a 6-digit OTP
    otp = ''.join(random.choices(string.digits, k=6))
    otp_store[email] = {
        "otp": otp,
        "expires": datetime.now() + timedelta(minutes=5)  # expires in 5 mins
    }

    try:
        msg = Message('Your OTP Code', recipients=[email])
        msg.body = f"Your OTP code is: {otp}. It will expire in 5 minutes."
        mail.send(msg)
        return jsonify({"message": "OTP sent successfully"}), 200
    except Exception as e:
        return jsonify({"error": f"Failed to send OTP: {str(e)}"}), 500


@app.route('/verify-otp', methods=['POST'])
def verify_otp():
    data = request.get_json()
    email = data.get("email")
    otp = data.get("otp")

    if not email or not otp:
        return jsonify({"error": "Email and OTP required"}), 400

    stored = otp_store.get(email)
    if not stored:
        return jsonify({"valid": False, "error": "No OTP sent"}), 400

    if datetime.now() > stored["expires"]:
        otp_store.pop(email, None)
        return jsonify({"valid": False, "error": "OTP expired"}), 400

    if stored["otp"] != otp:
        return jsonify({"valid": False, "error": "Invalid OTP"}), 400

    # OTP verified — remove it
    otp_store.pop(email, None)
    return jsonify({"valid": True}), 200

@app.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    name, email = data.get('name'), data.get('email')
    password, confirm_password = data.get('password'), data.get('confirm_password')

    if password != confirm_password or not is_valid_password(password):
        return jsonify({"error": "Password mismatch or not strong"}), 400

    pw_hash = bcrypt.generate_password_hash(password).decode('utf-8')

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM users WHERE email=%s", (email,))
    if cursor.fetchone():
        return jsonify({"error": "Email already registered"}), 409

    cursor.execute("INSERT INTO users (name, email, password_hash) VALUES (%s, %s, %s)", (name, email, pw_hash))
    conn.commit()
    cursor.close()
    conn.close()
    return jsonify({"message": "User registered successfully"}), 201

@app.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    email, password = data.get("email"), data.get("password")

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM users WHERE email=%s", (email,))
    user = cursor.fetchone()
    cursor.close()
    conn.close()

    if user and bcrypt.check_password_hash(user['password_hash'], password):
        access_token = create_access_token(identity=email)
        refresh_token = create_refresh_token(identity=email)
        return jsonify({
            "access_token": access_token,
            "refresh_token": refresh_token,
            "email": email,
            "name": user.get("name", "User")
        }), 200

    return jsonify({"error": "Invalid credentials"}), 401

# Refresh token route
@app.route('/refresh-token', methods=['POST'])
@jwt_required(refresh=True)
def refresh_access_token():
    identity = get_jwt_identity()
    new_access = create_access_token(identity=identity)
    return jsonify({"access_token": new_access}), 200

# ------------------- USER PROFILE -------------------

@app.route('/user/profile', methods=['GET'])
@jwt_required()
def get_profile():
    email = get_jwt_identity()
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT name, email, phone, age, qualification, profile_photo FROM users WHERE email=%s", (email,))
    user = cursor.fetchone()
    cursor.close()
    conn.close()
    if user:
        return jsonify(user)
    return jsonify({"error": "User not found"}), 404

@app.route('/user/profile', methods=['PUT'])
@jwt_required()
def update_profile():
    email = get_jwt_identity()

    name = request.form.get('name')
    phone = request.form.get('phone')
    age = request.form.get('age')
    qualification = request.form.get('qualification')
    profile_photo = request.files.get('profile_photo')

    profile_photo_path = None
    if profile_photo:
        filename = secure_filename(f"{email}_profile.jpg")
        file_path = os.path.join(PROFILE_FOLDER, filename)
        profile_photo.save(file_path)
        profile_photo_path = f"static/profile_images/{filename}"

    conn = get_connection()
    cursor = conn.cursor()

    if profile_photo_path:
        cursor.execute("""
            UPDATE users SET name=%s, phone=%s, age=%s, qualification=%s, profile_photo=%s
            WHERE email=%s
        """, (name, phone, age, qualification, profile_photo_path, email))
    else:
        cursor.execute("""
            UPDATE users SET name=%s, phone=%s, age=%s, qualification=%s
            WHERE email=%s
        """, (name, phone, age, qualification, email))

    conn.commit()
    cursor.close()
    conn.close()

    return jsonify({"message": "Profile updated successfully"}), 200

# ------------------- Change / Delete Password -------------------

@app.route('/user/change-password', methods=['POST'])
@jwt_required()
def change_password():
    email = get_jwt_identity()
    data = request.get_json()
    old = data.get('old_password')
    new = data.get('new_password')

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT password_hash FROM users WHERE email=%s", (email,))
    user = cursor.fetchone()

    if not user or not bcrypt.check_password_hash(user['password_hash'], old):
        return jsonify({'error': 'Old password incorrect'}), 400

    if not is_valid_password(new):
        return jsonify({'error': 'New password not strong'}), 400

    new_hash = bcrypt.generate_password_hash(new).decode('utf-8')
    cursor.execute("UPDATE users SET password_hash=%s WHERE email=%s", (new_hash, email))
    conn.commit()
    cursor.close()
    conn.close()

    return jsonify({'message': 'Password changed successfully'})

@app.route('/user/delete-account', methods=['DELETE'])
@jwt_required()
def delete_account():
    email = get_jwt_identity()
    conn = get_connection()
    cursor = conn.cursor()

    try:
        # Delete user-related logs first
        cursor.execute("DELETE FROM user_logs WHERE email=%s", (email,))
        
        # Finally, delete user record
        cursor.execute("DELETE FROM users WHERE email=%s", (email,))

        conn.commit()
        return jsonify({'message': 'Account and related data deleted'}), 200
    
    except Exception as e:
        conn.rollback()
        print("❌ ERROR while deleting account:", str(e))
        return jsonify({'error': 'Failed to delete account', 'details': str(e)}), 500
    
    finally:
        cursor.close()
        conn.close()
# ------------------- PASSWORD RESET ROUTES -------------------

@app.route('/forgot-password', methods=['POST'])
def forgot_password():
    data = request.get_json()
    email = data.get("email")

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM users WHERE email=%s", (email,))
    if not cursor.fetchone():
        return jsonify({"error": "Email not registered"}), 404

    reset_code = ''.join(random.choices(string.digits, k=6))
    cursor.execute("INSERT INTO password_resets (email, reset_code) VALUES (%s, %s)", (email, reset_code))
    conn.commit()

    try:
        msg = Message('Password Reset Code', recipients=[email])
        msg.body = f"Your password reset code is: {reset_code}"
        mail.send(msg)
    except Exception as e:
        return jsonify({"error": f"Failed to send email: {str(e)}"}), 500
    finally:
        cursor.close()
        conn.close()

    return jsonify({"message": "Reset code sent to your email"}), 200

@app.route('/reset-password', methods=['POST'])
def reset_password():
    data = request.get_json()
    email, code = data.get("email"), data.get("code")
    new_password = data.get("new_password")
    confirm_password = data.get("confirm_password")

    if new_password != confirm_password or not is_valid_password(new_password):
        return jsonify({"error": "Invalid password or mismatch"}), 400

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM password_resets WHERE email=%s AND reset_code=%s ORDER BY created_at DESC LIMIT 1", (email, code))
    if not cursor.fetchone():
        return jsonify({"error": "Invalid or expired code"}), 400

    new_hash = bcrypt.generate_password_hash(new_password).decode('utf-8')
    cursor.execute("UPDATE users SET password_hash=%s WHERE email=%s", (new_hash, email))
    cursor.execute("DELETE FROM password_resets WHERE email=%s", (email,))
    conn.commit()
    cursor.close()
    conn.close()
    return jsonify({"message": "Password reset successfully"}), 200

# ------------------- OCR + TRANSLATE -------------------

@app.route('/analyze', methods=['POST'])
def analyze():
    if 'image' not in request.files:
        return jsonify({"error": "No image uploaded"}), 400

    file = request.files['image']
    if file.content_type not in ['image/jpeg', 'image/png']:
        return jsonify({"error": "Invalid file type."}), 400

    lang = request.form.get('lang', 'en')
    email = request.form.get('email', 'anonymous')

    if not email or email == 'user@example.com':
        email = 'anonymous'

    filename = f"{uuid.uuid4().hex}.png"
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    file.save(filepath)

    try:
        image = cv2.imread(filepath)
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        inverted = cv2.bitwise_not(gray)
        _, thresh = cv2.threshold(inverted, 150, 255, cv2.THRESH_BINARY)
        temp_processed_path = os.path.join(app.config['UPLOAD_FOLDER'], f"processed_{filename}")
        cv2.imwrite(temp_processed_path, thresh)
        pil_img = Image.open(temp_processed_path)
        extracted_text = pytesseract.image_to_string(pil_img)
    except Exception as e:
        print("OCR Error:", str(e))
        extracted_text = ""

    if extracted_text.strip():
        summary_list = summarizer(extracted_text, max_length=130, min_length=30, do_sample=False)
        summary = summary_list[0]['summary_text']
    else:
        summary = "No text found in image."

    try:
        translated = translator.translate(summary, dest=lang).text
    except Exception:
        translated = summary

    try:
        tts = gTTS(text=translated, lang=lang)
        audio_filename = f"{uuid.uuid4().hex}.mp3"
        audio_path = os.path.join(app.config['AUDIO_FOLDER'], audio_filename)
        tts.save(audio_path)
        audio_url = f"http://192.168.29.203:5000/static/audio/{audio_filename}"
    except Exception:
        audio_url = None

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO user_logs (username, action, lang, timestamp, email, extracted_text, summary, translation) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)",
        (email, summary, lang, datetime.now(), email, extracted_text, summary, translated)
    )

    conn.commit()
    cursor.close()
    conn.close()

    return jsonify({
        "extracted_text": extracted_text,
        "summary": summary,
        "translation": translated,
        "language": SUPPORTED_LANGUAGES.get(lang, "Unknown"),
        "audio_url": audio_url
    })

# ------------------- USER STATS -------------------

@app.route('/user/stats', methods=['POST'])
def get_user_stats():
    data = request.get_json()
    email = data.get('email')

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT 
            COUNT(*) as total_uploads,
            SUM(CHAR_LENGTH(summary)) as total_words,
            MAX(timestamp) as last_upload
        FROM user_logs
        WHERE email = %s
    """, (email,))
    stats = cursor.fetchone()
    cursor.close()
    conn.close()

    if not stats:
        return jsonify({"error": "No stats found"}), 404

    return jsonify({
        "total_uploads": stats["total_uploads"] or 0,
        "total_words": stats["total_words"] or 0,
        "last_upload": stats["last_upload"] or "N/A"
    }), 200

# ------------------- HISTORY -------------------

@app.route('/history/all', methods=['POST'])
def get_full_history():
    data = request.get_json()
    email = data.get('email')

    if not email:
        return jsonify({'error': 'Email required'}), 400

    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("""
            SELECT extracted_text, summary, translation, lang AS language, timestamp
            FROM user_logs
            WHERE email = %s
            ORDER BY timestamp DESC
        """, (email,))

        logs = cursor.fetchall()
        cursor.close()
        conn.close()

        return jsonify(logs), 200
    except Exception as e:
        print("History route error:", str(e))
        return jsonify({'error': 'Server error', 'details': str(e)}), 500

# ------------------- TEST MAIL -------------------

@app.route("/test-mail", methods=['POST'])
def test_mail():
    try:
        msg = Message('Hello from Flask', recipients=['you@example.com'])
        msg.body = "If you see this, your email setup works!"
        mail.send(msg)
        return "Mail sent!"
    except Exception as e:
        return f"Failed to send: {str(e)}"

if __name__ == "__main__":
    app.run(debug=True, host='0.0.0.0', port=5000)

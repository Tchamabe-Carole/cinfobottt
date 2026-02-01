import requests
import base64

# List of sample face images and names (public domain or AI-generated)
sample_faces = [
    {
        "name": "John Doe",
        "url": "https://randomuser.me/api/portraits/men/1.jpg"
    },
    {
        "name": "Jane Smith",
        "url": "https://randomuser.me/api/portraits/women/2.jpg"
    },
    {
        "name": "Alex Lee",
        "url": "https://randomuser.me/api/portraits/men/3.jpg"
    }
]

API_URL = "http://localhost:5000/api/face/register"

for face in sample_faces:
    print(f"Registering {face['name']}...")
    img_bytes = requests.get(face["url"]).content
    img_b64 = base64.b64encode(img_bytes).decode("utf-8")
    payload = {
        "name": face["name"],
        "image": img_b64
    }
    resp = requests.post(API_URL, json=payload)
    print(f"Response: {resp.status_code} {resp.text}")

print("Done. You can now test face recognition and attendance with these users.")

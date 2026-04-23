import requests
import sys

BASE_URL = "http://127.0.0.1:8016/api"
TEST_USER = {
    "username": "test_bot_" + str(hash("test") % 1000),
    "email": "test_bot_" + str(hash("test") % 1000) + "@sadhanax.ai",
    "password": "Password123!"
}

def test_auth():
    print("Testing Auth...")
    # Register
    r = requests.post(f"{BASE_URL}/auth/register", json=TEST_USER)
    if r.status_code != 201 and r.status_code != 200:
        print(f"FAILED Register: {r.text}")
        return None
    
    # Login
    r = requests.post(f"{BASE_URL}/auth/login", json={"email": TEST_USER["email"], "password": TEST_USER["password"]})
    if r.status_code != 200:
        print(f"FAILED Login: {r.text}")
        return None
    
    token = r.json().get("access_token")
    print("✅ Auth OK")
    return token

def test_resume(token):
    print("Testing Resume...")
    headers = {"Authorization": f"Bearer {token}"}
    
    # Create a dummy resume text
    resume_content = "Software Engineer with 5 years of experience in Python, React, and FastAPI. Worked on AI systems and RAG."
    with open("/tmp/test_resume.txt", "w") as f:
        f.write(resume_content)
    
    files = {'file': ('resume.txt', open("/tmp/test_resume.txt", "rb"), 'text/plain')}
    r = requests.post(f"{BASE_URL}/resume/upload", headers=headers, files=files)
    if r.status_code != 200:
        print(f"FAILED Resume Upload: {r.text}")
        return False
    
    print("✅ Resume Upload OK")
    return True

def test_endpoints(token):
    print("Testing Endpoints...")
    headers = {"Authorization": f"Bearer {token}"}
    
    # Test Profile
    r = requests.get(f"{BASE_URL}/interview/profile", headers=headers)
    if r.status_code != 200:
        print(f"FAILED Profile: {r.text}")
    else:
        print("✅ Profile API OK")

    # Test Jobs
    r = requests.get(f"{BASE_URL}/jobs/recommend", headers=headers)
    if r.status_code != 200:
        print(f"FAILED Jobs: {r.text}")
    else:
        print("✅ Jobs API OK")

if __name__ == "__main__":
    token = test_auth()
    if token:
        test_resume(token)
        test_endpoints(token)

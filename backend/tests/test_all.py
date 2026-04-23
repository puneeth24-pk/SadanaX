import pytest
import requests
import uuid
import os
import time

BASE_URL = "http://127.0.0.1:8017/api"

@pytest.fixture(scope="module")
def auth_actor():
    unique_user = f"test_{uuid.uuid4().hex[:8]}"
    email = f"{unique_user}@example.com"
    password = "TestPassword@123"

    # Register
    reg_resp = requests.post(f"{BASE_URL}/auth/register", json={
        "username": unique_user,
        "email": email,
        "password": password
    })
    
    # Allow 400 if user exists, but it should be unique
    assert reg_resp.status_code in [200, 201]

    # Login
    log_resp = requests.post(f"{BASE_URL}/auth/login", json={
        "email": email,
        "password": password
    })
    assert log_resp.status_code == 200
    token = log_resp.json()["access_token"]
    
    return {
        "username": unique_user,
        "email": email,
        "token": token,
        "headers": {"Authorization": f"Bearer {token}"}
    }

def test_auth_registration_and_login(auth_actor):
    assert auth_actor["token"] is not None

def test_resume_upload_and_rag(auth_actor):
    headers = auth_actor["headers"]
    
    # 1. Create a dummy docx using python-docx
    from docx import Document
    doc = Document()
    doc.add_paragraph("Experienced AI Engineer specializing in Python, FastAPI, and Next.js.")
    doc.save("test_resume.docx")

    # 2. Upload resume
    with open("test_resume.docx", "rb") as f:
        files = {"file": ("test_resume.docx", f, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")}
        res = requests.post(f"{BASE_URL}/resume/upload", headers=headers, files=files)
        assert res.status_code == 200
        # The success message is actually "Resume uploaded and processed successfully" based on api/resume.py
        assert res.json()["message"] == "Resume uploaded and processed successfully"

    os.remove("test_resume.docx")

def test_interview_start_and_answer_loop(auth_actor):
    headers = auth_actor["headers"]
    
    # 1. Start Interview (Practice/Topic mode to avoid complex resume vector check if it fails)
    res = requests.post(f"{BASE_URL}/interview/start", headers=headers, json={
        "mode": "Practice",
        "topic": "Python",
        "level": "Intermediate"
    })
    
    assert res.status_code == 200
    interview_id = res.json()["interview_id"]
    first_question = res.json()["first_question"]
    assert len(first_question) > 0

    # 2. Answer question
    ans_res = requests.post(f"{BASE_URL}/interview/answer", headers=headers, json={
        "interview_id": interview_id,
        "answer": "I have used Python extensively for building APIs."
    })
    
    assert ans_res.status_code == 200
    data = ans_res.json()
    assert "response" in data
    assert "evaluation" in data
    
    # 3. Retrieve results to close it
    # We simulate completing the interview
    res = requests.get(f"{BASE_URL}/interview/results/{interview_id}", headers=headers)
    assert res.status_code == 200

def test_observability_endpoint(auth_actor):
    headers = auth_actor["headers"]
    
    # Fetch History to get a valid interview ID
    history = requests.get(f"{BASE_URL}/interview/history", headers=headers)
    assert history.status_code == 200
    history_data = history.json()
    
    if len(history_data) == 0:
        pytest.skip("No interviews found to test observability.")

    latest_interview = history_data[0]["interview_id"]
    
    # Test observability API
    obs = requests.get(f"{BASE_URL}/interview/observability/{latest_interview}", headers=headers)
    assert obs.status_code == 200
    obs_data = obs.json()
    assert "logs" in obs_data
    assert "qa_pairs" in obs_data
    assert "metrics" in obs_data

def test_jobs_recommendation(auth_actor):
    headers = auth_actor["headers"]
    
    res = requests.get(f"{BASE_URL}/jobs/recommend", headers=headers)
    assert res.status_code == 200
    assert "recommended_roles" in res.json()

import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status

User = get_user_model()

@pytest.mark.django_db
def test_user_registration():
    client = APIClient()
    payload = {
        "username": "tester",
        "email": "tester@example.com",
        "password": "SecurePassword123!",
        "password_confirm": "SecurePassword123!"
    }
    response = client.post("/api/v1/auth/register/", payload, format="json")
    assert response.status_code == status.HTTP_201_CREATED
    assert "access" in response.data
    assert response.data["user"]["username"] == "tester"


@pytest.mark.django_db
def test_user_login():
    # Setup user
    user = User.objects.create_user(username="login_test", email="login@test.com", password="TestPassword123!")
    
    client = APIClient()
    payload = {
        "username": "login_test",
        "password": "TestPassword123!"
    }
    response = client.post("/api/v1/auth/login/", payload, format="json")
    assert response.status_code == status.HTTP_200_OK
    assert "access" in response.data
    assert "refresh" in response.data
    assert response.data["user"]["username"] == "login_test"


@pytest.mark.django_db
def test_profile_retrieve():
    user = User.objects.create_user(username="profile_test", email="profile@test.com", password="TestPassword123!")
    client = APIClient()
    client.force_authenticate(user=user)
    
    response = client.get(f"/api/v1/users/{user.username}/")
    assert response.status_code == status.HTTP_200_OK
    assert response.data["username"] == "profile_test"

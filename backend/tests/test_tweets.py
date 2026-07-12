import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from apps.tweets.models import Tweet, Like, Poll, PollChoice, PollVote

User = get_user_model()

@pytest.fixture
def api_client():
    return APIClient()

@pytest.fixture
def auth_user():
    return User.objects.create_user(username="author1", email="author1@example.com", password="SecurePassword123!")

@pytest.mark.django_db
def test_create_tweet(api_client, auth_user):
    api_client.force_authenticate(user=auth_user)
    payload = {
        "content": "This is a test tweet #Django #Pytest",
    }
    response = api_client.post("/api/v1/tweets/", payload, format="json")
    assert response.status_code == status.HTTP_201_CREATED
    assert response.data["content"] == payload["content"]


@pytest.mark.django_db
def test_like_tweet(api_client, auth_user):
    api_client.force_authenticate(user=auth_user)
    
    # Create a tweet to like
    tweet = Tweet.objects.create(author=auth_user, content="Like me!")
    
    # Send like request
    response = api_client.post(f"/api/v1/tweets/{tweet.id}/like/")
    assert response.status_code == status.HTTP_201_CREATED
    assert response.data["is_liked"] is True
    assert response.data["likes_count"] == 1

    # Send unlike request (toggle)
    response = api_client.post(f"/api/v1/tweets/{tweet.id}/like/")
    assert response.status_code == status.HTTP_200_OK
    assert response.data["is_liked"] is False
    assert response.data["likes_count"] == 0


@pytest.mark.django_db
def test_create_tweet_with_poll(api_client, auth_user):
    api_client.force_authenticate(user=auth_user)
    payload = {
        "content": "Which framework is better?",
        "poll_question": "Select one",
        "poll_choices": ["Django", "FastAPI"],
        "poll_duration_mins": 60
    }
    
    response = api_client.post("/api/v1/tweets/", payload, format="json")
    assert response.status_code == status.HTTP_201_CREATED
    
    tweet_id = response.data["id"]
    tweet = Tweet.objects.get(id=tweet_id)
    assert hasattr(tweet, 'poll')
    assert tweet.poll.question == "Select one"
    assert tweet.poll.choices.count() == 2

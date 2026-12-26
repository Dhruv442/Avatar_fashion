"""Session-based authentication. Django handles password hashing and cookie rotation."""
import json
from django.contrib.auth import authenticate, login, logout
from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST
from .forms import RegistrationForm

def public_user(user):
    return {"id": user.pk, "username": user.get_username(), "email": user.email}

def session_payload(request):
    return {
        "user": public_user(request.user) if request.user.is_authenticated else None,
        "csrfToken": get_token(request),
    }

def read_json(request, required):
    if request.content_type != "application/json":
        return None, JsonResponse({"error": "Use application/json."}, status=415)
    if len(request.body) > 16384:
        return None, JsonResponse({"error": "Request is too large."}, status=413)
    try:
        data = json.loads(request.body)
    except (ValueError, UnicodeDecodeError):
        return None, JsonResponse({"error": "Invalid JSON."}, status=400)
    if not isinstance(data, dict) or any(not isinstance(data.get(k), str) for k in required):
        return None, JsonResponse({"error": "Missing or invalid fields."}, status=400)
    if any(len(data[k]) > 1024 for k in required):
        return None, JsonResponse({"error": "One or more fields are too long."}, status=400)
    return data, None

@never_cache
@ensure_csrf_cookie
@require_GET
def session_view(request):
    return JsonResponse(session_payload(request))

@never_cache
@csrf_protect
@require_POST
def register_view(request):
    if request.user.is_authenticated:
        return JsonResponse({"error": "Sign out before creating another account."}, status=409)
    data, error = read_json(request, ("username", "email", "password", "passwordConfirm"))
    if error is not None:
        return error
    form = RegistrationForm(data={
        "username": data["username"],
        "email": data["email"],
        "password1": data["password"],
        "password2": data["passwordConfirm"],
    })
    if not form.is_valid():
        return JsonResponse({"error": "Please check your registration details.", "fields": form.errors.get_json_data()}, status=400)
    try:
        with transaction.atomic():
            user = form.save()
    except IntegrityError:
        return JsonResponse({"error": "Username is already taken."}, status=409)
    login(request, user)
    return JsonResponse(session_payload(request), status=201)

@never_cache
@csrf_protect
@require_POST
def login_view(request):
    if request.user.is_authenticated:
        return JsonResponse({"error": "You are already signed in."}, status=409)
    data, error = read_json(request, ("username", "password"))
    if error is not None:
        return error
    user = authenticate(request, username=data["username"], password=data["password"])
    if user is None:
        return JsonResponse({"error": "Invalid username or password."}, status=401)
    login(request, user)
    return JsonResponse(session_payload(request))

@never_cache
@csrf_protect
@require_POST
def logout_view(request):
    logout(request)
    return JsonResponse(session_payload(request))

@never_cache
@require_GET
def me_view(request):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required."}, status=401)
    return JsonResponse({"user": public_user(request.user)})

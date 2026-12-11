
from django.contrib import messages
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.shortcuts import render, redirect
from django.views.decorators.http import require_POST


def login_view(request):
    if request.user.is_authenticated:
        if request.user.is_superuser:
            return redirect("/admin/")
        return redirect("accounts:dashboard")

    if request.method == "POST":
        username = request.POST.get("username", "").strip()
        password = request.POST.get("password", "")

        user = authenticate(
            request,
            username=username,
            password=password
        )

        if user is not None:
            if not user.is_active:
                messages.error(request, "Your account is inactive.")
            else:
                login(request, user)
                return redirect("accounts:dashboard")
        else:
            messages.error(
                request,
                "Invalid username or password."
            )

    return render(request, "accounts/login.html")


@login_required
def dashboard_view(request):
    user = request.user

    if user.is_superuser:
        return redirect("/admin/")

    role = user.role

    dashboards = {
        "PRINCIPAL": "accounts/principal.html",
        "HOD": "accounts/hod.html",
        "FACULTY": "accounts/faculty.html",
        "STUDENT": "accounts/student.html",
    }

    template = dashboards.get(role)

    if not template:
        messages.error(request, "Invalid user role.")
        logout(request)
        return redirect("accounts:login")

    return render(
        request,
        template,
        {
            "user": user,
            "role": role,
        }
    )


@login_required
@require_POST
def logout_view(request):
    logout(request)
    messages.success(request, "You have logged out successfully.")
    return redirect("accounts:login")

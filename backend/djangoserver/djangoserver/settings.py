from pathlib import Path
import os
from datetime import timedelta
from dotenv import load_dotenv
import cloudinary
import dj_database_url
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

# Support both CLOUDINARY_URL and separate CLOUDINARY_NAME/API_KEY/API_SECRET vars.
_cloudinary_cloud_name = os.getenv("CLOUDINARY_NAME") or os.getenv("CLOUDINARY_CLOUD_NAME")
_cloudinary_api_key = os.getenv("API_KEY") or os.getenv("CLOUDINARY_API_KEY")
_cloudinary_api_secret = os.getenv("API_SECRET") or os.getenv("CLOUDINARY_API_SECRET")
if _cloudinary_cloud_name and _cloudinary_api_key and _cloudinary_api_secret:
    cloudinary.config(
        cloud_name=_cloudinary_cloud_name,
        api_key=_cloudinary_api_key,
        api_secret=_cloudinary_api_secret,
        secure=True,
    )


SECRET_KEY = os.getenv('SECRET_KEY')
if not SECRET_KEY:
    raise ValueError("SECRET_KEY not set in .env file!")

def env_bool(name, default=False):
    return os.getenv(name, str(default)).strip().lower() in {"1", "true", "yes", "on"}


DEBUG = env_bool("DEBUG", False)

ALLOWED_HOSTS = [
    host.strip()
    for host in os.getenv("ALLOWED_HOSTS", "127.0.0.1,localhost").split(",")
    if host.strip()
]


INSTALLED_APPS = [
    'accounts',
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    "corsheaders",  # for CORS
    "caretakers",
    'agreement',
    "disputes",
    "documents",
    "vacancy",
    "notifications",
    "payments",
    "reviews",
    "services",
    'rest_framework',
    'drf_spectacular',
    'rest_framework_simplejwt.token_blacklist',
    'cloudinary',
    'cloudinary_storage',
    'location',
    'search',
    'applications',
]

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "accounts.authentication.CookieJWTAuthentication",
    ),
    "DEFAULT_SCHEMA_CLASS": "accounts.schema.AashryaAutoSchema",
    "DEFAULT_THROTTLE_CLASSES": (
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.UserRateThrottle",
    ),
    "DEFAULT_THROTTLE_RATES": {
        "anon": os.getenv("THROTTLE_ANON_RATE", "300/min"),
        "user": os.getenv("THROTTLE_USER_RATE", "1200/hour"),
        "login": os.getenv("THROTTLE_LOGIN_RATE", "10/min"),
        "register": os.getenv("THROTTLE_REGISTER_RATE", "5/min"),
        "password_reset": os.getenv("THROTTLE_PASSWORD_RESET_RATE", "5/hour"),
        "resend_verification": os.getenv("THROTTLE_RESEND_VERIFICATION_RATE", "18/hour"),
        "verify_email": os.getenv("THROTTLE_VERIFY_EMAIL_RATE", "20/min"),
        "change_password": os.getenv("THROTTLE_CHANGE_PASSWORD_RATE", "10/hour"),
    },
}

SPECTACULAR_SETTINGS = {
    "TITLE": "Aashrya Care Marketplace API",
    "DESCRIPTION": (
        "API documentation for Aashrya: accounts, profiles, vacancies, "
        "applications, agreements, escrow payments, messaging, reviews, "
        "disputes, notifications, and administration."
    ),
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "COMPONENT_SPLIT_REQUEST": True,
    "SCHEMA_PATH_PREFIX": "/api/",
    "SWAGGER_UI_SETTINGS": {
        "persistAuthorization": True,
        "displayRequestDuration": True,
    },
}

CACHES = {
    "default": {
        "BACKEND": os.getenv(
            "CACHE_BACKEND",
            "django.core.cache.backends.locmem.LocMemCache",
        ),
        "LOCATION": os.getenv("CACHE_LOCATION", "aashrya-cache"),
    }
}
if os.getenv("REDIS_URL"):
    CACHES["default"] = {
        "BACKEND": "django.core.cache.backends.redis.RedisCache",
        "LOCATION": os.getenv("REDIS_URL"),
    }

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(days=1),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'AUTH_COOKIE': 'access_token',  # name of access token cookie
    'AUTH_COOKIE_REFRESH': 'refresh_token',  # optional refresh cookie
    'AUTH_COOKIE_SECURE': env_bool("COOKIE_SECURE", not DEBUG),  # True for HTTPS
    'AUTH_COOKIE_SAMESITE': os.getenv("AUTH_COOKIE_SAMESITE", "Lax"),  # Use "None" for cross-site frontend/backend
    'AUTH_COOKIE_HTTP_ONLY': True,
    'AUTH_COOKIE_PATH': '/',
}

MIDDLEWARE = [
 "corsheaders.middleware.CorsMiddleware",  # must be at the top
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    # 'locations.middleware.UserLocationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

CORS_ALLOW_ALL_ORIGINS = env_bool("CORS_ALLOW_ALL_ORIGINS", False)

ROOT_URLCONF = 'djangoserver.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'djangoserver.wsgi.application'


DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise ValueError("DATABASE_URL not set in .env file!")

DATABASES = {
    'default': dj_database_url.parse(
        DATABASE_URL,
        conn_max_age=600,
        ssl_require=env_bool("DATABASE_SSL_REQUIRE", True),
    )
}






AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]


LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True


STATIC_URL = 'static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'
CORS_ALLOW_CREDENTIALS = True
CORS_ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ALLOWED_ORIGINS",
        "http://localhost:5173",
    ).split(",")
    if origin.strip()
]
CSRF_TRUSTED_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CSRF_TRUSTED_ORIGINS", "").split(",")
    if origin.strip()
]
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SESSION_COOKIE_SECURE = env_bool("SESSION_COOKIE_SECURE", not DEBUG)
CSRF_COOKIE_SECURE = env_bool("CSRF_COOKIE_SECURE", not DEBUG)




AUTH_USER_MODEL = 'accounts.User'

# ==================== AUTH / EMAIL ====================
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")
RESEND_API_KEY = os.getenv("RESEND_API_KEY", "")
RESEND_API_URL = os.getenv("RESEND_API_URL", "https://api.resend.com/emails")
EMAIL_FROM = os.getenv("EMAIL_FROM", "Aashrya <onboarding@resend.dev>")
EMAIL_VERIFICATION_MAX_AGE = int(
    os.getenv("EMAIL_VERIFICATION_MAX_AGE", str(60 * 60 * 24 * 3))
)
PASSWORD_RESET_TIMEOUT = int(os.getenv("PASSWORD_RESET_TIMEOUT", str(60 * 60)))

LOGIN_MAX_FAILED_ATTEMPTS = int(os.getenv("LOGIN_MAX_FAILED_ATTEMPTS", "5"))
LOGIN_LOCKOUT_SECONDS = int(os.getenv("LOGIN_LOCKOUT_SECONDS", "900"))
LOGIN_FAILURE_WINDOW_SECONDS = int(os.getenv("LOGIN_FAILURE_WINDOW_SECONDS", "900"))

# ==================== REAL-TIME (SSE) ====================
SSE_MAX_DURATION_SECONDS = float(os.getenv("SSE_MAX_DURATION_SECONDS", "55"))
SSE_POLL_INTERVAL_SECONDS = float(os.getenv("SSE_POLL_INTERVAL_SECONDS", "5"))

# ==================== BACKGROUND JOBS (CELERY) ====================
CELERY_BROKER_URL = os.getenv(
    "CELERY_BROKER_URL",
    os.getenv("REDIS_URL", "redis://localhost:6379/0"),
)
CELERY_RESULT_BACKEND = os.getenv(
    "CELERY_RESULT_BACKEND",
    os.getenv("REDIS_URL", "redis://localhost:6379/1"),
)
CELERY_TIMEZONE = "UTC"
CELERY_TASK_ALWAYS_EAGER = env_bool("CELERY_TASK_ALWAYS_EAGER", False)
CELERY_TASK_EAGER_PROPAGATES = True
CELERY_BEAT_SCHEDULE = {
    "update-review-visibility": {
        "task": "reviews.tasks.update_review_visibility_task",
        "schedule": float(os.getenv("REVIEW_VISIBILITY_INTERVAL_SECONDS", "900")),
    },
}

# ==================== PAYMENTS ====================
PAYMENT_PLATFORM_FEE_PERCENT = float(os.getenv("PAYMENT_PLATFORM_FEE_PERCENT", "0"))

PAYMENT_GATEWAYS = {
    "sandbox": {
        "enabled": env_bool("SANDBOX_PAYMENT_ENABLED", DEBUG),
        "base_url": os.getenv("SANDBOX_BACKEND_BASE_URL", "http://localhost:8000"),
    },
    "khalti": {
        "enabled": env_bool("KHALTI_ENABLED", True),
        "secret_key": os.getenv("KHALTI_SECRET_KEY", ""),
        "base_url": os.getenv("KHALTI_BASE_URL", "https://a.khalti.com/api/v2/"),
    },
    "esewa": {
        "enabled": env_bool("ESEWA_ENABLED", True),
        "product_code": os.getenv("ESEWA_PRODUCT_CODE", ""),
        "secret_key": os.getenv("ESEWA_SECRET_KEY", ""),
        "form_url": os.getenv(
            "ESEWA_FORM_URL",
            "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
        ),
        "status_url": os.getenv(
            "ESEWA_STATUS_URL",
            "https://rc-epay.esewa.com.np/api/epay/transaction/status/",
        ),
    },
    "stripe": {
        "enabled": env_bool("STRIPE_ENABLED", True),
        "secret_key": os.getenv("STRIPE_SECRET_KEY", ""),
        "currency": os.getenv("STRIPE_CURRENCY", "usd"),
        "api_base": os.getenv("STRIPE_API_BASE", "https://api.stripe.com/v1"),
    },
}
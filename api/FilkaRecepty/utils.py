import logging
import unicodedata

logger = logging.getLogger(__name__)


def remove_accents(text: str) -> str:
    if not isinstance(text, str):
        return text

    nfkd_form = unicodedata.normalize("NFKD", text)
    return "".join([c for c in nfkd_form if not unicodedata.combining(c)])


def log_attempt(
    user,
    email,
    first_name,
    last_name,
    target_first_name,
    target_last_name,
    target_email,
    action,
    is_successful,
    details,
    ip_address,
    user_agent,
    browser,
    os,
    device,
):
    from FilkaRecepty.models import (
        LoginLog,
    )

    try:
        LoginLog.objects.create(
            user=user,
            email=email,
            first_name=first_name,
            last_name=last_name,
            target_first_name=target_first_name,
            target_last_name=target_last_name,
            target_email=target_email,
            action=action,
            is_successful=is_successful,
            details=details,
            ip_address=ip_address,
            user_agent=user_agent,
            browser=browser,
            os=os,
            device=device,
        )
    except Exception as e:
        logger.critical(f"Nepodarilo sa vytvoriť zápis do login log: {e}")

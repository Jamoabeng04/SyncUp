# services/notifications.py
import requests
from django.conf import settings
from celery.utils.log import get_task_logger

logger = get_task_logger(__name__)

def send_push_notification(token, title, message, data=None):
    """
    Send push notification via Expo
    """
    if not settings.EXPO_ACCESS_TOKEN:
        logger.error("EXPO_ACCESS_TOKEN not configured")
        return False

    headers = {
        'Authorization': f'Bearer {settings.EXPO_ACCESS_TOKEN}',
        'Content-Type': 'application/json',
        'Accept-Encoding': 'gzip, deflate',
    }

    payload = {
        'to': token,
        'title': title,
        'body': message,
        'data': data or {},
        'sound': 'default',  
        'priority': 'high',
        'channelId': 'alarm',
        'ios': {
            'sound': 'default',
            'critical': True,
            'criticalVolume': 1.0,
        },
        'android': {
            'channelId': 'alarm',
            'priority': 'max',
            'vibrate': [0, 250, 250, 250],
            'sound': 'default',
        },
    }

    try:
        response = requests.post(
            'https://exp.host/--/api/v2/push/send',
            headers=headers,
            json=payload
        )
        response.raise_for_status()
        return True
    except requests.RequestException as e:
        logger.error(f"Error sending push notification: {str(e)}")
        return False
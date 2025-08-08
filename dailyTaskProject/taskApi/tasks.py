from celery import shared_task
from django.utils import timezone
from .models import Task,UserDevice,User,Reminder
from celery import shared_task
from celery.utils.log import get_task_logger
from datetime import timedelta
from .notifications import send_push_notification
from datetime import datetime

@shared_task
def check_task_statuses():
    now = timezone.now()
    
    # 1. Check for missed tasks (pending + end_time passed)
    Task.objects.filter(
        status='pending',
        date__lte=now.date(),
        endTime__lt=now.time()
    ).update(status='missed')
    
    # 2. Check for overdue tasks (in-progress + end_time passed)
    Task.objects.filter(
        status='in-progress',
        date__lte=now.date(),
        endTime__lt=now.time()
    ).update(status='overdue')



# tasks.py


logger = get_task_logger(__name__)

@shared_task(bind=True)
def send_task_notification(self, task_id):
    try:
        task = Task.objects.get(id=task_id)
        print(f"\n=== Sending Notification for Task {task_id} ===")
        print(f"Current notification status: {task.is_notification_sent}")
        
        if not task.is_notification_sent:
            device = UserDevice.objects.filter(user=task.user).first()
            if device:
                print(f"Sending to device: {device.expo_push_token}")
                result = send_push_notification(
                    token=device.expo_push_token,
                    title=f"Task Reminder: {task.title}",
                    message=task.description or "Your scheduled task is starting now!",
                    data={"task_id": str(task.id)}
                )
                print(f"Notification result: {result}")
                if result:
                    task.is_notification_sent = True
                    task.save()
                    print("Updated notification status")
            else:
                print("No device found")
        else:
            print("Notification already sent")
    except Exception as e:
        print(f"Notification error: {str(e)}")
        raise self.retry(exc=e, countdown=60, max_retries=3)
    


@shared_task
def schedule_task_notification(task_id):
    try:
        task = Task.objects.get(id=task_id)
        now = timezone.now()
        print(f"\n=== Scheduling Task {task_id} ===")
        print(f"Current time: {now}")
        print(f"Task start: {task.startTime}")
        print(f"Task date: {task.date}")
        
        # Combine date and time
        start_datetime = timezone.make_aware(
            datetime.combine(task.date, task.startTime))
        print(f"Full start datetime: {start_datetime}")
        
        if start_datetime > now:
            send_task_notification.apply_async(
                args=[task_id], 
                eta=start_datetime
            )
            print(f"Scheduled for: {start_datetime}")
        else:
            print("Sending immediately (past time)")
            send_task_notification.delay(task_id)        
    except Exception as e:
        print(f"Scheduling error: {str(e)}")
        raise

@shared_task
def schedule_reminder_notification(id):
    try:
        reminder = Reminder.objects.get(id=id)
        now = timezone.now()
        print(f"\n=== Scheduling notification for reminder {id} ===")
        print(f"Current time: {now}")
        print(f"Task start: {reminder.time}")
        
          
        if reminder.time > now:
            send_task_notification.apply_async(
                args=[reminder.task.id], 
                eta=reminder.time
            )
            print(f"Scheduled for: {reminder.time}")
        else:
            print("Sending immediately (past time)")
            send_task_notification.delay(reminder.task.id)        
    except Exception as e:
        print(f"Scheduling error: {str(e)}")
        raise



@shared_task
def schedule_notifications_for_user(user_id):
    """This will handle old tasks for newly registered devices"""
    try:
        user = User.objects.get(id=user_id)
        tasks = Task.objects.filter(
            user=user,
            is_notification_sent=False,
            startTime__gt=timezone.now()  # Only future tasks
        )
        
        for task in tasks:
            schedule_task_notification.delay(task.id)
            
        logger.info(f"Scheduled {tasks.count()} tasks for user {user_id}")
        
    except Exception as e:
        logger.error(f"Error scheduling tasks for user {user_id}: {str(e)}")
        raise
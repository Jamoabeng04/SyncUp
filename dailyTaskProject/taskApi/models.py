from django.db import models
from django.contrib.auth.models import AbstractUser
from django.utils import timezone
from datetime import timedelta,datetime,date
from django.core.exceptions import ValidationError
# Create your models here.

class User(AbstractUser):
    phone_number = models.CharField(max_length=20, null=True, blank=True)
    profile_picture = models.ImageField(upload_to='profile_pictures/', blank=True,null=True)
    role = models.CharField(max_length=500, null=True, blank=True)
    
    def __str__(self):
        return self.username

class Status(models.Model):
    name = models.CharField(max_length=200)

    def __str__(self):
        return self.name
    
class Priority(models.Model):
    name = models.CharField(max_length=200)

    def __str__(self):
        return self.name
    
class Category(models.Model):
    name = models.CharField(max_length=100)
    user = models.ForeignKey(User, on_delete=models.CASCADE,default=1, related_name='categories')
    color = models.CharField(max_length=7, default='#3b82f6')  # Hex color with default blue
    created_at = models.DateTimeField(auto_now_add=True,)
    
    def __str__(self):
        return self.name
    

class Task(models.Model):
    SOURCE_CHOICES = [
        ('user', 'User'),
        ('community', 'Community'),
    ]
    source = models.CharField(max_length=20, choices=SOURCE_CHOICES, default='user')
    community = models.ForeignKey('ComApi.Community', on_delete=models.CASCADE,null=True,blank=True,related_name='tasks')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='tasks')
    title = models.CharField(max_length=1000)
    description = models.TextField()
    startTime = models.TimeField()
    endTime = models.TimeField()
    date = models.DateField()
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('in-progress', 'In Progress'),
        ('completed', 'Completed'),
        ('overdue', 'Overdue'),
        ('missed', 'Missed')
    ]
    PRIORTITY_CHOICES = [
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High')
    ]
    category = models.ForeignKey(Category, on_delete=models.SET_NULL, default=None ,null=True, blank=True,related_name='tasks')
    status =  models.CharField( max_length=20,choices=STATUS_CHOICES,default='pending')
    priority = models.CharField(max_length=20,choices=PRIORTITY_CHOICES,default='medium')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(blank=True,null=True)
    duration_minutes = models.IntegerField(blank=True, null=True)
    time_remaining = models.IntegerField(blank=True, null=True)
    started_at = models.DateTimeField(blank=True, null=True,)
    completed_at = models.DateTimeField(blank=True, null=True,)
    is_notification_sent = models.BooleanField(default=False)
    created_by = models.ForeignKey(
        User, 
        on_delete=models.SET_NULL,
        null=True,
        related_name='created_tasks'
    )

    def __str__(self):
        return f"{self.user.username} - {self.title}"
    
    # Keep the property as a fallback

    def clean(self):
        if self.source == 'community' and not self.community:
            raise ValidationError("Community tasks require a community association")
        if self.source == 'user' and self.community:
            raise ValidationError("User tasks cannot be linked to a community")

    def save(self, *args, **kwargs):
        self.full_clean()  # Runs clean() before saving
        super().save(*args, **kwargs)
    @property
    def time_remaining_property(self):
        """Fallback property if field wasn't updated"""
        if not self.endTime:
            return None
        remaining = self.endTime - timezone.now()
        return int(remaining.total_seconds() / 60)


class Reminder(models.Model):
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='reminders')
    time = models.DateTimeField()
    notified = models.BooleanField(default=False)
    notification_id = models.CharField(max_length=100, blank=True, null=True)

    def __str__(self):
        return f"Reminder for {self.task.title} at {self.time}"
    
    class Meta:
        ordering = ['time']

class Note(models.Model):
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='notes')
    title = models.CharField(max_length=1000)
    description = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.task.title} - {self.title}"



class UserDevice(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    expo_push_token = models.CharField(max_length=255, unique=True)
    device_type = models.CharField(max_length=50, blank=True)
    os_version = models.CharField(max_length=20, blank=True)  # Add this
    notifications_enabled = models.BooleanField(default=True)  # Add this
    last_updated = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.user.username}'s {self.device_type or 'device'}"

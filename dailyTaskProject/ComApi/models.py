from django.db import models
from taskApi.models import User
from django.core.exceptions import ValidationError
# Create your models here.



class Community(models.Model):
    creator = models.ForeignKey(User,on_delete=models.CASCADE)
    name = models.CharField(max_length=100)
    description = models.TextField()
    banner_image = models.ImageField(upload_to='community_banner/', blank=True,null=True)
    profile_image = models.ImageField(upload_to='communnity_profile/', blank=True,null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_verified = models.BooleanField(default=False)
    category = models.CharField(max_length=50)
    website = models.URLField(max_length=200, blank=True, null=True)
    rules = models.TextField(blank=True)
    location = models.CharField(max_length=100, blank=True)

    class Meta:
        verbose_name_plural = "communities"
        ordering = ['-created_at']

    def __str__(self):
        return self.name

    @property
    def member_count(self):
        return self.members.count()
    
class Community_Task(models.Model):
    community = models.ForeignKey(Community, on_delete=models.CASCADE)
    task = models.ForeignKey('taskApi.Task', on_delete=models.CASCADE,null=True,blank=True,related_name='communitytasks')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.community.name} - {self.task.title}"
    

class CommunityMember(models.Model):
    MEMBER = 'member'
    MODERATOR = 'moderator'
    ADMIN = 'admin'
    ROLE_CHOICES = [
        (MEMBER, 'Member'),
        (MODERATOR, 'Moderator'),
        (ADMIN, 'Admin'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='community_memberships')
    community = models.ForeignKey(Community, on_delete=models.CASCADE, related_name='members')
    joined_at = models.DateTimeField(auto_now_add=True)
    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default=MEMBER)

    class Meta:
        unique_together = ('user', 'community')

    def __str__(self):
        return f"{self.user} in {self.community}"


class Post(models.Model):
    community = models.ForeignKey(Community, on_delete=models.CASCADE, related_name='posts')
    author = models.ForeignKey(User, on_delete=models.CASCADE)
    topic = models.CharField(max_length=200)
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_pinned = models.BooleanField(default=False)
    is_announcement = models.BooleanField(default=False)

    class Meta:
        ordering = ['-is_pinned', '-created_at']

    def __str__(self):
        return f"{self.topic} in {self.community.name}"




class CommunityChat(models.Model):
    user = models.ForeignKey(User,on_delete=models.CASCADE, related_name='community_chats')
    community = models.ForeignKey(Community,on_delete=models.CASCADE, related_name='chat_messages')
    message = models.TextField()
    sent_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-sent_at']  # Newest messages first
        indexes = [
            models.Index(fields=['community', 'sent_at']),  # Better query performance
        ]
    
    def __str__(self):
        return f"{self.user.username} in {self.community.name}: {self.message[:50]}"
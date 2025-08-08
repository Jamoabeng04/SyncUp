from rest_framework import serializers
from .models import *
from taskApi.models import Task
from taskApi.serializers import TaskSerializer

class CommunityMemberSerializer(serializers.ModelSerializer):
    user = serializers.StringRelatedField()
    community = serializers.StringRelatedField()

    class Meta:
        model = CommunityMember
        fields = ['user', 'community', 'joined_at', 'role']
        read_only_fields = ['joined_at']
        

class CommunitySerializer(serializers.ModelSerializer):
    creator = serializers.StringRelatedField()
    members = CommunityMemberSerializer(many=True, read_only=True)
    member_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Community
        fields = [
            'id', 'creator', 'name', 'description', 
            'banner_image', 'profile_image', 'created_at', 
            'updated_at', 'is_verified', 'category', 
            'website', 'rules', 'location', 'members',
            'member_count'
        ]
        read_only_fields = ['created_at', 'updated_at', 'member_count']

class PostSerializer(serializers.ModelSerializer):
    community = serializers.StringRelatedField()
    author = serializers.StringRelatedField()

    class Meta:
        model = Post
        fields = [
            'id', 'community', 'author', 'topic', 
            'content', 'created_at', 'updated_at', 
            'is_pinned', 'is_announcement'
        ]
        read_only_fields = ['created_at', 'updated_at']

# For nested representations (if needed)
class CommunityDetailSerializer(CommunitySerializer):
    posts = PostSerializer(many=True, read_only=True)
    tasks = TaskSerializer(many=True,source='tasks')

    class Meta(CommunitySerializer.Meta):
        fields = CommunitySerializer.Meta.fields + ['posts','tasks']



class CommunityTaskSerializer(serializers.ModelSerializer):
    community_id = serializers.PrimaryKeyRelatedField(
        queryset=Community.objects.all(),
        source='community',
        write_only=True
    )
    task_id = serializers.PrimaryKeyRelatedField(
        queryset=Task.objects.all(),
        source='task',
        write_only=True
    )
    
    # Enhanced task serialization
    task = TaskSerializer(read_only=True)
    
    # Add community name for display
    community_name = serializers.CharField(source='community.name', read_only=True)
    
    class Meta:
        model = Community_Task
        fields = [
            'id',
            'community_id',
            'community_name',
            'task_id',
            'task',
            'created_at'
        ]
        read_only_fields = ['community', 'task', 'created_at']



class CommunityChatSerializer(serializers.ModelSerializer):
    user_username = serializers.CharField(source='user.username', read_only=True)
    user_avatar = serializers.SerializerMethodField()
    
    class Meta:
        model = CommunityChat
        fields = ['id', 'user', 'user_username', 'user_avatar', 'community', 'message', 'sent_at']
        read_only_fields = ['user', 'community', 'sent_at']
    
    def get_user_avatar(self, obj):
        # Assuming your User model has an avatar field
        if hasattr(obj.user, 'avatar') and obj.user.avatar:
            return obj.user.avatar.url
        return None
from rest_framework import serializers
from .models import *

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['email', 'password', 'phone_number', 'username','role','profile_picture']
        extra_kwargs = {'password': {'write_only': True}}

    

class StatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = Status
        fields = '__all__'

class PrioritySerializer(serializers.ModelSerializer):
    class Meta:
        model = Priority
        fields = '__all__'  


class ReminderSerializer(serializers.ModelSerializer):
    task_title = serializers.CharField(source='task.title', read_only=True)
    time = serializers.DateTimeField(format="%Y-%m-%d %H:%M")
    class Meta:
        model = Reminder
        fields = ['id', 'task', 'task_title', 'time', 'notified']
        read_only_fields = ['notified']

class TaskSerializer(serializers.ModelSerializer):
    category = serializers.CharField(source='category.name', read_only=True)
    reminders = ReminderSerializer(many=True, required=False)
    class Meta:
        model = Task
        fields = '__all__'

    def validate(self, data):
        from django.utils import timezone
        from datetime import datetime
        
        # Convert and make timezone-aware
        if 'date' in data:
            try:
                date_obj = datetime.strptime(data['date'], '%Y-%m-%d').date()
                if 'startTime' in data:
                    start_time = datetime.strptime(data['startTime'], '%H:%M:%S').time()
                    start_dt = timezone.make_aware(datetime.combine(date_obj, start_time))
                    if start_dt < timezone.now():
                        raise serializers.ValidationError("Start time cannot be in the past")
                
                if 'endTime' in data:
                    end_time = datetime.strptime(data['endTime'], '%H:%M:%S').time()
                    end_dt = timezone.make_aware(datetime.combine(date_obj, end_time))
                    if 'startTime' in data and end_dt <= start_dt:
                        raise serializers.ValidationError("End time must be after start time")
            
            except ValueError as e:
                raise serializers.ValidationError(str(e))
        
        return data
    

class UserDeviceSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserDevice
        fields = ['id', 'user', 'expo_push_token', 'device_type', 'last_updated']
        read_only_fields = ['id', 'last_updated']


class CategorySerializer(serializers.ModelSerializer):
    task_count = serializers.SerializerMethodField()
    created_at = serializers.SerializerMethodField()
    class Meta:
        model = Category
        fields = ['id', 'name', 'color', 'user', 'created_at', 'task_count']
        read_only_fields = ['user'] 
    def get_task_count(self, obj):
        return obj.tasks.count() 
    def get_created_at(self, obj):
        return obj.created_at.strftime('%Y-%m-%d')
    

    

class NoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Note
        fields = '__all__'